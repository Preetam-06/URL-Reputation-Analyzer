import type { CheckResult, ThreatIntelSource } from "@/lib/types";
import { cx } from "@/lib/utils";

const STATUS_STYLES: Record<CheckResult["status"], { icon: string; color: string }> = {
  pass: { icon: "✓", color: "text-safe" },
  warn: { icon: "!", color: "text-medium" },
  fail: { icon: "✕", color: "text-malicious" },
  unknown: { icon: "?", color: "text-faint" }
};

function StatusIcon({ status }: { status: CheckResult["status"] }) {
  const s = STATUS_STYLES[status];
  return (
    <span
      className={cx(
        "flex h-5 w-5 shrink-0 items-center justify-center rounded-full border font-mono text-[11px] font-bold",
        s.color
      )}
      style={{ borderColor: "currentColor" }}
      aria-hidden
    >
      {s.icon}
    </span>
  );
}

export function ChecksList({ checks }: { checks: CheckResult[] }) {
  return (
    <ul className="divide-y divide-line-soft">
      {checks.map((check) => (
        <li key={check.id} className="flex items-start gap-3 py-3">
          <StatusIcon status={check.status} />
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-0.5">
              <span className="text-sm font-medium text-ink">{check.label}</span>
              {check.value && (
                <span className="font-mono text-xs text-dim break-all">{check.value}</span>
              )}
            </div>
            <p className="mt-0.5 text-xs leading-relaxed text-dim">{check.description}</p>
          </div>
        </li>
      ))}
    </ul>
  );
}

export function ThreatIntelList({ sources }: { sources: ThreatIntelSource[] }) {
  return (
    <ul className="divide-y divide-line-soft">
      {sources.map((source) => (
        <li key={source.provider} className="flex items-start gap-3 py-3">
          <StatusIcon status={source.configured ? source.status : "unknown"} />
          <div className="min-w-0 flex-1">
            <span className="text-sm font-medium text-ink">{source.provider}</span>
            <p className="mt-0.5 text-xs leading-relaxed text-dim">{source.detail}</p>
          </div>
        </li>
      ))}
    </ul>
  );
}
