"use client";

import { useState } from "react";
import type { AnalyzeResponseBody } from "@/lib/types";
import { ScoreGauge } from "./ScoreGauge";
import { ChecksList, ThreatIntelList } from "./ChecksList";
import { RecommendationsList } from "./RecommendationsList";
import { formatDate } from "@/lib/utils";
import { RISK_COLORS } from "@/lib/constants";

interface ResultCardProps {
  result: AnalyzeResponseBody;
}

function buildPlainTextReport(result: AnalyzeResponseBody): string {
  const lines = [
    "URL REPUTATION ANALYSIS REPORT",
    "=".repeat(40),
    `URL: ${result.normalizedUrl}`,
    `Domain: ${result.domain}`,
    `Analyzed: ${formatDate(result.analyzedAt)}`,
    `Score: ${result.score} / 100`,
    `Risk Level: ${result.risk}`,
    "",
    "CHECKS",
    "-".repeat(40),
    ...result.checks.map((c) => `[${c.status.toUpperCase()}] ${c.label}: ${c.value ?? ""}\n  ${c.description}`),
    "",
    "THREAT INTELLIGENCE",
    "-".repeat(40),
    ...result.threatIntel.map((t) => `[${t.configured ? t.status.toUpperCase() : "N/A"}] ${t.provider}: ${t.detail}`),
    "",
    "REASONS",
    "-".repeat(40),
    ...result.reasons.map((r) => `• ${r}`),
    "",
    "RECOMMENDATIONS",
    "-".repeat(40),
    ...result.recommendations.map((r) => `• ${r}`)
  ];
  return lines.join("\n");
}

export function ResultCard({ result }: ResultCardProps) {
  const [copied, setCopied] = useState(false);
  const [exporting, setExporting] = useState(false);
  const color = RISK_COLORS[result.risk];

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(buildPlainTextReport(result));
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard API unavailable — silently ignore, button reverts on its own.
    }
  }

  async function handleDownloadPdf() {
    setExporting(true);
    try {
      const { jsPDF } = await import("jspdf");
      const doc = new jsPDF({ unit: "pt", format: "a4" });
      const marginX = 48;
      let y = 56;
      const pageWidth = doc.internal.pageSize.getWidth() - marginX * 2;

      const writeWrapped = (text: string, fontSize: number, gap: number, bold = false) => {
        doc.setFont("helvetica", bold ? "bold" : "normal");
        doc.setFontSize(fontSize);
        const lines = doc.splitTextToSize(text, pageWidth);
        for (const line of lines) {
          if (y > 780) {
            doc.addPage();
            y = 56;
          }
          doc.text(line, marginX, y);
          y += gap;
        }
      };

      writeWrapped("URL Reputation Analysis Report", 18, 24, true);
      writeWrapped(result.normalizedUrl, 10, 16);
      writeWrapped(`Analyzed: ${formatDate(result.analyzedAt)}`, 9, 18);

      writeWrapped(`Risk Score: ${result.score} / 100   |   Risk Level: ${result.risk}`, 12, 24, true);

      writeWrapped("Checks", 13, 18, true);
      for (const c of result.checks) {
        writeWrapped(`[${c.status.toUpperCase()}] ${c.label} — ${c.value ?? "n/a"}`, 9.5, 13);
        writeWrapped(c.description, 8.5, 12);
      }

      y += 6;
      writeWrapped("Threat Intelligence", 13, 18, true);
      for (const t of result.threatIntel) {
        writeWrapped(`[${t.configured ? t.status.toUpperCase() : "N/A"}] ${t.provider} — ${t.detail}`, 9.5, 13);
      }

      y += 6;
      writeWrapped("Reasons", 13, 18, true);
      for (const r of result.reasons) writeWrapped(`• ${r}`, 9.5, 13);

      y += 6;
      writeWrapped("Recommendations", 13, 18, true);
      for (const r of result.recommendations) writeWrapped(`• ${r}`, 9.5, 13);

      doc.save(`url-scan-${result.domain}-${Date.now()}.pdf`);
    } finally {
      setExporting(false);
    }
  }

  return (
    <div className="animate-fade-up rounded-xl border border-line bg-panel p-5 sm:p-7">
      <div className="flex flex-col gap-6 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0">
          <p className="font-mono text-xs uppercase tracking-widest text-faint">Target</p>
          <p className="mt-1 break-all font-mono text-sm text-ink">{result.normalizedUrl}</p>
          <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 font-mono text-xs text-dim">
            <span>Domain: <span className="text-ink">{result.domain}</span></span>
            {result.tld && <span>TLD: <span className="text-ink">.{result.tld}</span></span>}
            <span>Scanned: <span className="text-ink">{formatDate(result.analyzedAt)}</span></span>
          </div>
        </div>
        <ScoreGauge score={result.score} risk={result.risk} />
      </div>

      <div className="mt-6 flex flex-wrap gap-2">
        <button
          onClick={handleCopy}
          className="focus-ring rounded-lg border border-line bg-panel-raised px-3.5 py-2 font-mono text-xs text-ink transition-colors hover:border-brand/40 hover:text-brand"
        >
          {copied ? "Copied ✓" : "Copy results"}
        </button>
        <button
          onClick={handleDownloadPdf}
          disabled={exporting}
          className="focus-ring rounded-lg border border-line bg-panel-raised px-3.5 py-2 font-mono text-xs text-ink transition-colors hover:border-brand/40 hover:text-brand disabled:opacity-50"
        >
          {exporting ? "Generating…" : "Download PDF"}
        </button>
      </div>

      <div className="mt-7 rounded-lg border border-line-soft bg-panel-raised p-4">
        <p className="font-mono text-xs uppercase tracking-widest text-faint">Why this score</p>
        <ul className="mt-2 space-y-1.5">
          {result.reasons.map((reason, i) => (
            <li key={i} className="flex gap-2 text-sm text-ink">
              <span className="mt-0.5 font-mono text-xs" style={{ color }}>▸</span>
              <span className="leading-relaxed">{reason}</span>
            </li>
          ))}
        </ul>
      </div>

      <div className="mt-7 grid gap-7 lg:grid-cols-2">
        <div>
          <p className="mb-1 font-mono text-xs uppercase tracking-widest text-faint">Heuristic Checks</p>
          <ChecksList checks={result.checks} />
        </div>
        <div>
          <p className="mb-1 font-mono text-xs uppercase tracking-widest text-faint">Threat Intelligence</p>
          <ThreatIntelList sources={result.threatIntel} />
        </div>
      </div>

      <div className="mt-7 rounded-lg border border-brand/20 bg-brand-dim/20 p-4">
        <p className="mb-2 font-mono text-xs uppercase tracking-widest text-brand">Recommendations</p>
        <RecommendationsList items={result.recommendations} />
      </div>
    </div>
  );
}
