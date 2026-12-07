import { useEffect, useRef } from 'react';
import { CROP_METADATA, TERRAIN_METADATA } from '../engine/phenologyEngine';
import { SimulationState } from '../types/simulation';

interface PlotComparisonProps {
  open: boolean;
  plots: SimulationState['plots'];
  onClose: () => void;
}

export function PlotComparison({ open, plots, onClose }: PlotComparisonProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (open && dialog && !dialog.open) dialog.showModal();
    if (!open && dialog?.open) dialog.close();
  }, [open]);

  return (
    <dialog
      ref={dialogRef}
      onClose={onClose}
      aria-labelledby="plot-comparison-title"
      className="m-auto max-h-[85dvh] w-[min(46rem,calc(100%-1.5rem))] max-w-none overflow-y-auto rounded-2xl border border-slate-600 bg-slate-900 p-4 text-slate-200 backdrop:bg-slate-950/75 sm:p-6"
    >
      <div className="mb-3 flex items-center justify-between gap-3">
        <h2 id="plot-comparison-title" className="text-lg font-semibold text-white">四田对照</h2>
        <form method="dialog">
          <button className="rounded-lg bg-slate-800 px-3 py-1.5 text-sm hover:bg-slate-700">关闭</button>
        </form>
      </div>
      <p className="mb-3 text-xs leading-relaxed text-slate-300">
        四块田共享气象。做对照时，把两块田设为相同作物和阶段，再只改一项管理条件。
      </p>
      <div className="overflow-x-auto rounded-xl border border-slate-700">
        <table className="w-full min-w-[52rem] border-collapse text-left text-xs">
          <thead className="bg-slate-800 text-slate-300">
            <tr>
              {['地块 / 作物', '板块 / 灌溉', '施肥', '土壤湿度', 'PVT / 积温', '叶面积 LAI', '健康 / 病险', '产量三要素 (穗×粒×千粒重)', '预估亩产 (kg)'].map((label) => (
                <th key={label} scope="col" className="px-2.5 py-2.5 font-medium">{label}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {plots.map((plot) => (
              <tr key={plot.plotId} className="border-t border-slate-700">
                <th scope="row" className="px-2.5 py-3 text-white">
                  {plot.plotId + 1} 号田
                  <span className="block font-normal text-slate-400">{(CROP_METADATA[plot.cropType] ?? CROP_METADATA.wheat).label.split(' (')[0]} · 阶段 {plot.growthStage}</span>
                </th>
                <td className="px-2.5 py-3">
                  {(TERRAIN_METADATA[plot.terrainType] ?? TERRAIN_METADATA.dryland).label.split(' (')[0]}
                  <span className="block text-slate-400">{plot.irrigated ? '灌溉中' : '已关闸'}</span>
                </td>
                <td className="px-2.5 py-3 tabular-nums">{plot.fertilizer}%</td>
                <td className="px-2.5 py-3 tabular-nums">{plot.soilMoisture}%</td>
                <td className="px-2.5 py-3 tabular-nums">
                  <span className="text-emerald-300 font-medium">{plot.pvt.toFixed(1)}%</span>
                  <span className="block text-[10px] text-slate-400">{plot.accumulatedTemp.toFixed(0)} ℃·d</span>
                </td>
                <td className="px-2.5 py-3 tabular-nums text-sky-300 font-medium">{plot.lai.toFixed(2)}</td>
                <td className="px-2.5 py-3 tabular-nums">
                  <span>{plot.healthScore}</span>
                  <span className="block text-[10px] text-amber-300">病险 {plot.pestRisk}%</span>
                </td>
                <td className="px-2.5 py-3 tabular-nums text-[11px] text-slate-300">
                  {plot.yieldComponents.paniclesPerMu} × {plot.yieldComponents.grainsPerPanicle} × {plot.yieldComponents.thousandGrainWeight}g
                </td>
                <td className="px-2.5 py-3 tabular-nums font-semibold text-amber-300">{plot.estimatedYield}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="mt-3 text-xs text-slate-400">数据来自教学模拟，节气天气为预设值。</p>
    </dialog>
  );
}
