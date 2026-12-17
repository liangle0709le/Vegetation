import { cultivarFor } from '../../engine/cultivars';
// 学术背书与模型说明书弹窗：公式说明 + 作物三基点参数表 + 标准参考文献目录 [1]-[36]
import React, { useMemo, useState } from 'react';
import { AGRO_PROFILES, ALL_REFERENCES } from '../../engine/agronomyData';

type AcademicTab = 'formulas' | 'params' | 'references';
type RefCategory = 'all' | 'agronomy' | 'cropgrow' | 'bio';

const FORMULAS = [
  {
    title: '1. 生理发育时间（PVT）与有效积温（GDD）',
    badge: '南农 CropGrow [35][36]',
    formula: 'PVT = ∑ ( RTE(T) × RPE(DL) × RVE(V) )    |    GDD = ∑ max(0, min(T_mean, T_max) − T_b)',
    desc: '其中 RTE(T) 为基于三基点温度（T_b、T_opt、T_max）的非线性正弦相对热效应；RPE(DL) 为按 32°N 昼长计算的相对光周期效应；RVE(V) 为冬性小麦在 0–5℃ 的春化完成度，教学模型按累计 45 天计算 [5]。PVT 归一化至 0~100% 驱动拔节、抽穗与成熟。',
  },
  {
    title: '2. 叶面积指数（LAI）动态扩展与衰老模型',
    badge: '冠层群体 [35][36]',
    formula: 'LAI(t) = LAI_max × f_curve(PVT) × f_N(Fert) × f_W(Ks) × f_H(Health) × f_dry',
    desc: '随发育进度 PVT 先呈 S 型曲线（Logistic）扩展，在抽穗期（PVT≈68%）达到峰值 LAI_max，灌浆后期自然衰老回落；受氮肥水平（高氮郁闭）、水分胁迫、病虫害损伤及水稻晒田控蘖（f_dry）协同调控。',
  },
  {
    title: '3. 产量构成三要素合成方程',
    badge: '物理量纲自洽 [35][36]',
    formula: '预估亩产 (kg/亩) = 有效穗数 (万穗/亩) × 穗粒数 (粒/穗) × 千粒重 (g) ÷ 100',
    desc: '有效穗数受苗期/分蘖期水肥、春化与水稻晒田成穗率主导；穗粒数受花期高温、寒露风不育与小麦赤霉病侵染扣减；千粒重受灌浆期干热风、病害与后期绿叶面积（LAI）持绿度主导。',
  },
  {
    title: '4. 土壤水量平衡与水分胁迫系数（FAO-56）',
    badge: '水分过程 [12][13]',
    formula: 'W_t = W_(t-1) + Rain × Retention + Irrig − PET × K_c − Drain    |    Ks = max(0, 1 − Deficit)',
    desc: '按地形保水率（水田/地膜/旱地高畦）更新田间持水量百分比；旱作物连续 3 天接近饱和（>95% FC）触发根系缺氧渍害；缺水时按 FAO-56 线性响应折减蒸腾与产量。',
  },
  {
    title: '5. 水稻“够苗晒田”与小麦“赤霉病”专项机理',
    badge: '农艺/植保 [7][13][36]',
    formula: '晒田控蘖：Stage2 控水 62–70% FC ⇒ 成穗率 +5%，纹枯/稻瘟风险 −10%  |  赤霉病：扬花期 RH≥80% 连阴雨 ⇒ 穗粒数/千粒重双降',
    desc: '水稻分蘖末期执行晒田可抑制无效分蘖、促进根系下扎；冬小麦抽穗扬花期遭遇高湿连阴雨则打开赤霉病侵染窗口，直接造成瞎穗瘪粒。',
  },
];

