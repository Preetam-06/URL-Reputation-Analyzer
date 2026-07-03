import { RISK_COLORS } from "@/lib/constants";
import type { RiskLevel } from "@/lib/types";
import { cx } from "@/lib/utils";

interface ScoreGaugeProps {
  score: number;
  risk: RiskLevel;
}

const SIZE = 176;
const STROKE = 10;
const RADIUS = (SIZE - STROKE) / 2;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

export function ScoreGauge({ score, risk }: ScoreGaugeProps) {
  const color = RISK_COLORS[risk];
  const offset = CIRCUMFERENCE - (score / 100) * CIRCUMFERENCE;

  return (
    <div className="relative flex h-44 w-44 shrink-0 items-center justify-center">
      <svg width={SIZE} height={SIZE} className="-rotate-90" role="img" aria-label={`Risk score ${score} of 100`}>
        <circle
          cx={SIZE / 2}
          cy={SIZE / 2}
          r={RADIUS}
          fill="none"
          stroke="var(--c-line)"
          strokeWidth={STROKE}
        />
        <circle
          cx={SIZE / 2}
          cy={SIZE / 2}
          r={RADIUS}
          fill="none"
          stroke={color}
          strokeWidth={STROKE}
          strokeLinecap="round"
          strokeDasharray={CIRCUMFERENCE}
          strokeDashoffset={offset}
          style={{ transition: "stroke-dashoffset 0.8s cubic-bezier(0.22,1,0.36,1), stroke 0.4s" }}
        />
      </svg>

      {/* Sweeping radar line for a live-scan feel */}
      <div
        className="absolute inset-3 rounded-full opacity-20"
        style={{
          background: `conic-gradient(from 0deg, ${color}, transparent 30%)`,
          animation: "sweep 4s linear infinite"
        }}
        aria-hidden
      />

      <div className="relative flex flex-col items-center">
        <span className="font-mono text-4xl font-bold tabular-nums text-ink">{score}</span>
        <span className="font-mono text-[11px] uppercase tracking-widest text-faint">/ 100</span>
        <span
          className={cx("mt-2 rounded-full border px-2.5 py-0.5 font-mono text-[11px] font-semibold uppercase tracking-wide")}
          style={{ color, borderColor: `${color}55`, backgroundColor: `${color}14` }}
        >
          {risk}
        </span>
      </div>
    </div>
  );
}
