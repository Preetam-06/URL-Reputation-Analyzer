import type { CheckResult, RiskLevel, ThreatIntelSource } from "../types";
import { RISK_THRESHOLDS } from "../constants";
import { clamp } from "../utils";

export function computeRiskLevel(score: number): RiskLevel {
  const match = RISK_THRESHOLDS.find((t) => score <= t.max);
  return match?.level ?? "Malicious";
}

export function aggregateScore(checks: CheckResult[], threatIntel: ThreatIntelSource[]): number {
  const checkPoints = checks.reduce((sum, c) => sum + c.points, 0);
  const threatPoints = threatIntel.reduce((sum, t) => {
    if (!t.configured) return sum;
    if (t.status === "fail") return sum + 30;
    return sum;
  }, 0);
  return clamp(Math.round(checkPoints + threatPoints), 0, 100);
}

export function buildReasons(checks: CheckResult[], threatIntel: ThreatIntelSource[]): string[] {
  const reasons = checks
    .filter((c) => c.status === "fail" || c.status === "warn")
    .sort((a, b) => b.points - a.points)
    .map((c) => `${c.label}: ${c.description}`);

  const threatReasons = threatIntel
    .filter((t) => t.configured && t.status === "fail")
    .map((t) => `${t.provider}: ${t.detail}`);

  const all = [...threatReasons, ...reasons];
  return all.length > 0 ? all : ["No significant risk indicators were found."];
}

export function buildRecommendations(checks: CheckResult[], risk: RiskLevel, isIp: boolean): string[] {
  const recs = new Set<string>();

  if (risk === "Safe") {
    recs.add("No action needed — this link shows no significant risk indicators.");
  }
  if (risk === "Low") {
    recs.add("Proceed with normal caution; avoid entering credentials unless you trust the site.");
  }
  if (risk === "Medium" || risk === "High" || risk === "Malicious") {
    recs.add("Do not enter passwords, payment details, or personal information on this site.");
    recs.add("Verify the sender or source before clicking this link again.");
  }
  if (risk === "High" || risk === "Malicious") {
    recs.add("Avoid visiting this URL. Report it to your email/security provider if received via message.");
  }

  for (const c of checks) {
    if (c.status === "pass") continue;
    switch (c.id) {
      case "https":
        recs.add("Avoid submitting any data over this unencrypted (HTTP) connection.");
        break;
      case "ip-host":
        recs.add("Treat raw IP-address links with extra suspicion — legitimate services rarely use them.");
        break;
      case "ssl-validity":
        recs.add("Do not proceed past browser SSL warnings on this site.");
        break;
      case "whois-age":
        recs.add("Newly registered domains warrant extra scrutiny before trusting them.");
        break;
      case "suspicious-tld":
        recs.add("Double-check the sender's identity — this TLD is a common phishing vector.");
        break;
      case "suspicious-chars":
        recs.add("Inspect the URL closely for characters mimicking a trusted brand name.");
        break;
      case "subdomain-count":
        recs.add("Confirm the true registered domain — deep subdomains can mask the real destination.");
        break;
      default:
        break;
    }
  }

  if (isIp) {
    recs.add("Resolve and inspect the destination server before connecting.");
  }

  return Array.from(recs);
}
