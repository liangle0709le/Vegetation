// Visual references for the illustrative contours only. The photos may
// show later leaves too; use the BBCH reference for stage identification.
function photo(slug,caption,author,look){
 return {look,url:'https://plants.ces.ncsu.edu/plants/'+slug+'/',
   credit:'NC State Extension · '+caption+' · '+author};
}
function prota(name,look){
 return {look,url:'https://plantuse.plantnet.org/en/'+name.replace(' ','_')+'_(PROTA)',
   credit:'PROTA · '+name+' · Description'};
}
export const seedlingRefs={
 soybean:prota('Glycine max','两片子叶肥厚，像两瓣豆子。'),
 rapeseed:prota('Brassica napus','子叶有长柄，外端凹进去。'),
 cotton:{look:'子叶宽，叶柄接在凹入的一侧。',
   credit:'NC State Extension · Collins 等 · 1st true leaf A、B',
   url:'https://cotton.ces.ncsu.edu/news/its-time-to-be-looking-at-emerged-cotton-for-thrips-collins-reisig-edmisten-york/'},
 sunflower:{look:'子叶长圆，外端圆钝。',credit:'Cornell CALS · Common sunflower · Description',
   url:'https://cals.cornell.edu/weed-science/weed-profiles/common-sunflower'},
 cucumber:photo('cucumis-sativus','Seedlings','cristina.sanvito','子叶宽，叶端圆。'),
 eggplant:prota('Solanum melongena','子叶细长，中间较宽。'),
 lettuce:photo('lactuca-sativa','Seedling transplants','my_southborough','子叶靠茎处窄，外端像小勺。'),
 tomato:photo('solanum-lycopersicum','Solanum lycopersicum seedling','Airflore','子叶狭长，叶尖渐窄。')
};
export const vegetableIds=['cucumber','eggplant','lettuce','tomato'];
export const fieldIds=['soybean','rapeseed','cotton','sunflower'];
export const seedlingStage=(id,index)=>index===0?seedlingRefs[id]:undefined;

