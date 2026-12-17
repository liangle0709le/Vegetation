import React, { useState } from 'react';
import { HelpCircle } from 'lucide-react';

export type AgroTermKey =
  | 'lai'
  | 'pvt'
  | 'gdd'
  | 'fc'
  | 'vernalization'
  | 'sundry'
  | 'scab'
  | 'yield3'
  | 'health'
  | 'diseaseRisk';

export interface AgroTermDef {
  title: string;
  plain: string;
  academic: string;
  ref?: string;
}

export const AGRO_GLOSSARY: Record<AgroTermKey, AgroTermDef> = {
  lai: {
    title: '叶面积指数 (LAI)',
    plain: '1 平方米土地上，作物绿叶展开铺满的总面积（单位 m²/m²）。',
    academic: 'LAI 太低说明苗弱叶少、光能截获不足；LAI 过高（如氮肥过量）则冠层郁闭不透风，极易诱发病害与倒伏。',
    ref: '[35][36]',
  },
  pvt: {
    title: '生理发育进度 (PVT)',
    plain: '作物走完一生的“生物钟进度条”（0% 播种 → 100% 成熟）。',
    academic: '南农 CropGrow 核心概念：综合每日非线性热效应 RTE、昼长光周期效应 RPE 与春化完成度 RVE，比单纯数天数更精准预测抽穗成熟。',
    ref: '[35][36]',
  },
  gdd: {
    title: '累计有效积温 (GDD)',
    plain: '作物每天攒下的“有效热量总分”（单位 ℃·d）。',
    academic: '公式 ∑max(0, min(T_mean, T_max) − T_b)。只有气温高于生物学下限温度 T_b 才计入生长热量。',
    ref: '[1][9]',
  },
  fc: {
    title: '土壤含水量 (%FC)',
    plain: '土壤当前含水量占“田间最大持水量”的百分比。',
    academic: '旱粮适宜 60–75%FC，超过 88–95%FC 易根系缺氧渍害；水稻分蘖期需高湿蓄水，够苗后需晒田控至 62–70%FC。',
    ref: '[12][13]',
  },
  vernalization: {
    title: '春化作用',
    plain: '冬小麦必须先经历一段 0–5℃ 低温“冻一冻”，春天才能拔节抽穗。',
    academic: '冬性小麦春化条件为 0–5℃、40–50 天，本课以 45 天为准（RVE→1.0）；若暖冬或春播未完成春化，将终生停留在营养苗期不结穗。',
    ref: '[5][35]',
  },
  sundry: {
    title: '水稻“够苗晒田”',
    plain: '水稻分蘖够数后，主动排干田水晒几天，让土面微裂。',
    academic: '可抑制无效分蘖、促进根系深扎、降低冠层湿度减少纹枯病与稻瘟病，显著提高成穗率与抗倒伏能力。',
    ref: '[13][36]',
  },
  scab: {
    title: '小麦赤霉病',
    plain: '小麦抽穗开花期碰上连阴雨最容易得的“烂穗病”。',
    academic: '典型气象型病害，抽穗扬花期相对湿度 ≥80% 日数是主控因子，直接导致瞎穗、穗粒数与千粒重双降。',
    ref: '[7]',
  },
  yield3: {
    title: '产量构成三要素',
    plain: '一亩地打多少粮 = 有多少穗 × 每穗几粒 × 每千粒有多重 ÷ 100。',
    academic: '物理量纲严格自洽：有效穗数(万穗/亩) × 穗粒数(粒/穗) × 千粒重(g) ÷ 100 = 亩产(kg/亩)，可用于诊断减产主因。',
    ref: '[35][36]',
  },
  health: {
    title: '植株健康度 (0–100)',
    plain: '反映作物当前综合长势的体检分数，同时直接驱动 3D 植株叶色、株高与倒伏。',
    academic: '由基准分扣除实时水分/温度胁迫与不可逆灾害损伤（渍害、冻害、病害、干热风）合成。',
    ref: '[12][35]',
  },
  diseaseRisk: {
    title: '病害流行风险 (%)',
    plain: '当前温湿条件与群体郁闭度下，病害暴发蔓延的可能性。',
    academic: '遵循“病害三角”原理（寄主 × 病原 × 环境），受连续降雨高湿、氮肥过量郁闭及敏感生育期共同驱动。',
    ref: '[7][25]',
  },
};

interface TermTooltipProps {
  term: AgroTermKey;
  label?: string;
  className?: string;
}

export const TermTooltip: React.FC<TermTooltipProps> = ({ term, label, className = '' }) => {
  const [open, setOpen] = useState(false);
  const def = AGRO_GLOSSARY[term];

  return (
    <span
      className={`relative inline-flex items-center gap-0.5 ${className}`}
      onMouseEnter={() => setOpen(true)}
      onMouseLeave={() => setOpen(false)}
    >
      {label && <span>{label}</span>}
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          setOpen((v) => !v);
        }}
        aria-label={`查看术语说明：${def.title}`}
        className="inline-flex items-center justify-center text-sky-400/80 hover:text-amber-300 transition"
      >
        <HelpCircle className="h-3 w-3" />
      </button>
      {open && (
        <span
          role="tooltip"
          onClick={(e) => e.stopPropagation()}
          className="absolute bottom-full left-1/2 z-[98] mb-1.5 w-60 -translate-x-1/2 rounded-xl border border-sky-400/50 bg-slate-950/96 p-2.5 text-left text-[11px] leading-relaxed text-slate-200 shadow-2xl backdrop-blur-md pointer-events-auto"
        >
          <span className="flex items-center justify-between gap-1 font-bold text-amber-300">
            <span>{def.title}</span>
            {def.ref && <span className="font-mono text-[10px] text-sky-300">{def.ref}</span>}
          </span>
          <span className="mt-1 block text-emerald-200">💡 {def.plain}</span>
          <span className="mt-1 block text-[10px] text-slate-400">{def.academic}</span>
        </span>
      )}
    </span>
  );
};
