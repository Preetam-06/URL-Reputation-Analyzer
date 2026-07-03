"use client";

import type { HistoryEntry } from "@/lib/types";
import { RISK_COLORS } from "@/lib/constants";
import { formatDate } from "@/lib/utils";

interface HistoryPanelProps {
  history: HistoryEntry[];
  onSelect: (url: string) => void;
  onClear: () => void;
  onRemove: (id: string) => void;
}

export function HistoryPanel({ history, onSelect, onClear, onRemove }: HistoryPanelProps) {
  if (history.length === 0) {
    return (
      <div className="rounded-xl border border-dashed border-line p-6 text-center">
        <p className="font-mono text-xs text-faint">No scans yet — history is stored locally in your browser.</p>
      </div>
    );
  }

  return (
    <div className="rounded-xl border border-line bg-panel">
      <div className="flex items-center justify-between border-b border-line-soft px-4 py-3">
        <p className="font-mono text-xs uppercase tracking-widest text-faint">Recent scans</p>
        <button
          onClick={onClear}
          className="focus-ring rounded font-mono text-xs text-dim hover:text-malicious"
        >
          Clear
        </button>
      </div>
      <ul className="max-h-80 divide-y divide-line-soft overflow-y-auto">
        {history.map((entry) => {
          const color = RISK_COLORS[entry.risk];
          return (
            <li key={entry.id} className="group flex items-center gap-3 px-4 py-2.5">
              <button
                onClick={() => onSelect(entry.url)}
                className="focus-ring flex min-w-0 flex-1 items-center gap-3 text-left"
                title={`Re-analyze ${entry.url}`}
              >
                <span
                  className="h-2 w-2 shrink-0 rounded-full"
                  style={{ backgroundColor: color }}
                  aria-hidden
                />
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-mono text-xs text-ink">{entry.domain}</span>
                  <span className="block font-mono text-[10px] text-faint">{formatDate(entry.analyzedAt)}</span>
                </span>
                <span className="shrink-0 font-mono text-xs font-semibold" style={{ color }}>
                  {entry.score}
                </span>
              </button>
              <button
                onClick={() => onRemove(entry.id)}
                aria-label={`Remove ${entry.domain} from history`}
                className="focus-ring shrink-0 rounded text-faint opacity-0 transition-opacity hover:text-malicious group-hover:opacity-100"
              >
                ✕
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
