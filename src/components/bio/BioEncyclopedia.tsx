// ============================================================================
// 农田生物百科 —— 232 种昆虫/螨 + 122 种病害的可视化图鉴
// 每条记录可溯源到文献编号；生命循环/发生条件/温湿度窗口全部结构化呈现。
// ============================================================================
import { useId, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { INSECT_PESTS, InsectSpec } from '../../engine/bio/insectsPests';
import { INSECT_ECO } from '../../engine/bio/insectsEco';
import { DISEASES, DiseaseSpec } from '../../engine/bio/diseases';
import { REFERENCES } from '../../engine/agronomyData';
import { BIO_REFERENCES } from '../../engine/bio/bioRefs';

const ALL_REFS = [...REFERENCES, ...BIO_REFERENCES];
const ALL_INSECTS = [...INSECT_PESTS, ...INSECT_ECO];

const TYPE_LABEL: Record<string, string> = { pest: '害虫', beneficial: '天敌/益虫', neutral: '生态' };
const TYPE_COLOR: Record<string, string> = { pest: '#e8654a', beneficial: '#4ac85a', neutral: '#c8a84a' };
const META_LABEL: Record<string, string> = { complete: '完全变态 卵→幼虫→蛹→成虫', incomplete: '不完全变态 卵→若虫→成虫' };

// 虫型图标（emoji 近似，保持轻量）
const ARCH_ICON: Record<string, string> = {
  planthopper: '🦗', locust: '🦗', caterpillar: '🐛', moth: '🦋', beetle: '🪲', longhorn: '🪲', stagbeetle: '🪲',
  aphid: '🐛', leafhopper: '🦗', stinkbug: '🪲', whitefly: '🦋', scale: '🐚', cicada: '🦗', thrips: '🐛', mite: '🕷',
  weevil: '🪲', chafer: '🪲', grub: '🐛', wireworm: '🐛', molecricket: '🦗', cricket: '🦗', katydid: '🦗', fly: '🪰',
  sawfly: '🐛', psyllid: '🦗', butterfly: '🦋', dragonfly: '🪰', bee: '🐝', wasp: '🐝', ant: '🐜', lacewing: '🦋',
  ladybug: '🐞', mantis: '🦗', firefly: '✨', earwig: '🪲', spider: '🕷', other: '🐛',
};

function tempBar(min: number, opt: number, max: number) {
  // 0-45℃ 标尺上的三角响应
  const x = (t: number) => `${(t / 45) * 100}%`;
  return (
    <svg width="100%" height="26" viewBox="0 0 200 26" preserveAspectRatio="none" style={{ display: 'block' }}>
      <rect x="0" y="8" width="200" height="10" rx="5" fill="#22303a" />
      <polygon
        points={`${(min / 45) * 200},18 ${(opt / 45) * 200},8 ${(max / 45) * 200},18`}
        fill="#4ac85a" opacity="0.85"
      />
      {[0, 10, 20, 30, 40].map((t) => (
        <text key={t} x={(t / 45) * 200} y="25" fontSize="7" fill="#7a8a96" textAnchor="middle">{t}</text>
      ))}
    </svg>
  );
}

function monthStrip(peak: string) {
  const active = new Set<number>();
  peak.split(',').forEach((part) => {
    const [a, b] = part.split('-').map(Number);
    if (!a || !b) return;
    for (let m = a; a <= b ? m <= b : m <= b + 12; m++) active.add(((m - 1) % 12) + 1);
  });
  return (
    <span style={{ display: 'flex', gap: 2 }}>
      {Array.from({ length: 12 }, (_, i) => i + 1).map((m) => (
        <span key={m} title={`${m}月`} style={{ flex: 1, height: 8, borderRadius: 2, background: active.has(m) ? '#e8a83a' : '#22303a' }} />
      ))}
    </span>
  );
}

function lifeCycle(meta: 'complete' | 'incomplete', dd: number, baseT: number) {
  const stages = meta === 'complete'
    ? [['卵', 0.12], ['幼虫', 0.58], ['蛹', 0.22], ['成虫', 0.08]]
    : [['卵', 0.22], ['若虫', 0.58], ['成虫', 0.2]];
  return (
    <div style={{ display: 'flex', gap: 3, marginTop: 6 }}>
      {(stages as [string, number][]).map(([n, share]) => (
        <div key={n} style={{ flex: share * 100, background: 'linear-gradient(180deg,#2a4a5e,#1a3242)', borderRadius: 4, padding: '3px 2px', textAlign: 'center', fontSize: 10, color: '#9fc8e8', border: '1px solid #2a4a5e' }}>
          {n}<br /><span style={{ fontSize: 9, color: '#68889e' }}>{Math.round(dd * share)}日度</span>
        </div>
      ))}
    </div>
  );
}

function RefIds({ ids }: { ids: number[] }) {
  return (
    <span>
      {ids.map((id) => {
        const r = ALL_REFS.find((x) => x.id === id);
        return (
          <sup key={id} title={r ? `${r.title} — ${r.source}` : ''} style={{ color: '#58a8e8', marginLeft: 3, cursor: 'help', fontSize: 10 }}>[{id}]</sup>
        );
      })}
    </span>
  );
}

function InsectCard({ sp, selected, detailId, onClick }: { sp: InsectSpec; selected: boolean; detailId: string; onClick: () => void }) {
  return (
    <button type="button" className="bio-card" aria-pressed={selected} aria-controls={detailId} onClick={onClick}>
      <span style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
        <span aria-hidden="true" style={{ fontSize: 18 }}>{ARCH_ICON[sp.archetype] ?? '🐛'}</span>
        <span style={{ flex: 1, minWidth: 0 }}>
          <span style={{ display: 'block', fontSize: 13, color: '#e8f0f5', fontWeight: 600, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{sp.name}</span>
          <span style={{ display: 'block', fontSize: 10, color: '#68889e', fontStyle: 'italic', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{sp.latin}</span>
        </span>
        <span style={{ fontSize: 10, color: TYPE_COLOR[sp.type], border: `1px solid ${TYPE_COLOR[sp.type]}`, borderRadius: 8, padding: '1px 6px', flexShrink: 0 }}>{TYPE_LABEL[sp.type]}</span>
      </span>
      <span style={{ display: 'block', fontSize: 10, color: '#8aa2b5', marginTop: 5 }}>{sp.metamorphosis === 'arachnid' ? '蛛形纲' : sp.order+' · '+sp.family+' · '+sp.sizeMm+'mm'}</span>
      <span style={{ display: 'block', marginTop: 5 }}>{sp.metamorphosis !== 'arachnid' && monthStrip(sp.peakMonths)}</span>
    </button>
  );
}

function InsectDetail({ sp }: { sp: InsectSpec }) {
  if (sp.metamorphosis === 'arachnid') return (
    <article className="bio-detail-content">
      <h3>{sp.name}</h3><p>{sp.latin}</p>
      <p>蜘蛛和螨属于蛛形纲。这里不使用昆虫的完全变态或不完全变态分类。</p>
      <a href="https://genent.cals.ncsu.edu/bug-bytes/arthropods/" target="_blank" rel="noreferrer">北卡罗来纳州立大学 · Arachnida</a>
    </article>
  );
  return (
    <article className="bio-detail-content">
        <div className="bio-species-heading">
          <span aria-hidden="true" style={{ fontSize: 34 }}>{ARCH_ICON[sp.archetype] ?? '🐛'}</span>
          <div>
            <h3 style={{ fontSize: 20, color: '#eef6fa', fontWeight: 700, margin: 0 }}>{sp.name}</h3>
            <div style={{ fontSize: 12, color: '#7a98ac', fontStyle: 'italic' }}>{sp.latin}</div>
          </div>
        </div>
        <div style={{ display: 'flex', gap: 8, marginTop: 12, flexWrap: 'wrap' }}>
          <span style={{ fontSize: 11, color: '#9fc8e8', background: '#1a3242', borderRadius: 4, padding: '2px 8px' }}>{sp.order} · {sp.family}</span>
          <span style={{ fontSize: 11, color: TYPE_COLOR[sp.type], background: '#1a2a1a', borderRadius: 4, padding: '2px 8px' }}>{TYPE_LABEL[sp.type]}</span>
          <span style={{ fontSize: 11, color: '#c8b88a', background: '#2a2415', borderRadius: 4, padding: '2px 8px' }}>体长 {sp.sizeMm} mm</span>
        </div>
        <h4 style={{ color: '#8ab8d8', fontSize: 12, margin: '14px 0 4px' }}>生活史（{META_LABEL[sp.metamorphosis]}）</h4>
        {lifeCycle(sp.metamorphosis, sp.degreeDays, sp.baseTemp)}
        <div style={{ fontSize: 11, color: '#8aa2b5', marginTop: 4 }}>发育起点温度 {sp.baseTemp}℃ · 完成一代需有效积温 {sp.degreeDays} 日度<RefIds ids={sp.citeKeys} /></div>
        <h4 style={{ color: '#8ab8d8', fontSize: 12, margin: '14px 0 4px' }}>发生高峰月份</h4>
        {monthStrip(sp.peakMonths)}
        <h4 style={{ color: '#8ab8d8', fontSize: 12, margin: '14px 0 4px' }}>发生条件与生态学（文献综合）</h4>
        <p style={{ fontSize: 12, color: '#c8d8e4', lineHeight: 1.7, margin: 0 }}>{sp.detail}</p>
        <h4 style={{ color: '#8ab8d8', fontSize: 12, margin: '14px 0 4px' }}>寄主/栖境</h4>
        <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap' }}>
          {sp.hosts.map((h) => <span key={h} style={{ fontSize: 11, color: '#a8d8a8', background: '#16281e', borderRadius: 4, padding: '2px 8px' }}>{h}</span>)}
        </div>
        <h4 style={{ color: '#8ab8d8', fontSize: 12, margin: '14px 0 4px' }}>参考文献</h4>
        {sp.citeKeys.map((id) => {
          const r = ALL_REFS.find((x) => x.id === id);
          return r ? (
            <div key={id} style={{ fontSize: 11, color: '#8aa2b5', marginBottom: 6 }}>
              <span style={{ color: '#58a8e8' }}>[{id}]</span> {r.title} — <span style={{ color: '#68889e' }}>{r.source}</span>
              {r.url && <a href={r.url} target="_blank" rel="noreferrer" style={{ color: '#4a88c8', marginLeft: 6, fontSize: 10 }}>链接↗</a>}
            </div>
          ) : null;
        })}
    </article>
  );
}

function DiseaseCard({ d, selected, detailId, onClick }: { d: DiseaseSpec; selected: boolean; detailId: string; onClick: () => void }) {
  const tc = { fungus: '#c8884a', bacterium: '#e85858', virus: '#a858e8', oomycete: '#58a8e8', nematode: '#8a8a5a', phytoplasma: '#e858a8' }[d.type];
  const tl = { fungus: '真菌', bacterium: '细菌', virus: '病毒', oomycete: '卵菌', nematode: '线虫', phytoplasma: '植原体' }[d.type];
  return (
    <button type="button" className="bio-card" aria-pressed={selected} aria-controls={detailId} onClick={onClick}>
      <span style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
        <span aria-hidden="true" style={{ fontSize: 15 }}>🍂</span>
        <span style={{ flex: 1, minWidth: 0 }}>
          <span style={{ display: 'block', fontSize: 13, color: '#e8f0f5', fontWeight: 600, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{d.name}</span>
          <span style={{ display: 'block', fontSize: 10, color: '#68889e', fontStyle: 'italic', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{d.latin}</span>
        </span>
        <span style={{ fontSize: 10, color: tc, border: `1px solid ${tc}`, borderRadius: 8, padding: '1px 6px', flexShrink: 0 }}>{tl}</span>
      </span>
      <span style={{ display: 'block', marginTop: 6 }}>{tempBar(d.temp[0], d.temp[1], d.temp[2])}</span>
      <span style={{ display: 'block', fontSize: 10, color: '#8aa2b5', marginTop: 2 }}>RH≥{d.rhMin}%{d.wetHours > 0 ? ` · 需水膜${d.wetHours}h` : ''} · 高发 {d.months}月</span>
    </button>
  );
}

function DiseaseDetail({ d }: { d: DiseaseSpec }) {
  return (
    <article className="bio-detail-content">
        <div className="bio-species-heading">
          <span aria-hidden="true" style={{ fontSize: 30 }}>🍂</span>
          <div>
            <h3 style={{ fontSize: 20, color: '#eef6fa', fontWeight: 700, margin: 0 }}>{d.name}</h3>
            <div style={{ fontSize: 12, color: '#7a98ac', fontStyle: 'italic' }}>{d.latin}</div>
          </div>
        </div>
        <h4 style={{ color: '#8ab8d8', fontSize: 12, margin: '14px 0 4px' }}>侵染温度窗口（三角响应：下限—最适—上限）</h4>
        {tempBar(d.temp[0], d.temp[1], d.temp[2])}
        <div style={{ fontSize: 11, color: '#8aa2b5' }}>{d.temp[0]}℃ — {d.temp[1]}℃ — {d.temp[2]}℃；相对湿度门槛 ≥{d.rhMin}%{d.wetHours > 0 ? `；叶面水膜需持续 ≥${d.wetHours} 小时` : '（无需水膜）'}<RefIds ids={d.citeKeys} /></div>
        <h4 style={{ color: '#8ab8d8', fontSize: 12, margin: '14px 0 4px' }}>高发月份（江南气候带）</h4>
        {monthStrip(d.months)}
        <h4 style={{ color: '#8ab8d8', fontSize: 12, margin: '14px 0 4px' }}>症状识别</h4>
        <p style={{ fontSize: 12, color: '#c8d8e4', lineHeight: 1.7, margin: 0 }}>{d.symptoms}</p>
        <h4 style={{ color: '#8ab8d8', fontSize: 12, margin: '14px 0 4px' }}>流行与危害</h4>
        <p style={{ fontSize: 12, color: '#c8d8e4', lineHeight: 1.7, margin: 0 }}>传播/侵染：{d.spread}；重发生年减产可达 {d.yieldLossPct}%。{d.note ?? ''}</p>
        <h4 style={{ color: '#8ab8d8', fontSize: 12, margin: '14px 0 4px' }}>寄主作物</h4>
        <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap' }}>
          {d.hosts.map((h) => <span key={h} style={{ fontSize: 11, color: '#a8d8a8', background: '#16281e', borderRadius: 4, padding: '2px 8px' }}>{h}</span>)}
        </div>
        <h4 style={{ color: '#8ab8d8', fontSize: 12, margin: '14px 0 4px' }}>参考文献</h4>
        {d.citeKeys.map((id) => {
          const r = ALL_REFS.find((x) => x.id === id);
          return r ? (
            <div key={id} style={{ fontSize: 11, color: '#8aa2b5', marginBottom: 6 }}>
              <span style={{ color: '#58a8e8' }}>[{id}]</span> {r.title} — <span style={{ color: '#68889e' }}>{r.source}</span>
              {r.url && <a href={r.url} target="_blank" rel="noreferrer" style={{ color: '#4a88c8', marginLeft: 6, fontSize: 10 }}>链接↗</a>}
            </div>
          ) : null;
        })}
    </article>
  );
}

const ORDERS = [...new Set(ALL_INSECTS.map((i) => i.order))].filter(Boolean);
const HOSTS = [...new Set(ALL_INSECTS.flatMap((i) => i.hosts))].filter(Boolean).slice(0, 30);
const CROP_HOSTS = [...new Set(DISEASES.flatMap((d) => d.hosts))];

export function BioEncyclopedia({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [tab, setTab] = useState<'insects' | 'diseases'>('insects');
  const [filters, setFilters] = useState({ q: '', order: '', type: '', host: '' });
  const { q, order, type, host } = filters;
  const [selectedKey, setSelectedKey] = useState<string | null>(null);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const detailScrollRef = useRef<HTMLDivElement>(null);
  const browseScrollRef = useRef<HTMLElement>(null);
  const id = useId();
  const titleId = `${id}-title`;
  const detailId = `${id}-detail`;
  const detailHeadingId = `${id}-detail-heading`;

  const insects = useMemo(() => ALL_INSECTS.filter((i) =>
    (!q || i.name.includes(q) || i.latin.toLowerCase().includes(q.toLowerCase())) &&
    (!order || i.order === order) && (!type || i.type === type) && (!host || i.hosts.includes(host))), [q, order, type, host]);
  const diseases = useMemo(() => DISEASES.filter((d) =>
    (!q || d.name.includes(q) || d.latin.toLowerCase().includes(q.toLowerCase())) && (!host || d.hosts.includes(host))), [q, host]);
  const selectedInsect = tab === 'insects' ? insects.find((sp) => sp.key === selectedKey) ?? insects[0] : undefined;
  const selectedDisease = tab === 'diseases' ? diseases.find((d) => d.key === selectedKey) ?? diseases[0] : undefined;
  const selected = selectedInsect ?? selectedDisease;
  const selectionId = selected ? `${tab}:${selected.key}` : '';
  const resultCount = tab === 'insects' ? insects.length : diseases.length;
  const detailStatus = selected ? `已显示：${selected.name}` : '没有匹配物种';

  const changeCategory = (next: typeof tab) => {
    if (next === tab) return;
    setTab(next);
    setFilters({ q: '', order: '', type: '', host: '' });
    setSelectedKey(null);
  };
  const changeFilter = (key: keyof typeof filters, value: string) => {
    setFilters((previous) => ({ ...previous, [key]: value }));
    setSelectedKey(null);
  };

  useLayoutEffect(() => {
    if (!open || !dialogRef.current) return;
    const dialog = dialogRef.current;
    const previousFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    if (!dialog.open) dialog.showModal();
    closeButtonRef.current?.focus({ preventScroll: true });
    return () => {
      if (dialog.open) dialog.close();
      if (previousFocus?.isConnected) previousFocus.focus({ preventScroll: true });
    };
  }, [open]);

  useLayoutEffect(() => {
    if (detailScrollRef.current) detailScrollRef.current.scrollTop = 0;
  }, [open, selectionId]);

  useLayoutEffect(() => {
    if (browseScrollRef.current) browseScrollRef.current.scrollTop = 0;
  }, [open, tab, q, order, type, host]);

  if (!open) return null;
  return (
    <dialog ref={dialogRef} className="bio-encyclopedia" aria-modal="true" aria-labelledby={titleId}
      onCancel={(event) => { event.preventDefault(); onClose(); }}>
      <header className="bio-encyclopedia-header">
        <div>
          <h1 id={titleId}>📖 农田生物百科</h1>
          <p>昆虫/螨 {ALL_INSECTS.length} 种 · 病害 {DISEASES.length} 种 · 全部参数文献可溯源</p>
        </div>
        <button ref={closeButtonRef} type="button" className="bio-button bio-exit" onClick={onClose}>返回农田</button>
      </header>
      <div className="bio-encyclopedia-body">
        <section className="bio-detail-panel" aria-labelledby={detailHeadingId}>
          <header className="bio-detail-header">
            <h2 id={detailHeadingId}>物种详情</h2>
            <p role="status" aria-live="polite" aria-atomic="true" title={detailStatus}>{detailStatus}</p>
          </header>
          <div ref={detailScrollRef} id={detailId} className="bio-detail-scroll" tabIndex={0}
            role="region" aria-label={selected ? `${selected.name}详细资料` : '物种详细资料'}>
            {selectedInsect && <InsectDetail sp={selectedInsect} />}
            {selectedDisease && <DiseaseDetail d={selectedDisease} />}
            {!selected && <p className="bio-empty">当前筛选没有匹配物种，请在下方调整搜索或筛选条件。</p>}
          </div>
        </section>
        <section ref={browseScrollRef} className="bio-browser" tabIndex={0} aria-label="分类、筛选与物种列表">
          <div className="bio-filters">
            <div className="bio-categories" role="group" aria-label="百科分类">
              <button type="button" className="bio-button" aria-pressed={tab === 'insects'} onClick={() => changeCategory('insects')}>🐛 昆虫与螨（{ALL_INSECTS.length}）</button>
              <button type="button" className="bio-button" aria-pressed={tab === 'diseases'} onClick={() => changeCategory('diseases')}>🍂 植物病害（{DISEASES.length}）</button>
            </div>
            <input className="bio-search" aria-label="搜索中文名或拉丁学名" value={q} onChange={(e) => changeFilter('q', e.target.value)} placeholder="搜索中文名或拉丁学名…" />
            {tab === 'insects' && (
              <>
                <select aria-label="按目筛选" value={order} onChange={(e) => changeFilter('order', e.target.value)}>
                  <option value="">全部目</option>
                  {ORDERS.map((o) => <option key={o} value={o}>{o}</option>)}
                </select>
                <select aria-label="按生态类型筛选" value={type} onChange={(e) => changeFilter('type', e.target.value)}>
                  <option value="">害虫+天敌+生态</option>
                  <option value="pest">仅害虫</option>
                  <option value="beneficial">仅天敌/益虫</option>
                  <option value="neutral">仅生态种</option>
                </select>
              </>
            )}
            <select aria-label="按寄主筛选" value={host} onChange={(e) => changeFilter('host', e.target.value)}>
              <option value="">全部寄主</option>
              {(tab === 'insects' ? HOSTS : CROP_HOSTS).map((h) => <option key={h} value={h}>{h}</option>)}
            </select>
            <span className="bio-result-count">命中 {resultCount} 条</span>
          </div>
          <div className="bio-card-grid">
            {tab === 'insects'
              ? insects.map((sp) => <InsectCard key={sp.key} sp={sp} selected={selectedInsect?.key === sp.key} detailId={detailId} onClick={() => setSelectedKey(sp.key)} />)
              : diseases.map((d) => <DiseaseCard key={d.key} d={d} selected={selectedDisease?.key === d.key} detailId={detailId} onClick={() => setSelectedKey(d.key)} />)}
          </div>
          {resultCount === 0 && <p className="bio-empty">未找到匹配物种，请尝试其他名称或放宽筛选条件。</p>}
        </section>
      </div>
    </dialog>
  );
}
