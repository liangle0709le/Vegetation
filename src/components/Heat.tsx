import {useState} from 'react';
import {base,dates,readDay,weatherUrl,climateRef} from '../school/data.js';

export default function Heat(){
 const [day,move]=useState(0);
 const [guess,predict]=useState<boolean|null>(null);
 const [manual,setTemp]=useState<number|null>(null);
 const record=readDay(0,false,day)!;
 const mean=manual??record.mean;
 const added=manual===null?record.added:Math.max(0,Math.round(10*(mean-base))/10);
 return <div className="rounded-xl bg-slate-950/60 p-3 space-y-2 text-xs text-slate-200" data-heat>
   <h3 className="font-bold text-amber-200">冬小麦 · 今天积温会增加吗？</h3>
   <label className="flex justify-between">南京附近 · 日均温 <span>{dates[day]}</span></label>
   <input type="range" aria-label="气温记录日期" aria-valuetext={dates[day]} className="w-full accent-sky-400"
      min={0} max={dates.length-1} value={day} onChange={e=>{move(+e.target.value);setTemp(null);predict(null)}}/>
   <div className="flex justify-between">
    <b>{manual===null?'再分析':'自设'} {mean} ℃</b><span>基温 {base} ℃</span>
   </div>
   <input type="range" className="w-full accent-rose-400" min={-10} max={45} step=".1" value={mean} aria-label="假设日均温"
    onChange={e=>{setTemp(+e.target.value);predict(null)}}/>
   {manual!==null&&<button className="underline" onClick={()=>{setTemp(null);predict(null)}}>恢复当天记录</button>}
   <div className="flex gap-2">{[true,false].map(v=><button key={String(v)} type="button"
     className="flex-1 p-2 rounded-lg bg-slate-700 aria-pressed:bg-emerald-700" aria-pressed={guess===v} onClick={()=>predict(v)}>
     {v?'增加':'不增加'}</button>)}</div>
   <p role="status" className="text-emerald-200">{guess===null?'比较日均温与基温，再选答案。':
     (guess===(added>0)?'判断正确。':'再比一比。')+(added>0?mean+' − '+base+' = '+added+'，当天增加 '+added+' ℃·天。':'日均温未超过基温，当天增加 0 ℃·天。')}</p>
   <p>借用 AGS2020 播种至抽穗的基温。这里只算一天，不改变田块阶段。</p>
   <div className="flex gap-2 flex-wrap text-sky-200 underline">
    <a href={weatherUrl} target="_blank" rel="noreferrer">Open-Meteo · ERA5</a>
    <a href={climateRef} target="_blank" rel="noreferrer">基温表 5</a>
    <a href="./index.html#wheat" target="_blank" rel="noreferrer">四田播期课 ↗</a>
   </div>
 </div>;
}
