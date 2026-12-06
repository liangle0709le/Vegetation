// ============================================================================
// 病斑点击 → 病害知识卡：把田里的可见症状与 122 种文献溯源病害数据库链接。
// 根据作物+环境解析最可能病害，展示病原、发病条件、症状、传播与文献溯源。
// ============================================================================
import { DISEASES } from '../engine/bio/diseases';
import type { DiseaseSpec } from '../engine/bio/diseases';

// 症状层面最常见的病害映射（key 均为 diseases.ts 中已验证存在的条目）
const PREFERRED: Record<string, string> = {
  rice: 'rice-blast',
  wheat: 'wheat-stripe-rust',
  maize: 'maize-nlb',
};

const TYPE_LABEL: Record<string, string> = {
  fungus: '真菌性病害', bacterium: '细菌性病害', virus: '病毒性病害',
  oomycete: '卵菌病害', nematode: '线虫病害', phytoplasma: '植原体病害',
};

export function resolveDisease(cropType: string, month: number): DiseaseSpec | null {
  const hosted = DISEASES.filter((d) => d.hosts.includes(cropType));
  if (!hosted.length) return null;
  // 优先 iconic 病害，但要求月份落在发病季节内（months 形如 '4-10'）
  const inSeason = (d: DiseaseSpec) => d.months.split(',').some((seg) => {
    const [a, b] = seg.split('-').map(Number);
    return a <= b ? (month >= a && month <= b) : (month >= a || month <= b);
  });
  const seasonal = hosted.filter(inSeason);
  const pool = seasonal.length ? seasonal : hosted;
  const prefKey = PREFERRED[cropType];
  if (prefKey) {
    const hit = pool.find((d) => d.key === prefKey);
    if (hit) return hit;
  }
  return pool[0];
}

export function DiseaseCard({ cropType, month, onClose }: { cropType: string; month: number; onClose: () => void }) {
  const d = resolveDisease(cropType, month);
  if (!d) return null;
  return (
    <section aria-label="病害观察" className="species-observation" onKeyDown={(e) => {
      if (e.key === 'Escape') { e.stopPropagation(); onClose(); }
    }}>
      <header>
        <div className="min-w-0 flex-1">
          <strong>{d.name}</strong>
          <i className="block text-xs text-slate-300">{d.latin} · {TYPE_LABEL[d.type] ?? d.type}</i>
        </div>
        <button type="button" aria-label="关闭病害观察" onClick={onClose} autoFocus>关闭</button>
      </header>
      <div>
        <div className="mt-2 text-xs text-slate-200 leading-relaxed">
          <span className="text-amber-300/90">典型症状：</span>{d.symptoms}
        </div>
        <div className="mt-2 grid grid-cols-2 gap-1.5 text-[10px] text-slate-400">
          <div className="rounded bg-slate-800/70 px-1.5 py-1">发病适温 {d.temp[0]}-{d.temp[2]}℃（最适{d.temp[1]}℃）</div>
          <div className="rounded bg-slate-800/70 px-1.5 py-1">湿度要求 RH≥{d.rhMin}%{d.wetHours ? ` · 叶面水膜${d.wetHours}h` : ''}</div>
          <div className="rounded bg-slate-800/70 px-1.5 py-1">发病月份 {d.months}月 · 感病阶段 期{d.susceptibleStages[0]}-{d.susceptibleStages[1]}</div>
          <div className="rounded bg-slate-800/70 px-1.5 py-1">流行年减产幅度 可达{d.yieldLossPct}%</div>
        </div>
        <div className="mt-2 text-xs text-slate-300 leading-relaxed">
          <span className="text-emerald-300/90">传播与流行：</span>{d.spread}
        </div>
        {d.note && <div className="mt-1.5 text-[11px] text-slate-400 leading-relaxed">💡 {d.note}</div>}
        <div className="mt-1.5 text-[10px] text-sky-400/90">{d.citeKeys.map((k) => `[${k}]`).join('')} 文献溯源见「📖 生物百科」· 湿度大/连雨天会加重此病害——去探究实验室做对照实验验证</div>
      </div>
    </section>
  );
}
