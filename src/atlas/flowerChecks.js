// General BBCH key, pp. 14 and 16. No species-specific percentage
// is inferred from a model of an individual flower or flower head.
const shoot=['07、09','先看芽是否打开，再找露出的绿色芽尖。芽刚露出时，叶片还可能卷着。'];
const seed=['09、10','把子叶刚刚破土和子叶完全展开分开记录。图中画的是子叶展开后的样子。'];
const leaves=['10、11','看第一批叶片从彼此分开到完全展开。挑同一个芽连续观察，别把不同枝条混在一起。'];
const bud=['51、55','找出能看见但还闭合的花蕾。等到可以分辨一朵朵花蕾时，再看它们有没有打开。'];
const opening=['59、60','花瓣尖露出时，花蕾还可能合着。看见第一批花真正打开，才记为开始开花。'];
const full=['65','模型展示一朵花充分展开的样子。通用表的盛花期指约一半的花开放，要观察一组花才能判断。'];
const head={
 sprout:seed,
 leaf:['10、11','先辨认子叶，再找随后展开的真叶。沿着叶柄看清一整片叶，不能按叶片的裂口计数。'],
 bud:['51','寻找尚未打开的小花序。观察外面包着它的绿色总苞，不要把总苞片当作花瓣。'],
 opening:['60','观察花序上最早展开的小花。外圈已经打开时，中心的小花还可能合着。'],
 full:['65','一个花头由许多小花组成。模型展示花头的外观。用通用表比较开花比例时，要先约定数哪些小花，不能只看外圈。']
};
const bulb={
 sprout:['07','观察鳞茎顶端是否已抽出新芽。记录刚出芽和叶片长开的不同时间。'],
 leaf:['10、11','看第一批叶片是否从挤在一起到彼此分开、逐渐展开。'],
 bud,opening:['60','看花被片有没有真正向外打开。可以分辨花蕾时，花还不一定开放。'],full
};
export const flowerChecks={
 rose:{sprout:shoot,leaf:['11','从叶柄和枝条相连的地方找整片复叶。几片小叶连在同一叶轴上，只算一片复叶。'],bud,opening,full},
 hibiscus:{sprout:shoot,leaf:leaves,bud,opening,full},
 lily:bulb,daffodil:bulb,
 lotus:{sprout:['07','从根状茎上找刚抽出的新芽。把卷着的嫩叶和已经舒展的叶片分开记录。'],
   leaf:['11','看同一片荷叶从卷着到舒展的过程。叶面已经展开才算展叶。'],bud,opening,full},
 cosmos:head,marigold:head,zinnia:head,
 daisy:{...head,sprout:shoot,leaf:leaves},
 poppy:{sprout:['11','在植株基部寻找第一片已经展开的真叶。模型展示幼苗，不能从叶片大小推算出苗日期。'],
   leaf:head.leaf,bud,opening,full}
};
