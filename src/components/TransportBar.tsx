import {
  Pause,
  Play,
  Redo2,
  SkipBack,
  SkipForward,
  Undo2,
  Volume2,
  VolumeX,
} from 'lucide-react';
import type { Translations } from '../i18n/translations';
import { formatTimecode } from '../lib/format';

interface TransportBarProps {
  t: Translations;
  playhead: number;
  totalDuration: number;
  isPlaying: boolean;
  canUndo: boolean;
  canRedo: boolean;
  allMuted: boolean;
  hasClips: boolean;
  onTogglePlay: () => void;
  onSkipStart: () => void;
  onSkipEnd: () => void;
  onStepBack: () => void;
  onStepForward: () => void;
  onUndo: () => void;
  onRedo: () => void;
  onToggleMuteAll: () => void;
}

export function TransportBar({
  t,
  playhead,
  totalDuration,
  isPlaying,
  canUndo,
  canRedo,
  allMuted,
  hasClips,
  onTogglePlay,
  onSkipStart,
  onSkipEnd,
  onStepBack,
  onStepForward,
  onUndo,
  onRedo,
  onToggleMuteAll,
}: TransportBarProps) {
  return (
    <div className="shrink-0 h-12 sm:h-[52px] px-2.5 sm:px-4 bg-white dark:bg-[#12151B] border-y border-[#E2E5EA] dark:border-[#232833] flex items-center justify-between gap-2">
      {/* Left: Timecode (tabular mono, unboxed) */}
      <div className="flex items-baseline gap-1.5 min-w-0 font-mono tabular-nums text-[12px] sm:text-[13px]">
        <span className="font-semibold text-[#111318] dark:text-[#F3F5F8]">
          {formatTimecode(playhead)}
        </span>
        <span className="text-[#8E96A4] dark:text-[#667085]">/</span>
        <span className="text-[#5C6370] dark:text-[#8E96A4]">
          {formatTimecode(totalDuration)}
        </span>
      </div>

      {/* Center: Playback Controls */}
      <div className="flex items-center gap-0.5 sm:gap-1">
        <button
          type="button"
          onClick={onSkipStart}
          disabled={!hasClips}
          className="hidden sm:inline-flex min-h-[38px] min-w-[38px] items-center justify-center rounded-lg text-[#4B5260] dark:text-[#A3AAB8] hover:bg-[#F0F2F5] dark:hover:bg-[#1E222B] disabled:opacity-35 cursor-pointer"
          title={t.skipStart}
          aria-label={t.skipStart}
        >
          <SkipBack className="w-4 h-4" />
        </button>

        <button
          type="button"
          onClick={onStepBack}
          disabled={!hasClips}
          className="min-h-[40px] min-w-[36px] sm:min-w-[38px] inline-flex items-center justify-center rounded-lg text-[11px] font-mono font-medium text-[#4B5260] dark:text-[#A3AAB8] hover:bg-[#F0F2F5] dark:hover:bg-[#1E222B] disabled:opacity-35 cursor-pointer"
          title={t.prevFrame}
          aria-label={t.prevFrame}
        >
          -1s
        </button>

        <button
          type="button"
          onClick={onTogglePlay}
          disabled={!hasClips}
          className="mx-1 h-9 w-9 sm:h-10 sm:w-10 rounded-full bg-[#111318] dark:bg-[#F3F5F8] text-white dark:text-[#0D0F12] inline-flex items-center justify-center hover:opacity-90 active:scale-95 disabled:opacity-35 transition-transform cursor-pointer"
          title={isPlaying ? t.pause : t.play}
          aria-label={isPlaying ? t.pause : t.play}
        >
          {isPlaying ? (
            <Pause className="w-4 h-4 fill-current" />
          ) : (
            <Play className="w-4 h-4 fill-current ml-0.5" />
          )}
        </button>

        <button
          type="button"
          onClick={onStepForward}
          disabled={!hasClips}
          className="min-h-[40px] min-w-[36px] sm:min-w-[38px] inline-flex items-center justify-center rounded-lg text-[11px] font-mono font-medium text-[#4B5260] dark:text-[#A3AAB8] hover:bg-[#F0F2F5] dark:hover:bg-[#1E222B] disabled:opacity-35 cursor-pointer"
          title={t.nextFrame}
          aria-label={t.nextFrame}
        >
          +1s
        </button>

        <button
          type="button"
          onClick={onSkipEnd}
          disabled={!hasClips}
          className="hidden sm:inline-flex min-h-[38px] min-w-[38px] items-center justify-center rounded-lg text-[#4B5260] dark:text-[#A3AAB8] hover:bg-[#F0F2F5] dark:hover:bg-[#1E222B] disabled:opacity-35 cursor-pointer"
          title={t.skipEnd}
          aria-label={t.skipEnd}
        >
          <SkipForward className="w-4 h-4" />
        </button>
      </div>

      {/* Right: Undo, Redo & Mute */}
      <div className="flex items-center gap-0.5 sm:gap-1">
        <button
          type="button"
          onClick={onUndo}
          disabled={!canUndo}
          className="min-h-[40px] min-w-[36px] sm:min-w-[38px] inline-flex items-center justify-center rounded-lg text-[#4B5260] dark:text-[#A3AAB8] hover:bg-[#F0F2F5] dark:hover:bg-[#1E222B] disabled:opacity-30 disabled:pointer-events-none cursor-pointer"
          title={t.undo}
          aria-label={t.undo}
        >
          <Undo2 className="w-4 h-4" />
        </button>
        <button
          type="button"
          onClick={onRedo}
          disabled={!canRedo}
          className="min-h-[40px] min-w-[36px] sm:min-w-[38px] inline-flex items-center justify-center rounded-lg text-[#4B5260] dark:text-[#A3AAB8] hover:bg-[#F0F2F5] dark:hover:bg-[#1E222B] disabled:opacity-30 disabled:pointer-events-none cursor-pointer"
          title={t.redo}
          aria-label={t.redo}
        >
          <Redo2 className="w-4 h-4" />
        </button>
        <button
          type="button"
          onClick={onToggleMuteAll}
          disabled={!hasClips}
          className="min-h-[40px] min-w-[36px] sm:min-w-[38px] inline-flex items-center justify-center rounded-lg text-[#4B5260] dark:text-[#A3AAB8] hover:bg-[#F0F2F5] dark:hover:bg-[#1E222B] disabled:opacity-30 cursor-pointer"
          title={allMuted ? t.unmute : t.mute}
          aria-label={allMuted ? t.unmute : t.mute}
        >
          {allMuted ? <VolumeX className="w-4 h-4 text-rose-500" /> : <Volume2 className="w-4 h-4" />}
        </button>
      </div>
    </div>
  );
}