export function ReferencesPanel({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [tab, setTab] = useState<AcademicTab>('formulas');
  const [refCat, setRefCat] = useState<RefCategory>('all');
  const [search, setSearch] = useState('');

  const filteredRefs = useMemo(() => {
    const q = search.trim().toLowerCase();
    return ALL_REFERENCES.filter((r) => {
      if (refCat === 'agronomy' && r.id > 14) return false;
      if (refCat === 'bio' && (r.id < 15 || r.id > 34)) return false;
      if (refCat === 'cropgrow' && r.id < 35) return false;
      if (!q) return true;
      return (
        r.title.toLowerCase().includes(q) ||
        r.source.toLowerCase().includes(q) ||
        r.detail.toLowerCase().includes(q) ||
        String(r.id) === q
      );
    });
  }, [refCat, search]);

  if (!open) return null;

  const coreCrops = ['rice', 'wheat', 'rapeseed', 'maize'] as const;
  const extendedCrops = ['tomato', 'strawberry', 'cucumber', 'eggplant', 'cotton', 'soybean', 'pear', 'apple', 'peach'] as const;

  return (
    <div className="fixed inset-0 z-[95] flex items-center justify-center bg-black/65 backdrop-blur-sm p-3 sm:p-4" onClick={onClose}>
      <div
        className="max-w-4xl w-full max-h-[88vh] flex flex-col bg-slate-900 border border-slate-600/70 rounded-2xl shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* 顶栏 */}
        <div className="flex items-start justify-between gap-3 border-b border-slate-700/70 bg-slate-950/60 px-5 py-4">
          <div>
            <h2 className="text-lg font-bold text-slate-100">🎓 学术背书与模型说明书</h2>
            <p className="text-xs text-slate-400 mt-0.5">
              基于南京农业大学 CropGrow 架构与 FAO-56 / 国家气象与植保测报标准构建，内置核心公式、作物三基点参数表与 [{ALL_REFERENCES[0]?.id}]–[{ALL_REFERENCES[ALL_REFERENCES.length - 1]?.id}] 完整文献目录。
            </p>
          </div>
          <button
            onClick={onClose}
            className="rounded-lg bg-slate-800 px-2.5 py-1 text-slate-300 hover:bg-slate-700 hover:text-white text-sm"
            aria-label="关闭学术背书弹窗"
          >
            ✕
          </button>
        </div>

        {/* 3 个核心 Tab */}
        <div className="flex flex-wrap items-center gap-1.5 border-b border-slate-800 bg-slate-900/90 px-5 py-2.5">
          {[
            { id: 'formulas' as const, label: '📐 核心公式说明' },
            { id: 'params' as const, label: '📊 作物三基点参数表' },
            { id: 'references' as const, label: `📚 标准参考文献目录 (${ALL_REFERENCES.length})` },
          ].map((item) => (
            <button
              key={item.id}
              onClick={() => setTab(item.id)}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                tab === item.id
                  ? 'bg-emerald-500/20 text-emerald-200 border border-emerald-400/50'
                  : 'bg-slate-800/70 text-slate-400 hover:text-slate-200 border border-transparent'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        {/* 内容区 */}
        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          {tab === 'formulas' && (
            <div className="space-y-3">
              {FORMULAS.map((f) => (
                <div key={f.title} className="rounded-xl border border-slate-700/60 bg-slate-800/45 p-3.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="text-sm font-bold text-emerald-300">{f.title}</h3>
                    <span className="rounded-full bg-slate-900 border border-slate-700 px-2 py-0.5 text-[10px] text-amber-300">
                      {f.badge}
                    </span>
                  </div>
                  <div className="mt-2 rounded-lg bg-slate-950/80 border border-slate-700/60 px-3 py-2 font-mono text-xs text-sky-300 overflow-x-auto">
                    {f.formula}
                  </div>
                  <p className="mt-2 text-xs leading-relaxed text-slate-300">{f.desc}</p>
                </div>
              ))}
              <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-3 text-xs text-amber-200/90 leading-relaxed">
                💡 <strong>教学建模说明：</strong>本系统在南农 CropGrow 与 FAO-56 真实文献参数基础上做了面向课堂交互的轻量化封装，
                保留可复现、可验证的生理发育时间（PVT）、冠层 LAI 与产量三要素核心机理，便于课堂讨论模型假设与误差来源。
              </div>
            </div>
          )}

          {tab === 'params' && (
            <div className="space-y-4">
              <div>
                <h3 className="mb-2 text-xs font-bold text-emerald-300">四大主栽作物三基点温度与 CropGrow 核心参数表</h3>
                <p className="mb-3 text-xs text-slate-300">每种作物采用一个教学代表品种，点击品种名可查选用依据。表中数值为教学模型参数，尚未按各品种逐项实测校准。</p>
                <div className="overflow-x-auto rounded-xl border border-slate-700/80">
                  <table className="w-full min-w-[44rem] border-collapse text-left text-xs">
                    <thead className="bg-slate-800 text-slate-300">
                      <tr>
                        <th className="px-2.5 py-2">作物</th>
                        <th className="px-2.5 py-2">下限 T_b</th>
                        <th className="px-2.5 py-2">最适 T_opt</th>
                        <th className="px-2.5 py-2">上限 T_max</th>
                        <th className="px-2.5 py-2">霜冻阈值</th>
                        <th className="px-2.5 py-2">全期 GDD</th>
                        <th className="px-2.5 py-2">峰值 LAI</th>
                        <th className="px-2.5 py-2">基准三要素 (穗×粒×千粒重)</th>
                        <th className="px-2.5 py-2">基准亩产</th>
                      </tr>
                    </thead>
                    <tbody>
                      {coreCrops.map((k) => {
                        const p = AGRO_PROFILES[k];
                        const example = cultivarFor(k);
                        const c = p.yieldBaseComponents;
                        return (
                          <tr key={k} className="border-t border-slate-700/70 hover:bg-slate-800/40">
                            <td className="px-2.5 py-2.5 font-semibold text-white">{p.label}{example && <a className="block text-xs text-emerald-300 underline" href={example.url} title={example.basis} target="_blank" rel="noreferrer">{example.name} ↗</a>}</td>
                            <td className="px-2.5 py-2.5 tabular-nums text-sky-300">{p.baseTemp}℃</td>
                            <td className="px-2.5 py-2.5 tabular-nums text-emerald-300">{p.optTemp}℃</td>
                            <td className="px-2.5 py-2.5 tabular-nums text-rose-300">{p.maxTemp}℃</td>
                            <td className="px-2.5 py-2.5 tabular-nums text-cyan-300">{p.frostLimit}℃</td>
                            <td className="px-2.5 py-2.5 tabular-nums text-slate-200">{p.gddTotal} ℃·d</td>
                            <td className="px-2.5 py-2.5 tabular-nums text-teal-300">{p.maxLai.toFixed(1)}</td>
                            <td className="px-2.5 py-2.5 tabular-nums text-slate-300">
                              {c.paniclesPerMu} × {c.grainsPerPanicle} × {c.thousandGrainWeight}g
                            </td>
                            <td className="px-2.5 py-2.5 tabular-nums font-semibold text-amber-300">{p.baseYield} kg</td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>

              <div>
                <h3 className="mb-2 text-xs font-bold text-slate-300">扩展作物（探究实验室 / 植保百科支持）三基点参数</h3>
                <div className="overflow-x-auto rounded-xl border border-slate-700/70">
                  <table className="w-full min-w-[36rem] border-collapse text-left text-xs">
                    <thead className="bg-slate-800/80 text-slate-400">
                      <tr>
                        <th className="px-2.5 py-2">作物</th>
                        <th className="px-2.5 py-2">下限 T_b</th>
                        <th className="px-2.5 py-2">最适 T_opt</th>
                        <th className="px-2.5 py-2">上限 T_max</th>
                        <th className="px-2.5 py-2">霜冻阈值</th>
                        <th className="px-2.5 py-2">全期 GDD</th>
                        <th className="px-2.5 py-2">峰值 LAI</th>
                      </tr>
                    </thead>
                    <tbody>
                      {extendedCrops.map((k) => {
                        const p = AGRO_PROFILES[k];
                        const example = cultivarFor(k);
                        return (
                          <tr key={k} className="border-t border-slate-800">
                            <td className="px-2.5 py-2 font-medium text-slate-200">{p.label}{example && <a className="block text-xs text-emerald-300 underline" href={example.url} title={example.basis} target="_blank" rel="noreferrer">{example.name} ↗</a>}</td>
                            <td className="px-2.5 py-2 tabular-nums text-sky-300">{p.baseTemp}℃</td>
                            <td className="px-2.5 py-2 tabular-nums text-emerald-300">{p.optTemp}℃</td>
                            <td className="px-2.5 py-2 tabular-nums text-rose-300">{p.maxTemp}℃</td>
                            <td className="px-2.5 py-2 tabular-nums text-cyan-300">{p.frostLimit}℃</td>
                            <td className="px-2.5 py-2 tabular-nums text-slate-300">{p.gddTotal} ℃·d</td>
                            <td className="px-2.5 py-2 tabular-nums text-teal-300">{p.maxLai.toFixed(1)}</td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {tab === 'references' && (
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-1">
                  {[
                    { id: 'all' as const, label: `全部 (${ALL_REFERENCES.length})` },
                    { id: 'cropgrow' as const, label: '南农 CropGrow [35-36]' },
                    { id: 'agronomy' as const, label: '农学与气象 [1-14]' },
                    { id: 'bio' as const, label: '植保与昆虫 [15-34]' },
                  ].map((c) => (
                    <button
                      key={c.id}
                      onClick={() => setRefCat(c.id)}
                      className={`rounded-md px-2.5 py-1 text-[11px] font-medium transition ${
                        refCat === c.id
                          ? 'bg-sky-500/25 text-sky-200 border border-sky-400/50'
                          : 'bg-slate-800 text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      {c.label}
                    </button>
                  ))}
                </div>
                <input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="搜索编号、文献名或关键词…"
                  className="w-56 rounded-lg border border-slate-700 bg-slate-950/70 px-2.5 py-1 text-xs text-slate-200 placeholder:text-slate-500 focus:border-sky-400 focus:outline-none"
                />
              </div>

              <ol className="space-y-2.5">
                {filteredRefs.map((r) => (
                  <li key={r.id} className="flex gap-2.5 text-sm bg-slate-800/50 rounded-lg p-2.5 border border-slate-700/40">
                    <span className="text-amber-400 font-mono font-bold shrink-0 w-8">[{r.id}]</span>
                    <div className="min-w-0">
                      <div className="text-slate-200 font-medium">{r.title}</div>
                      <div className="text-xs text-slate-400 mt-0.5">{r.source}</div>
                      <div className="text-xs text-slate-500 mt-1 leading-relaxed">{r.detail}</div>
                      {r.url && (
                        <a href={r.url} target="_blank" rel="noreferrer" className="text-xs text-sky-400 hover:text-sky-300 mt-1 inline-block break-all">
                          🔗 {r.url.length > 72 ? r.url.slice(0, 72) + '…' : r.url}
                        </a>
                      )}
                    </div>
                  </li>
                ))}
              </ol>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
