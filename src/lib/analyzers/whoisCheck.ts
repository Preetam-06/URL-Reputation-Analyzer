import net from "node:net";
import type { CheckResult } from "../types";
import { CHECK_TIMEOUT_MS, DOMAIN_AGE_NEW_DAYS, DOMAIN_AGE_YOUNG_DAYS } from "../constants";
import { daysBetween, withTimeout } from "../utils";

const WHOIS_SERVERS: Record<string, string> = {
  com: "whois.verisign-grs.com",
  net: "whois.verisign-grs.com",
  org: "whois.pir.org",
  io: "whois.nic.io",
  co: "whois.nic.co",
  dev: "whois.nic.google",
  app: "whois.nic.google",
  info: "whois.afilias.net",
  biz: "whois.nic.biz",
  xyz: "whois.nic.xyz",
  me: "whois.nic.me"
};
const DEFAULT_WHOIS_SERVER = "whois.iana.org";

const CREATION_DATE_PATTERNS = [
  /Creation Date:\s*(.+)/i,
  /Registered on:\s*(.+)/i,
  /created:\s*(.+)/i,
  /Domain Registration Date:\s*(.+)/i
];

function queryWhois(server: string, domain: string): Promise<string> {
  return new Promise((resolve, reject) => {
    const socket = net.createConnection({ host: server, port: 43, timeout: CHECK_TIMEOUT_MS });
    let data = "";

    socket.on("connect", () => socket.write(`${domain}\r\n`));
    socket.on("data", (chunk) => (data += chunk.toString("utf8")));
    socket.on("end", () => resolve(data));
    socket.on("error", reject);
    socket.on("timeout", () => {
      socket.destroy();
      reject(new Error("WHOIS connection timed out"));
    });
  });
}

function parseCreationDate(raw: string): Date | null {
  for (const pattern of CREATION_DATE_PATTERNS) {
    const match = raw.match(pattern);
    if (match?.[1]) {
      const date = new Date(match[1].trim());
      if (!Number.isNaN(date.getTime())) return date;
    }
  }
  return null;
}

export async function checkWhoisAge(domain: string, tld: string): Promise<CheckResult> {
  const server = WHOIS_SERVERS[tld] ?? DEFAULT_WHOIS_SERVER;

  try {
    const raw = await withTimeout(queryWhois(server, domain), CHECK_TIMEOUT_MS, "WHOIS lookup");
    const created = parseCreationDate(raw);

    if (!created) {
      return {
        id: "whois-age",
        label: "Domain Age (WHOIS)",
        status: "unknown",
        severity: "info",
        points: 0,
        value: "Unavailable",
        description: "WHOIS registration date could not be determined for this domain/registry."
      };
    }

    const ageDays = daysBetween(new Date(), created);
    let status: CheckResult["status"] = "pass";
    let points = 0;
    let severity: CheckResult["severity"] = "info";

    if (ageDays < DOMAIN_AGE_YOUNG_DAYS) {
      status = "fail";
      points = 20;
      severity = "high";
    } else if (ageDays < DOMAIN_AGE_NEW_DAYS) {
      status = "warn";
      points = 8;
      severity = "low";
    }

    const years = Math.floor(ageDays / 365);
    const displayAge = years >= 1 ? `${years}y (${ageDays}d)` : `${ageDays} days`;

    return {
      id: "whois-age",
      label: "Domain Age (WHOIS)",
      status,
      severity,
      points,
      value: `${displayAge} old · registered ${created.toISOString().slice(0, 10)}`,
      description:
        status === "pass"
          ? "Domain has an established registration history."
          : "Recently registered domains are disproportionately used in phishing and scam campaigns."
    };
  } catch (err) {
    return {
      id: "whois-age",
      label: "Domain Age (WHOIS)",
      status: "unknown",
      severity: "info",
      points: 0,
      value: "Unavailable",
      description: `WHOIS lookup unavailable: ${err instanceof Error ? err.message : "unknown error"}.`
    };
  }
}
