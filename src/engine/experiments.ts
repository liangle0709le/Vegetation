// ============================================================================
// 探究实验模板库
// 对齐《义务教育科学课程标准（2022年版）》[11] 的探究实践流程：
// 提出问题 → 作出假设 → 设计实验（控制变量）→ 收集证据 → 得出结论
// 每个模板都是真实农学问题，结论有文献支撑。
// ============================================================================

import type { TrialConfig, WeatherControl } from './trialEngine';

export type ExperimentCollegeId = 'agronomy' | 'plant-protection' | 'horticulture';

export interface ExperimentTemplate {
  id: string;
  colleges: ExperimentCollegeId[];
  title: string;
  icon: string;
  question: string;            // 研究问题
  hypothesisPrompt: string;    // 假设引导（学生先写下自己的预测）
  background: string;          // 科学背景（含文献角标）
  variables: {
    independent: string;       // 自变量（每组不同）
    controlled: string[];      // 控制变量（全组相同）
    dependent: string[];       // 因变量（要测量记录的）
  };
  groups: TrialConfig[];       // 实验组配置
  weatherCtrl: WeatherControl; // 共享天气控制（所有组跑同一条天气序列 = 控制变量）
  durationDays: number;
  observationPoints: string[]; // 观察要点（引导学生看哪里）
  conclusionGuide: string;     // 结论引导
  curriculumTags: string[];    // 课标核心素养标签
  gradeBand: string;           // 建议学段
  difficulty: 1 | 2 | 3;
}

const seasonal = (over: Partial<WeatherControl> = {}): WeatherControl => ({
  mode: 'seasonal', tempOffset: 0, rainfallScale: 1, sunlightPct: 70, ...over,
});

