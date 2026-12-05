import { ChevronDown, ChevronUp, Pause, Play, Table2, X } from 'lucide-react';

export function startWithFieldView() {
  return window.matchMedia('(max-width: 767px), (max-width: 1023px) and (max-height: 520px)').matches;
}

interface Props {
  title: string;
  lesson: string;
  term: string;
  day: number;
  days: number;
  panelId: string;
  folded: boolean;
  playing: boolean;
  onFold: () => void;
  onPlay: () => void;
  onSummary: () => void;
  onClose?: () => void;
}

export function TeachingDockHeader({ title, lesson, term, day, days, panelId, folded, playing, onFold, onPlay, onSummary, onClose }: Props) {
  return (
    <header className="teaching-dock-header">
      <div className="teaching-dock-caption">
        <strong>{folded ? lesson : title}</strong>
        <span>{term} · 第 {day} / {days} 天</span>
      </div>
      {folded ? (
        <button type="button" onClick={onPlay}>
          {playing ? <Pause size={15} /> : <Play size={15} />}
          {playing ? '暂停' : day === days ? '重播' : '播放'}
        </button>
      ) : (
        <button type="button" onClick={onSummary}><Table2 size={15} />总结表</button>
      )}
      <button type="button" className="teaching-dock-toggle" aria-expanded={!folded} aria-controls={panelId} onClick={onFold}>
        {folded ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
        {folded ? '展开面板' : '收起看田'}
      </button>
      {!folded && onClose && (
        <button type="button" aria-label="返回课程演示中心" onClick={onClose}><X size={15} /></button>
      )}
    </header>
  );
}
