import type { CheckResult } from "../types";
import {
  MAX_URL_LENGTH_FAIL,
  MAX_URL_LENGTH_WARN,
  SUSPICIOUS_KEYWORDS
} from "../constants";

export interface NormalizedUrl {
  original: string;
  normalized: string;
  urlObject: URL;
}

/**
 * Validates raw user input and normalizes it into a well-formed URL.
 * Adds an https:// scheme when none is present so bare domains
 * ("example.com") are accepted the way an end user would type them.
 * Throws a descriptive Error on invalid input.
 */
export function validateAndNormalizeUrl(raw: string): NormalizedUrl {
  const trimmed = raw.trim();

  if (!trimmed) {
    throw new Error("Please enter a URL to analyze.");
  }
  if (trimmed.length > 2048) {
    throw new Error("URL is too long to analyze (max 2048 characters).");
  }

  const hasScheme = /^[a-zA-Z][a-zA-Z0-9+.-]*:\/\//.test(trimmed);
  const candidate = hasScheme ? trimmed : `https://${trimmed}`;

  let urlObject: URL;
  try {
    urlObject = new URL(candidate);
  } catch {
    throw new Error("That doesn't look like a valid URL. Check the format and try again.");
  }

  if (!["http:", "https:"].includes(urlObject.protocol)) {
    throw new Error("Only http and https URLs can be analyzed.");
  }
  if (!urlObject.hostname || !urlObject.hostname.includes(".") && urlObject.hostname !== "localhost") {
    throw new Error("The URL must include a valid domain name.");
  }

  return { original: raw, normalized: urlObject.toString(), urlObject };
}

export function checkHttps(urlObject: URL): CheckResult {
  const isHttps = urlObject.protocol === "https:";
  return {
    id: "https",
    label: "HTTPS Encryption",
    status: isHttps ? "pass" : "fail",
    severity: isHttps ? "info" : "high",
    points: isHttps ? 0 : 15,
    value: urlObject.protocol.replace(":", "").toUpperCase(),
    description: isHttps
      ? "The connection is encrypted with HTTPS."
      : "The site does not use HTTPS, so any submitted data travels unencrypted."
  };
}

export function checkUrlLength(url: string): CheckResult {
  const len = url.length;
  let status: CheckResult["status"] = "pass";
  let points = 0;
  let severity: CheckResult["severity"] = "info";

  if (len > MAX_URL_LENGTH_FAIL) {
    status = "fail";
    points = 15;
    severity = "medium";
  } else if (len > MAX_URL_LENGTH_WARN) {
    status = "warn";
    points = 5;
    severity = "low";
  }

  return {
    id: "url-length",
    label: "URL Length",
    status,
    severity,
    points,
    value: `${len} characters`,
    description:
      status === "pass"
        ? "URL length is within a typical, non-suspicious range."
        : "Unusually long URLs are often used to hide the real destination or obscure parameters."
  };
}

export function checkSuspiciousChars(urlObject: URL): CheckResult {
  const full = urlObject.toString();
  const flags: string[] = [];

  if (full.includes("@")) flags.push("embedded @ (credential/redirect trick)");
  if (/xn--/i.test(urlObject.hostname)) flags.push("punycode/IDN encoding");
  if ((full.match(/%[0-9a-fA-F]{2}/g) ?? []).length > 4) flags.push("heavy percent-encoding");
  if (/-{2,}/.test(urlObject.hostname)) flags.push("repeated hyphens in domain");
  if ((urlObject.hostname.match(/-/g) ?? []).length >= 4) flags.push("excessive hyphens in domain");

  const hostLower = urlObject.hostname.toLowerCase();
  const pathLower = urlObject.pathname.toLowerCase();
  const keywordHits = SUSPICIOUS_KEYWORDS.filter(
    (kw) => pathLower.includes(kw) || hostLower.includes(kw)
  );
  if (keywordHits.length >= 2) {
    flags.push(`sensitive keywords (${keywordHits.slice(0, 3).join(", ")})`);
  }

  const points = Math.min(20, flags.length * 7);
  const status: CheckResult["status"] = flags.length === 0 ? "pass" : flags.length === 1 ? "warn" : "fail";

  return {
    id: "suspicious-chars",
    label: "Suspicious Characters & Encoding",
    status,
    severity: flags.length === 0 ? "info" : flags.length === 1 ? "low" : "high",
    points,
    value: flags.length ? flags.join("; ") : "None detected",
    description:
      flags.length === 0
        ? "No suspicious character patterns or obfuscation found."
        : "Patterns commonly used to disguise phishing links or evade filters were detected."
  };
}
