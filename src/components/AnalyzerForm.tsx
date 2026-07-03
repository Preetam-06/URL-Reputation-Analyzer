"use client";

import { FormEvent, useState } from "react";
import { LoadingSpinner } from "./LoadingSpinner";
import { cx } from "@/lib/utils";

interface AnalyzerFormProps {
  onAnalyze: (url: string) => void;
  loading: boolean;
}

export function AnalyzerForm({ onAnalyze, loading }: AnalyzerFormProps) {
  const [value, setValue] = useState("");

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!value.trim() || loading) return;
    onAnalyze(value.trim());
  }

  return (
    <form onSubmit={handleSubmit} className="w-full">
      <div
        className={cx(
          "flex flex-col gap-3 rounded-xl border bg-panel p-2 shadow-glow transition-colors sm:flex-row sm:items-center",
          "border-line focus-within:border-brand/50"
        )}
      >
        <div className="flex flex-1 items-center gap-2 px-3 py-2 font-mono text-sm">
          <span className="select-none text-brand">$</span>
          <span className="select-none text-dim">scan</span>
          <input
            type="text"
            inputMode="url"
            autoComplete="off"
            autoCapitalize="off"
            spellCheck={false}
            value={value}
            onChange={(e) => setValue(e.target.value)}
            placeholder="example.com or https://example.com/path"
            aria-label="URL to analyze"
            className="flex-1 min-w-0 bg-transparent text-ink placeholder:text-faint focus:outline-none"
          />
        </div>
        <button
          type="submit"
          disabled={loading || !value.trim()}
          className={cx(
            "focus-ring flex h-11 shrink-0 items-center justify-center gap-2 rounded-lg px-6 font-mono text-sm font-semibold transition-all",
            loading || !value.trim()
              ? "cursor-not-allowed bg-panel-raised text-faint"
              : "bg-brand text-void hover:brightness-110 active:scale-[0.98]"
          )}
        >
          {loading ? <LoadingSpinner label="Scanning" /> : <span>Analyze →</span>}
        </button>
      </div>
    </form>
  );
}
