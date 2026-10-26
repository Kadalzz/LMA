"use client";

import { useState } from "react";
import { cn } from "@/lib/utils";

export const SERIES = { blue: "#1565e0", orange: "#eb6834", aqua: "#1baf7a" } as const;

const GRID = "#e3e8f1";
const AXIS_TEXT = "#5b6478";

function niceMax(v: number) {
  if (v <= 0) return 4;
  const pow = 10 ** Math.floor(Math.log10(v));
  const n = v / pow;
  const step = n <= 1 ? 1 : n <= 2 ? 2 : n <= 5 ? 5 : 10;
  return step * pow;
}

function Tooltip({ x, y, title, rows }: { x: number; y: number; title: string; rows: { label: string; value: string; color?: string }[] }) {
  return (
    <div
      className="pointer-events-none absolute z-10 min-w-36 -translate-x-1/2 -translate-y-full rounded-lg border border-line bg-white px-3 py-2 text-xs shadow-lg"
      style={{ left: `${x}%`, top: y }}
    >
      <p className="mb-1 font-semibold text-ink">{title}</p>
      {rows.map((r) => (
        <p key={r.label} className="flex items-center gap-2 text-muted">
          {r.color && <span className="size-2.5 rounded-full" style={{ background: r.color }} />}
          <span className="flex-1">{r.label}</span>
          <b className="text-ink">{r.value}</b>
        </p>
      ))}
    </div>
  );
}

export function LineChart({
  labels,
  series,
  height = 220,
}: {
  labels: string[];
  series: { name: string; color: string; values: number[] }[];
  height?: number;
}) {
  const [hover, setHover] = useState<number | null>(null);
  const W = 600;
  const H = height;
  const pad = { l: 34, r: 40, t: 12, b: 26 };
  const max = niceMax(Math.max(1, ...series.flatMap((s) => s.values)));
  const x = (i: number) => pad.l + (labels.length <= 1 ? 0 : (i / (labels.length - 1)) * (W - pad.l - pad.r));
  const y = (v: number) => pad.t + (1 - v / max) * (H - pad.t - pad.b);
  const ticks = [0, 0.25, 0.5, 0.75, 1].map((t) => Math.round(max * t));

  return (
    <div className="flex flex-col gap-2">
      <div className="flex flex-wrap gap-4 text-xs text-muted">
        {series.map((s) => (
          <span key={s.name} className="flex items-center gap-1.5">
            <span className="h-0.5 w-4 rounded" style={{ background: s.color }} />
            {s.name}
          </span>
        ))}
      </div>
      <div className="relative">
        <svg viewBox={`0 0 ${W} ${H}`} className="w-full" role="img" aria-label={`Line chart: ${series.map((s) => s.name).join(", ")}`} onMouseLeave={() => setHover(null)}>
          {ticks.map((t) => (
            <g key={t}>
              <line x1={pad.l} x2={W - pad.r} y1={y(t)} y2={y(t)} stroke={GRID} strokeWidth={1} />
              <text x={pad.l - 6} y={y(t) + 4} textAnchor="end" fontSize={10} fill={AXIS_TEXT}>
                {t}
              </text>
            </g>
          ))}
          {labels.map((l, i) => (
            <text key={l} x={x(i)} y={H - 8} textAnchor="middle" fontSize={10} fill={AXIS_TEXT}>
              {l}
            </text>
          ))}
          {hover !== null && <line x1={x(hover)} x2={x(hover)} y1={pad.t} y2={H - pad.b} stroke="#94a3b8" strokeDasharray="3 3" />}
          {series.map((s) => (
            <g key={s.name}>
              <polyline fill="none" stroke={s.color} strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" points={s.values.map((v, i) => `${x(i)},${y(v)}`).join(" ")} />
              {s.values.length > 0 && (
                <text x={x(s.values.length - 1) + 6} y={y(s.values.at(-1)!) + 4} fontSize={10} fontWeight={600} fill="#0f1e3d">
                  {s.values.at(-1)}
                </text>
              )}
              {hover !== null && <circle cx={x(hover)} cy={y(s.values[hover] ?? 0)} r={4.5} fill={s.color} stroke="#fff" strokeWidth={2} />}
            </g>
          ))}
          {labels.map((l, i) => (
            <rect
              key={`hit-${l}`}
              x={x(i) - (W - pad.l - pad.r) / Math.max(1, labels.length - 1) / 2}
              y={0}
              width={(W - pad.l - pad.r) / Math.max(1, labels.length - 1)}
              height={H}
              fill="transparent"
              onMouseEnter={() => setHover(i)}
            />
          ))}
        </svg>
        {hover !== null && (
          <Tooltip
            x={(x(hover) / W) * 100}
            y={20}
            title={labels[hover]!}
            rows={series.map((s) => ({ label: s.name, value: String(s.values[hover] ?? 0), color: s.color }))}
          />
        )}
      </div>
    </div>
  );
}

