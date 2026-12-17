// A cultivation example is not a flooding tolerance, an irrigation rule or
// a moisture target. This module is also used by the legacy field audit.
const nc='https://plants.ces.ncsu.edu/plants/';
const species={
 wheat:'triticum-aestivum',maize:'zea-mays',cotton:'gossypium-hirsutum',soybean:'glycine-max',
 tomato:'solanum-lycopersicum',eggplant:'solanum-melongena',cucumber:'cucumis-sativus',
 strawberry:'fragaria-x-ananassa',apple:'malus-domestica',pear:'pyrus-pyrifolia',peach:'prunus-persica'
};
export const riceMethods='https://www.fao.org/4/t0567e/t0567e03.htm';
export function cultivation(id){
 if(id==='rice')return {
   paddy:true,ref:'FAO · Rice in human nutrition · Irrigated rice / Upland rice',
   url:riceMethods,description:'水田栽培是一个例子。也有靠降雨供水的旱稻。'
 };
 if(id==='rapeseed')return {
   paddy:false,ref:'威斯康星大学 · Canola · IV.B Soil',
   url:'https://corn.agronomy.wisc.edu/Crops/Canola.aspx',
   description:'油菜适合排水良好的中等质地土壤。'
 };
 if(!Object.hasOwn(species,id))throw Error('Missing cultivation source: '+id);
 return {paddy:false,ref:'北卡罗来纳州立大学 · '+species[id].replaceAll('-',' ')+' · Soil Drainage',
   url:nc+species[id]+'/',description:'植物资料列出排水良好的土壤。'};
}

