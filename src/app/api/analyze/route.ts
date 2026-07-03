import { NextRequest, NextResponse } from "next/server";
import type { AnalyzeResponseBody, ApiErrorBody } from "@/lib/types";
import { validateAndNormalizeUrl, checkHttps, checkUrlLength, checkSuspiciousChars } from "@/lib/analyzers/urlChecks";
import {
  extractDomainInfo,
  checkIpBasedUrl,
  checkSubdomainCount,
  checkSuspiciousTld
} from "@/lib/analyzers/domainChecks";
import { checkSsl } from "@/lib/analyzers/sslCheck";
import { checkWhoisAge } from "@/lib/analyzers/whoisCheck";
import { runThreatIntel } from "@/lib/analyzers/threatIntel";
import { aggregateScore, buildRecommendations, buildReasons, computeRiskLevel } from "@/lib/analyzers/scoring";

// Raw TCP (net/tls) sockets require the Node.js runtime, not Edge.
export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function errorResponse(message: string, status: number, details?: string) {
  const body: ApiErrorBody = { error: message, details };
  return NextResponse.json(body, { status });
}

export async function POST(req: NextRequest) {
  let payload: unknown;
  try {
    payload = await req.json();
  } catch {
    return errorResponse("Request body must be valid JSON.", 400);
  }

  const url = (payload as { url?: unknown } | null)?.url;
  if (typeof url !== "string") {
    return errorResponse("A `url` string field is required.", 400);
  }

  let normalized;
  try {
    normalized = validateAndNormalizeUrl(url);
  } catch (err) {
    return errorResponse(err instanceof Error ? err.message : "Invalid URL.", 422);
  }

  const { urlObject, normalized: normalizedUrl } = normalized;
  const domainInfo = extractDomainInfo(urlObject.hostname);

  try {
    const [sslCheck, whoisCheck, threatIntel] = await Promise.all([
      checkSsl(urlObject.hostname, urlObject.protocol),
      domainInfo.isIp
        ? Promise.resolve({
            id: "whois-age",
            label: "Domain Age (WHOIS)",
            status: "unknown" as const,
            severity: "info" as const,
            points: 0,
            value: "N/A (IP address)",
            description: "WHOIS lookup skipped for raw IP addresses."
          })
        : checkWhoisAge(domainInfo.domain, domainInfo.tld),
      runThreatIntel(normalizedUrl)
    ]);

    const checks = [
      checkHttps(urlObject),
      checkIpBasedUrl(domainInfo),
      checkUrlLength(normalizedUrl),
      checkSubdomainCount(domainInfo),
      checkSuspiciousChars(urlObject),
      checkSuspiciousTld(domainInfo),
      sslCheck,
      whoisCheck
    ];

    const score = aggregateScore(checks, threatIntel);
    const risk = computeRiskLevel(score);
    const reasons = buildReasons(checks, threatIntel);
    const recommendations = buildRecommendations(checks, risk, domainInfo.isIp);

    const body: AnalyzeResponseBody = {
      url,
      normalizedUrl,
      domain: domainInfo.domain,
      tld: domainInfo.tld,
      isIp: domainInfo.isIp,
      score,
      risk,
      checks,
      reasons,
      recommendations,
      threatIntel,
      analyzedAt: new Date().toISOString()
    };

    return NextResponse.json(body, { status: 200 });
  } catch (err) {
    return errorResponse(
      "Analysis failed unexpectedly.",
      500,
      err instanceof Error ? err.message : "Unknown error"
    );
  }
}

export async function GET() {
  return errorResponse("Use POST with a JSON body of { url } to analyze a URL.", 405);
}