export function BarChart({
  labels,
  values,
  color = SERIES.blue,
  height = 200,
  unit = "",
}: {
  labels: string[];
  values: number[];
  color?: string;
  height?: number;
  unit?: string;
}) {
  const [hover, setHover] = useState<number | null>(null);
  const W = 600;
  const H = height;
  const pad = { l: 34, r: 8, t: 18, b: 34 };
  const max = niceMax(Math.max(1, ...values));
  const slot = (W - pad.l - pad.r) / Math.max(1, values.length);
  const bw = Math.min(42, slot * 0.6);
  const y = (v: number) => pad.t + (1 - v / max) * (H - pad.t - pad.b);
  const peak = values.indexOf(Math.max(...values));

  return (
    <div className="relative">
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full" role="img" aria-label="Bar chart" onMouseLeave={() => setHover(null)}>
        {[0, 0.5, 1].map((t) => (
          <g key={t}>
            <line x1={pad.l} x2={W - pad.r} y1={y(max * t)} y2={y(max * t)} stroke={GRID} />
            <text x={pad.l - 6} y={y(max * t) + 4} textAnchor="end" fontSize={10} fill={AXIS_TEXT}>
              {Math.round(max * t)}
            </text>
          </g>
        ))}
        {values.map((v, i) => {
          const cx = pad.l + slot * i + slot / 2;
          const h = Math.max(0, H - pad.b - y(v));
          const r = Math.min(4, h / 2);
          return (
            <g key={labels[i]} onMouseEnter={() => setHover(i)}>
              <rect x={cx - slot / 2} y={pad.t} width={slot} height={H - pad.t - pad.b} fill="transparent" />
              <path
                d={`M${cx - bw / 2},${H - pad.b} V${y(v) + r} Q${cx - bw / 2},${y(v)} ${cx - bw / 2 + r},${y(v)} H${cx + bw / 2 - r} Q${cx + bw / 2},${y(v)} ${cx + bw / 2},${y(v) + r} V${H - pad.b} Z`}
                fill={color}
                opacity={hover === null || hover === i ? 1 : 0.55}
              />
              {(i === peak || hover === i) && v > 0 && (
                <text x={cx} y={y(v) - 5} textAnchor="middle" fontSize={10} fontWeight={600} fill="#0f1e3d">
                  {v}
                </text>
              )}
              <text x={cx} y={H - 14} textAnchor="middle" fontSize={10} fill={AXIS_TEXT}>
                {labels[i]!.length > 12 ? `${labels[i]!.slice(0, 11)}…` : labels[i]}
              </text>
            </g>
          );
        })}
      </svg>
      {hover !== null && (
        <Tooltip
          x={((pad.l + slot * hover + slot / 2) / W) * 100}
          y={Math.max(30, (y(values[hover]!) / H) * 100)}
          title={labels[hover]!}
          rows={[{ label: "Total", value: `${values[hover]}${unit}` }]}
        />
      )}
    </div>
  );
}

export function HBarList({ items, color = SERIES.blue }: { items: { label: string; value: number }[]; color?: string }) {
  const max = Math.max(1, ...items.map((i) => i.value));
  if (items.length === 0) return <p className="text-[13px] text-muted">No data for this period.</p>;
  return (
    <ul className="flex flex-col gap-2.5">
      {items.map((i) => (
        <li key={i.label} className="group grid grid-cols-[110px_1fr_40px] items-center gap-3 text-[13px]" title={`${i.label}: ${i.value}`}>
          <span className="truncate text-ink">{i.label}</span>
          <span className="h-4 rounded bg-canvas">
            <span className="block h-full rounded transition-opacity group-hover:opacity-80" style={{ width: `${(i.value / max) * 100}%`, background: color }} />
          </span>
          <span className="text-right font-semibold text-ink">{i.value}</span>
        </li>
      ))}
    </ul>
  );
}

export function DonutChart({ items, center, caption }: { items: { label: string; value: number; color: string }[]; center: string; caption: string }) {
  const [hover, setHover] = useState<number | null>(null);
  const total = items.reduce((s, i) => s + i.value, 0);
  const size = 160;
  const stroke = 24;
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const gap = total > 0 && items.filter((i) => i.value > 0).length > 1 ? 2 : 0;
  let offset = 0;

  return (
    <div className="flex flex-wrap items-center gap-6">
      <div className="relative shrink-0" style={{ width: size, height: size }}>
        <svg width={size} height={size} className="-rotate-90" role="img" aria-label={caption} onMouseLeave={() => setHover(null)}>
          <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={GRID} strokeWidth={stroke} />
          {total > 0 &&
            items.map((it, i) => {
              const len = (it.value / total) * c;
              const seg = (
                <circle
                  key={it.label}
                  cx={size / 2}
                  cy={size / 2}
                  r={r}
                  fill="none"
                  stroke={it.color}
                  strokeWidth={hover === i ? stroke + 4 : stroke}
                  strokeDasharray={`${Math.max(0, len - gap)} ${c}`}
                  strokeDashoffset={-offset}
                  onMouseEnter={() => setHover(i)}
                />
              );
              offset += len;
              return seg;
            })}
        </svg>
        <div className="absolute inset-0 grid place-items-center text-center">
          <div>
            <p className="text-2xl font-bold text-ink">{hover !== null && total ? `${Math.round((items[hover]!.value / total) * 100)}%` : center}</p>
            <p className="text-[11px] text-muted">{hover !== null ? items[hover]!.label : caption}</p>
          </div>
        </div>
      </div>
      <ul className="flex flex-col gap-2.5">
        {items.map((it, i) => (
          <li key={it.label} className={cn("flex items-center gap-2 text-[13px]", hover === i && "font-semibold")} onMouseEnter={() => setHover(i)} onMouseLeave={() => setHover(null)}>
            <span className="size-3 rounded-full" style={{ background: it.color }} />
            <span className="w-24 text-ink">{it.label}</span>
            <b className="text-ink">{total ? Math.round((it.value / total) * 100) : 0}%</b>
            <span className="text-xs text-muted">({it.value})</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
