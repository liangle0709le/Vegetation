import React from 'react';
import { Download, RotateCcw, Trophy, X } from 'lucide-react';
import type { TrialResult } from '../../engine/trialEngine';
import type { TeachingCropPreset } from './teachingPresets';
import { TermTooltip } from './TermTooltip';

interface TeachingSummaryModalProps {
  open: boolean;
  preset: TeachingCropPreset;
  results: TrialResult[];
  onClose: () => void;
  onReplay: () => void;
}

export const TeachingSummaryModal: React.FC<TeachingSummaryModalProps> = ({
  open,
  preset,
  results,
  onClose,
  onReplay,
}) => {
  if (!open || results.length < 4) return null;

  const baseYield = Math.max(1, results[0].estimatedYield);
  const bestYield = Math.max(...results.map((r) => r.estimatedYield));

  const exportCsv = () => {
    const header = [
      '地块编号',
      '农田条件',
      '抽穗天数',
      '最终PVT(%)',
      '累计GDD(℃·d)',
      '峰值LAI',
      `有效穗数(${preset.panicleUnit})`,
      `穗粒数(${preset.grainUnit})`,
      '千粒重(g)',
      '最终预估亩产(kg/亩)',
      '相对示范田增减(%)',
      '核心农学结论',
    ];
    const rows = results.map((res, idx) => {
      const cond = preset.conditions[idx];
      const deltaPct = idx === 0 ? '0.0%' : `${(((res.estimatedYield - baseYield) / baseYield) * 100).toFixed(1)}%`;
      return [
        `${idx + 1}号田`,
        cond.name,
        res.daysToHeading ?? '未抽穗',
        res.finalPvt.toFixed(1),
        res.totalGdd,
        res.maxLai.toFixed(2),
        res.yieldComponents.paniclesPerMu,
        res.yieldComponents.grainsPerPanicle,
        res.yieldComponents.thousandGrainWeight,
        res.estimatedYield,
        deltaPct,
        `"${res.verdict.replace(/"/g, '""')}"`,
      ].join(',');
    });
    const csv = '\uFEFF' + [header.join(','), ...rows].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `四田对照总结_${preset.label}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="fixed inset-0 z-[95] flex items-center justify-center bg-slate-950/75 backdrop-blur-sm p-3 sm:p-5" onClick={onClose}>
      <div
        className="w-full max-w-5xl max-h-[88vh] overflow-y-auto rounded-2xl border border-emerald-500/40 bg-slate-900/95 p-4 sm:p-6 text-slate-100 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3 border-b border-slate-700/70 pb-3">
          <div>
            <div className="flex items-center gap-2">
              <Trophy className="h-5 w-5 text-amber-400" />
              <h2 className="text-lg font-bold text-white">
                📊 四田对照实验总结表 · {preset.label}全周期
              </h2>
            </div>
            <p className="mt-1 text-xs text-slate-400">
              {preset.subtitle} · 产量核算公式：亩产(kg/亩) = 有效穗数({preset.panicleUnit}) × 穗粒数({preset.grainUnit}) × 千粒重(g) ÷ 100
            </p>
          </div>
          <button
            onClick={onClose}
            className="rounded-lg bg-slate-800 p-1.5 text-slate-400 hover:bg-slate-700 hover:text-white"
            aria-label="关闭总结表"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-4 overflow-x-auto rounded-xl border border-slate-700/80">
          <table className="w-full min-w-[50rem] border-collapse text-left text-xs">
            <thead className="bg-slate-800/90 text-slate-300">
              <tr>
                <th className="px-3 py-2.5 font-semibold">农田条件</th>
                <th className="px-2.5 py-2.5 font-semibold">抽穗天数</th>
                <th className="px-2.5 py-2.5 font-semibold">
                  <TermTooltip term="pvt" label="PVT / GDD" />
                </th>
                <th className="px-2.5 py-2.5 font-semibold">
                  <TermTooltip term="lai" label="峰值 LAI" />
                </th>
                <th className="px-2.5 py-2.5 font-semibold">
                  <TermTooltip term="yield3" label={`穗数 (${preset.panicleUnit})`} />
                </th>
                <th className="px-2.5 py-2.5 font-semibold">粒数 ({preset.grainUnit})</th>
                <th className="px-2.5 py-2.5 font-semibold">千粒重 (g)</th>
                <th className="px-3 py-2.5 font-semibold">最终亩产</th>
                <th className="px-3 py-2.5 font-semibold">核心限制因子与结论</th>
              </tr>
            </thead>
            <tbody>
              {results.map((res, idx) => {
                const cond = preset.conditions[idx];
                const diffPct = ((res.estimatedYield - baseYield) / baseYield) * 100;
                const isBest = res.estimatedYield === bestYield;
                return (
                  <tr
                    key={cond.plotIndex}
                    className={`border-t border-slate-700/70 ${isBest ? 'bg-emerald-500/10' : 'hover:bg-slate-800/40'}`}
                  >
                    <td className="px-3 py-3">
                      <div className="flex items-center gap-1.5 font-semibold text-white">
                        <span className="h-2.5 w-2.5 rounded-full shrink-0" style={{ backgroundColor: cond.color }} />
                        <span>{cond.name}</span>
                      </div>
                      <span className="mt-0.5 inline-block rounded bg-slate-800 px-1.5 py-0.5 text-[10px] text-slate-400">
                        {cond.badge}
                      </span>
                    </td>
                    <td className="px-2.5 py-3 tabular-nums text-slate-200">
                      {res.daysToHeading !== null ? `第 ${res.daysToHeading} 天` : '未抽穗'}
                    </td>
                    <td className="px-2.5 py-3 tabular-nums">
                      <div className="text-emerald-300 font-medium">{res.finalPvt.toFixed(1)}%</div>
                      <div className="text-[10px] text-slate-400">{res.totalGdd} ℃·d</div>
                    </td>
                    <td className="px-2.5 py-3 tabular-nums font-medium text-sky-300">
                      {res.maxLai.toFixed(2)}
                    </td>
                    <td className="px-2.5 py-3 tabular-nums text-slate-100">
                      {res.yieldComponents.paniclesPerMu}
                    </td>
                    <td className="px-2.5 py-3 tabular-nums text-slate-100">
                      {res.yieldComponents.grainsPerPanicle}
                    </td>
                    <td className="px-2.5 py-3 tabular-nums text-slate-100">
                      {res.yieldComponents.thousandGrainWeight}
                    </td>
                    <td className="px-3 py-3 tabular-nums">
                      <div className="text-sm font-bold text-amber-300">{res.estimatedYield} kg</div>
                      <div
                        className={`text-[10px] font-medium ${
                          idx === 0 ? 'text-slate-400' : diffPct >= 0 ? 'text-emerald-400' : 'text-rose-400'
                        }`}
                      >
                        {idx === 0 ? '基准对照' : `${diffPct >= 0 ? '+' : ''}${diffPct.toFixed(1)}%`}
                      </div>
                    </td>
                    <td className="px-3 py-3 text-[11px] leading-relaxed text-slate-300 max-w-[16rem]">
                      {res.verdict}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
          <p className="text-[11px] text-slate-400">
            💡 教学讨论建议：引导学生对比“产量构成三要素”中哪一项（穗数、粒数还是千粒重）对各田块减产贡献最大。
          </p>
          <div className="flex items-center gap-2">
            <button
              onClick={exportCsv}
              className="inline-flex items-center gap-1.5 rounded-lg border border-sky-400/40 bg-sky-500/20 px-3 py-1.5 text-xs font-medium text-sky-200 hover:bg-sky-500/30"
            >
              <Download className="h-3.5 w-3.5" />
              导出总结表 CSV
            </button>
            <button
              onClick={() => {
                onClose();
                onReplay();
              }}
              className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-400/40 bg-emerald-500/20 px-3 py-1.5 text-xs font-medium text-emerald-200 hover:bg-emerald-500/30"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              重新全周期推演
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
