import React from 'react';
import { ArrowLeft, BookOpen, Building2, GraduationCap, ShieldAlert, Sprout, Warehouse } from 'lucide-react';
import type { CollegeId } from './courseDemoPresets';

export interface CollegeDirectoryItem {
  id: CollegeId;
  name: string;
  shortName: string;
  icon: string;
  tagline: string;
  summary: string;
  accentBorder: string;
  accentBg: string;
  accentBadge: string;
  accentButton: string;
  lessons: string[];
  featuredTool: string;
}

export const COLLEGE_DIRECTORY: CollegeDirectoryItem[] = [
  {
    id: 'agronomy',
    name: '农学院',
    shortName: '农学院',
    icon: '🌾',
    tagline: '作物栽培学与耕作学',
    summary: '聚焦大田粮食作物温光发育、群体质量调控与水肥耦合规律，直连四田平行对比推演。',
    accentBorder: 'border-emerald-400/45 hover:border-emerald-300',
    accentBg: 'from-emerald-950/75 via-slate-900/90 to-teal-950/55',
    accentBadge: 'bg-emerald-500/20 border-emerald-400/40 text-emerald-200',
    accentButton: 'bg-emerald-500/20 border-emerald-400/40 text-emerald-100 group-hover:bg-emerald-400 group-hover:text-slate-950',
    lessons: [
      '冬小麦春化作用与四田管理对比',
      '水稻“够苗晒田”控蘖与水旱错配',
      '夏玉米“卡脖旱”与水肥一体化',
    ],
    featuredTool: '含 3 门示范课 · 6 项探究实验 · 大田四田推演',
  },
  {
    id: 'plant-protection',
    name: '植物保护学院',
    shortName: '植保学院',
    icon: '🛡️',
    tagline: '植物病理学与农业昆虫学',
    summary: '围绕病害三角、气象流行窗口、昆虫有效积温世代测报与天敌控害（IPM）开展课堂演示。',
    accentBorder: 'border-amber-400/45 hover:border-amber-300',
    accentBg: 'from-amber-950/65 via-slate-900/90 to-orange-950/45',
    accentBadge: 'bg-amber-500/20 border-amber-400/40 text-amber-200',
    accentButton: 'bg-amber-500/20 border-amber-400/40 text-amber-100 group-hover:bg-amber-400 group-hover:text-slate-950',
    lessons: [
      '小麦赤霉病流行窗口与农业防治',
      '稻田害虫积温世代测报与天敌控害（IPM）',
    ],
    featuredTool: '含 2 门示范课 · 3 项探究实验 · 354 种生物百科',
  },
  {
    id: 'horticulture',
    name: '园艺学院',
    shortName: '园艺学院',
    icon: '🏡',
    tagline: '设施园艺学与保护地微气候调控',
    summary: '覆盖设施茄果、浆果、瓜类与十字花科保护地越冬保温、春季放风降湿与温室 3D 结构拆解。',
    accentBorder: 'border-sky-400/45 hover:border-sky-300',
    accentBg: 'from-sky-950/75 via-slate-900/90 to-indigo-950/50',
    accentBadge: 'bg-sky-500/20 border-sky-400/40 text-sky-200',
    accentButton: 'bg-sky-500/20 border-sky-400/40 text-sky-100 group-hover:bg-sky-400 group-hover:text-slate-950',
    lessons: [
      '设施番茄早春保温促早与春季放风防病',
      '高垄设施草莓越冬保温、破休眠与防渍',
      '设施架黄瓜放风降湿防霜霉与缺水化瓜',
      '十字花科油菜：小拱棚越冬保温与放风权衡',
    ],
    featuredTool: '含 4 门示范课 · 2 项探究实验 · 园艺四田推演 · 温室 3D 拆解',
  },
];

interface CollegeSelectorModalProps {
  open: boolean;
  onSelectCollege: (collegeId: CollegeId) => void;
  onBackToModeSelector: () => void;
  onSwitchToFreeMode: () => void;
}

const CollegeIcon: React.FC<{ id: CollegeId }> = ({ id }) => {
  if (id === 'agronomy') return <Sprout className="h-6 w-6 text-emerald-300" />;
  if (id === 'plant-protection') return <ShieldAlert className="h-6 w-6 text-amber-300" />;
  return <Warehouse className="h-6 w-6 text-sky-300" />;
};

