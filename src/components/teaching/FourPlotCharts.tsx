import React, { useState } from 'react';
import type { DayRecord, TrialResult } from '../../engine/trialEngine';
import type { FourPlotCondition } from './teachingPresets';
import { AgroTermKey, TermTooltip } from './TermTooltip';

type MetricKey = 'lai' | 'pvt' | 'cumGdd' | 'soilWaterPct' | 'health' | 'diseaseRisk' | 'estimatedYieldNow';

interface MetricDef {
  key: MetricKey;
  title: string;
  unit: string;
  termKey?: AgroTermKey;
  yMax?: number;
  decimals: number;
  extract: (r: DayRecord) => number;
}

const METRICS: MetricDef[] = [
  { key: 'lai', title: '叶面积指数 (LAI)', unit: 'm²/m²', termKey: 'lai', decimals: 2, extract: (r) => r.lai },
  { key: 'pvt', title: '生理发育进度 (PVT)', unit: '%', termKey: 'pvt', yMax: 100, decimals: 1, extract: (r) => r.pvt },
  { key: 'estimatedYieldNow', title: '动态预估亩产', unit: 'kg/亩', termKey: 'yield3', decimals: 0, extract: (r) => r.estimatedYieldNow },
  { key: 'soilWaterPct', title: '土壤含水量', unit: '%FC', termKey: 'fc', yMax: 105, decimals: 0, extract: (r) => r.soilWaterPct },
  { key: 'health', title: '植株健康度', unit: '分', termKey: 'health', yMax: 100, decimals: 0, extract: (r) => r.health },
  { key: 'diseaseRisk', title: '病害流行风险', unit: '%', termKey: 'diseaseRisk', yMax: 100, decimals: 0, extract: (r) => r.diseaseRisk },
];

interface FourPlotChartsProps {
  results: TrialResult[];
  conditions: FourPlotCondition[];
  currentDay: number;
  totalDays: number;
  compact?: boolean;
}

function SingleLineChart({
  metric,
  results,
  conditions,
  currentDay,
  totalDays,
  tall,
}: {
  metric: MetricDef;
  results: TrialResult[];
  conditions: FourPlotCondition[];
  currentDay: number;
  totalDays: number;
  tall?: boolean;
}) {
  const W = 320;
  const H = tall ? 165 : 112;
  const padL = 34;
  const padR = 10;
  const padT = 10;
  const padB = 18;
  const plotW = W - padL - padR;
  const plotH = H - padT - padB;

  const computedMax = Math.max(
    1,
    metric.yMax ??
      Math.ceil(
        Math.max(
          ...results.flatMap((res) => res.records.map((r) => metric.extract(r))),
          1
        ) * 1.12
      )
  );

  const xOf = (d: number) => padL + (Math.min(d, totalDays - 1) / Math.max(1, totalDays - 1)) * plotW;
  const yOf = (v: number) => padT + plotH - (Math.min(computedMax, Math.max(0, v)) / computedMax) * plotH;

  const currentValues = results.map((res) => {
    const rec = res.records[Math.min(currentDay, res.records.length - 1)];
    return rec ? metric.extract(rec) : 0;
  });

  return (
    <div className="rounded-xl border border-slate-700/70 bg-slate-900/70 p-2.5">
      <div className="mb-1 flex items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-200">
          {metric.title} <span className="font-normal text-slate-400">({metric.unit})</span>
          {metric.termKey && <TermTooltip term={metric.termKey} />}
        </span>
        <div className="flex flex-wrap items-center gap-1.5 text-[10px] tabular-nums">
          {conditions.map((c, idx) => (
            <span key={c.plotIndex} className="flex items-center gap-1 text-slate-300">
              <span className="inline-block h-1.5 w-1.5 rounded-full" style={{ backgroundColor: c.color }} />
              <span>{currentValues[idx]?.toFixed(metric.decimals)}</span>
            </span>
          ))}
        </div>
      </div>

      <svg viewBox={`0 0 ${W} ${H}`} className="w-full overflow-visible">
        {/* 水平参考线 */}
        {[0, 0.5, 1].map((ratio) => {
          const val = computedMax * ratio;
          const y = yOf(val);
          return (
            <g key={ratio}>
              <line x1={padL} y1={y} x2={W - padR} y2={y} stroke="rgba(148,163,184,0.16)" strokeDasharray="3 3" />
              <text x={padL - 4} y={y + 3} textAnchor="end" fontSize="9" fill="#94a3b8">
                {metric.decimals > 0 && computedMax <= 10 ? val.toFixed(1) : Math.round(val)}
              </text>
            </g>
          );
        })}

        {/* 当前节气/天数指示竖线 */}
        <line
          x1={xOf(currentDay)}
          y1={padT}
          x2={xOf(currentDay)}
          y2={padT + plotH}
          stroke="rgba(251,191,36,0.65)"
          strokeWidth="1.2"
          strokeDasharray="2 2"
        />

        {/* 四条田块曲线（仅绘制到 currentDay，实现随节气推进实时绘制） */}
        {results.map((res, idx) => {
          const color = conditions[idx]?.color ?? '#94a3b8';
          const endIdx = Math.min(currentDay, res.records.length - 1);
          const step = Math.max(1, Math.floor(totalDays / 90));
          const pts: string[] = [];
          for (let d = 0; d <= endIdx; d += step) {
            pts.push(`${xOf(d).toFixed(1)},${yOf(metric.extract(res.records[d])).toFixed(1)}`);
          }
          if (endIdx >= 0 && (endIdx % step !== 0 || pts.length === 0)) {
            pts.push(`${xOf(endIdx).toFixed(1)},${yOf(metric.extract(res.records[endIdx])).toFixed(1)}`);
          }
          const lastVal = endIdx >= 0 ? metric.extract(res.records[endIdx]) : 0;
          return (
            <g key={idx}>
              {pts.length > 1 && (
                <polyline
                  fill="none"
                  stroke={color}
                  strokeWidth={tall ? 2.1 : 1.7}
                  strokeLinejoin="round"
                  strokeLinecap="round"
                  points={pts.join(' ')}
                />
              )}
              {endIdx >= 0 && (
                <circle cx={xOf(endIdx)} cy={yOf(lastVal)} r={tall ? 3.2 : 2.6} fill={color} stroke="#0f172a" strokeWidth="1" />
              )}
            </g>
          );
        })}

        {/* X轴起止天数标签 */}
        <text x={padL} y={H - 4} fontSize="8.5" fill="#64748b">播种日</text>
        <text x={W - padR} y={H - 4} textAnchor="end" fontSize="8.5" fill="#64748b">第 {totalDays} 天</text>
      </svg>
    </div>
  );
}

