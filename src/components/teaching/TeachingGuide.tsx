import React, { useEffect, useState } from 'react';
import { ArrowLeft, ArrowRight, BookOpen, CheckCircle2, Sparkles, X } from 'lucide-react';

export type TeachingHighlightZone = 'none' | 'top' | 'left-hud' | 'right-dock';

interface TeachingGuideProps {
  open: boolean;
  onClose: () => void;
  onHighlightChange: (zone: TeachingHighlightZone) => void;
}

const STEPS: Array<{
  title: string;
  badge: string;
  zone: TeachingHighlightZone;
  body: string;
  tip: string;
}> = [
  {
    title: '1. 找到教学工具',
    badge: '导航总览',
    zone: 'top',
    body: '顶部导航已为您收口全部教学工具：「🎯 课程演示中心」按南农农学院/植保学院/园艺学院典型课例一键开讲；「📚 四田全周期推演」可任选 4 种作物看全周期变化；「🔬 探究实验室」做单变量控制实验；「📖 生物百科」与「🎓 学术背书」随时查 354 种病虫害与 36 篇文献公式。',
    tip: '手机点顶部「任务与视角」打开导航，也可以从这里切回自由模式。',
  },
  {
    title: '2. 对照四块田的长势',
    badge: '直观对比',
    zone: 'left-hud',
    body: '左侧竖排卡片实时显示 4 块田的生育阶段、叶面积指数（LAI）、健康度、病害风险与动态亩产。直接点击任意一张卡片，3D 镜头会一键推近该田块特写，直观观察叶色黄化、矮化、缺苗与倒伏差异！',
    tip: '手机点「任务与视角」选择田块特写或全景。大屏可在课程演示中心直接点击左侧田块卡片切换。',
  },
  {
    title: '3. 按节气推演，查看干预结果',
    badge: '讲台核心',
    zone: 'right-dock',
    body: '点「展开面板」选择学院和课例，调节播放速度，也可以点节气跳到指定日期。在「处方干预」里调整水肥或地块类型，再用事件轴和对比折线图查看四块田的变化。',
    tip: '遇到不熟的专业词（如 LAI、PVT、GDD），悬停或点击蓝色 ? 图标即可看到大白话释义。',
  },
  {
    title: '4. 收起看田，再回看总结表',
    badge: '投屏利器',
    zone: 'right-dock',
    body: '点「收起看田」，底栏会保留当前节气、推演天数和播放按钮。随时暂停镜头下的生长过程，点「展开面板」接着操作。推演结束后可在「总结表」对照四块田的产量与生育进程。',
    tip: '现在点击「开始使用」，直接体验南农《作物栽培学》冬小麦春化演示！',
  },
];

export const TeachingGuide: React.FC<TeachingGuideProps> = ({ open, onClose, onHighlightChange }) => {
  const [step, setStep] = useState(0);

  useEffect(() => {
    if (!open) {
      onHighlightChange('none');
      return;
    }
    onHighlightChange(STEPS[step]?.zone ?? 'none');
    return () => onHighlightChange('none');
  }, [open, step, onHighlightChange]);

  if (!open) return null;

  const current = STEPS[step];
  const isLast = step === STEPS.length - 1;

  const finish = () => {
    try {
      localStorage.setItem('farmland_teaching_guide_seen_v1', '1');
    } catch {
      // ignore storage errors
    }
    onHighlightChange('none');
    setStep(0);
    onClose();
  };

  return (
    <div className="pointer-events-auto fixed bottom-4 left-1/2 z-[92] max-h-[calc(100dvh-2rem)] overflow-y-auto overscroll-contain w-[min(32rem,calc(100vw-1.5rem))] -translate-x-1/2 rounded-2xl border-2 border-[#ff3d8b] bg-slate-950/95 p-4 text-slate-100 shadow-[0_0_45px_rgba(255,61,139,0.45)] backdrop-blur-xl">
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="inline-flex items-center gap-1 rounded-full bg-[#ff3d8b]/20 border border-[#ff3d8b]/60 px-2.5 py-0.5 text-[11px] font-bold text-pink-200">
            <BookOpen className="h-3.5 w-3.5" />
            教学模式使用指引 · {step + 1}/{STEPS.length}
          </span>
          <span className="rounded-full bg-slate-800 px-2 py-0.5 text-[10px] text-amber-300">
            {current.badge}
          </span>
        </div>
        <button
          type="button"
          onClick={finish}
          className="rounded-lg p-1 text-slate-400 hover:bg-slate-800 hover:text-white"
          aria-label="关闭教学指引"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <h3 className="mt-2.5 text-sm font-bold text-white flex items-center gap-1.5">
        <Sparkles className="h-4 w-4 text-pink-400 shrink-0" />
        {current.title}
      </h3>
      <p className="mt-1.5 text-xs leading-relaxed text-slate-200">{current.body}</p>
      <div className="mt-2 rounded-xl bg-slate-900/90 border border-slate-700/80 px-2.5 py-1.5 text-[11px] text-amber-200">
        💡 {current.tip}
      </div>

      {/* 步骤进度点与按钮 */}
      <div className="mt-3 flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5">
          {STEPS.map((_, i) => (
            <button
              key={i}
              type="button"
              onClick={() => setStep(i)}
              className={`h-2 rounded-full transition-all ${
                i === step ? 'w-6 bg-[#ff3d8b]' : 'w-2 bg-slate-700 hover:bg-slate-500'
              }`}
              aria-label={`跳到第 ${i + 1} 步`}
            />
          ))}
        </div>

        <div className="flex items-center gap-1.5">
          {step > 0 && (
            <button
              type="button"
              onClick={() => setStep((s) => s - 1)}
              className="inline-flex items-center gap-1 rounded-lg bg-slate-800 px-2.5 py-1.5 text-xs font-medium text-slate-200 hover:bg-slate-700"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              上一步
            </button>
          )}
          {!isLast ? (
            <button
              type="button"
              onClick={() => setStep((s) => s + 1)}
              className="inline-flex items-center gap-1 rounded-lg bg-[#ff3d8b] px-3 py-1.5 text-xs font-bold text-white hover:bg-pink-500"
            >
              下一步
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          ) : (
            <button
              type="button"
              onClick={finish}
              className="inline-flex items-center gap-1 rounded-lg bg-emerald-500 px-3 py-1.5 text-xs font-bold text-slate-950 hover:bg-emerald-400"
            >
              <CheckCircle2 className="h-3.5 w-3.5" />
              开始演示
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
