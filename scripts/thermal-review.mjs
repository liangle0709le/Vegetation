// Cross-check the legacy tables against a pinned, independent model, never
// substitute its parameters for cultivar observations or a local calibration.
export const version='AquaCrop-OSPy 3.1.2';
export const release='https://pypi.org/project/aquacrop/3.1.2/';
export const doi='https://doi.org/10.1016/j.agwat.2021.106976';
export const sha='9c5b424f5d14b90bbee96aad0647aad3df9eb186c324a29f2a1308f132f488b5';
export const path='aquacrop/entities/crops/crop_params.py';
export const external={
 cotton:['CottonGDD',211,12,35,1956],
 maize:['MaizeGDD',561,8,30,1700],
 rice:['PaddyRiceGDD',703,8,30,1900],
 soybean:['SoybeanGDD',1264,5,30,2700],
 tomato:['TomatoGDD',1824,7,28,1933],
 wheat:['WheatGDD',1964,0,26,2400]
};
export function thermalRows({AGRO_PROFILES:profiles,CROP_METADATA:plots}){
 const rows=[['原作物','原作物表基温 ℃','原沙盘基温 ℃','两表对照','原作物表总有效积温 ℃·d','外部预设','Tbase ℃','Tupp ℃','播种至成熟 Maturity ℃·d','核对范围','参数位置','版本来源','模型论文','whl SHA-256']];
 for(const [id,[key,line,base,upper,maturity]] of Object.entries(external)){
   const {label:name,baseTemp,gddTotal}=profiles[id],plot=plots[id].baseTemp;
   if(!name||![baseTemp,gddTotal,plot].every(Number.isFinite))throw Error('Check thermal fields for '+id);
   rows.push([name,baseTemp,plot,baseTemp===plot?'同值':'取值不同，待复查',gddTotal,key,base,upper,maturity,
    '仅核外部模型参数。CalendarType=2，GDDmethod=3。Tupp 是发育速率不再增加的温度。品种、环境和算法未对齐，不能直接替换或推定分期。',
    version+' · '+path+' L'+line+'。定义见 aquacrop/entities/crop.py',release,doi,sha]);
 }
 return rows;
}
export function compareThermal(id,field,value){
 const entry=Object.hasOwn(external,id)&&external[id];
 if(!entry||!['baseTemp','gddTotal'].includes(field))return '';
 const [key,line,base,,maturity]=entry;
 const [name,target,unit]=field==='baseTemp'?['Tbase',base,'℃']:['Maturity（播种至成熟）',maturity,'℃·d'];
 return version+' · '+key+'（crop_params.py L'+line+'）'+name+' '+target+' '+unit+
  (target===value?'，数值相同':'，数值不同')+'。外部模型仅供对照，不能证明原参数。';
}
