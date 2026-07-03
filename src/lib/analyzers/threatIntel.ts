import type { ThreatIntelSource } from "../types";
import { CHECK_TIMEOUT_MS } from "../constants";
import { withTimeout } from "../utils";

async function safeFetch(url: string, init: RequestInit): Promise<Response> {
  return withTimeout(fetch(url, init), CHECK_TIMEOUT_MS, "Threat intel request");
}

async function checkGoogleSafeBrowsing(targetUrl: string): Promise<ThreatIntelSource> {
  const apiKey = process.env.GOOGLE_SAFE_BROWSING_API_KEY;
  if (!apiKey) {
    return {
      provider: "Google Safe Browsing",
      configured: false,
      status: "unknown",
      detail: "API key not configured — set GOOGLE_SAFE_BROWSING_API_KEY to enable."
    };
  }

  try {
    const res = await safeFetch(
      `https://safebrowsing.googleapis.com/v4/threatMatches:find?key=${apiKey}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          client: { clientId: "url-reputation-analyzer", clientVersion: "1.0.0" },
          threatInfo: {
            threatTypes: [
              "MALWARE",
              "SOCIAL_ENGINEERING",
              "UNWANTED_SOFTWARE",
              "POTENTIALLY_HARMFUL_APPLICATION"
            ],
            platformTypes: ["ANY_PLATFORM"],
            threatEntryTypes: ["URL"],
            threatEntries: [{ url: targetUrl }]
          }
        })
      }
    );

    if (!res.ok) {
      return {
        provider: "Google Safe Browsing",
        configured: true,
        status: "unknown",
        detail: `API responded with status ${res.status}.`
      };
    }

    const data = (await res.json()) as { matches?: unknown[] };
    const flagged = Array.isArray(data.matches) && data.matches.length > 0;

    return {
      provider: "Google Safe Browsing",
      configured: true,
      status: flagged ? "fail" : "pass",
      detail: flagged
        ? "URL matches known malware/phishing threat lists."
        : "No match found on Google Safe Browsing threat lists.",
      raw: data as Record<string, unknown>
    };
  } catch (err) {
    return {
      provider: "Google Safe Browsing",
      configured: true,
      status: "unknown",
      detail: `Lookup failed: ${err instanceof Error ? err.message : "unknown error"}.`
    };
  }
}

async function checkVirusTotal(targetUrl: string): Promise<ThreatIntelSource> {
  const apiKey = process.env.VIRUSTOTAL_API_KEY;
  if (!apiKey) {
    return {
      provider: "VirusTotal",
      configured: false,
      status: "unknown",
      detail: "API key not configured — set VIRUSTOTAL_API_KEY to enable."
    };
  }

  try {
    const urlId = Buffer.from(targetUrl).toString("base64url").replace(/=+$/, "");
    const res = await safeFetch(`https://www.virustotal.com/api/v3/urls/${urlId}`, {
      headers: { "x-apikey": apiKey }
    });

    if (res.status === 404) {
      return {
        provider: "VirusTotal",
        configured: true,
        status: "unknown",
        detail: "URL has not been previously scanned by VirusTotal."
      };
    }
    if (!res.ok) {
      return {
        provider: "VirusTotal",
        configured: true,
        status: "unknown",
        detail: `API responded with status ${res.status}.`
      };
    }

    const data = (await res.json()) as {
      data?: { attributes?: { last_analysis_stats?: Record<string, number> } };
    };
    const stats = data.data?.attributes?.last_analysis_stats;
    const malicious = stats?.malicious ?? 0;
    const suspicious = stats?.suspicious ?? 0;
    const flagged = malicious > 0 || suspicious > 0;

    return {
      provider: "VirusTotal",
      configured: true,
      status: flagged ? "fail" : "pass",
      detail: flagged
        ? `Flagged by ${malicious} malicious / ${suspicious} suspicious engines.`
        : "No engines flagged this URL as malicious.",
      raw: data as Record<string, unknown>
    };
  } catch (err) {
    return {
      provider: "VirusTotal",
      configured: true,
      status: "unknown",
      detail: `Lookup failed: ${err instanceof Error ? err.message : "unknown error"}.`
    };
  }
}

async function checkIpQualityScore(targetUrl: string): Promise<ThreatIntelSource> {
  const apiKey = process.env.IPQUALITYSCORE_API_KEY;
  if (!apiKey) {
    return {
      provider: "IPQualityScore",
      configured: false,
      status: "unknown",
      detail: "API key not configured — set IPQUALITYSCORE_API_KEY to enable."
    };
  }

  try {
    const res = await safeFetch(
      `https://www.ipqualityscore.com/api/json/url/${apiKey}/${encodeURIComponent(targetUrl)}`,
      { method: "GET" }
    );

    if (!res.ok) {
      return {
        provider: "IPQualityScore",
        configured: true,
        status: "unknown",
        detail: `API responded with status ${res.status}.`
      };
    }

    const data = (await res.json()) as {
      success?: boolean;
      unsafe?: boolean;
      risk_score?: number;
      message?: string;
    };

    if (data.success === false) {
      return {
        provider: "IPQualityScore",
        configured: true,
        status: "unknown",
        detail: data.message ?? "Lookup unsuccessful."
      };
    }

    const flagged = Boolean(data.unsafe) || (data.risk_score ?? 0) >= 75;
    return {
      provider: "IPQualityScore",
      configured: true,
      status: flagged ? "fail" : "pass",
      detail: flagged
        ? `Marked unsafe (risk score ${data.risk_score ?? "n/a"}).`
        : `Marked safe (risk score ${data.risk_score ?? "n/a"}).`,
      raw: data as Record<string, unknown>
    };
  } catch (err) {
    return {
      provider: "IPQualityScore",
      configured: true,
      status: "unknown",
      detail: `Lookup failed: ${err instanceof Error ? err.message : "unknown error"}.`
    };
  }
}

/** Runs all configured threat-intel providers in parallel; never throws. */
export async function runThreatIntel(targetUrl: string): Promise<ThreatIntelSource[]> {
  const [google, virustotal, ipqs] = await Promise.allSettled([
    checkGoogleSafeBrowsing(targetUrl),
    checkVirusTotal(targetUrl),
    checkIpQualityScore(targetUrl)
  ]);

  const fallback = (provider: ThreatIntelSource["provider"]): ThreatIntelSource => ({
    provider,
    configured: false,
    status: "unknown",
    detail: "Provider check failed unexpectedly."
  });

  return [
    google.status === "fulfilled" ? google.value : fallback("Google Safe Browsing"),
    virustotal.status === "fulfilled" ? virustotal.value : fallback("VirusTotal"),
    ipqs.status === "fulfilled" ? ipqs.value : fallback("IPQualityScore")
  ];
}