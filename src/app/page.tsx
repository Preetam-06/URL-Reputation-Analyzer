"use client";

import { useCallback, useState } from "react";
import { AnalyzerForm } from "@/components/AnalyzerForm";
import { ResultCard } from "@/components/ResultCard";
import { ErrorBanner } from "@/components/ErrorBanner";
import { ThemeToggle } from "@/components/ThemeToggle";
import { HistoryPanel } from "@/components/HistoryPanel";
import { useHistory } from "@/hooks/useHistory";
import type { AnalyzeResponseBody, ApiErrorBody } from "@/lib/types";

export default function Home() {
  const [result, setResult] = useState<AnalyzeResponseBody | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<{ message: string; details?: string } | null>(null);
  const { history, addEntry, clearHistory, removeEntry } = useHistory();

  const runAnalysis = useCallback(
    async (url: string) => {
      setLoading(true);
      setError(null);
      try {
        const res = await fetch("/api/analyze", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ url })
        });

        const data = await res.json();

        if (!res.ok) {
          const err = data as ApiErrorBody;
          setError({ message: err.error ?? "Analysis failed.", details: err.details });
          setResult(null);
          return;
        }

        const body = data as AnalyzeResponseBody;
        setResult(body);
        addEntry(body);
      } catch (err) {
        setError({
          message: "Could not reach the analysis service.",
          details: err instanceof Error ? err.message : undefined
        });
        setResult(null);
      } finally {
        setLoading(false);
      }
    },
    [addEntry]
  );

  return (
    <main className="mx-auto flex min-h-screen w-full max-w-5xl flex-col px-4 py-8 sm:px-6 sm:py-12">
      <header className="mb-10 flex items-start justify-between gap-4">
        <div>
          <div className="mb-2 flex items-center gap-2 font-mono text-xs uppercase tracking-widest text-brand">
            <span className="h-1.5 w-1.5 rounded-full bg-brand animate-pulse" />
            Reputation Scanner
          </div>
          <h1 className="text-2xl font-semibold tracking-tight text-ink sm:text-3xl">
            URL Reputation Analysis
          </h1>
          <p className="mt-2 max-w-xl text-sm leading-relaxed text-dim">
            Paste any link to check it for phishing and malware risk indicators — HTTPS, domain age,
            SSL validity, IP-based hosting, and live threat-intel lookups. No account, no data stored server-side.
          </p>
        </div>
        <ThemeToggle />
      </header>

      <section aria-label="URL analyzer">
        <AnalyzerForm onAnalyze={runAnalysis} loading={loading} />
      </section>

      <section className="mt-6" aria-live="polite">
        {error && (
          <ErrorBanner message={error.message} details={error.details} onDismiss={() => setError(null)} />
        )}
      </section>

      <section className="mt-6 grid gap-6 lg:grid-cols-[1fr_280px]">
        <div>
          {result ? (
            <ResultCard result={result} />
          ) : (
            !error && (
              <div className="rounded-xl border border-dashed border-line p-10 text-center">
                <p className="font-mono text-sm text-faint">
                  Enter a URL above and press Analyze to run a scan.
                </p>
              </div>
            )
          )}
        </div>
        <aside>
          <HistoryPanel
            history={history}
            onSelect={runAnalysis}
            onClear={clearHistory}
            onRemove={removeEntry}
          />
        </aside>
      </section>

      <footer className="mt-12 border-t border-line-soft pt-6 text-center font-mono text-xs text-faint">
        Heuristic analysis only — not a guarantee of safety. Always exercise independent judgment.
      </footer>
    </main>
  );
}
