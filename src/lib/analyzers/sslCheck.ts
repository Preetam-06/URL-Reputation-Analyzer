import tls from "node:tls";
import type { CheckResult } from "../types";
import { CHECK_TIMEOUT_MS } from "../constants";
import { withTimeout } from "../utils";

interface SslInspection {
  valid: boolean;
  daysUntilExpiry: number | null;
  issuer: string | null;
  error?: string;
}

function firstValue(field: string | string[] | undefined): string | null {
  if (!field) return null;
  return Array.isArray(field) ? field[0] ?? null : field;
}
function inspectCertificate(hostname: string): Promise<SslInspection> {
  return new Promise((resolve) => {
    const socket = tls.connect(
      {
        host: hostname,
        port: 443,
        servername: hostname,
        timeout: CHECK_TIMEOUT_MS,
        rejectUnauthorized: false
      },
      () => {
        try {
          const cert = socket.getPeerCertificate();
          const authorized = socket.authorized;
          if (!cert || Object.keys(cert).length === 0) {
            resolve({ valid: false, daysUntilExpiry: null, issuer: null, error: "No certificate presented" });
          } else {
            const expiry = cert.valid_to ? new Date(cert.valid_to) : null;
            const daysUntilExpiry = expiry
              ? Math.round((expiry.getTime() - Date.now()) / (1000 * 60 * 60 * 24))
              : null;
            resolve({
            valid: authorized && (daysUntilExpiry === null || daysUntilExpiry > 0),
            daysUntilExpiry,
            issuer: firstValue(cert.issuer?.O) ?? firstValue(cert.issuer?.CN)
          });
          }
        } catch (err) {
          resolve({
            valid: false,
            daysUntilExpiry: null,
            issuer: null,
            error: err instanceof Error ? err.message : "Certificate parsing failed"
          });
        } finally {
          socket.end();
        }
      }
    );

    socket.on("error", (err) => {
      resolve({ valid: false, daysUntilExpiry: null, issuer: null, error: err.message });
    });
    socket.on("timeout", () => {
      socket.destroy();
      resolve({ valid: false, daysUntilExpiry: null, issuer: null, error: "Connection timed out" });
    });
  });
}

export async function checkSsl(hostname: string, protocol: string): Promise<CheckResult> {
  if (protocol !== "https:") {
    return {
      id: "ssl-validity",
      label: "SSL Certificate",
      status: "unknown",
      severity: "info",
      points: 0,
      value: "N/A (not HTTPS)",
      description: "SSL check skipped because the site does not use HTTPS."
    };
  }

  try {
    const result = await withTimeout(inspectCertificate(hostname), CHECK_TIMEOUT_MS, "SSL check");

    if (result.error) {
      return {
        id: "ssl-validity",
        label: "SSL Certificate",
        status: "unknown",
        severity: "low",
        points: 5,
        value: "Could not verify",
        description: `Certificate could not be verified: ${result.error}.`
      };
    }

    if (!result.valid) {
      return {
        id: "ssl-validity",
        label: "SSL Certificate",
        status: "fail",
        severity: "high",
        points: 15,
        value: result.daysUntilExpiry !== null ? `Expired/invalid (${result.daysUntilExpiry}d)` : "Invalid",
        description: "The TLS certificate is invalid, untrusted, or expired."
      };
    }

    const expiringSoon = result.daysUntilExpiry !== null && result.daysUntilExpiry < 14;
    return {
      id: "ssl-validity",
      label: "SSL Certificate",
      status: expiringSoon ? "warn" : "pass",
      severity: expiringSoon ? "low" : "info",
      points: expiringSoon ? 3 : 0,
      value: `Valid${result.issuer ? ` · ${result.issuer}` : ""}${
        result.daysUntilExpiry !== null ? ` · expires in ${result.daysUntilExpiry}d` : ""
      }`,
      description: expiringSoon
        ? "Certificate is valid but expires soon."
        : "Certificate is valid and trusted."
    };
  } catch {
    return {
      id: "ssl-validity",
      label: "SSL Certificate",
      status: "unknown",
      severity: "low",
      points: 5,
      value: "Timed out",
      description: "Could not complete the SSL check within the time limit."
    };
  }
}
