// A classroom subdivision of FAO-56 eq. 82, holding FC and WP uniform.
// It is not a measured vertical profile or a prediction of water uptake.
import {profiles,reference} from './rootWater.js';
export const stepCm=20;
export const depthCm=Math.max(...Object.values(profiles).map(c=>10*c.depth));
export const count=depthCm/stepCm;
export function layerOf(field,index){
 if(!Number.isInteger(index)||index<0||index>=count)throw RangeError('Unknown layer');
 const start=index*stepCm,end=start+stepCm,limit=Math.round(100*field.metres);
 const thickness=Math.max(0,Math.min(limit,end)-start);
 const mm=field.perMetre*thickness/100;
 return {start,end,limit,mm,inside:thickness>0,range:`${start}–${end} 厘米`};
}
export function layerRecord(rows,index){
 const range=layerOf(rows[0],index).range;
 return '从地表向下 '+range+'。假设各层土质相同，按算例根深计算各田这一层计入的总有效水量。'+rows.map(f=>{
   const r=layerOf(f,index);
   return `${f.letter} 田${f.name}（${f.soil.name}，根深 ${r.limit} 厘米）`+
     (r.inside?`${f.perMetre} × ${stepCm/100} ＝ ${r.mm} 毫米`:'在根区外，未计入');
 }).join('。')+'。只算容量，未测土里的水。按 FAO-56 第 8 章例 36 和式 82 分层推算。'+reference;
}
