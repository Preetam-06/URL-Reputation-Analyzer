// Shared types for the analyzer engine and API contract.

export type Severity = "info" | "low" | "medium" | "high" | "critical";

export type RiskLevel = "Safe" | "Low" | "Medium" | "High" | "Malicious";

export type CheckStatus = "pass" | "warn" | "fail" | "unknown";

/** A single atomic check performed against the URL/domain. */
export interface CheckResult {
  id: string;
  label: string;
  status: CheckStatus;
  severity: Severity;
  /** Risk points contributed to the overall score (0 if status is "pass"). */
  points: number;
  /** Human readable value, e.g. "TLS 1.3, expires in 82 days" */
  value?: string;
  description: string;
}

export interface ThreatIntelSource {
  provider: "Google Safe Browsing" | "VirusTotal" | "IPQualityScore";
  configured: boolean;
  status: CheckStatus;
  detail: string;
  raw?: Record<string, unknown>;
}

export interface AnalyzeRequestBody {
  url: string;
}

export interface AnalyzeResponseBody {
  url: string;
  normalizedUrl: string;
  domain: string;
  tld: string;
  isIp: boolean;
  score: number;
  risk: RiskLevel;
  checks: CheckResult[];
  reasons: string[];
  recommendations: string[];
  threatIntel: ThreatIntelSource[];
  analyzedAt: string;
}

export interface ApiErrorBody {
  error: string;
  details?: string;
}

/** Shape stored in localStorage history. */
export interface HistoryEntry {
  id: string;
  url: string;
  domain: string;
  score: number;
  risk: RiskLevel;
  analyzedAt: string;
}
