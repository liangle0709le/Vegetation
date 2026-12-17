import React, { useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Compass,
  Layers,
  MousePointerClick,
  Sparkles,
  SunMoon,
  X,
} from 'lucide-react';

export type PresetScenarioId =
  | 'underground'
  | 'autumn_harvest'
  | 'spring_blossom'
  | 'winter_greenhouse'
  | 'mismatch_lesson';

export type HighlightZone = 'none' | 'bottom' | 'top' | 'right' | 'left';

interface OnboardingProps {
  isOpen: boolean;
  onClose: () => void;
  onHighlightChange: (zone: HighlightZone) => void;
  onApplyScenario: (scenario: PresetScenarioId) => void;
  onDemoNightToggle: () => void;
  onOpenScienceModal: () => void;
  onStartAdvancedTutorial: () => void;
}

export const SCENARIO_CARDS: Array<{
  id: PresetScenarioId;
  badge: string;
  title: string;
  desc: string;
}> = [
  {
    id: 'underground',
    badge: '地下找一找',
    title: '地下长的都是根吗？',
    desc: '提起四种作物，再点“四田对照”辨认地下部分。',
  },
  {
    id: 'spring_blossom',
    badge: '🌸 春日盛景',
    title: '油菜花与麦秆',
    desc: '找出正在开花的油菜和正在拔节的小麦。',
  },
  {
    id: 'autumn_harvest',
    badge: '🌾 金秋丰稔',
    title: '收获器官',
    desc: '找一找水稻和玉米的籽粒分别长在哪里。',
  },
  {
    id: 'winter_greenhouse',
    badge: '❄️ 对照实验',
    title: '露地与拱棚',
    desc: '比较前两块玉米田，哪些条件相同？哪一项不同？',
  },
  {
    id: 'mismatch_lesson',
    badge: '水旱对照',
    title: '水田与旱地',
    desc: '比较两对田。哪一对种的是水稻？哪一对种的是小麦？',
  },
];

