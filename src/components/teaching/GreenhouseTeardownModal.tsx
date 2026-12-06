import React, { useState } from 'react';
import { ExternalLink, Layers, X } from 'lucide-react';

export type GreenhouseTeardownType = 'solar' | 'glass';

interface GreenhouseTeardownModalProps {
  open: boolean;
  initialType?: GreenhouseTeardownType;
  onClose: () => void;
}

export const GreenhouseTeardownModal: React.FC<GreenhouseTeardownModalProps> = ({
  open,
  initialType = 'solar',
  onClose,
}) => {
  const [type, setType] = useState<GreenhouseTeardownType>(initialType);

  if (!open) return null;

  const base = import.meta.env.BASE_URL || '/';
  const src =
    type === 'solar'
      ? `${base}teardowns/solar-greenhouse-teardown.html`
      : `${base}teardowns/glass-greenhouse-teardown.html`;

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
            <h2 className="text-sm font-bold text-white">🏗️ 现代设施温室 3D 结构拆解交互教具</h2>
            <div className="flex items-center gap-1 rounded-xl border border-slate-700 bg-slate-950 p-0.5">
              <button
                type="button"
                onClick={() => setType('solar')}
                className={`rounded-lg px-3 py-1 text-xs font-semibold transition ${
                  type === 'solar'
                    ? 'bg-amber-400 text-slate-950 shadow'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                🌞 日光温室拆解
              </button>
              <button
                type="button"
                onClick={() => setType('glass')}
                className={`rounded-lg px-3 py-1 text-xs font-semibold transition ${
                  type === 'glass'
                    ? 'bg-sky-400 text-slate-950 shadow'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                🏛️ 玻璃连栋温室拆解
              </button>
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
              新标签页全屏打开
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
          src={src}
          title={type === 'solar' ? '日光温室 3D 结构拆解' : '玻璃连栋温室 3D 结构拆解'}
          className="h-full w-full flex-1 border-0 bg-slate-950"
        />
      </div>
    </div>
  );
};
