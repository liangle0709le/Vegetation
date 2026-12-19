import {houses} from './houses.js';

// Cite the printed page inside the FAO book. The PDF starts with 16 pages
// of front matter. Model-only rows identify visible layout, not performance.
export const fao='https://www.fao.org/4/i3284e/i3284e.pdf';
const page=(n,topic)=>['FAO 217 · 第 '+n+' 页 · '+topic,fao+'#page='+(n+16)];
const doi=(label,id)=>[label,'https://doi.org/'+id];
const paper=id=>doi(...houses[id][4]);
const model=['本项目 · 三维结构示意',''];
export const principles={
 layout:model,
 arch:page(38,'拱形连栋与覆盖材料'),glass:page(39,'玻璃温室与天窗'),
 screen:page(47,'防虫网与通风'),air:page(50,'风与温差'),roof:page(51,'屋顶通风口'),
 side:page(54,'侧窗与顶窗'),shade:page(70,'遮阳网'),fog:page(70,'雾化降温'),
 cool:page(71,'湿帘与风机'),heat:page(75,'热水供暖'),bench:page(76,'苗床和移动台'),
 layers:page(88,'多层覆盖与保温'),pc:page(89,'表 3 · 覆盖材料透光'),curtain:page(89,'保温幕'),
 drip:page(149,'滴灌管与滴头'),boom:page(334,'行走喷灌机'),string:page(384,'吊绳支撑'),
 north:paper('solar'),venlo:paper('glass'),saw:paper('sawtooth'),dome:paper('geodesic-dome'),
 film:['马萨诸塞大学 · 双层充气膜','https://ag.umass.edu/greenhouse-floriculture/fact-sheets/plastic-greenhouse-film-update'],
 solar:houses.photovoltaic[4],
 inverter:['美国能源部 · 逆变器','https://www.energy.gov/eere/solar/solar-integration-inverters-and-grid-services-basics'],
 led:doi('温室补光','10.1016/j.rser.2015.04.117'),mist:doi('气雾培原理','10.1104/pp.57.3.344'),
 tank:doi('水池蓄热','10.2480/agrmet.38.361'),
 lettuce:['作物图鉴 · 生菜莲座期','atlas.html?stage=rosette#lettuce'],
 tomato:['作物图鉴 · 番茄成熟期','atlas.html?stage=full#tomato']
};
const map={
 solar:{blanket:'curtain',film:'pc',backRoof:'layers',trusses:'arch',walls:'north',opRoom:'layout',lettuce:'lettuce',soil:'layout'},
 glass:{shading:'shade',roofVents:'venlo air',glazing:'glass pc',steelFrame:'glass roof',cooling:'cool',tomato:'tomato',rack:'string',foundation:'layout'},
 'plastic-arch':{film:'arch',shading:'shade',frame:'arch',ventilation:'side screen',irrigation:'drip',beds:'layout'},
 'multispan-film':{shading:'shade',roofVent:'roof',inflatableFilm:'film',frame:'arch roof',cooling:'cool',benches:'bench'},
 'pc-sheet':{roofVent:'roof',pcSheet:'layers pc',frame:'layout',shading:'shade curtain',boomIrrigation:'boom',heating:'heat'},
 sawtooth:{sawtoothVents:'saw air',roofFilm:'arch saw',frame:'arch',shading:'shade',fogCooling:'fog',crops:'bench'},
 photovoltaic:{pvArray:'solar',glazing:'solar pc',frame:'layout',ledGrow:'led',inverter:'inverter',mushroom:'layout'},
 'geodesic-dome':{crownVent:'roof air',outerShell:'dome pc',spaceFrame:'dome',aeroponics:'mist',thermalPool:'tank',baseRing:'layout'}
};
export function citations(id,key){
 if(!map[id])return [key==='tomato'?principles.tomato:key==='lettuce'?principles.lettuce:key==='soil'?['三维结构示意 · 种植畦',null]:houses[id][4]];
 return map[id][key].split(' ').map(k=>principles[k]);
}
// Students compare what is visible on the model with what requires records
// from an actual greenhouse. No sensor reading is inferred from the geometry.
export const evidenceTasks={
 'raised-bed':{key:'boards',visible:'畦土靠什么围住',measure:'下雨后土里还剩多少水',first:false,
   fact:'高畦可以用木板围成，土面高出周围地面。',check:'从外形看不出含水量，要查看土壤水分记录。'},
 'tomato-cage':{key:'rings',visible:'横圈围在植株的什么位置',measure:'这株番茄结的果实一共多重',first:true,
   fact:'笼形支架能支撑生长中的植株。',check:'要称出果实的重量，只看果实大小还不够。'},
 'wick-pot':{key:'wick',visible:'吸水绳的两端分别在哪里',measure:'一天有多少水沿绳子上升',first:false,
   fact:'自吸水花盆可以靠毛细作用把水从储水盆送到基质中。',check:'要查看一段时间内的水量变化，还得考虑水面蒸发。'},
 'low-tunnel':{key:'hoops',visible:'哪一排弯杆撑起了棚膜',measure:'今天中午棚内有多热',first:true,
   fact:'拱杆可以把覆盖物撑在作物上方。',check:'用温度计在棚内测量，不能从薄膜颜色判断温度。'},
 'shade-net':{key:'net',visible:'网下哪几面是敞开的',measure:'网下比网外少了多少光',first:false,
   fact:'遮阳网可以挡住部分阳光。',check:'需要在同一时刻测量网下和网外的光照。'},
 drip:{key:'emitter',visible:'出水口在菜叶上方还是根旁',measure:'每个滴头流出的水量是否相同',first:true,
   fact:'滴灌把水送到作物根部附近。',check:'分别收集相同时间内各滴头流出的水，再比较水量。'},
 solar:{key:'walls',visible:'后墙在棚的哪一边',measure:'昨晚棚内最低温是多少',first:true,
   fact:'日光温室的北墙可以储存热量，也能释放热量。',check:'要查一整夜的棚内温度记录。只看墙的厚薄，不能确定棚内最低温。'},
 glass:{key:'roofVents',visible:'天窗在屋顶的什么位置',measure:'开窗前后室温相差多少',first:false,
   fact:'文洛型温室可以用连续的屋顶通风窗进行自然通风。',check:'要记录开窗前后的室温。室外温度也可能变化，不能把温差全算在开窗上。'},
 'plastic-arch':{key:'ventilation',visible:'侧窗沿着棚的哪两侧展开',measure:'窗边的风速有多大',first:false,
   fact:'侧窗可以采用卷起开启的方式通风。',check:'要在窗边测风速，还要记下测量时侧窗开了多大。'},
 'multispan-film':{key:'frame',visible:'天沟位于哪两个拱顶之间',measure:'昨天流过天沟的雨水有多少',first:true,
   fact:'多个拱形棚顶相连，外面可以覆盖塑料薄膜。',check:'要查昨天从天沟流出的水量记录。模型只能帮助我们找出接水的位置。'},
 'pc-sheet':{key:'pcSheet',visible:'阳光板覆盖了哪些位置',measure:'实际有多少光穿过这块板',first:true,
   fact:'双层聚碳酸酯板是温室覆盖材料的一种。',check:'要在相同条件下比较板两侧的光照。屏幕上的亮度不能代替读数。'},
 sawtooth:{key:'sawtoothVents',visible:'高位窗开在屋面的什么位置',measure:'开窗后每分钟换了多少空气',first:false,
   fact:'研究人员可以用计算机模拟锯齿形温室里的空气流动。',check:'要查实际的通风量，还要记录开窗大小和室外风速。'},
 photovoltaic:{key:'pvArray',visible:'哪些屋面铺了光伏板',measure:'今天实际发了多少电',first:true,
   fact:'农业生产和光伏发电可以利用同一块土地。',check:'要查当天的发电量记录。只数光伏板，无法知道今天的发电量。'},
 'geodesic-dome':{key:'spaceFrame',visible:'骨架拼出了什么形状',measure:'穹顶里各处的光照是否一样强',first:false,
   fact:'测地线穹顶的曲面由许多三角形单元拼成。',check:'要在同一时刻比较不同位置的光照读数。骨架对称，不能证明各处都一样亮。'}
};
export function houseRows(){
 return [['设施','部件','说明','原理出处或示意范围','链接','适用范围','模型观察题','实测题','文献要点','怎样核实'],...Object.entries(houses).flatMap(([id,[name,,,,,parts]])=>
   Object.entries(parts).map(([key,[title,text]])=>{
     const refs=citations(id,key),q=evidenceTasks[id];
     const task=q.key===key?[q.visible,q.measure,q.fact,q.check]:['','','',''];
     return [name,title,text,refs.map(r=>r[0]).join(' / '),refs.map(r=>r[1]).join(' '),
       refs[0][1]?'按原理或图鉴作示意，模型布局和尺寸非实测。':'只描述本项目模型布局。',...task];
   }))];
}
