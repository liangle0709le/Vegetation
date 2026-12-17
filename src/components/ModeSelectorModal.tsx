import React from 'react';
import { Compass, GraduationCap, Presentation, Sprout } from 'lucide-react';

export type AppMode = 'teaching' | 'free';

interface ModeSelectorModalProps {
  open: boolean;
  onWheat: () => void;
  onSelectMode: (mode: AppMode) => void;
}

export const ModeSelectorModal: React.FC<ModeSelectorModalProps> = ({ open, onSelectMode, onWheat }) => {
  if (!open) return null;

  return (
    <div role="dialog" aria-modal="true" aria-labelledby="mode-heading" className="mode-picker fixed inset-0 z-[100] flex items-center justify-center bg-gradient-to-br from-emerald-950 via-slate-900 to-slate-950 backdrop-blur-[3px] p-4">
      <div className="mode-picker-card w-full max-w-4xl rounded-3xl border border-emerald-400/35 bg-slate-900/88 p-6 sm:p-8 text-slate-100 shadow-[0_24px_80px_rgba(0,0,0,0.65)] backdrop-blur-xl">
        {/* 顶部标题 */}
        <div className="text-center space-y-2">
          <div className="mx-auto inline-flex items-center gap-2 rounded-full border border-emerald-400/40 bg-emerald-500/15 px-3.5 py-1 text-xs font-medium text-emerald-300">
            <Sprout className="h-4 w-4" />
            二十四节气 · 3D 数字农田物候与农学演示引擎
          </div>
          <h1 id="mode-heading" className="text-2xl sm:text-3xl font-bold tracking-wide text-white">
            请选择您的使用模式
          </h1>
          <p className="mx-auto max-w-2xl text-xs sm:text-sm text-slate-300 leading-relaxed">
            基于南京农业大学 CropGrow 机理架构构建，支持 3D 作物形态变化与生理数据实时联动。随时可在顶部栏一键切换模式。
          </p>
        </div>

        <div className="flex flex-wrap justify-center gap-x-4 gap-y-1 mt-4 text-emerald-200 underline"><a href="./index.html">农业小课堂</a><a href="./atlas.html">作物图鉴</a><a href="./facilities.html">农业设施</a><a href="./terms.html">节气与农事</a></div>
        <button onClick={onWheat} className="mt-4 w-full rounded-xl bg-emerald-200 p-3 font-bold text-emerald-950 hover:bg-emerald-100">专题对照 · 冬小麦早播和晚播有什么区别？ →</button>
        <div className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-2">
          {/* 教学模式卡片 */}
          <button
            type="button"
            onClick={() => onSelectMode('teaching')}
            className="group relative flex flex-col justify-between rounded-2xl border border-teal-400/45 bg-gradient-to-br from-teal-950/75 via-slate-900/90 to-emerald-950/60 p-5 text-left transition-all hover:-translate-y-0.5 hover:border-teal-300 hover:shadow-[0_0_35px_rgba(45,212,191,0.28)]"
          >
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-teal-500/20 border border-teal-400/40 text-teal-300">
                  <Presentation className="h-6 w-6" />
                </div>
                <span className="rounded-full bg-teal-500/20 border border-teal-400/40 px-2.5 py-0.5 text-[11px] font-semibold text-teal-200">
                  推荐课堂投屏使用
                </span>
              </div>

              <div>
                <h2 className="text-lg font-bold text-white flex items-center gap-2">
                  🎓 课堂教学演示模式
                </h2>
                <p className="mt-1 text-xs leading-relaxed text-slate-300">
                  面向农学、植物保护、园艺等专业课程授课演示：按学院课程一键加载经典教案，大屏呈现 3D 作物长势变化与生理曲线。
                </p>
              </div>

              <ul className="space-y-1.5 text-xs text-slate-200 pt-1">
                <li className="flex items-start gap-2">
                  <span className="text-teal-400">•</span>
                  <span><strong>🎯 课程演示中心</strong>：南农农学院 / 植保学院 / 园艺学院代表课例一键演示</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-teal-400">•</span>
                  <span><strong>🔬 探究实验室 · 📖 生物百科 · 🎓 学术背书</strong>：354 种病虫害与 36 篇文献溯源</span>
                </li>
              </ul>
            </div>

            <div className="mt-5 flex items-center justify-between rounded-xl bg-teal-500/20 border border-teal-400/40 px-3.5 py-2.5 text-xs font-bold text-teal-100 group-hover:bg-teal-400 group-hover:text-slate-950 transition">
              <span className="flex items-center gap-1.5">
                <GraduationCap className="h-4 w-4" />
                进入教学模式
              </span>
              <span>→</span>
            </div>
          </button>

          {/* 自由模式卡片 */}
          <button
            type="button"
            onClick={() => onSelectMode('free')}
            className="group relative flex flex-col justify-between rounded-2xl border border-amber-400/35 bg-gradient-to-br from-slate-900/90 via-slate-900/85 to-amber-950/35 p-5 text-left transition-all hover:-translate-y-0.5 hover:border-amber-300 hover:shadow-[0_0_35px_rgba(251,191,36,0.22)]"
          >
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-amber-500/20 border border-amber-400/40 text-amber-300">
                  <Compass className="h-6 w-6" />
                </div>
                <span className="rounded-full bg-amber-500/15 border border-amber-400/35 px-2.5 py-0.5 text-[11px] font-semibold text-amber-200">
                  沉浸 3D 沙盘体验
                </span>
              </div>

              <div>
                <h2 className="text-lg font-bold text-white flex items-center gap-2">
                  🌾 自由探索沙盘模式
                </h2>
                <p className="mt-1 text-xs leading-relaxed text-slate-300">
                  极简清爽的 3D 农田自由沙盘，随心切换地形板块、作物、气象与二十四节气，直观感受不同管理决策对田间长势的即时反馈。
                </p>
              </div>

              <ul className="space-y-1.5 text-xs text-slate-200 pt-1">
                <li className="flex items-start gap-2">
                  <span className="text-amber-400">•</span>
                  <span><strong>🚜 四田自由搭建</strong>：水田 / 旱地高畦 / 地膜滴灌 / 小拱棚随心替换</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-amber-400">•</span>
                  <span><strong>🌤️ 天气与节气操控</strong>：一键晴雨雪旱、日月更迭、推进 7 天观察物候</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-amber-400">•</span>
                  <span><strong>✨ 趣味剧本 · 新手指引 · 进阶实操课</strong>：零门槛快速上手</span>
                </li>
              </ul>
            </div>

            <div className="mt-5 flex items-center justify-between rounded-xl bg-amber-500/20 border border-amber-400/40 px-3.5 py-2.5 text-xs font-bold text-amber-100 group-hover:bg-amber-400 group-hover:text-slate-950 transition">
              <span className="flex items-center gap-1.5">
                <Compass className="h-4 w-4" />
                进入自由模式
              </span>
              <span>→</span>
            </div>
          </button>
        </div>
      </div>
    </div>
  );
};
