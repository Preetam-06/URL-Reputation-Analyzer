export const CHECK_TIMEOUT_MS = Number(process.env.CHECK_TIMEOUT_MS ?? 5000);

export const MAX_URL_LENGTH_WARN = 75;
export const MAX_URL_LENGTH_FAIL = 150;

export const MAX_SUBDOMAINS_WARN = 2;
export const MAX_SUBDOMAINS_FAIL = 4;

export const DOMAIN_AGE_YOUNG_DAYS = 30;
export const DOMAIN_AGE_NEW_DAYS = 180;

// Non-exhaustive list of TLDs disproportionately abused for phishing /
// throwaway campaigns because they are cheap or free to register.
export const SUSPICIOUS_TLDS = new Set([
  "zip", "mov", "xyz", "tk", "ml", "ga", "cf", "gq", "top", "work",
  "click", "link", "gq", "loan", "men", "download", "racing", "review",
  "party", "date", "faith", "stream", "bid", "trade", "webcam", "win"
]);

// Keywords commonly combined with brand impersonation / credential
// harvesting paths. Presence alone is not conclusive — used only as a
// minor scoring signal alongside other checks.
export const SUSPICIOUS_KEYWORDS = [
  "login", "verify", "secure", "account", "update", "confirm", "signin",
  "wallet", "billing", "reset", "unlock", "suspend", "invoice"
];

export const RISK_THRESHOLDS: { max: number; level: import("./types").RiskLevel }[] = [
  { max: 19, level: "Safe" },
  { max: 39, level: "Low" },
  { max: 59, level: "Medium" },
  { max: 79, level: "High" },
  { max: 100, level: "Malicious" }
];

export const RISK_COLORS: Record<import("./types").RiskLevel, string> = {
  Safe: "#34D399",
  Low: "#A3E635",
  Medium: "#FBBF24",
  High: "#FB923C",
  Malicious: "#F87171"
};

export const HISTORY_STORAGE_KEY = "ura_history_v1";
export const THEME_STORAGE_KEY = "ura_theme_v1";
export const MAX_HISTORY_ITEMS = 25;
