// ============================================================================
// 农田生物百科 —— 232 种昆虫/螨 + 122 种病害的可视化图鉴
// 每条记录可溯源到文献编号；生命循环/发生条件/温湿度窗口全部结构化呈现。
// ============================================================================
import React, { useMemo, useState } from 'react';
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
    <div style={{ display: 'flex', gap: 2 }}>
      {Array.from({ length: 12 }, (_, i) => i + 1).map((m) => (
        <div key={m} title={`${m}月`} style={{ flex: 1, height: 8, borderRadius: 2, background: active.has(m) ? '#e8a83a' : '#22303a' }} />
      ))}
    </div>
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

function InsectCard({ sp, onClick }: { sp: InsectSpec; onClick: () => void }) {
  return (
    <div onClick={onClick} style={{ background: 'rgba(20,32,42,0.9)', border: '1px solid #2a3e4e', borderRadius: 8, padding: '8px 10px', cursor: 'pointer', transition: 'border-color .15s' }}
      onMouseEnter={(e) => (e.currentTarget.style.borderColor = '#4a7a9e')}
      onMouseLeave={(e) => (e.currentTarget.style.borderColor = '#2a3e4e')}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
        <span style={{ fontSize: 18 }}>{ARCH_ICON[sp.archetype] ?? '🐛'}</span>
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ fontSize: 13, color: '#e8f0f5', fontWeight: 600, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{sp.name}</div>
          <div style={{ fontSize: 10, color: '#68889e', fontStyle: 'italic', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{sp.latin}</div>
        </div>
        <span style={{ fontSize: 10, color: TYPE_COLOR[sp.type], border: `1px solid ${TYPE_COLOR[sp.type]}`, borderRadius: 8, padding: '1px 6px', flexShrink: 0 }}>{TYPE_LABEL[sp.type]}</span>
      </div>
      <div style={{ fontSize: 10, color: '#8aa2b5', marginTop: 5 }}>{sp.order} · {sp.family} · {sp.sizeMm}mm</div>
      <div style={{ marginTop: 5 }}>{monthStrip(sp.peakMonths)}</div>
    </div>
  );
}

function InsectDetail({ sp, onClose }: { sp: InsectSpec; onClose: () => void }) {
  return (
    <div style={{ position: 'absolute', inset: 0, background: 'rgba(8,14,20,0.92)', zIndex: 5, overflow: 'auto', padding: 18 }} onClick={onClose}>
      <div onClick={(e) => e.stopPropagation()} style={{ maxWidth: 560, margin: '0 auto', background: '#101c26', border: '1px solid #3a5a72', borderRadius: 12, padding: 20 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <span style={{ fontSize: 34 }}>{ARCH_ICON[sp.archetype] ?? '🐛'}</span>
          <div>
            <div style={{ fontSize: 20, color: '#eef6fa', fontWeight: 700 }}>{sp.name}</div>
            <div style={{ fontSize: 12, color: '#7a98ac', fontStyle: 'italic' }}>{sp.latin}</div>
          </div>
          <div style={{ flex: 1 }} />
          <button onClick={onClose} style={{ background: 'none', border: '1px solid #3a5a72', color: '#9fc0d8', borderRadius: 6, padding: '4px 10px', cursor: 'pointer' }}>✕</button>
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
      </div>
    </div>
  );
}

function DiseaseCard({ d, onClick }: { d: DiseaseSpec; onClick: () => void }) {
  const tc = { fungus: '#c8884a', bacterium: '#e85858', virus: '#a858e8', oomycete: '#58a8e8', nematode: '#8a8a5a', phytoplasma: '#e858a8' }[d.type];
  const tl = { fungus: '真菌', bacterium: '细菌', virus: '病毒', oomycete: '卵菌', nematode: '线虫', phytoplasma: '植原体' }[d.type];
  return (
    <div onClick={onClick} style={{ background: 'rgba(20,32,42,0.9)', border: '1px solid #2a3e4e', borderRadius: 8, padding: '8px 10px', cursor: 'pointer' }}
      onMouseEnter={(e) => (e.currentTarget.style.borderColor = '#4a7a9e')}
      onMouseLeave={(e) => (e.currentTarget.style.borderColor = '#2a3e4e')}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
        <span style={{ fontSize: 15 }}>🍂</span>
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ fontSize: 13, color: '#e8f0f5', fontWeight: 600, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{d.name}</div>
          <div style={{ fontSize: 10, color: '#68889e', fontStyle: 'italic', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{d.latin}</div>
        </div>
        <span style={{ fontSize: 10, color: tc, border: `1px solid ${tc}`, borderRadius: 8, padding: '1px 6px', flexShrink: 0 }}>{tl}</span>
      </div>
      <div style={{ marginTop: 6 }}>{tempBar(d.temp[0], d.temp[1], d.temp[2])}</div>
      <div style={{ fontSize: 10, color: '#8aa2b5', marginTop: 2 }}>RH≥{d.rhMin}%{d.wetHours > 0 ? ` · 需水膜${d.wetHours}h` : ''} · 高发 {d.months}月</div>
    </div>
  );
}

function DiseaseDetail({ d, onClose }: { d: DiseaseSpec; onClose: () => void }) {
  return (
    <div style={{ position: 'absolute', inset: 0, background: 'rgba(8,14,20,0.92)', zIndex: 5, overflow: 'auto', padding: 18 }} onClick={onClose}>
      <div onClick={(e) => e.stopPropagation()} style={{ maxWidth: 560, margin: '0 auto', background: '#101c26', border: '1px solid #3a5a72', borderRadius: 12, padding: 20 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <span style={{ fontSize: 30 }}>🍂</span>
          <div>
            <div style={{ fontSize: 20, color: '#eef6fa', fontWeight: 700 }}>{d.name}</div>
            <div style={{ fontSize: 12, color: '#7a98ac', fontStyle: 'italic' }}>{d.latin}</div>
          </div>
          <div style={{ flex: 1 }} />
          <button onClick={onClose} style={{ background: 'none', border: '1px solid #3a5a72', color: '#9fc0d8', borderRadius: 6, padding: '4px 10px', cursor: 'pointer' }}>✕</button>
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
      </div>
    </div>
  );
}

const ORDERS = [...new Set(ALL_INSECTS.map((i) => i.order))].filter(Boolean);
const HOSTS = [...new Set(ALL_INSECTS.flatMap((i) => i.hosts))].filter(Boolean).slice(0, 30);
const CROP_HOSTS = [...new Set(DISEASES.flatMap((d) => d.hosts))];

export function BioEncyclopedia({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [tab, setTab] = useState<'insects' | 'diseases'>('insects');
  const [q, setQ] = useState('');
  const [order, setOrder] = useState('');
  const [type, setType] = useState('');
  const [host, setHost] = useState('');
  const [selI, setSelI] = useState<InsectSpec | null>(null);
  const [selD, setSelD] = useState<DiseaseSpec | null>(null);

  const insects = useMemo(() => ALL_INSECTS.filter((i) =>
    (!q || i.name.includes(q) || i.latin.toLowerCase().includes(q.toLowerCase())) &&
    (!order || i.order === order) && (!type || i.type === type) && (!host || i.hosts.includes(host))), [q, order, type, host]);
  const diseases = useMemo(() => DISEASES.filter((d) =>
    (!q || d.name.includes(q) || d.latin.toLowerCase().includes(q.toLowerCase())) && (!host || d.hosts.includes(host))), [q, host]);

  if (!open) return null;
  return (
    <div style={{ position: 'fixed', inset: 0, zIndex: 60, background: 'rgba(6,12,18,0.96)', display: 'flex', flexDirection: 'column' }}>
      <div style={{ padding: '14px 20px 8px', display: 'flex', alignItems: 'center', gap: 14, flexWrap: 'wrap' }}>
        <div style={{ fontSize: 20, fontWeight: 700, color: '#eef6fa' }}>📖 农田生物百科</div>
        <div style={{ fontSize: 12, color: '#68889e' }}>昆虫/螨 {INSECT_PESTS.length + INSECT_ECO.length} 种 · 病害 {DISEASES.length} 种 · 全部参数文献可溯源</div>
        <div style={{ flex: 1 }} />
        <button onClick={onClose} style={{ background: '#1a3242', border: '1px solid #3a5a72', color: '#c8e0f0', borderRadius: 8, padding: '6px 16px', cursor: 'pointer', fontSize: 13 }}>返回农田</button>
      </div>
      <div style={{ padding: '0 20px 10px', display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
        <button onClick={() => setTab('insects')} style={{ background: tab === 'insects' ? '#2a5a7a' : '#16242e', color: '#d8ecf8', border: '1px solid #3a5a72', borderRadius: 6, padding: '5px 14px', cursor: 'pointer', fontSize: 12 }}>🐛 昆虫与螨（{ALL_INSECTS.length}）</button>
        <button onClick={() => setTab('diseases')} style={{ background: tab === 'diseases' ? '#2a5a7a' : '#16242e', color: '#d8ecf8', border: '1px solid #3a5a72', borderRadius: 6, padding: '5px 14px', cursor: 'pointer', fontSize: 12 }}>🍂 植物病害（{DISEASES.length}）</button>
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="搜索中文名或拉丁学名…" style={{ background: '#0e1a24', border: '1px solid #2a4a5e', borderRadius: 6, color: '#d8ecf8', padding: '5px 10px', fontSize: 12, width: 200 }} />
        {tab === 'insects' && (
          <>
            <select value={order} onChange={(e) => setOrder(e.target.value)} style={{ background: '#0e1a24', border: '1px solid #2a4a5e', borderRadius: 6, color: '#a8c8dc', padding: '5px 8px', fontSize: 12 }}>
              <option value="">全部目</option>
              {ORDERS.map((o) => <option key={o} value={o}>{o}</option>)}
            </select>
            <select value={type} onChange={(e) => setType(e.target.value)} style={{ background: '#0e1a24', border: '1px solid #2a4a5e', borderRadius: 6, color: '#a8c8dc', padding: '5px 8px', fontSize: 12 }}>
              <option value="">害虫+天敌+生态</option>
              <option value="pest">仅害虫</option>
              <option value="beneficial">仅天敌/益虫</option>
              <option value="neutral">仅生态种</option>
            </select>
          </>
        )}
        <select value={host} onChange={(e) => setHost(e.target.value)} style={{ background: '#0e1a24', border: '1px solid #2a4a5e', borderRadius: 6, color: '#a8c8dc', padding: '5px 8px', fontSize: 12 }}>
          <option value="">全部寄主</option>
          {(tab === 'insects' ? HOSTS : CROP_HOSTS).map((h) => <option key={h} value={h}>{h}</option>)}
        </select>
        <span style={{ fontSize: 11, color: '#5a7a8e' }}>命中 {tab === 'insects' ? insects.length : diseases.length} 条</span>
      </div>
      <div style={{ flex: 1, overflow: 'auto', padding: '4px 20px 20px', position: 'relative' }}>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(240px, 1fr))', gap: 10 }}>
          {tab === 'insects'
            ? insects.map((sp) => <InsectCard key={sp.key} sp={sp} onClick={() => setSelI(sp)} />)
            : diseases.map((d) => <DiseaseCard key={d.key} d={d} onClick={() => setSelD(d)} />)}
        </div>
        {selI && <InsectDetail sp={selI} onClose={() => setSelI(null)} />}
        {selD && <DiseaseDetail d={selD} onClose={() => setSelD(null)} />}
      </div>
    </div>
  );
}
