// UC IPM identifies observed host examples, not an exhaustive host list.
const notes=(n,title,section)=>[title,section,'PMG/PESTNOTES/pn'+n+'.html'];
const aphids=notes(7404,'Aphids','表 1');
const flies=notes(7401,'Whiteflies','Identification and Life Cycle、表 1');
const thrips=notes(7429,'Thrips','表 1');
const scale=notes(7410,'Cottony Cushion Scale','Introduction、Damage、Biological Control');
const codling=notes(7412,'Codling Moth','Introduction、Identification、Damage');
const psylla=['Asian Citrus Psyllid','Introduction、Psyllid Life Stages、Damage','home-and-landscape/asian-citrus-psyllid-and-huanglongbing-disease/'];
import observations from './leaf-observations.json' with {type:'json'};
const guide=(topic,path)=>[topic,'Description of the Pest、Damage','agriculture/'+path+'/'];
const eggplant=guide('Aphids · Eggplant','eggplant/aphids');
const cole='vegetables,radish,rapeseed';
const coleScope='资料只确认甘蓝类蔬菜，未验证萝卜、油菜。';
const species={
 'cabbage-aphid':['Lipaphis erysimi',cole,coleScope,'只核对原文 Turnip aphid 一项。根部取食可能使植株生长受阻。未据英文键名认作 Cabbage aphid。',[guide('Green Peach Aphid and Turnip Aphid · Cole Crops','cole-crops/aphids')]],
 'striped-flea-beetle':['Phyllotreta striolata',cole,coleScope+'资料将本种列为跳甲之一。','资料合述多种跳甲，成虫取食造成叶面凹坑的描述只核到这一组。',[guide('Flea Beetles · Cole Crops','cole-crops/flea-beetles')]],
 ...Object.fromEntries(observations.map(([key,latin,hosts,path,title,crop,,observation])=>[
   key,[latin,hosts,'该页核到'+crop+'上的记录。不能外推旧表其他作物。',observation,[[title,'Damage','agriculture/'+path+'/']]]
 ])),
 'cotton-aphid':['Aphis gossypii','cotton,cucurbit,eggplant,vegetables','瓜类、胡萝卜、棉花和茄子有记录。茄子资料将本种列作 Cotton (melon) aphid。','瓜类叶片上有取食和卷叶记录。',[aphids,eggplant,guide('Cotton Aphid · Cotton','cotton/cotton-aphid'),['Melon Aphid · Cucurbits','Damage','agriculture/cucurbits/melon-aphid/']]],
 'green-peach-aphid':['Myzus persicae','peach,vegetables,eggplant,tobacco','表列辣椒等蔬菜和核果类。茄子资料列有本种。未逐项验证桃和烟草。','辣椒上可取食植株汁液。',[aphids,eggplant,['Green Peach Aphid · Peppers','Damage','agriculture/peppers/green-peach-aphid/']]],
 'apple-woolly-aphid':['Eriosoma lanigerum','apple,pear','表列苹果和梨。','苹果根部有形成瘿的记录。',[notes(7404,'Aphids','表 2、Damage')]],
 'whitefly-greenhouse':['Trialeurodes vaporariorum','vegetables,eggplant,cotton','表列多种蔬菜，不把这一概括当作茄子、棉花的逐项证据。','原文列作常见的有害粉虱之一。',[flies]],
 'whitefly-bemisia':['Bemisia tabaci','cotton,vegetables,eggplant','表列棉花、番茄、辣椒等，未逐项核实茄子。','原文按 Bemisia tabaci 名称列作害虫，未细分种复合群。',[flies]],
 'psyllid-citrus-note':['Dialeurodes citri','citrus','表列柑橘。依据学名归为粉虱，不能从程序键名推断为木虱。','柑橘指南将其列入粉虱。取食影响为粉虱类群描述，未单列该种的危害。',[flies,['Whiteflies · Citrus','Description of the Pest、Damage','agriculture/citrus/whiteflies/']]],
 'scale-cottony-cushion':['Icerya purchasi','citrus,apple','常见寄主包括柑橘。未核定苹果。','能取食树汁。寄主上发现虫体不代表一定受害。',[scale,notes(7408,'Scales','表内 cottony cushion scale 一行')]],
 'onion-thrips':['Thrips tabaci','vegetables,cotton','表列葱、蒜和辣椒。未确认棉花。','表中列有取食后花瓣、叶片出现斑痕的例子。',[thrips]],
 'western-flower-thrips':['Frankliniella occidentalis','vegetables,flowers','表列瓜类、辣椒和矮牵牛等观赏植物。','表中列有花瓣、叶片出现斑痕的例子。',[thrips]],
 'citrus-psylla':['Diaphorina citri','citrus','资料涉及柑橘。','若虫吸食植株汁液，可能影响嫩叶。',[psylla]],
 'codling-moth':['Cydia pomonella','apple,pear','原文为 Cydia (Laspeyresia) pomonella，原文中的括号写法保留作查找线索。资料涉及苹果、梨。','幼虫可蛀食苹果、梨的果实。',[codling]],
 'citrus-leafminer-moth':['Phyllocnistis citrella','citrus','资料涉及柑橘。','幼虫在叶片内留下隧道，可见卷叶现象。',[['Citrus Leafminer','Introduction、Damage','home-and-landscape/citrus-leafminer/']]],
 'ladybug-vedalia':['Rodolia cardinalis','scale-insects','原文使用 Rodolia cardinalis 的名称，仅举吹绵蚧这一种猎物。','澳洲瓢虫的幼虫和成虫有取食吹绵蚧的记录。',[scale]]
};
const incomparable={
 'diamondback-moth':[7,'原文 0.3 英寸为幼虫体长上限，不能验证未标虫态的体长。'],
 'cabbage-butterfly':[18,'原文 1.5 英寸为成蝶翅展，不能拿来验证体长。'],
 'striped-flea-beetle':[2.5,'原文约 3 毫米为几种跳甲成虫的概述，不足以印证本种数值。'],
 'pink-bollworm':[7,'原文约 0.5 英寸指成熟幼虫，不能验证未标虫态的体长。']
};
const lengths={
 'citrus-psylla':[2.5,'Psyllid Life Stages 所述成虫体长约 1/8 至 1/6 英寸，约 3.18 至 4.23 毫米。'],
 'codling-moth':[9,'Identification 所述成虫长约 1/2 至 3/4 英寸，约 12.7 至 19.05 毫米。']
};
export function orchardReview(r,field,position){
 if(!Object.hasOwn(species,r.key)||!['hosts','type','sizeMm'].includes(field))return null;
 const [latin,hosts,hostNote,roleNote,baseSources]=species[r.key];
 let sources=baseSources;
 const predator=r.key==='ladybug-vedalia';
 if(r.latin!==latin||r.hosts.join(',')!==hosts||r.type!==(predator?'beneficial':'pest'))return null;
 let state,note;
 if(field==='sizeMm'){
   const scope=incomparable[r.key];
   if(scope&&scope[0]===r.sizeMm){
     sources=baseSources.map(([title,,path])=>[title,'Description of the Pest',path]);
     state='待核';note=scope[1];
   }else{
     const measure=lengths[r.key];
     if(!measure||measure[0]!==r.sizeMm)return null;
     state='体长需复查';
     note=measure[1]+'旧表数值不在此范围，虫态与测量口径未确认。未替换原值。';
   }
 }else if(field==='hosts'){
   state=predator?'猎物示例':'寄主示例';
   note=hostNote+' 仅核对列出的关系。';
   if(['diamondback-moth','cabbage-butterfly'].includes(r.key))note=coleScope;
   if(r.key==='beet-armyworm'){
     sources=[...baseSources,guide('Beet Armyworm · Tomato','tomato/beet-armyworm'),guide('Beet Armyworm · Cotton','cotton/beet-armyworm')];
     note='甘蓝类、番茄及棉花有记录，未验证大豆。';
   }
 }else{
   state=['psyllid-citrus-note','striped-flea-beetle'].includes(r.key)?'待核':'生态作用示例';
   note=roleNote+' 不能仅凭出现就判断需要干预。';
 }
 const ref=sources.map(([name,section])=>'UC IPM · '+name+' · '+section).join(' / ');
 const url=sources.map(([, ,p])=>'https://ipm.ucanr.edu/'+p).join(' ');
 return {state,ref,url,note,row:[position,r.name,r.latin,field,String(r[field]),state,note,ref,url]};
}
