// 轻量 SVG 图表（零依赖）：多序列折线图 + 分组柱状图，暗色主题
import React from 'react';

export interface Series {
  label: string;
  color: string;
  values: (number | null)[];
}

const PALETTE = ['#4ade80', '#38bdf8', '#fbbf24', '#f472b6', '#a78bfa', '#fb923c', '#2dd4bf', '#e879f9'];
export const seriesColor = (i: number) => PALETTE[i % PALETTE.length];

interface LineChartProps {
  series: Series[];
  title: string;
  unit?: string;
  height?: number;
  xLabel?: string;
  markers?: { x: number; label: string }[];
}

export function LineChart({ series, title, unit, height = 150, xLabel, markers }: LineChartProps) {
  const W = 560;
  const H = height;
  const padL = 40;
  const padR = 8;
  const padT = 8;
  const padB = 20;
  const allVals = series.flatMap((s) => s.values.filter((v): v is number => v !== null));
  const maxV = Math.max(1, ...allVals) * 1.08;
  const maxLen = Math.max(1, ...series.map((s) => s.values.length)) - 1;
  const x = (i: number) => padL + (i / Math.max(1, maxLen)) * (W - padL - padR);
  const y = (v: number) => padT + (1 - v / maxV) * (H - padT - padB);
  const ticks = 4;

  return (
    <div className="bg-slate-900/70 rounded-lg p-2 border border-slate-700/50">
      <div className="text-[11px] text-slate-300 font-medium mb-1 flex justify-between">
        <span>{title}</span>
        {unit && <span className="text-slate-500">{unit}</span>}
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full">
        {Array.from({ length: ticks + 1 }, (_, i) => {
          const v = (maxV / 1.08 / ticks) * i * 1.08;
          return (
            <g key={i}>
              <line x1={padL} x2={W - padR} y1={y(v)} y2={y(v)} stroke="#334155" strokeWidth={0.5} />
              <text x={padL - 4} y={y(v) + 3} fill="#64748b" fontSize={9} textAnchor="end">
                {Math.round(v)}
              </text>
            </g>
          );
        })}
        {markers?.map((m, i) => (
          <g key={i}>
            <line x1={x(m.x)} x2={x(m.x)} y1={padT} y2={H - padB} stroke="#f59e0b" strokeWidth={0.8} strokeDasharray="3 2" />
            <text x={x(m.x) + 2} y={padT + 8} fill="#f59e0b" fontSize={8}>
              {m.label}
            </text>
          </g>
        ))}
        {series.map((s, si) => {
          const pts = s.values.map((v, i) => (v === null ? null : `${x(i)},${y(v)}`));
          // 连续段拆分（null 断开）
          const segs: string[] = [];
          let cur: string[] = [];
          pts.forEach((p) => {
            if (p) cur.push(p);
            else if (cur.length) { segs.push(cur.join(' ')); cur = []; }
          });
          if (cur.length) segs.push(cur.join(' '));
          return segs.map((seg, gi) => (
            <polyline key={`${si}-${gi}`} points={seg} fill="none" stroke={s.color} strokeWidth={1.6} />
          ));
        })}
        {xLabel && (
          <text x={W / 2} y={H - 4} fill="#64748b" fontSize={9} textAnchor="middle">
            {xLabel}
          </text>
        )}
      </svg>
      <div className="flex flex-wrap gap-x-3 gap-y-0.5 mt-1">
        {series.map((s, i) => (
          <span key={i} className="text-[9px] text-slate-400 flex items-center gap-1">
            <span className="inline-block w-2 h-2 rounded-sm" style={{ background: s.color }} />
            {s.label}
          </span>
        ))}
      </div>
    </div>
  );
}

interface BarChartProps {
  items: { label: string; value: number; color: string }[];
  title: string;
  unit?: string;
}

export function BarChart({ items, title, unit }: BarChartProps) {
  const max = Math.max(1, ...items.map((i) => i.value));
  return (
    <div className="bg-slate-900/70 rounded-lg p-2 border border-slate-700/50">
      <div className="text-[11px] text-slate-300 font-medium mb-2 flex justify-between">
        <span>{title}</span>
        {unit && <span className="text-slate-500">{unit}</span>}
      </div>
      <div className="space-y-1.5">
        {items.map((it, i) => (
          <div key={i} className="flex items-center gap-2">
            <span className="text-[9px] text-slate-400 w-32 truncate shrink-0">{it.label}</span>
            <div className="flex-1 h-3.5 bg-slate-800 rounded overflow-hidden">
              <div
                className="h-full rounded transition-all duration-500"
                style={{ width: `${(it.value / max) * 100}%`, background: it.color }}
              />
            </div>
            <span className="text-[10px] text-slate-200 w-12 text-right font-mono">{it.value}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
