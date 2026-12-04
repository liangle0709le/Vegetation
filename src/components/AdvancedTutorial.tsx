import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Award,
  BarChart3,
  Bug,
  CheckCircle2,
  CircleDot,
  GraduationCap,
  HeartPulse,
  Layers,
  Scale,
  Sprout,
  Stethoscope,
  ThermometerSun,
  X,
} from 'lucide-react';
import { PlotId, PlotState, SimulationState } from '../types/simulation';

export type GranularSpotlight =
  | 'none'
  | 'plot_tabs'
  | 'terrain_select'
  | 'crop_select'
  | 'water_fert'
  | 'telemetry_grid';

interface AdvancedTutorialProps {
  isOpen: boolean;
  simState: SimulationState;
  activePlotId: PlotId;
  onClose: () => void;
  onSpotlightChange: (target: GranularSpotlight) => void;
  onFocusPlot4: () => void;
  onSetupSickFieldChallenge: () => void;
}

type MetricKey = 'health' | 'yield' | 'gdd' | 'moisture_pest';

const METRIC_GUIDES: Record<
  MetricKey,
  {
    title: string;
    goodRange: string;
    meaning: string;
    howToFix: string;
  }
> = {
  health: {
    title: '💚 庄稼健康分（0 ~ 100 分）',
    goodRange: '健康区间：80 ~ 100 分（低于 30 分 3D 农田会逐渐出现枯萎倒伏植株！）',
    meaning:
      '反映庄稼有没有“生病或受苦”。温度太冷（冻害）、太热（热害）、旱作泡水烂根、或水稻干涸缺水都会大幅扣分。',
    howToFix:
      '对策：天冷就换【小拱棚】保温；水稻发黄就换【水田】并开水闸；麦子/玉米泡水发黄就赶紧换【旱地高畦】。',
  },
  yield: {
    title: '🌾 预计每亩收成（公斤/亩）',
    goodRange: '不同作物天生“体重”不同：水稻≈650kg、玉米≈620kg、小麦≈520kg、油菜籽≈210kg',
    meaning:
      '注意！油菜榨油籽粒轻，亩产 200 公斤已经是超级大丰收，不是减产哦！收成由“健康分 × 阳光充足度 × 施肥是否适中 × 成长阶段”共同决定。',
    howToFix:
      '对策：避免南排高秆玉米挡住北排阳光；把施肥量调在 60%~80% 的“黄金甜点区”产量最高！',
  },
  gdd: {
    title: '🌡️ 温暖积分 / 有效积温（°C·d）',
    goodRange: '积温达到下一阶段要求时，作物进入该阶段',
    meaning:
      '庄稼不是看日历长大的，而是靠每天攒“温暖积分”升级的！只有当天温度高于作物的“发芽底线温度”（如水稻/玉米需 >10°C，冬麦 >0°C）才能攒下积分。',
    howToFix:
      '对策：冬天温度低攒不到分？换上【地膜滴灌(+2.2°C)】或【设施小拱棚(+6.5°C)】就能帮庄稼加速攒分！',
  },
  moisture_pest: {
    title: '💧 土壤湿度 & 🐛 招虫率（0 ~ 100%）',
    goodRange: '水田宜 75%~95% 湿润，旱作宜 45%~70%；招虫率宜控制在 35% 以下',
    meaning:
      '农学植保铁律：【高温 + 土壤过湿 + 施肥过猛(>80%) / 大棚闷热】= 病虫害狂欢温床！招虫率飙红意味着极易爆发稻瘟病、赤霉病或菌核病。',
    howToFix:
      '对策：招虫率太高时，关掉多余的水闸、把超过 80% 的过量施肥降下来，盛夏高温时给大棚拆棚换露地通风！',
  },
};

