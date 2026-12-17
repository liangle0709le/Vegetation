import { stageInfo,stageLink,visualIndex } from '../scene/atlasCrop';
import {fieldLink} from '../school/fieldPlan.js';
import { useEffect, useRef, useState } from 'react';
import { CROP_METADATA, TERRAIN_METADATA, appearance, compareSettings, settingFactors } from '../scene/sandbox';
import type { Sandbox as SimulationState } from '../scene/sandbox';

// NC State Extension, Plant Toolbox. The choices describe each illustrated
// organ, not every edible part of the species.
const organs={
  potato:['块茎','沿着横向的匍匐茎，找到末端带芽眼的部分。','马铃薯的块茎能从芽眼长出新芽。','solanum-tuberosum'],
  carrot:['肉质根','看叶丛正下方，橙色部分向下逐渐变细。','这根胡萝卜的主根膨大，能贮藏养分。','daucus-carota-subsp-sativus'],
  peanut:['荚果','顺着果针找到包着花生仁的外壳。','带壳的花生是果实，里面的花生仁是种子。','arachis-hypogaea'],
  radish:['肉质根','找红色圆球下方连续伸出的细根。','图中萝卜的肉质根接近圆球形，和胡萝卜的形状不同。','raphanus-raphanistrum-subsp-sativus']
};
function OrganQuestion({id}:{id:keyof typeof organs}){
  const [pick,setPick]=useState('');
  const [answer,hint,why,slug]=organs[id];
  return <div className="organ-question" data-organ={id}>
    <p>{hint}</p>
    <div role="group" aria-label={CROP_METADATA[id].label+'的地下部分'}>
      {['肉质根','块茎','荚果'].map(part=>
        <button key={part} type="button" aria-pressed={part===pick} onClick={()=>setPick(part)}>{part}</button>)}
    </div>
    <p role="status">{pick&&(pick===answer?'答对了。'+why:'再看看它连在哪里。点“看细节”放大观察。')}</p>
    <a className="text-xs text-sky-200 underline" href={'https://plants.ces.ncsu.edu/plants/'+slug+'/'} target="_blank" rel="noreferrer">北卡州立大学 · 植物资料 ↗</a>
  </div>;
}

function PairCheck({plots}:{plots:SimulationState['plots']}){
  const [pair,setPair]=useState([0,1]);
  const [answer,setAnswer]=useState<number|null>(null);
  const [a,b]=pair.map(i=>plots[i]);
  const result=compareSettings(a,b);
  const choice=Math.min(2,result.changed.length);
  return <div className="pair-check" data-pair-check="">
    <div className="flex flex-wrap items-center gap-2">
      <strong className="text-emerald-200">选两块田</strong>
      {pair.map((n,i)=><select key={i} value={n} aria-label={i?'对照田':'第一块田'}
        onChange={e=>{const next=pair.slice();next[i]=Number(e.target.value);setPair(next);setAnswer(null)}}>
        {plots.map((p,j)=><option key={p.plotId} value={j} disabled={j===pair[1-i]}>{p.plotId+1} 号田</option>)}
      </select>)}
    </div>
    <table>
      <thead><tr><th scope="col">种植设置</th>{[a,b].map(p=><th scope="col" key={p.plotId}>{p.plotId+1} 号田</th>)}</tr></thead>
      <tbody>{settingFactors.map(([key,title])=>
        <tr key={title} data-different={answer!==null&&result.changed.includes(title)}>
          <th scope="row">{title}</th>
          {[a,b].map(p=><td key={p.plotId}>{{cropType:CROP_METADATA[p.cropType].label,terrainType:TERRAIN_METADATA[p.terrainType].label,
            irrigated:p.irrigated?'开闸':'关闸',fertilizer:p.fertilizer}[key]}</td>)}
        </tr>)}</tbody>
    </table>
    <p>表里有几项不同？</p>
    <div role="group" aria-label="不同的设置">
      {['都相同','一项','两项以上'].map((s,i)=>
        <button key={s} aria-pressed={answer===i} onClick={()=>setAnswer(i)}>{s}</button>)}
    </div>
    <div role="status">{answer!==null&&<>
      <p><b>{choice===answer?'答对了。':'再对照一下。'}</b>{result.changed.length?result.changed.join('、')+'不同。':''}{result.advice}</p>
      {result.stage&&<p>{result.stage}</p>}{result.look&&<p>{result.look}</p>}
    </>}</div>
  </div>;
}

interface PlotComparisonProps {
  open: boolean;
  plots: SimulationState['plots'];
  onClose: () => void;
}

export function PlotComparison({ open, plots, onClose }: PlotComparisonProps) {
  const underground=plots.every(p=>Object.prototype.hasOwnProperty.call(organs,p.cropType)&&stageInfo(p.cropType,visualIndex(p)).key==='full')
    &&new Set(plots.map(p=>p.cropType)).size===4;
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
      <p className="mb-3 text-sm text-slate-300">{underground?'地下长的都是根吗？为每种作物选出图中膨大的部分。':'四田共享天气。阶段和外观由你选择，水肥设置不代表实际用量。'}</p>
      {!underground&&<PairCheck plots={plots}/>}
      <div className="grid gap-3 sm:grid-cols-2">
        {plots.map(p=>{
          const i=visualIndex(p),stage=stageInfo(p.cropType,i);
          return <section key={p.plotId} className="rounded-xl bg-slate-800 p-3 space-y-2 text-sm">
            <h3 className="font-bold text-emerald-200">{p.plotId+1}号田 · {CROP_METADATA[p.cropType].label.split(' ')[0]} · {stage.label} · {appearance[p.display]}</h3>
            {underground?<OrganQuestion id={p.cropType as keyof typeof organs}/>:<>
            <p>{TERRAIN_METADATA[p.terrainType].label} · {p.irrigated?'开闸':'关闸'} · 施肥档位 {p.fertilizer}</p>
            <p>{stage.note}</p></>}
            <a className="text-sky-200 underline" href={stageLink(p.cropType,i)} target="_blank" rel="noreferrer">看细节 ↗</a>　
            <a className="text-sky-200 underline" href={stage.url} target="_blank" rel="noreferrer">{stage.citation} ↗</a>
          </section>;
        })}
      </div>
      <p className="mt-3 text-xs text-slate-300">带入全部四田的作物、阶段和设置。外观示意不带入。</p>
      <a href={fieldLink(plots)} target="_blank" rel="noreferrer" className="block mt-3 underline text-emerald-200">带入自主实验 · 检查变量 ↗</a>
    </dialog>
  );
}
