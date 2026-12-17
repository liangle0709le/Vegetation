import React, { useEffect, useState } from 'react';
import { ExternalLink, Layers, X } from 'lucide-react';

export type GreenhouseTeardownType =
  | 'plastic-arch'
  | 'solar'
  | 'glass'
  | 'multispan-film'
  | 'pc-sheet'
  | 'sawtooth'
  | 'photovoltaic'
  | 'geodesic-dome';

const TEARDOWN_ITEMS: Array<{
  id: GreenhouseTeardownType;
  label: string;
  file: string;
  accent: string;
}> = [
  { id: 'plastic-arch', label: '⛺ 塑料大棚', file: 'plastic-arch-greenhouse-teardown.html', accent: 'bg-emerald-400 text-slate-950' },
  { id: 'solar', label: '🌞 日光温室', file: 'solar-greenhouse-teardown.html', accent: 'bg-amber-400 text-slate-950' },
  { id: 'glass', label: '🏛️ 玻璃连栋', file: 'glass-greenhouse-teardown.html', accent: 'bg-sky-400 text-slate-950' },
  { id: 'multispan-film', label: '〰️ 连栋薄膜', file: 'multispan-film-greenhouse-teardown.html', accent: 'bg-teal-400 text-slate-950' },
  { id: 'pc-sheet', label: '🪟 PC阳光板', file: 'pc-sheet-greenhouse-teardown.html', accent: 'bg-cyan-400 text-slate-950' },
  { id: 'sawtooth', label: '🪚 锯齿形', file: 'sawtooth-greenhouse-teardown.html', accent: 'bg-lime-400 text-slate-950' },
  { id: 'photovoltaic', label: '⚡ 光伏温室', file: 'photovoltaic-greenhouse-teardown.html', accent: 'bg-indigo-400 text-slate-950' },
  { id: 'geodesic-dome', label: '🌐 穹顶温室', file: 'geodesic-dome-greenhouse-teardown.html', accent: 'bg-violet-400 text-slate-950' },
];

interface GreenhouseTeardownModalProps {
  open: boolean;
  initialType?: GreenhouseTeardownType;
  onClose: () => void;
}

export const GreenhouseTeardownModal: React.FC<GreenhouseTeardownModalProps> = ({
  open,
  initialType = 'plastic-arch',
  onClose,
}) => {
  const [type, setType] = useState<GreenhouseTeardownType>(initialType);

  useEffect(() => {
    if (open) setType(initialType);
  }, [open, initialType]);

  if (!open) return null;

  const active = TEARDOWN_ITEMS.find((i) => i.id === type) ?? TEARDOWN_ITEMS[0];
  const base = import.meta.env.BASE_URL || '/';
  const lesson = `${base}facilities.html#${type}`;
  const src = `${base}teardowns/${active.file}`;

  return (
    <div
      className="fixed inset-0 z-[98] flex items-center justify-center bg-slate-950/80 backdrop-blur-md p-2 sm:p-4"
      onClick={onClose}
    >
      <div
        className="flex h-[92vh] w-full max-w-[96vw] flex-col overflow-hidden rounded-2xl border border-sky-400/45 bg-slate-950 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 bg-slate-900/95 px-4 py-2.5">
          <div className="flex flex-wrap items-center gap-2">
            <Layers className="h-4 w-4 text-sky-400 shrink-0" />
            <h2 className="text-sm font-bold text-white">农业设施</h2>
            <div className="flex flex-wrap items-center gap-1 rounded-xl border border-slate-700 bg-slate-950 p-0.5">
              {TEARDOWN_ITEMS.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setType(item.id)}
                  className={`rounded-lg px-2.5 py-1 text-[11px] font-semibold transition ${
                    type === item.id ? `${item.accent} shadow` : 'text-slate-300 hover:text-white'
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>
          </div>

          <div className="flex items-center gap-2">
            <a
              href={src}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-800 px-2.5 py-1 text-xs text-slate-200 hover:bg-slate-700"
            >
              <ExternalLink className="h-3.5 w-3.5" />
              原版演示
            </a>
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg bg-slate-800 p-1.5 text-slate-300 hover:bg-rose-500/30 hover:text-white"
              aria-label="关闭温室结构拆解"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        <iframe
          key={src}
          src={lesson + "-embed"}
          title={`${active.label} 3D 结构拆解`}
          className="h-full w-full flex-1 border-0 bg-slate-950"
        />
      </div>
    </div>
  );
};