export const FourPlotCharts: React.FC<FourPlotChartsProps> = ({ results, conditions, currentDay, totalDays, compact = false }) => {
  const [focusKey, setFocusKey] = useState<'grid' | MetricKey>('grid');

  const focusedMetric = focusKey === 'grid' ? null : METRICS.find((m) => m.key === focusKey) ?? null;

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1.5">
          {conditions.map((c) => (
            <span
              key={c.plotIndex}
              className="inline-flex items-center gap-1 rounded-md border border-slate-700/70 bg-slate-800/70 px-2 py-0.5 text-[10px] text-slate-200"
            >
              <span className="h-2 w-2 rounded-full" style={{ backgroundColor: c.color }} />
              {c.plotIndex + 1}号·{c.shortName}
            </span>
          ))}
        </div>
        <div className="flex flex-wrap items-center gap-1">
          <button
            onClick={() => setFocusKey('grid')}
            className={`rounded-md px-2 py-0.5 text-[10px] font-medium transition ${
              focusKey === 'grid' ? 'bg-emerald-500/25 text-emerald-200 border border-emerald-400/50' : 'bg-slate-800 text-slate-400 hover:text-slate-200'
            }`}
          >
            6图同屏
          </button>
          {METRICS.map((m) => (
            <button
              key={m.key}
              onClick={() => setFocusKey(m.key)}
              className={`rounded-md px-2 py-0.5 text-[10px] font-medium transition ${
                focusKey === m.key ? 'bg-sky-500/25 text-sky-200 border border-sky-400/50' : 'bg-slate-800 text-slate-400 hover:text-slate-200'
              }`}
            >
              {m.title.split(' ')[0]}
            </button>
          ))}
        </div>
      </div>

      {focusedMetric ? (
        <SingleLineChart
          metric={focusedMetric}
          results={results}
          conditions={conditions}
          currentDay={currentDay}
          totalDays={totalDays}
          tall
        />
      ) : (
        <div className={compact ? 'grid grid-cols-1 gap-2' : 'grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3'}>
          {METRICS.map((m) => (
            <SingleLineChart
              key={m.key}
              metric={m}
              results={results}
              conditions={conditions}
              currentDay={currentDay}
              totalDays={totalDays}
            />
          ))}
        </div>
      )}
    </div>
  );
};