export const OnboardingGuide: React.FC<OnboardingProps> = ({
  isOpen,
  onClose,
  onHighlightChange,
  onApplyScenario,
  onDemoNightToggle,
  onOpenScienceModal,
  onStartAdvancedTutorial,
}) => {
  const [step, setStep] = useState<number>(0);
  const [folded, setFolded] = useState(false);

  if (!isOpen) return null;

  const goToStep = (next: number) => {
    setStep(next);
    const zones: HighlightZone[] = ['none', 'top', 'bottom', 'right', 'left', 'none'];
    onHighlightChange(zones[next] || 'none');
  };

  const handleFinish = () => {
    setFolded(false);
    onHighlightChange('none');
    try {
      localStorage.setItem('farmland_onboarding_seen_v1', '1');
    } catch {
      // ignore storage errors
    }
    onClose();
  };

  return (
    <>
    {folded && <button type="button" className="guide-resume" aria-expanded={false} aria-controls="beginner-guide"
      onClick={() => setFolded(false)}>展开指引 · {step + 1}/6</button>}
    <div id="beginner-guide" data-folded={folded} className="fixed inset-0 z-[92] pointer-events-none flex items-center justify-center p-4">
      {/* Soft backdrop only on step 0 & final step so steps 1-4 let users see live 3D changes clearly! */}
      {(step === 0 || step === 5) && (
        <div
          className="fixed inset-0 bg-slate-950/65 backdrop-blur-xs pointer-events-auto"
          onClick={handleFinish}
        />
      )}

      <div
        className={`relative z-10 pointer-events-auto w-full max-w-md max-h-full overflow-y-auto rounded-3xl bg-slate-900/95 border-2 border-emerald-400/70 p-6 shadow-[0_0_50px_rgba(16,185,129,0.28)] backdrop-blur-md transition-all ${
          step === 1
            ? 'mt-16'
            : step === 2
            ? 'mb-24'
            : step === 3
            ? 'mr-auto ml-4 md:ml-12'
            : step === 4
            ? 'ml-auto mr-4 md:mr-12'
            : ''
        }`}
      >
        {/* Top progress bar & close */}
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-1.5">
            {[0, 1, 2, 3, 4, 5].map((idx) => (
              <button
                key={idx}
                onClick={() => goToStep(idx)}
                className={`h-1.5 rounded-full transition-all ${
                  idx === step
                    ? 'w-7 bg-emerald-400'
                    : idx < step
                    ? 'w-3 bg-emerald-500/50'
                    : 'w-3 bg-slate-700'
                }`}
                title={`第 ${idx + 1} 页`}
              />
            ))}
          </div>
          <button type="button" className="mobile-fold" aria-controls="beginner-guide" aria-expanded={true}
            onClick={() => setFolded(true)}>收起指引</button>
          <button
            onClick={handleFinish}
            className="text-xs text-slate-400 hover:text-white flex items-center gap-1 px-2 py-1 rounded-lg hover:bg-slate-800"
          >
            跳过指引 <X className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* STEP 0: Friendly Zero-Jargon Welcome */}
        {step === 0 && (
          <div className="space-y-4">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/20 border border-emerald-400/40 text-emerald-300 text-xs font-semibold">
              <Sparkles className="w-3.5 h-3.5" />
              零基础 30 秒快速上手
            </div>
            <h2 className="text-xl font-bold text-white leading-snug">
              欢迎来到《二十四节气·数字农田》🌾
            </h2>
            <p className="text-xs text-slate-200 leading-relaxed">
              别被农学名词吓到！你可以把这里当成一个<strong>“会呼吸的 3D 田园沙盘玩具”</strong>——不需要懂任何公式，只要动动鼠标换节气、换农田、开关水闸，就能亲眼看到庄稼是怎么顺应四时生长的。
            </p>
            <div className="grid grid-cols-3 gap-2 pt-1 text-center text-[11px]">
              <div className="p-2.5 rounded-2xl bg-slate-800/80 border border-slate-700/80">
                <div className="text-base mb-0.5">🖱️</div>
                <div className="font-semibold text-white">自由看沙盘</div>
                <div className="text-[10px] text-slate-400">拖拽旋转 / 滚轮缩放</div>
              </div>
              <div className="p-2.5 rounded-2xl bg-slate-800/80 border border-slate-700/80">
                <div className="text-base mb-0.5">🧩</div>
                <div className="font-semibold text-white">四块田随便换</div>
                <div className="text-[10px] text-slate-400">水田 / 旱垄 / 大棚</div>
              </div>
              <div className="p-2.5 rounded-2xl bg-slate-800/80 border border-slate-700/80">
                <div className="text-base mb-0.5">📜</div>
                <div className="font-semibold text-white">秒懂老农谚</div>
                <div className="text-[10px] text-slate-400">边玩边看科学解析</div>
              </div>
            </div>

            <div className="flex items-center gap-2 pt-2">
              <button
                onClick={() => goToStep(1)}
                className="flex-1 py-2.5 px-4 rounded-2xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs flex items-center justify-center gap-1.5 shadow-lg transition"
              >
                开始 4 步互动引导 <ArrowRight className="w-4 h-4" />
              </button>
              <button
                onClick={handleFinish}
                className="py-2.5 px-3.5 rounded-2xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs transition"
              >
                直接自由玩
              </button>
            </div>
          </div>
        )}

        {/* STEP 1: Camera & Day/Night ("看沙盘 & 日月更迭") */}
        {step === 1 && (
          <div className="space-y-3.5">
            <div className="flex items-center gap-2 text-amber-300 text-xs font-semibold">
              <SunMoon className="w-4 h-4" />
              第 1 / 4 步：转动视角 & 体验“日月更迭”
            </div>
            <h3 className="text-base font-bold text-white">看！天上的太阳、月亮和村里的灯火都会动</h3>
            <ul className="text-xs text-slate-200 space-y-1.5 leading-relaxed list-disc pl-4">
              <li>
                <strong>鼠标操作 3D 画面</strong>：按住<strong>左键拖动</strong>可旋转视角，<strong>滚轮</strong>拉近看稻穗细节，按住<strong>右键拖动</strong>平移画面。
              </li>
              <li>
                <strong>顶部工具栏（上方发光处）</strong>：拖动时间条就能让太阳落山、弯月升起；还可以一键切到「1~4号田」近景特写！
              </li>
            </ul>
            <button
              onClick={onDemoNightToggle}
              className="w-full py-2 px-3 rounded-xl bg-indigo-500/25 hover:bg-indigo-500/40 border border-indigo-400/60 text-indigo-200 text-xs font-semibold flex items-center justify-center gap-2 transition"
            >
              ✨ 点我立即试试：切换一次【白昼 ⇄ 星月灯火夜景】
            </button>
          </div>
        )}

        {/* STEP 2: Bottom 24 Solar Terms Timeline */}
        {step === 2 && (
          <div className="space-y-3.5">
            <div className="flex items-center gap-2 text-emerald-300 text-xs font-semibold">
              <Compass className="w-4 h-4" />
              第 2 / 4 步：拨动底部的“二十四节气”时间轴
            </div>
            <h3 className="text-base font-bold text-white">点一下不同节气，看四季风物流转</h3>
            <p className="text-xs text-slate-200 leading-relaxed">
              屏幕最下方（发光处）排列着从<strong>立春到大寒</strong>的 24 个节气。点击任意节气，气温、雨雪和太阳高度都会自动切换到对应时节；勾选<strong>“随节气自动推演生长阶段”</strong>后，四块田里的庄稼还会跟着节气发芽、开花、结穗！
            </p>
            <div className="grid grid-cols-2 gap-2">
              <button
                onClick={() => onApplyScenario('spring_blossom')}
                className="py-2 px-3 rounded-xl bg-emerald-500/20 hover:bg-emerald-500/35 border border-emerald-400/50 text-emerald-200 text-xs font-medium transition"
              >
                🌸 试切到「春分花海」
              </button>
              <button
                onClick={() => onApplyScenario('winter_greenhouse')}
                className="py-2 px-3 rounded-xl bg-sky-500/20 hover:bg-sky-500/35 border border-sky-400/50 text-sky-200 text-xs font-medium transition"
              >
                ❄️ 试切到「大雪飘雪」
              </button>
            </div>
          </div>
        )}

        {/* STEP 3: Right Panel — Swap Tiles & Crops */}
        {step === 3 && (
          <div className="space-y-3.5">
            <div className="flex items-center gap-2 text-lime-300 text-xs font-semibold">
              <Layers className="w-4 h-4" />
              第 3 / 4 步：右侧面板“给庄稼换房子、做实验”
            </div>
            <h3 className="text-base font-bold text-white">小白秒懂的 4 种农田板块玩法</h3>
            <div className="grid grid-cols-2 gap-1.5 text-[11px] text-slate-200">
              <div className="p-2 rounded-xl bg-slate-800/90">
                💧 <strong>水田板块</strong>：蓄水泡澡盆，<strong>水稻</strong>最爱，种麦子会淹烂根！
              </div>
              <div className="p-2 rounded-xl bg-slate-800/90">
                🌱 <strong>旱地高畦</strong>：带排水沟的高床，适合<strong>小麦/油菜/玉米</strong>。
              </div>
              <div className="p-2 rounded-xl bg-slate-800/90">
                🖤 <strong>地膜滴灌</strong>：给土盖“保温保水膜”，干旱天也不怕渴。
              </div>
              <div className="p-2 rounded-xl bg-slate-800/90">
                🏠 <strong>设施小拱棚</strong>：透明“暖气房”，下大雪也能保温防冻！
              </div>
            </div>
            <button
              onClick={() => onApplyScenario('mismatch_lesson')}
              className="w-full py-2 px-3 rounded-xl bg-rose-500/25 hover:bg-rose-500/40 border border-rose-400/60 text-rose-200 text-xs font-semibold transition"
            >
              ⚡ 点我做个反面实验：把小麦泡进水田会发生什么？
            </button>
          </div>
        )}

        {/* STEP 4: Left Panel & Wooden Signs — Science & Proverbs */}
        {step === 4 && (
          <div className="space-y-3.5">
            <div className="flex items-center gap-2 text-sky-300 text-xs font-semibold">
              <BookOpen className="w-4 h-4" />
              第 4 / 4 步：调节天气 & 点木牌读“农谚锦囊”
            </div>
            <h3 className="text-base font-bold text-white">知其然，更知老祖宗农谚背后的科学</h3>
            <p className="text-xs text-slate-200 leading-relaxed">
              在左侧面板（发光处）你可以扮演“老天爷”制造<strong>降雨、瑞雪或高温伏旱</strong>；随时点击农田中央的<strong>四块小木牌</strong>或<strong>「农谚解析」</strong>按钮，就能弹出通俗易懂的农学原理解读！
            </p>
            <button
              onClick={onOpenScienceModal}
              className="w-full py-2 px-3 rounded-xl bg-amber-500/25 hover:bg-amber-500/40 border border-amber-400/60 text-amber-200 text-xs font-semibold flex items-center justify-center gap-1.5 transition"
            >
              <MousePointerClick className="w-4 h-4" />
              点我打开当前节气的【农谚科学锦囊】看看
            </button>
          </div>
        )}

        {/* STEP 5: Choose a Fun Preset Scenario to Start! */}
        {step === 5 && (
          <div className="space-y-3.5">
            <div className="flex items-center gap-2 text-emerald-300 text-xs font-semibold">
              <CheckCircle2 className="w-4 h-4" />
              基础导览完成！想学深一点还是直接选剧本？
            </div>
            <button
              onClick={() => {
                handleFinish();
                onStartAdvancedTutorial();
              }}
              className="w-full py-2.5 px-3.5 rounded-2xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold text-xs shadow-lg flex items-center justify-center gap-1.5 transition"
            >
              🎓 继续开启【进阶实操课】：手把手学换田、换种与看数据 →
            </button>
            <p className="text-[11px] text-slate-300">
              或者直接点选一个趣味剧本开始玩（顶部随时可点「进阶实操课」）：
            </p>
            <div className="grid grid-cols-1 gap-2 max-h-60 overflow-y-auto pr-1">
              {SCENARIO_CARDS.map((sc) => (
                <button
                  key={sc.id}
                  onClick={() => {
                    onApplyScenario(sc.id);
                    handleFinish();
                  }}
                  className="p-2.5 rounded-2xl bg-slate-800/85 hover:bg-emerald-950/70 border border-slate-700 hover:border-emerald-400/70 text-left transition group"
                >
                  <div className="flex items-center justify-between mb-0.5">
                    <span className="text-xs font-bold text-white group-hover:text-emerald-300">
                      {sc.title}
                    </span>
                    <span className="text-[10px] px-2 py-0.5 rounded-full bg-slate-900 text-emerald-300">
                      {sc.badge}
                    </span>
                  </div>
                  <div className="text-[11px] text-slate-400 leading-snug">{sc.desc}</div>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Bottom Prev / Next Navigation for Steps 1..5 */}
        {step > 0 && (
          <div className="flex items-center justify-between pt-4 mt-3 border-t border-slate-800">
            <button
              onClick={() => goToStep(step - 1)}
              className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs flex items-center gap-1 transition"
            >
              <ArrowLeft className="w-3.5 h-3.5" /> 上一步
            </button>
            {step < 5 ? (
              <button
                onClick={() => goToStep(step + 1)}
                className="px-4 py-1.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs flex items-center gap-1 transition"
              >
                下一步 <ArrowRight className="w-3.5 h-3.5" />
              </button>
            ) : (
              <button
                onClick={handleFinish}
                className="px-4 py-1.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs transition"
              >
                开始自由探索 ✨
              </button>
            )}
          </div>
        )}
      </div>
    </div>
    </>
  );
};
