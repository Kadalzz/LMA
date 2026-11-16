import { cn } from "@/lib/utils";
import { Icon } from "./Icon";

const TONES = {
  success: "bg-success",
  primary: "bg-primary",
  accent: "bg-accent",
  purple: "bg-purple",
  danger: "bg-danger",
} as const;

export function ProgressBar({
  value,
  tone = "success",
  className,
}: {
  value: number;
  tone?: keyof typeof TONES;
  className?: string;
}) {
  const pct = Math.max(0, Math.min(100, value));
  return (
    <div
      className={cn("h-2 overflow-hidden rounded bg-line", className)}
      role="progressbar"
      aria-valuenow={Math.round(pct)}
      aria-valuemin={0}
      aria-valuemax={100}
    >
      <div
        className={cn("h-full rounded", TONES[tone])}
        style={{ width: `${pct}%` }}
      />
    </div>
  );
}

export function Donut({
  value,
  size = 112,
  color = "var(--color-primary)",
  stroke = Math.round(size * 0.107),
  label,
}: {
  value: number;
  size?: number;
  color?: string;
  stroke?: number;
  label?: React.ReactNode;
}) {
  const pct = Math.max(0, Math.min(100, Math.round(value)));
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  return (
    <div className="relative shrink-0" style={{ width: size, height: size }}>
      {size === 112 ? (
        <Icon src="/figma/icons/donut-track.svg" size={size} className="absolute inset-0" />
      ) : (
        <svg width={size} height={size} className="absolute inset-0">
          <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="var(--color-line)" strokeWidth={stroke} />
        </svg>
      )}
      <svg width={size} height={size} className="absolute inset-0 -rotate-90">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke={color}
          strokeWidth={stroke}
          strokeDasharray={c}
          strokeDashoffset={c - (pct / 100) * c}
        />
      </svg>
      <span
        className="absolute inset-0 grid place-items-center font-bold text-ink"
        style={{ fontSize: Math.round(size * 0.22) }}
      >
        {label ?? `${pct}%`}
      </span>
    </div>
  );
}
