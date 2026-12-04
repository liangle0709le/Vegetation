// 参考文献面板：全部农学参数与灾害指标的出处，课堂可查证
import React from 'react';
import { REFERENCES } from '../../engine/agronomyData';

export function ReferencesPanel({ open, onClose }: { open: boolean; onClose: () => void }) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-[90] flex items-center justify-center bg-black/60 backdrop-blur-sm p-4" onClick={onClose}>
      <div
        className="max-w-2xl w-full max-h-[85vh] overflow-y-auto bg-slate-900 border border-slate-600/60 rounded-2xl shadow-2xl p-5"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between mb-3">
          <div>
            <h2 className="text-lg font-bold text-slate-100">📚 参考文献与数据出处</h2>
            <p className="text-xs text-slate-400 mt-1">
              本模拟器全部农学参数（三基点温度、积温需求、灾害指标、病害气象条件等）均标注来源。
              文中 [n] 角标对应下列文献，欢迎课堂查证与质疑——这正是科学精神的一部分。
            </p>
          </div>
          <button onClick={onClose} className="text-slate-400 hover:text-white text-xl leading-none px-2">×</button>
        </div>
        <ol className="space-y-3">
          {REFERENCES.map((r) => (
            <li key={r.id} className="flex gap-2.5 text-sm bg-slate-800/50 rounded-lg p-2.5 border border-slate-700/40">
              <span className="text-amber-400 font-mono font-bold shrink-0 w-6">[{r.id}]</span>
              <div>
                <div className="text-slate-200 font-medium">{r.title}</div>
                <div className="text-xs text-slate-400 mt-0.5">{r.source}</div>
                <div className="text-xs text-slate-500 mt-1 leading-relaxed">{r.detail}</div>
                {r.url && (
                  <a href={r.url} target="_blank" rel="noreferrer" className="text-xs text-sky-400 hover:text-sky-300 mt-1 inline-block break-all">
                    🔗 {r.url.length > 70 ? r.url.slice(0, 70) + '…' : r.url}
                  </a>
                )}
              </div>
            </li>
          ))}
        </ol>
        <div className="mt-4 text-xs text-slate-500 border-t border-slate-700/50 pt-3 leading-relaxed">
          💡 教学提示：模型在真实文献参数基础上做了面向课堂的简化（如水分平衡以田间持水量百分比表示、
          病害以气象风险指数代理）。简化本身也是科学建模的重要一课——可以和学生讨论：哪些简化会带来误差？
        </div>
      </div>
    </div>
  );
}
