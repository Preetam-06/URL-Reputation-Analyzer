import type { CheckResult } from "../types";
import { MAX_SUBDOMAINS_FAIL, MAX_SUBDOMAINS_WARN, SUSPICIOUS_TLDS } from "../constants";

const IPV4_REGEX = /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/;
const IPV6_REGEX = /^\[?([a-fA-F0-9:]+)\]?$/;

export interface DomainInfo {
  hostname: string;
  domain: string;
  tld: string;
  subdomains: string[];
  isIp: boolean;
}

export function isIpAddress(hostname: string): boolean {
  if (IPV4_REGEX.test(hostname)) {
    return hostname.split(".").every((octet) => Number(octet) >= 0 && Number(octet) <= 255);
  }
  if (hostname.includes(":") && IPV6_REGEX.test(hostname)) return true;
  return false;
}

export function extractDomainInfo(hostname: string): DomainInfo {
  const host = hostname.toLowerCase();

  if (isIpAddress(host)) {
    return { hostname: host, domain: host, tld: "", subdomains: [], isIp: true };
  }

  const parts = host.split(".").filter(Boolean);
  if (parts.length <= 1) {
    return { hostname: host, domain: host, tld: "", subdomains: [], isIp: false };
  }

  const tld = parts[parts.length - 1] ?? "";
  const sld = parts[parts.length - 2] ?? "";
  const domain = `${sld}.${tld}`;
  const subdomains = parts.slice(0, Math.max(0, parts.length - 2));

  return { hostname: host, domain, tld, subdomains, isIp: false };
}

export function checkIpBasedUrl(info: DomainInfo): CheckResult {
  return {
    id: "ip-host",
    label: "IP-Based URL",
    status: info.isIp ? "fail" : "pass",
    severity: info.isIp ? "high" : "info",
    points: info.isIp ? 25 : 0,
    value: info.isIp ? info.hostname : "Domain name used",
    description: info.isIp
      ? "The link uses a raw IP address instead of a domain name, a common trait of malicious or throwaway infrastructure."
      : "The link uses a standard domain name."
  };
}

export function checkSubdomainCount(info: DomainInfo): CheckResult {
  const count = info.subdomains.length;
  let status: CheckResult["status"] = "pass";
  let points = 0;
  let severity: CheckResult["severity"] = "info";

  if (count > MAX_SUBDOMAINS_FAIL) {
    status = "fail";
    points = 15;
    severity = "medium";
  } else if (count > MAX_SUBDOMAINS_WARN) {
    status = "warn";
    points = 6;
    severity = "low";
  }

  return {
    id: "subdomain-count",
    label: "Subdomain Count",
    status,
    severity,
    points,
    value: count > 0 ? `${count} (${info.subdomains.join(".")})` : "0",
    description:
      status === "pass"
        ? "A normal number of subdomains for this link."
        : "An unusually deep subdomain chain, often used to imitate a trusted brand in the visible hostname."
  };
}

export function checkSuspiciousTld(info: DomainInfo): CheckResult {
  const suspicious = !info.isIp && SUSPICIOUS_TLDS.has(info.tld);
  return {
    id: "suspicious-tld",
    label: "TLD Reputation",
    status: info.isIp ? "unknown" : suspicious ? "warn" : "pass",
    severity: suspicious ? "medium" : "info",
    points: suspicious ? 10 : 0,
    value: info.isIp ? "N/A (IP address)" : `.${info.tld || "unknown"}`,
    description: info.isIp
      ? "No TLD to evaluate for a raw IP address."
      : suspicious
        ? "This top-level domain is frequently associated with low-cost, high-abuse registrations."
        : "This top-level domain has no elevated abuse association."
  };
}