export const EXPERIMENT_TEMPLATES: ExperimentTemplate[] = [
  {
    id: 'thermal-time-law',
    colleges: ['agronomy'],
    title: '积温法则：作物日历由"温度累计"决定',
    icon: '🌡️',
    question: '同一品种在偏冷、正常、偏暖三种年份里，哪一天抽穗？决定它的是日历天数还是积温？',
    hypothesisPrompt: '我猜：三组水稻抽穗的日历天数（相同/不同），但抽穗时的累计有效积温（相同/不同）。',
    background: '作物发育速率由温度驱动：高于生物学下限温度的"有效温度"逐日累积，达到固定总和才进入下一发育期——这就是有效积温法则 A=∑(Ti−B) [1][9]。如果法则成立，冷年抽穗晚、暖年抽穗早，但三者抽穗时的积温应该几乎相等。',
    variables: {
      independent: '生长季温度水平（偏冷 −3℃ / 正常 / 偏暖 +3℃）',
      controlled: ['同一品种（水稻）', '同为水田、按需灌溉', '施肥量相同 65%', '同一条天气序列（随机种子相同）', '同一天播种'],
      dependent: ['抽穗（进入阶段3）所经历的日历天数', '抽穗时的累计有效积温 ℃·d'],
    },
    groups: [
      { crop: 'rice', terrain: 'paddy', fertilizer: 65, irrigated: true, sowDoy: 157, label: 'A组 · 偏冷年(−3℃)', weatherOverride: { tempOffset: -3 } },
      { crop: 'rice', terrain: 'paddy', fertilizer: 65, irrigated: true, sowDoy: 157, label: 'B组 · 正常年(对照)' },
      { crop: 'rice', terrain: 'paddy', fertilizer: 65, irrigated: true, sowDoy: 157, label: 'C组 · 偏暖年(+3℃)', weatherOverride: { tempOffset: 3 } },
    ],
    weatherCtrl: seasonal(),
    durationDays: 130,
    observationPoints: [
      '观察三条"累计有效积温"曲线：哪组爬升最快？',
      '记录每组"进入抽穗开花期"事件的日历天数，填入实验记录表',
      '对比三组抽穗时的累计积温数值——它们相差大吗？',
    ],
    conclusionGuide: '比较三组抽穗天数与抽穗积温：天数差异大而积温差异小，即验证"发育进程由有效积温决定"的法则 [1]。这正是农民用积温预测播种—收获期、气象台发布物候预报的科学基础。',
    curriculumTags: ['科学思维·模型建构', '探究实践', '跨学科概念：稳定与变化'],
    gradeBand: '初中 7~9 年级 / 高中地理·生物拓展',
    difficulty: 1,
  },
  {
    id: 'vernalization-mystery',
    colleges: ['agronomy'],
    title: '春化之谜：为什么冬小麦必须"过冬"才能抽穗',
    icon: '❄️',
    question: '同样是冬小麦，秋播能正常抽穗结实，春播会发生什么事？',
    hypothesisPrompt: '我猜：春播的冬小麦（能/不能）抽穗，因为……',
    background: '冬性作物必须经历一段持续低温才能从营养生长转入生殖生长，这一现象叫"春化作用"：半冬性小麦需要 0~7℃ 低温累积 20~30 天 [5]。未通过春化的麦苗会一辈子停留在分蘖状态，"只长叶子不抽穗"。',
    variables: {
      independent: '播种季节（秋播 寒露 vs 春播 惊蛰）',
      controlled: ['同一品种（半冬性冬小麦）', '同为旱地、按需灌溉', '施肥量相同', '相同的模拟天数与随机扰动种子'],
      dependent: ['是否进入拔节期（阶段2）', '最终发育阶段与预估产量', '春化天数累计'],
    },
    groups: [
      { crop: 'wheat', terrain: 'dryland', fertilizer: 65, irrigated: true, sowDoy: 280, label: 'A组 · 寒露秋播(对照)' },
      { crop: 'wheat', terrain: 'dryland', fertilizer: 65, irrigated: true, sowDoy: 65, label: 'B组 · 惊蛰春播' },
    ],
    weatherCtrl: seasonal(),
    durationDays: 230,
    observationPoints: [
      'A组会弹出"春化完成"事件——留意它发生在第几天、累计了多少低温天数',
      'B组（春播）的积温曲线同样在增长，但发育阶段卡在哪里？',
      '对比两组最终株高与产量：没有产量的"绿色草坪"是什么样的',
    ],
    conclusionGuide: '春播小麦即使积温足够也无法拔节抽穗——因为它没经历过冬季低温，春化作用未完成 [5]。这解释了"冬天麦盖三层被，来年枕着馒头睡"的科学内涵，也说明为什么播种机不能违背季节规律。',
    curriculumTags: ['科学观念：结构与功能', '探究实践', '态度责任：尊重自然规律'],
    gradeBand: '初中 8~9 年级 / 高中生物（植物生理）',
    difficulty: 2,
  },
  {
    id: 'nitrogen-gradient',
    colleges: ['agronomy'],
    title: '氮肥梯度：肥料是不是越多越好？',
    icon: '🧪',
    question: '施肥量从严重不足到过量，玉米产量会怎样变化？存在"最佳施肥点"吗？',
    hypothesisPrompt: '我猜：产量随施肥量增加而（一直上升/先升后降/不变），因为……',
    background: '养分报酬递减律是农学基本规律：养分不足时增产显著，接近适宜量后边际收益递减，过量施肥反而造成徒长、倒伏、病害加重 [13]。高温高湿+高氮还会显著提高病虫害风险 [7]。',
    variables: {
      independent: '施肥量（10% / 55% / 80% / 100%）',
      controlled: ['同一作物（夏玉米）', '同为旱地、按需灌溉', '同一播期', '同一条天气序列'],
      dependent: ['最终预估产量 kg/亩', '病害风险峰值', '株高（徒长观察）'],
    },
    groups: [
      { crop: 'maize', terrain: 'dryland', fertilizer: 10, irrigated: true, sowDoy: 110, label: 'A组 · 极少肥(10%)' },
      { crop: 'maize', terrain: 'dryland', fertilizer: 55, irrigated: true, sowDoy: 110, label: 'B组 · 适量偏低(55%)' },
      { crop: 'maize', terrain: 'dryland', fertilizer: 80, irrigated: true, sowDoy: 110, label: 'C组 · 充足(80%)' },
      { crop: 'maize', terrain: 'dryland', fertilizer: 100, irrigated: true, sowDoy: 110, label: 'D组 · 过量(100%)' },
    ],
    weatherCtrl: seasonal(),
    durationDays: 120,
    observationPoints: [
      '产量柱状图：哪一组最高？是不是肥最多的 D 组？',
      'D组的病害风险曲线与其他组对比——高氮让植株更"娇气"了吗',
      '算一算"每多施一份肥多打多少粮"：这就是边际收益',
    ],
    conclusionGuide: '产量呈"先升后稳再降"的抛物线：缺乏时严重减产，适量区（55~85%）达到平台，过量后因病害徒长反而下降——这就是报酬递减律，也是农业上"测土配方施肥"的科学依据 [13]。',
    curriculumTags: ['科学思维：推理论证', '探究实践', '态度责任：绿色生产'],
    gradeBand: '小学高年级~初中（数据解读）/ 高中（经济学延伸）',
    difficulty: 1,
  },
  {
    id: 'terrain-mismatch',
    colleges: ['agronomy'],
    title: '水土错配：把水稻种进旱地、把小麦泡进水田',
    icon: '🌊',
    question: '作物对它的"立地环境"有多挑剔？错配的土地会怎样惩罚错误的种植决策？',
    hypothesisPrompt: '我猜：水稻在旱地会（），玉米在水田会（）。',
    background: '水稻是沼泽演化来的喜湿作物，根系有通气组织，一生大部分时间与水层为伴 [13]；小麦根系则最怕积水缺氧，连续 3 天近饱和就会发生渍害。因地制宜是种植决策的第一原则。',
    variables: {
      independent: '作物×地形组合（正配 vs 错配）',
      controlled: ['播种期相同', '施肥量相同 65%', '都不额外灌溉（看天吃饭）', '同一条天气序列'],
      dependent: ['水分胁迫天数', '渍害事件发生次数', '最终产量'],
    },
    groups: [
      { crop: 'rice', terrain: 'paddy', fertilizer: 65, irrigated: false, sowDoy: 157, label: 'A组 · 水稻×水田(正配)' },
      { crop: 'rice', terrain: 'dryland', fertilizer: 65, irrigated: false, sowDoy: 157, label: 'B组 · 水稻×旱地(错配)' },
      { crop: 'maize', terrain: 'dryland', fertilizer: 65, irrigated: false, sowDoy: 110, label: 'C组 · 玉米×旱地(正配)' },
      { crop: 'maize', terrain: 'paddy', fertilizer: 65, irrigated: false, sowDoy: 110, label: 'D组 · 玉米×水田(错配)' },
    ],
    weatherCtrl: seasonal(),
    durationDays: 160,
    observationPoints: [
      'B组的土壤水分曲线：旱地保不住水，水稻"口渴"时水分胁迫如何累积',
      'D组的事件列表：数一数发生几次"根系缺氧渍害"',
      '同种作物正配与错配的产量差——这就是"因地制宜"的经济价值',
    ],
    conclusionGuide: '水稻离水则旱胁迫频发、小麦泡水则渍害烂根——作物与立地的匹配是数千年农耕选择的结果 [13]。"水旱轮作"正是江南先民利用稻麦不同水分需求而发明的智慧。',
    curriculumTags: ['科学观念：适应与进化', '探究实践'],
    gradeBand: '小学高年级~初中',
    difficulty: 1,
  },
  {
    id: 'cold-dew-wind',
    colleges: ['agronomy'],
    title: '寒露风：一场" timed badly "的低温如何毁掉一季晚稻',
    icon: '🍂',
    question: '同样的水稻，早十天播种和晚二十天播种，秋收会有天壤之别吗？灾难是如何"掐点"发生的？',
    hypothesisPrompt: '我猜：晚播的水稻（能/不能）躲过寒露风，因为……',
    background: '寒露风是秋季冷空气造成的低温冷害：籼型杂交晚稻在抽穗扬花期遭遇连续 3 天日均温 ≤22℃，就会颖花不育、空壳率大增 [3][4]。关键不在"冷不冷"，而在"冷的时候作物是否正处在最敏感的抽穗扬花期"。',
    variables: {
      independent: '播种日期（芒种正季 vs 夏至晚播）',
      controlled: ['同一品种（水稻）', '同为水田、按需灌溉', '施肥相同', '相同的季节气候背景与随机种子'],
      dependent: ['抽穗期对应的日历日期', '抽穗期是否遭遇连续≤22℃低温', '最终产量对比'],
    },
    groups: [
      { crop: 'rice', terrain: 'paddy', fertilizer: 65, irrigated: true, sowDoy: 157, label: 'A组 · 芒种正季播种' },
      { crop: 'rice', terrain: 'paddy', fertilizer: 65, irrigated: true, sowDoy: 188, label: 'B组 · 小暑晚播(冒险)' },
    ],
    weatherCtrl: seasonal(),
    durationDays: 150,
    observationPoints: [
      '两组抽穗日相差多少天？（积温法则告诉我们：大约就是播期差）[1]',
      'B组抽穗时已是深秋——盯着事件列表里的"寒露风"红色警报',
      '对比产量："误了农时"的代价用数字说话',
    ],
    conclusionGuide: '晚播使抽穗扬花期撞上深秋低温窗口，寒露风导致颖花不育、严重减产 [3][4]——这就是"不违农时"的科学本质：作物安全齐穗期是农事历法的第一优先级。',
    curriculumTags: ['科学思维：推理论证', '态度责任：粮食安全'],
    gradeBand: '初中 / 高中地理（农业区位）',
    difficulty: 2,
  },
  {
    id: 'mulch-greenhouse',
    colleges: ['horticulture'],
    title: '地膜与大棚：设施农业如何"偷"来热量',
    icon: '🏠',
    question: '同一个寒冬，露地、地膜、小拱棚里的油菜，谁能安全越冬？设施到底"值"多少温度？',
    hypothesisPrompt: '我猜：三种设施条件下油菜越冬存活表现排序是（ ）>（ ）>（ ）。',
    background: '地膜覆盖能提高地温约 2℃、减少水分蒸发；拱棚的增温效果更强 [1]。多升的这几度温度，在寒冬里往往就是"冻死与活着"的分界线——但设施内高湿环境也更容易诱发病害 [7]。',
    variables: {
      independent: '栽培设施（露地 / 地膜覆盖 / 小拱棚）',
      controlled: ['同一作物（甘蓝型油菜）', '同一播期', '施肥相同、按需灌溉', '同一条冬季天气序列'],
      dependent: ['霜冻事件发生次数与损伤', '最终健康度', '病害风险对比'],
    },
    groups: [
      { crop: 'rapeseed', terrain: 'dryland', fertilizer: 65, irrigated: true, sowDoy: 280, label: 'A组 · 露地(对照)' },
      { crop: 'rapeseed', terrain: 'mulch', fertilizer: 65, irrigated: true, sowDoy: 280, label: 'B组 · 地膜覆盖' },
      { crop: 'rapeseed', terrain: 'greenhouse', fertilizer: 65, irrigated: true, sowDoy: 280, label: 'C组 · 小拱棚' },
    ],
    weatherCtrl: seasonal(),
    durationDays: 150,
    observationPoints: [
      '数一遍三组的"霜冻"红色事件：设施到底挡掉了几次冻害？',
      '看有效积温日增量：棚内每天多攒几度积温？',
      'C组病害风险是否更高？——设施不是免费的午餐',
    ],
    conclusionGuide: '地膜与拱棚通过增温保墒显著减少冻害、加快积温累积，实现"错峰上市/安全越冬" [1]；但高湿环境提高病害风险，需要通风管理配合——技术措施永远是收益与代价的权衡。',
    curriculumTags: ['科学观念：技术与社会', '探究实践'],
    gradeBand: '小学高年级~初中',
    difficulty: 1,
  },
  {
    id: 'dry-hot-wind',
    colleges: ['agronomy'],
    title: '干热风：灌浆期的"隐形收割机"',
    icon: '🔥',
    question: '小麦灌浆后期最怕的不是下雨而是"又干又热又刮风"？一个干热风过程能吹掉多少产量？',
    hypothesisPrompt: '我猜：干热风使小麦减产主要通过（冻坏/缺水逼熟/吹倒）实现。',
    background: '干热风是高温（日最高≥30℃）、低湿（相对湿度≤30%）并伴有一定风力的灾害性天气 [6]。灌浆乳熟期的小麦遭遇后蒸腾过旺、根系吸水跟不上，籽粒被逼"青枯早熟"，千粒重大幅下降。',
    variables: {
      independent: '灌浆期天气剧本（正常年 vs 干热风频发年）',
      controlled: ['同一品种（冬小麦）', '秋播、旱地、均不灌溉（雨养）', '施肥相同', '同一随机种子'],
      dependent: ['灌浆期（阶段4）遭遇的干热风次数', '最终产量与千粒重表现', '健康曲线尾部形态'],
    },
    groups: [
      { crop: 'wheat', terrain: 'dryland', fertilizer: 65, irrigated: false, sowDoy: 280, label: 'A组 · 正常年(对照)' },
      { crop: 'wheat', terrain: 'dryland', fertilizer: 65, irrigated: false, sowDoy: 280, label: 'B组 · 干热风年(暖干)', weatherOverride: { tempOffset: 4, rainfallScale: 0.35 } },
    ],
    weatherCtrl: seasonal(),
    durationDays: 230,
    observationPoints: [
      'B组在小满前后（灌浆期）的高温低湿日数——这正是干热风指标的温度门槛 [6]',
      '两组健康曲线尾部：B组是否出现"断崖式"下跌',
      '思考：为什么灌溉能部分缓解干热风？（蒸腾水分补给）',
    ],
    conclusionGuide: '干热风通过"高温+低湿+风"三重作用加剧蒸腾失水，使小麦灌浆不足、千粒重下降 [6]。防御措施如灌浆期浇水、喷施叶面肥，本质都是帮作物守住水分平衡。',
    curriculumTags: ['科学思维：因果分析', '态度责任：防灾减灾'],
    gradeBand: '初中 / 高中地理',
    difficulty: 3,
  },

  {
    id: 'disease-climate-window',
    colleges: ['plant-protection'],
    title: '病害的气象窗口',
    icon: '🍂',
    question: '稻瘟病不是"运气"——它在什么样的温湿度组合下暴发？能否用气象条件预测？',
    hypothesisPrompt: '我猜：稻瘟病在（ ）℃左右、湿度（ ）的环境下最容易暴发。',
    background: '稻瘟病菌孢子萌发需要叶面水膜持续6-8小时、最适温度25-28℃、相对湿度90%以上 [15]。促病气象指标：日均温20-30℃、日最低温<20℃、RH≥90%、日照≤1h、降水≥1mm——同时满足即为适宜致病日。温度太高或太干，病菌都无法侵入。',
    variables: {
      independent: '天气型（正常年 vs 阴雨寡照年）',
      controlled: ['同一水稻品种', '芒种播种、水田、按需灌溉', '施肥相同', '同一随机种子'],
      dependent: ['稻瘟病发病事件次数与日期', '发病时的温湿度组合', '最终产量对比'],
    },
    groups: [
      { crop: 'rice', terrain: 'paddy', fertilizer: 65, irrigated: true, sowDoy: 157, label: 'A组 · 正常年' },
      { crop: 'rice', terrain: 'paddy', fertilizer: 65, irrigated: true, sowDoy: 157, label: 'B组 · 阴雨寡照年', weatherOverride: { rainfallScale: 1.8, sunlightPct: 35 } },
    ],
    weatherCtrl: { mode: 'seasonal', tempOffset: 0, rainfallScale: 1, sunlightPct: 70 },
    durationDays: 130,
    observationPoints: [
      '翻开事件日志：找到"稻瘟病（Magnaporthe oryzae）发病"记录，看它出现在什么节气？',
      '对比两组病害事件次数：阴雨寡照年多几倍？',
      '用百科查稻瘟病词条：对比你实验中发病日的温湿度，是否符合25-28℃+RH90%的文献条件 [15]？',
    ],
    conclusionGuide: '病害暴发是"感病寄主×病原×适宜环境"三要素的交集（病害三角 [25]）。气象预报能预警病害，因为病原菌的侵染条件是可测量、可预测的——这就是"病虫害气象测报"的科学原理 [15][28]。',
    curriculumTags: ['科学思维', '探究实践', '跨学科：生物×气象'],
    gradeBand: '初中/高中',
    difficulty: 2,
  },
  {
    id: 'insect-degree-days',
    colleges: ['plant-protection'],
    title: '虫子的积温时钟',
    icon: '🐛',
    question: '棉铃虫什么时候羽化、什么时候进入幼虫危害期——虫子也遵守积温法则吗？',
    hypothesisPrompt: '我猜：温度越高，棉铃虫完成一代的时间越（ ），因为（ ）。',
    background: '昆虫是变温动物：发育速度几乎完全由温度驱动。棉铃虫卵期发育起点9.43℃需积温31.5日度、幼虫期12.27℃需200.8日度、蛹期14.24℃需129.6日度 [21]——这就是测报站预测"何时打药"的原理：数积温，而不是数日历。',
    variables: {
      independent: '气温偏移（偏冷-3℃ / 正常 / 偏暖+3℃）',
      controlled: ['同一棉花作物', '播种期、旱地、灌溉相同', '同一随机种子'],
      dependent: ['棉铃虫"进入幼虫期"事件的出现日期', '各组到达同一虫态的天数差异', '事件发生时的累计积温'],
    },
    groups: [
      { crop: 'cotton', terrain: 'dryland', fertilizer: 65, irrigated: true, sowDoy: 110, label: 'A组 · 偏冷(-3℃)', weatherOverride: { tempOffset: -3 } },
      { crop: 'cotton', terrain: 'dryland', fertilizer: 65, irrigated: true, sowDoy: 110, label: 'B组 · 正常' },
      { crop: 'cotton', terrain: 'dryland', fertilizer: 65, irrigated: true, sowDoy: 110, label: 'C组 · 偏暖(+3℃)', weatherOverride: { tempOffset: 3 } },
    ],
    weatherCtrl: { mode: 'seasonal', tempOffset: 0, rainfallScale: 1, sunlightPct: 70 },
    durationDays: 150,
    observationPoints: [
      '事件日志找"虫情：棉铃虫进入若虫/幼虫期"——三组各在第几天？',
      '偏暖组的虫害事件提前了几天？这与作物积温法则实验的发现一致吗？',
      '思考：为什么测报站用积温而不是日历预测虫害发生期？[21][25]',
    ],
    conclusionGuide: '有效积温法则对植物和变温动物同样适用——完成一个发育阶段需要的积温基本恒定。气候变暖不只是"天气变热"，它意味着虫害每年多发生一代、发生期提前——这是昆虫学应对气候变化的核心议题 [21][22]。',
    curriculumTags: ['科学思维', '探究实践', '社会责任：气候变化'],
    gradeBand: '初中/高中',
    difficulty: 3,
  },
  {
    id: 'orchard-disease-rain',
    colleges: ['plant-protection', 'horticulture'],
    title: '果园雨季与黑星病',
    icon: '🍐',
    question: '梨树黑星病为什么总在雨季暴发？春季第一场透雨和病害流行的关系是什么？',
    hypothesisPrompt: '我猜：降雨越（ ），梨黑星病越重，因为病菌孢子需要（ ）才能传播侵染。',
    background: '梨黑星病菌在病芽落叶上越冬，春季靠雨水把分生孢子溅到嫩叶上：阴雨持续48小时、雨量超5毫米、RH70%以上即侵染，最适温度15-20℃ [17]。幼叶高度感病——所以春季降雨早晚直接决定全年病情。',
    variables: {
      independent: '降水倍率（正常 vs 多雨年）',
      controlled: ['同一梨树', '春季萌芽期起算', '施肥相同', '同一随机种子'],
      dependent: ['黑星病/轮纹病发病事件次数', '首次发病日期与首场透雨的时间差', '果实产量（kg/亩）'],
    },
    groups: [
      { crop: 'pear', terrain: 'dryland', fertilizer: 65, irrigated: true, sowDoy: 60, label: 'A组 · 正常降雨' },
      { crop: 'pear', terrain: 'dryland', fertilizer: 65, irrigated: true, sowDoy: 60, label: 'B组 · 多雨年(×1.7)', weatherOverride: { rainfallScale: 1.7 } },
    ],
    weatherCtrl: { mode: 'seasonal', tempOffset: 0, rainfallScale: 1, sunlightPct: 70 },
    durationDays: 230,
    observationPoints: [
      '两组各自的第一个病害事件出现在什么节气？与降雨记录对照',
      '多雨年组病害事件多几次？产量差多少？',
      '拓展思考：为什么果农田间管理强调"清园"（清除落叶病果）？[17]',
    ],
    conclusionGuide: '病害循环的起点是初侵染源——雨水是传播媒介也是萌发条件。清园减少越冬菌量、雨季前预防喷药，都是针对病害循环环节的精准打断，而非盲目用药（IPM 综合治理思想 [25]）。',
    curriculumTags: ['科学思维', '探究实践', '生态农业观'],
    gradeBand: '初中/高中',
    difficulty: 2,
  },
];