export const CollegeSelectorModal: React.FC<CollegeSelectorModalProps> = ({
  open,
  onSelectCollege,
  onBackToModeSelector,
  onSwitchToFreeMode,
}) => {
  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="college-directory-heading"
      className="fixed inset-0 z-[95] flex items-center justify-center bg-slate-950/60 backdrop-blur-[3px] p-4 overflow-y-auto"
    >
      <div className="my-auto w-full max-w-5xl rounded-3xl border border-teal-400/35 bg-slate-900/92 p-5 sm:p-7 text-slate-100 shadow-[0_24px_80px_rgba(0,0,0,0.68)] backdrop-blur-xl">
        {/* 顶栏返回与标题 */}
        <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-800/80">
          <button
            type="button"
            onClick={onBackToModeSelector}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-800/80 px-3 py-1.5 text-xs font-semibold text-slate-200 hover:bg-slate-700 transition"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            返回模式选择
          </button>

          <div className="inline-flex items-center gap-1.5 rounded-full border border-teal-400/40 bg-teal-500/15 px-3 py-1 text-[11px] font-semibold text-teal-200">
            <Building2 className="h-3.5 w-3.5" />
            教学模式 · 学院课程子目录
          </div>

          <button
            type="button"
            onClick={onSwitchToFreeMode}
            className="rounded-xl border border-slate-700 bg-slate-800/70 px-3 py-1.5 text-xs font-medium text-slate-300 hover:bg-slate-700 hover:text-white transition"
          >
            ⇄ 切换自由模式
          </button>
        </div>

        {/* 主标题 */}
        <div className="mt-4 text-center space-y-1.5">
          <h1 id="college-directory-heading" className="text-xl sm:text-2xl font-bold tracking-wide text-white">
            请选择进入的学院目录
          </h1>
          <p className="mx-auto max-w-2xl text-xs sm:text-sm text-slate-300 leading-relaxed">
            三大专业学院课程已独立分栏，进入对应学院后将仅展示该学院专属课程与教案；授课中也可随时在顶部一键切换学院。
          </p>
        </div>

        {/* 三大学院卡片 */}
        <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-3">
          {COLLEGE_DIRECTORY.map((college) => (
            <button
              key={college.id}
              type="button"
              onClick={() => onSelectCollege(college.id)}
              className={`group flex flex-col justify-between rounded-2xl border bg-gradient-to-br p-4 sm:p-5 text-left transition-all hover:-translate-y-0.5 hover:shadow-[0_0_32px_rgba(45,212,191,0.2)] ${college.accentBorder} ${college.accentBg}`}
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-slate-950/60 border border-white/10">
                    <CollegeIcon id={college.id} />
                  </div>
                  <span className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${college.accentBadge}`}>
                    {college.lessons.length} 门课程
                  </span>
                </div>

                <div>
                  <h2 className="text-lg font-bold text-white flex items-center gap-1.5">
                    <span>{college.icon}</span>
                    <span>{college.name}</span>
                  </h2>
                  <div className="mt-0.5 text-[11px] font-medium text-slate-300">{college.tagline}</div>
                  <p className="mt-2 text-xs leading-relaxed text-slate-300/95">{college.summary}</p>
                </div>

                <div className="rounded-xl border border-white/10 bg-slate-950/45 p-2.5 space-y-1.5">
                  <div className="flex items-center gap-1.5 text-[11px] font-semibold text-slate-200">
                    <BookOpen className="h-3.5 w-3.5 opacity-80" />
                    <span>院内专属课例</span>
                  </div>
                  <ul className="space-y-1 text-[11px] text-slate-300 leading-snug">
                    {college.lessons.map((lesson) => (
                      <li key={lesson} className="flex items-start gap-1.5">
                        <span className="text-teal-300 mt-0.5">•</span>
                        <span>{lesson}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>

              <div className="mt-4 space-y-2">
                <div className="text-[10px] text-slate-400">{college.featuredTool}</div>
                <div
                  className={`flex items-center justify-between rounded-xl border px-3 py-2 text-xs font-bold transition ${college.accentButton}`}
                >
                  <span className="flex items-center gap-1.5">
                    <GraduationCap className="h-4 w-4" />
                    进入{college.name}
                  </span>
                  <span>→</span>
                </div>
              </div>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};