export const AdvancedTutorial: React.FC<AdvancedTutorialProps> = ({
  isOpen,
  simState,
  activePlotId,
  onClose,
  onSpotlightChange,
  onFocusPlot4,
  onSetupSickFieldChallenge,
}) => {
  const [lesson, setLesson] = useState<number>(0);
  const [folded, setFolded] = useState(false);
  const [selectedMetric, setSelectedMetric] = useState<MetricKey>('health');
  const [challengeStarted, setChallengeStarted] = useState<boolean>(false);

  const activePlot: PlotState = simState.plots[activePlotId];
  const plot4: PlotState = simState.plots[3];

  useEffect(() => {
    if (!isOpen) {
      setFolded(false);
      onSpotlightChange('none');
      return;
    }
    const map: Record<number, GranularSpotlight> = {
      0: 'plot_tabs',
      1: 'terrain_select',
      2: 'crop_select',
      3: 'telemetry_grid',
      4: 'telemetry_grid',
    };
    onSpotlightChange(map[lesson] || 'none');
  }, [isOpen, lesson, onSpotlightChange]);

  if (!isOpen) return null;

  const handleClose = () => {
    onSpotlightChange('none');
    onClose();
  };

  // Live mission completion checks!
  const task0Done = activePlotId === 3;
  const task1Done = activePlot.terrainType === 'paddy';
  const task2Done =
    activePlot.cropType === 'rice' && activePlot.irrigated && activePlot.growthStage >= 3;
  const challengeSolved =
    challengeStarted &&
    plot4.healthScore >= 85 &&
    plot4.pestRisk <= 40 &&
    !plot4.terrainMismatchWarning;

  return (
    <div className="farmland-advanced relative z-20 pointer-events-auto rounded-3xl" data-folded={folded}>
      <div className="rounded-3xl bg-slate-900/95 border-2 border-amber-400/80 p-5 shadow-[0_0_45px_rgba(251,191,36,0.28)] backdrop-blur-md space-y-3.5">
        {/* Header & Lesson Progress */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="px-2.5 py-0.5 rounded-full bg-amber-500/25 border border-amber-400/50 text-amber-200 text-xs font-bold flex items-center gap-1">
              <GraduationCap className="w-3.5 h-3.5" />
              进阶农艺实操课 · {lesson + 1}/5
            </span>
          </div>
          <button type="button" className="mobile-fold" aria-expanded={!folded} aria-controls="advanced-task"
            onClick={() => setFolded(v => !v)}>{folded ? '展开任务' : '收起任务'}</button>
          <button
            onClick={handleClose}
            className="text-xs text-slate-400 hover:text-white flex items-center gap-1 px-2 py-0.5 rounded-lg hover:bg-slate-800"
          >
            退出教程 <X className="w-3.5 h-3.5" />
          </button>
        </div>

        <div id="advanced-task" className="space-y-3.5">
        {/* Progress Dots */}
        <div className="flex items-center gap-1.5">
          {['选试验田', '换农田样式', '换种子灌溉', '读懂4项数据', '拯救病田实战'].map(
            (label, idx) => (
              <button
                key={label}
                onClick={() => setLesson(idx)}
                className={`flex-1 py-1 rounded-lg text-[10px] font-medium transition truncate px-1 ${
                  idx === lesson
                    ? 'bg-amber-400 text-slate-950 font-bold'
                    : idx < lesson
                    ? 'bg-emerald-500/25 text-emerald-300 border border-emerald-500/40'
                    : 'bg-slate-800 text-slate-400'
                }`}
              >
                {idx + 1}.{label}
              </button>
            )
          )}
        </div>

        {/* LESSON 0: Select a Field Plot */}
        {lesson === 0 && (
          <div className="space-y-3">
            <h3 className="text-sm font-bold text-white">
              实操第 1 课：选定一块试验田并拉近镜头
            </h3>
            <p className="text-xs text-slate-200 leading-relaxed">
              整座数字农田分为 <strong>1~4 号四个独立试验小区</strong>（互不串水串肥，方便做对比实验）。请先在地块面板面板顶部（发光框处）点击选择 <strong>「4号田」</strong>，把它当作你的专属试验田！
            </p>

            <div
              className={`p-2.5 rounded-xl border text-xs flex items-center justify-between ${
                task0Done
                  ? 'bg-emerald-950/70 border-emerald-400/60 text-emerald-200'
                  : 'bg-slate-800/80 border-slate-700 text-amber-200'
              }`}
            >
              <span className="flex items-center gap-1.5 font-medium">
                {task0Done ? (
                  <>
                    <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                    已成功选中 4 号田！可以点“下一课”继续啦
                  </>
                ) : (
                  <>
                    <CircleDot className="w-4 h-4 text-amber-400 animate-pulse shrink-0" />
                    待完成：请点击地块面板顶部的「4号田」按钮
                  </>
                )}
              </span>
              {!task0Done && (
                <button
                  onClick={onFocusPlot4}
                  className="px-2.5 py-1 rounded-lg bg-amber-400 text-slate-950 font-bold text-[11px] shrink-0 hover:bg-amber-300"
                >
                  帮我定位
                </button>
              )}
            </div>
          </div>
        )}

        {/* LESSON 1: Swap Farmland Style */}
        {lesson === 1 && (
          <div className="space-y-2.5">
            <h3 className="text-sm font-bold text-white flex items-center gap-1.5">
              <Layers className="w-4 h-4 text-emerald-400" />
              实操第 2 课：亲手更换“农田样式”（因地制宜）
            </h3>
            <p className="text-xs text-slate-200 leading-relaxed">
              不同庄稼脾气不同，必须配对合适的农田底座！看地块面板发亮的 <strong>「① 换农田类型」</strong> 下拉菜单：
            </p>
            <div className="grid grid-cols-2 gap-1.5 text-[11px] text-slate-300">
              <div className="p-2 rounded-xl bg-slate-800/80 border border-slate-700">
                <strong className="text-sky-300">水田板块</strong>：带浅水层，种<strong>水稻</strong>专用
              </div>
              <div className="p-2 rounded-xl bg-slate-800/80 border border-slate-700">
                <strong className="text-amber-300">旱地高畦</strong>：12条沥水垄沟，种<strong>麦/油/玉</strong>不烂根
              </div>
              <div className="p-2 rounded-xl bg-slate-800/80 border border-slate-700">
                <strong className="text-purple-300">地膜滴灌</strong>：地温<strong>+2.2°C</strong>、锁水抗旱
              </div>
              <div className="p-2 rounded-xl bg-slate-800/80 border border-slate-700">
                <strong className="text-emerald-300">小拱棚板块</strong>：棚内<strong>+6.5°C</strong>，寒冬防冻神器
              </div>
            </div>

            <div
              className={`p-2.5 rounded-xl border text-xs flex items-center gap-2 ${
                task1Done
                  ? 'bg-emerald-950/70 border-emerald-400/60 text-emerald-200'
                  : 'bg-slate-800/80 border-slate-700 text-amber-200'
              }`}
            >
              {task1Done ? (
                <>
                  <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                  <span>
                    换田成功！看 3D 画面里这块田已经变成蓄水的<strong>水田板块</strong>啦（如果上面种着旱粮，还会立刻触发渍害红灯警告哦）！
                  </span>
                </>
              ) : (
                <>
                  <CircleDot className="w-4 h-4 text-amber-400 animate-pulse shrink-0" />
                  <span>
                    <strong>动手任务：</strong>请在地块面板发亮的下拉框中，把当前农田换成 <strong>「水田板块 (浅水蓄水)」</strong> 试试！
                  </span>
                </>
              )}
            </div>
          </div>
        )}

        {/* LESSON 2: Swap Crop Seeds & Manage Water/Stage */}
        {lesson === 2 && (
          <div className="space-y-2.5">
            <h3 className="text-sm font-bold text-white flex items-center gap-1.5">
              <Sprout className="w-4 h-4 text-lime-400" />
              实操第 3 课：换种子、开水闸、拉动生长阶段
            </h3>
            <p className="text-xs text-slate-200 leading-relaxed">
              良田配良种！刚才换好了水田，如果种着小麦或玉米就会烂根报警。现在请去地块面板发亮的 <strong>「② 换种植庄稼」</strong> 区域完成三件事：
            </p>
            <ol className="text-xs text-slate-200 space-y-1 list-decimal pl-4">
              <li>
                点击选择喜水的 <strong>「水稻」</strong> 种子；
              </li>
              <li>
                确认下方「田边水闸」处于蓝色的 <strong>「💧 放水中」</strong> 状态；
              </li>
              <li>
                拖动「③ 成长阶段」滑块到 <strong>阶段 3 或 阶段 4</strong>，观察水稻从青穗变成金黄低垂稻穗！
              </li>
            </ol>

            <div
              className={`p-2.5 rounded-xl border text-xs flex items-center gap-2 ${
                task2Done
                  ? 'bg-emerald-950/70 border-emerald-400/60 text-emerald-200'
                  : 'bg-slate-800/80 border-slate-700 text-amber-200'
              }`}
            >
              {task2Done ? (
                <>
                  <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                  <span>完美！144 丛金黄水稻正在水田里随微风摇曳，健康分也恢复满分绿灯啦！</span>
                </>
              ) : (
                <>
                  <CircleDot className="w-4 h-4 text-amber-400 animate-pulse shrink-0" />
                  <span>
                    待完成：在地块面板选中<strong>「水稻」</strong> + 开启<strong>「放水中」</strong> + 调至<strong>阶段 3/4</strong>
                  </span>
                </>
              )}
            </div>
          </div>
        )}

        {/* LESSON 3: How to Read the 4 Field Data Metrics! */}
        {lesson === 3 && (
          <div className="space-y-2.5">
            <h3 className="text-sm font-bold text-white flex items-center gap-1.5">
              <BarChart3 className="w-4 h-4 text-sky-400" />
              实操第 4 课：手把手教你读懂“农田 4 大体检指标”
            </h3>
            <p className="text-xs text-slate-300">
              地块面板下方发亮的 4 个数据格就是农田的<strong>“实时体检表”</strong>。点击下方 4 个按钮逐项看懂它们的门道：
            </p>

            {/* 4 Metric Tabs */}
            <div className="grid grid-cols-4 gap-1">
              {(
                [
                  ['health', '💚 健康分', HeartPulse],
                  ['yield', '🌾 亩收成', Scale],
                  ['gdd', '🌡️ 积温分', ThermometerSun],
                  ['moisture_pest', '💧 湿/虫率', Bug],
                ] as Array<[MetricKey, string, React.ElementType]>
              ).map(([key, label]) => (
                <button
                  key={key}
                  onClick={() => setSelectedMetric(key)}
                  className={`py-1.5 px-1 rounded-xl text-[11px] font-semibold transition border ${
                    selectedMetric === key
                      ? 'bg-sky-500/30 border-sky-400 text-white'
                      : 'bg-slate-800/80 border-slate-700 text-slate-300 hover:bg-slate-800'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>

            {/* Detailed Plain-Language Metric Explanation Card */}
            <div className="p-3 rounded-2xl bg-slate-950/85 border border-sky-500/30 space-y-1.5 text-xs">
              <div className="font-bold text-sky-300">{METRIC_GUIDES[selectedMetric].title}</div>
              <div className="text-[11px] px-2 py-0.5 rounded bg-emerald-500/15 text-emerald-300 inline-block">
                {METRIC_GUIDES[selectedMetric].goodRange}
              </div>
              <p className="text-slate-200 leading-relaxed text-[11px]">
                {METRIC_GUIDES[selectedMetric].meaning}
              </p>
              <p className="text-amber-200/90 leading-relaxed text-[11px] pt-1 border-t border-slate-800">
                💡 {METRIC_GUIDES[selectedMetric].howToFix}
              </p>
            </div>
          </div>
        )}

        {/* LESSON 4: Graduation Practical Challenge — Rescue a Sick Field! */}
        {lesson === 4 && (
          <div className="space-y-3">
            <h3 className="text-sm font-bold text-white flex items-center gap-1.5">
              <Stethoscope className="w-4 h-4 text-rose-400" />
              第 5 课 · 毕业实战考核：看数据“抢救受灾农田”！
            </h3>

            {!challengeStarted ? (
              <div className="space-y-2.5">
                <p className="text-xs text-slate-200 leading-relaxed">
                  学完了换田、换种和看数据，来检验一下成果吧！点击下方按钮，我会把 <strong>4号田</strong> 变成一块<strong>管理失误、指标飘红的重病麦田</strong>，请你通过观察它的体检数据把它救活！
                </p>
                <button
                  onClick={() => {
                    onSetupSickFieldChallenge();
                    setChallengeStarted(true);
                  }}
                  className="w-full py-2.5 px-4 rounded-2xl bg-rose-500 hover:bg-rose-400 text-slate-950 font-bold text-xs shadow-lg transition"
                >
                  🩺 生成“生病的 4 号田”，开始看数据诊断挑战！
                </button>
              </div>
            ) : challengeSolved ? (
              <div className="p-3.5 rounded-2xl bg-emerald-950/80 border-2 border-emerald-400 text-xs space-y-2">
                <div className="flex items-center gap-2 text-emerald-300 font-bold text-sm">
                  <Award className="w-5 h-5 text-amber-300" />
                  恭喜毕业！4 号田抢救成功（健康 {plot4.healthScore}分 · 招虫 {plot4.pestRisk}%）！
                </div>
                <p className="text-slate-200 leading-relaxed">
                  你已经完全掌握了<strong>“看健康分查立地错配、看湿度/招虫率控水减肥、按作物习性选农田板块”</strong>的核心方法，快去自由探索整座二十四节气农田吧！
                </p>
              </div>
            ) : (
              <div className="space-y-2 text-xs">
                <div className="p-2.5 rounded-xl bg-rose-950/70 border border-rose-500/50 text-rose-200 space-y-1">
                  <div className="font-bold">🚨 观察地块面板 4 号田的异常体检表：</div>
                  <div>
                    · 当前状态：健康仅 <strong>{plot4.healthScore} 分</strong>，招虫率高达{' '}
                    <strong>{plot4.pestRisk}%</strong>！
                  </div>
                  <div className="text-[11px] text-amber-200 pt-1">
                    🔍 <strong>抢救通关目标</strong>（将健康分救回 ≥85 分，招虫率降到 ≤40%）：
                    <br />
                    1. 怕涝的冬小麦被泡在了【水田】里 → 快换回<strong>【旱地高畦】</strong>并<strong>关掉水闸</strong>！
                    <br />
                    2. 施肥量高达 95% 招虫又烧苗 → 把<strong>施肥滑块降到 65% 左右</strong>！
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Footer Navigation */}
        <div className="flex items-center justify-between pt-2 border-t border-slate-800">
          <button
            onClick={() => setLesson((l) => Math.max(0, l - 1))}
            disabled={lesson === 0}
            className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 disabled:opacity-40 text-slate-200 text-xs flex items-center gap-1 transition"
          >
            <ArrowLeft className="w-3.5 h-3.5" /> 上一课
          </button>

          {lesson < 4 ? (
            <button
              onClick={() => setLesson((l) => Math.min(4, l + 1))}
              className="px-4 py-1.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold text-xs flex items-center gap-1 transition"
            >
              下一课 <ArrowRight className="w-3.5 h-3.5" />
            </button>
          ) : (
            <button
              onClick={handleClose}
              className="px-4 py-1.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs transition"
            >
              完成进阶课 ✨
            </button>
          )}
        </div>
        </div>
      </div>
    </div>
  );
};
