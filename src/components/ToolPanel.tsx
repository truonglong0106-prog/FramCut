import {
  ArrowDown,
  ArrowUp,
  Check,
  Music2,
  Play,
  Plus,
  RotateCcw,
  Scissors,
  Trash2,
  Upload,
  Volume2,
  VolumeX,
} from 'lucide-react';
import type {
  AspectRatio,
  AudioTrack,
  BuiltInMusicId,
  EditorTool,
  TransitionType,
  VideoClip,
} from '../types/editor';
import type { Translations } from '../i18n/translations';
import {
  clamp,
  computeTimelineLayout,
  formatDurationShort,
  formatTimecode,
  getClipDuration,
} from '../lib/format';

interface ToolPanelProps {
  t: Translations;
  activeTool: EditorTool;
  clips: VideoClip[];
  audioTrack: AudioTrack | null;
  aspectRatio: AspectRatio;
  selectedClipId: string | null;
  playhead: number;
  onSelectClip: (id: string) => void;
  onSeek: (timeSec: number) => void;
  onPlayRange: (startSec: number) => void;
  onTrimStartGesture: () => void;
  onTrimUpdate: (clipId: string, trimStart: number, trimEnd: number) => void;
  onResetTrim: (clipId: string) => void;
  onSplitAtPlayhead: () => void;
  onDeleteClip: (clipId: string) => void;
  onKeepOnlyClip: (clipId: string) => void;
  onImportMultipleVideos: () => void;
  onMoveClip: (clipId: string, direction: -1 | 1) => void;
  onUpdateClipVolume: (clipId: string, volume: number, muted: boolean) => void;
  onUpdateTransition: (clipId: string, type: TransitionType, duration: number) => void;
  onApplyTransitionAll: (type: TransitionType, duration: number) => void;
  onImportAudio: () => void;
  onSelectBuiltInMusic: (id: BuiltInMusicId) => void;
  onUpdateAudioTrack: (patch: Partial<AudioTrack>) => void;
  onRemoveAudioTrack: () => void;
  onChangeAspectRatio: (ratio: AspectRatio) => void;
}

const TRANSITION_TYPES: TransitionType[] = [
  'none',
  'fade',
  'dipBlack',
  'slideLeft',
  'slideRight',
  'zoomIn',
];

const BUILTIN_TRACKS: BuiltInMusicId[] = ['lofi', 'acoustic', 'cinematic'];
const RATIOS: AspectRatio[] = ['auto', '9:16', '16:9', '1:1', '4:5'];

export function ToolPanel({
  t,
  activeTool,
  clips,
  audioTrack,
  aspectRatio,
  selectedClipId,
  playhead,
  onSelectClip,
  onSeek,
  onPlayRange,
  onTrimStartGesture,
  onTrimUpdate,
  onResetTrim,
  onSplitAtPlayhead,
  onDeleteClip,
  onKeepOnlyClip,
  onImportMultipleVideos,
  onMoveClip,
  onUpdateClipVolume,
  onUpdateTransition,
  onApplyTransitionAll,
  onImportAudio,
  onSelectBuiltInMusic,
  onUpdateAudioTrack,
  onRemoveAudioTrack,
  onChangeAspectRatio,
}: ToolPanelProps) {
  const { spans } = computeTimelineLayout(clips);
  const selectedSpan = spans.find((s) => s.clip.id === selectedClipId) ?? spans[0] ?? null;
  const selectedClip = selectedSpan?.clip ?? null;
  const selectedIdx = selectedSpan?.index ?? -1;

  const renderTrim = () => {
    if (!selectedClip || !selectedSpan) {
      return <EmptySelection text={t.noClipSelected} />;
    }
    const afterDur = getClipDuration(selectedClip);
    const removedDur = Math.max(0, selectedClip.sourceDuration - afterDur);
    const isTrimmed = removedDur > 0.05;

    const handleSetStartHere = () => {
      const local = playhead - selectedSpan.startTime + selectedClip.trimStart;
      const next = clamp(local, 0, selectedClip.trimEnd - 0.4);
      onTrimStartGesture();
      onTrimUpdate(selectedClip.id, next, selectedClip.trimEnd);
    };

    const handleSetEndHere = () => {
      const local = playhead - selectedSpan.startTime + selectedClip.trimStart;
      const next = clamp(local, selectedClip.trimStart + 0.4, selectedClip.sourceDuration);
      onTrimStartGesture();
      onTrimUpdate(selectedClip.id, selectedClip.trimStart, next);
    };

    return (
      <div className="space-y-3.5">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h2 className="text-sm font-semibold text-[#111318] dark:text-[#F3F5F8]">
              {t.trim.title}
            </h2>
            <p className="text-xs text-[#5C6370] dark:text-[#8E96A4] mt-0.5 leading-snug">
              {t.trim.hint}
            </p>
          </div>
          {isTrimmed && (
            <button
              type="button"
              onClick={() => onResetTrim(selectedClip.id)}
              className="shrink-0 inline-flex items-center gap-1 text-xs font-medium text-[#F97316] hover:text-[#EA580C] cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              {t.reset}
            </button>
          )}
        </div>

        {/* Before / After / Removed duration summary (unboxed tabular figures) */}
        <div className="flex items-center gap-4 py-2 px-3 rounded-xl bg-[#F4F5F8] dark:bg-[#191D25] text-xs">
          <div>
            <span className="text-[#5C6370] dark:text-[#8E96A4] block text-[11px]">
              {t.trim.before}
            </span>
            <span className="font-mono tabular-nums font-semibold text-[#111318] dark:text-[#F3F5F8]">
              {formatDurationShort(selectedClip.sourceDuration)}
            </span>
          </div>
          <div className="w-px h-6 bg-[#DDE1E8] dark:bg-[#2A303C]" />
          <div>
            <span className="text-[#5C6370] dark:text-[#8E96A4] block text-[11px]">
              {t.trim.after}
            </span>
            <span className="font-mono tabular-nums font-semibold text-[#F97316]">
              {formatDurationShort(afterDur)}
            </span>
          </div>
          <div className="w-px h-6 bg-[#DDE1E8] dark:bg-[#2A303C]" />
          <div>
            <span className="text-[#5C6370] dark:text-[#8E96A4] block text-[11px]">
              {t.trim.removed}
            </span>
            <span className="font-mono tabular-nums font-medium text-[#4B5260] dark:text-[#A3AAB8]">
              -{formatDurationShort(removedDur)}
            </span>
          </div>
        </div>

        {/* Precision start/end sliders */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-3">
          <label className="block space-y-1.5">
            <div className="flex items-center justify-between text-xs">
              <span className="font-medium text-[#4B5260] dark:text-[#C5CBD6]">
                {t.trim.startPoint}
              </span>
              <span className="font-mono tabular-nums text-[#F97316] font-medium">
                {formatTimecode(selectedClip.trimStart)}
              </span>
            </div>
            <input
              type="range"
              min={0}
              max={Math.max(0.1, selectedClip.trimEnd - 0.4)}
              step={0.1}
              value={selectedClip.trimStart}
              onPointerDown={onTrimStartGesture}
              onChange={(e) => {
                const v = parseFloat(e.target.value);
                onTrimUpdate(selectedClip.id, v, selectedClip.trimEnd);
                onSeek(selectedSpan.startTime);
              }}
              className="editor-slider w-full bg-[#DCE0E8] dark:bg-[#2A303C]"
            />
          </label>

          <label className="block space-y-1.5">
            <div className="flex items-center justify-between text-xs">
              <span className="font-medium text-[#4B5260] dark:text-[#C5CBD6]">
                {t.trim.endPoint}
              </span>
              <span className="font-mono tabular-nums text-[#F97316] font-medium">
                {formatTimecode(selectedClip.trimEnd)}
              </span>
            </div>
            <input
              type="range"
              min={Math.min(selectedClip.sourceDuration, selectedClip.trimStart + 0.4)}
              max={selectedClip.sourceDuration}
              step={0.1}
              value={selectedClip.trimEnd}
              onPointerDown={onTrimStartGesture}
              onChange={(e) => {
                const v = parseFloat(e.target.value);
                onTrimUpdate(selectedClip.id, selectedClip.trimStart, v);
                onSeek(selectedSpan.startTime + (v - selectedClip.trimStart));
              }}
              className="editor-slider w-full bg-[#DCE0E8] dark:bg-[#2A303C]"
            />
          </label>
        </div>

        {/* One-handed action buttons */}
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={handleSetStartHere}
            className="flex-1 min-w-[120px] min-h-[40px] px-3 rounded-xl bg-[#F0F2F5] dark:bg-[#1E222B] hover:bg-[#E4E7ED] dark:hover:bg-[#262C38] text-xs font-medium text-[#111318] dark:text-[#F3F5F8] whitespace-nowrap cursor-pointer"
          >
            {t.trim.setStartHere}
          </button>
          <button
            type="button"
            onClick={handleSetEndHere}
            className="flex-1 min-w-[120px] min-h-[40px] px-3 rounded-xl bg-[#F0F2F5] dark:bg-[#1E222B] hover:bg-[#E4E7ED] dark:hover:bg-[#262C38] text-xs font-medium text-[#111318] dark:text-[#F3F5F8] whitespace-nowrap cursor-pointer"
          >
            {t.trim.setEndHere}
          </button>
          <button
            type="button"
            onClick={() => onPlayRange(selectedSpan.startTime)}
            className="min-h-[40px] px-3.5 rounded-xl bg-[#F97316] hover:bg-[#EA580C] text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer"
          >
            <Play className="w-3.5 h-3.5 fill-current" />
            {t.trim.previewTrim}
          </button>
        </div>
      </div>
    );
  };

  const renderSplit = () => (
    <div className="space-y-3.5">
      <div>
        <h2 className="text-sm font-semibold text-[#111318] dark:text-[#F3F5F8]">
          {t.split.title}
        </h2>
        <p className="text-xs text-[#5C6370] dark:text-[#8E96A4] mt-0.5 leading-snug">
          {t.split.hint}
        </p>
      </div>

      {/* Primary Split CTA */}
      <button
        type="button"
        onClick={onSplitAtPlayhead}
        disabled={clips.length === 0}
        className="w-full min-h-[44px] px-4 rounded-xl bg-[#F97316] hover:bg-[#EA580C] disabled:opacity-40 text-white text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer active:scale-[0.98]"
      >
        <Scissors className="w-4 h-4" />
        <span>
          {t.split.splitAtPlayhead} ({formatTimecode(playhead)})
        </span>
      </button>

      {/* Selected segment Delete / Keep actions */}
      {selectedClip && (
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => onDeleteClip(selectedClip.id)}
            className="min-h-[42px] px-3 rounded-xl bg-rose-500/10 hover:bg-rose-500/20 text-rose-600 dark:text-rose-400 text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <Trash2 className="w-3.5 h-3.5" />
            {t.split.deleteSegment}
          </button>
          <button
            type="button"
            onClick={() => onKeepOnlyClip(selectedClip.id)}
            disabled={clips.length <= 1}
            className="min-h-[42px] px-3 rounded-xl bg-[#F0F2F5] dark:bg-[#1E222B] hover:bg-[#E4E7ED] dark:hover:bg-[#262C38] disabled:opacity-40 text-[#111318] dark:text-[#F3F5F8] text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <Check className="w-3.5 h-3.5 text-emerald-500" />
            {t.split.keepOnlySelected}
          </button>
        </div>
      )}

      {/* Segment list */}
      <div className="space-y-1.5 pt-1">
        <div className="text-[11px] font-medium text-[#5C6370] dark:text-[#8E96A4]">
          {t.split.segmentsLabel} ({clips.length})
        </div>
        <div className="space-y-1.5 max-h-[180px] lg:max-h-[340px] overflow-y-auto timeline-scroll pr-1">
          {spans.map(({ clip, index, startTime, duration }) => {
            const active = clip.id === selectedClip?.id;
            return (
              <div
                key={clip.id}
                onClick={() => {
                  onSelectClip(clip.id);
                  onSeek(startTime);
                }}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    onSelectClip(clip.id);
                    onSeek(startTime);
                  }
                }}
                className={`flex items-center gap-2.5 p-2 rounded-xl border transition-colors cursor-pointer ${
                  active
                    ? 'border-[#F97316] bg-[#F97316]/8'
                    : 'border-[#E2E5EA] dark:border-[#232833] bg-[#F7F8FA] dark:bg-[#161920] hover:border-[#CBD0D9] dark:hover:border-[#323947]'
                }`}
              >
                <div className="w-12 h-8 rounded-md overflow-hidden bg-black shrink-0">
                  {clip.thumbnails?.[0] && (
                    <img src={clip.thumbnails[0]} alt="" className="w-full h-full object-cover" />
                  )}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="text-xs font-medium text-[#111318] dark:text-[#F3F5F8] truncate">
                    {index + 1}. {clip.name}
                  </div>
                  <div className="text-[11px] font-mono tabular-nums text-[#5C6370] dark:text-[#8E96A4]">
                    {formatDurationShort(duration)}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onDeleteClip(clip.id);
                  }}
                  className="w-8 h-8 rounded-lg inline-flex items-center justify-center text-[#5C6370] dark:text-[#8E96A4] hover:text-rose-500 hover:bg-rose-500/10 cursor-pointer shrink-0"
                  title={t.delete}
                  aria-label={t.delete}
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );

  const renderMerge = () => (
    <div className="space-y-3.5">
      <div className="flex items-start justify-between gap-2">
        <div>
          <h2 className="text-sm font-semibold text-[#111318] dark:text-[#F3F5F8]">
            {t.merge.title}
          </h2>
          <p className="text-xs text-[#5C6370] dark:text-[#8E96A4] mt-0.5 leading-snug">
            {t.merge.hint}
          </p>
        </div>
      </div>

      <button
        type="button"
        onClick={onImportMultipleVideos}
        className="w-full min-h-[44px] px-4 rounded-xl bg-[#F97316] hover:bg-[#EA580C] text-white text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer active:scale-[0.98]"
      >
        <Plus className="w-4 h-4" />
        {t.merge.addVideos}
      </button>

      <div className="space-y-1.5 max-h-[200px] lg:max-h-[420px] overflow-y-auto timeline-scroll pr-1">
        {spans.map(({ clip, index, startTime, duration }) => {
          const isSelected = clip.id === selectedClip?.id;
          return (
            <div
              key={clip.id}
              onClick={() => {
                onSelectClip(clip.id);
                onSeek(startTime);
              }}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  onSelectClip(clip.id);
                  onSeek(startTime);
                }
              }}
              className={`flex items-center gap-2 p-2 rounded-xl border cursor-pointer transition-colors ${
                isSelected
                  ? 'border-[#F97316] bg-[#F97316]/8'
                  : 'border-[#E2E5EA] dark:border-[#232833] bg-[#F7F8FA] dark:bg-[#161920]'
              }`}
            >
              <span className="w-5 text-center text-xs font-mono tabular-nums text-[#5C6370] dark:text-[#8E96A4] shrink-0">
                {index + 1}
              </span>
              <div className="w-12 h-8 rounded-md overflow-hidden bg-black shrink-0">
                {clip.thumbnails?.[0] && (
                  <img src={clip.thumbnails[0]} alt="" className="w-full h-full object-cover" />
                )}
              </div>
              <div className="flex-1 min-w-0">
                <div className="text-xs font-medium text-[#111318] dark:text-[#F3F5F8] truncate">
                  {clip.name}
                </div>
                <div className="text-[11px] font-mono tabular-nums text-[#5C6370] dark:text-[#8E96A4]">
                  {formatDurationShort(duration)}
                  {index > 0 && clip.transitionIn !== 'none'
                    ? ` · ${t.transition.types[clip.transitionIn]}`
                    : ''}
                </div>
              </div>
              <div className="flex items-center gap-0.5 shrink-0">
                <button
                  type="button"
                  disabled={index === 0}
                  onClick={(e) => {
                    e.stopPropagation();
                    onMoveClip(clip.id, -1);
                  }}
                  className="w-8 h-8 rounded-lg inline-flex items-center justify-center text-[#4B5260] dark:text-[#A3AAB8] hover:bg-black/5 dark:hover:bg-white/10 disabled:opacity-25 cursor-pointer"
                  title={t.merge.moveEarlier}
                  aria-label={t.merge.moveEarlier}
                >
                  <ArrowUp className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  disabled={index === clips.length - 1}
                  onClick={(e) => {
                    e.stopPropagation();
                    onMoveClip(clip.id, 1);
                  }}
                  className="w-8 h-8 rounded-lg inline-flex items-center justify-center text-[#4B5260] dark:text-[#A3AAB8] hover:bg-black/5 dark:hover:bg-white/10 disabled:opacity-25 cursor-pointer"
                  title={t.merge.moveLater}
                  aria-label={t.merge.moveLater}
                >
                  <ArrowDown className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onDeleteClip(clip.id);
                  }}
                  className="w-8 h-8 rounded-lg inline-flex items-center justify-center text-[#5C6370] dark:text-[#8E96A4] hover:text-rose-500 cursor-pointer"
                  title={t.delete}
                  aria-label={t.delete}
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );

  const renderTransition = () => {
    if (!selectedClip || !selectedSpan) {
      return <EmptySelection text={t.noClipSelected} />;
    }
    const isFirst = selectedIdx <= 0;

    return (
      <div className="space-y-3.5">
        <div>
          <h2 className="text-sm font-semibold text-[#111318] dark:text-[#F3F5F8]">
            {t.transition.title}
          </h2>
          <p className="text-xs text-[#5C6370] dark:text-[#8E96A4] mt-0.5 leading-snug">
            {isFirst ? t.transition.firstClipHint : t.transition.hint}
          </p>
        </div>

        {/* Transition selector grid */}
        <div className="grid grid-cols-3 gap-2">
          {TRANSITION_TYPES.map((type) => {
            const active = selectedClip.transitionIn === type;
            return (
              <button
                key={type}
                type="button"
                disabled={isFirst}
                onClick={() => onUpdateTransition(selectedClip.id, type, selectedClip.transitionDuration)}
                className={`min-h-[44px] px-2 py-2 rounded-xl border text-xs font-medium transition-colors cursor-pointer disabled:opacity-40 disabled:pointer-events-none ${
                  active && !isFirst
                    ? 'border-[#F97316] bg-[#F97316]/12 text-[#F97316]'
                    : 'border-[#E2E5EA] dark:border-[#262B36] bg-[#F7F8FA] dark:bg-[#171B22] text-[#323845] dark:text-[#D0D5DF] hover:border-[#F97316]/50'
                }`}
              >
                {t.transition.types[type]}
              </button>
            );
          })}
        </div>

        {!isFirst && selectedClip.transitionIn !== 'none' && (
          <label className="block space-y-1.5">
            <div className="flex items-center justify-between text-xs">
              <span className="font-medium text-[#4B5260] dark:text-[#C5CBD6]">
                {t.transition.duration}
              </span>
              <span className="font-mono tabular-nums text-[#F97316] font-medium">
                {selectedClip.transitionDuration.toFixed(1)}s
              </span>
            </div>
            <input
              type="range"
              min={0.3}
              max={1.5}
              step={0.1}
              value={selectedClip.transitionDuration}
              onChange={(e) =>
                onUpdateTransition(selectedClip.id, selectedClip.transitionIn, parseFloat(e.target.value))
              }
              className="editor-slider w-full bg-[#DCE0E8] dark:bg-[#2A303C]"
            />
          </label>
        )}

        {!isFirst && (
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => onPlayRange(Math.max(0, selectedSpan.startTime - 0.6))}
              className="flex-1 min-h-[40px] px-3 rounded-xl bg-[#F97316] hover:bg-[#EA580C] text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Play className="w-3.5 h-3.5 fill-current" />
              {t.transition.preview}
            </button>
            <button
              type="button"
              disabled={clips.length < 2}
              onClick={() =>
                onApplyTransitionAll(selectedClip.transitionIn, selectedClip.transitionDuration)
              }
              className="flex-1 min-h-[40px] px-3 rounded-xl bg-[#F0F2F5] dark:bg-[#1E222B] hover:bg-[#E4E7ED] dark:hover:bg-[#262C38] text-xs font-medium text-[#111318] dark:text-[#F3F5F8] cursor-pointer"
            >
              {t.transition.applyAll}
            </button>
          </div>
        )}

        {/* Quick join jump buttons if on clip 1 */}
        {isFirst && clips.length > 1 && (
          <button
            type="button"
            onClick={() => onSelectClip(clips[1].id)}
            className="w-full min-h-[40px] rounded-xl bg-[#F0F2F5] dark:bg-[#1E222B] text-xs font-medium text-[#111318] dark:text-[#F3F5F8] cursor-pointer"
          >
            {clips[1].name} →
          </button>
        )}
      </div>
    );
  };

  const renderMusic = () => (
    <div className="space-y-4">
      <div>
        <h2 className="text-sm font-semibold text-[#111318] dark:text-[#F3F5F8]">
          {t.music.title}
        </h2>
        <p className="text-xs text-[#5C6370] dark:text-[#8E96A4] mt-0.5 leading-snug">
          {t.music.hint}
        </p>
      </div>

      {/* Original Clip Audio slider */}
      {selectedClip && (
        <div className="p-3 rounded-xl bg-[#F4F5F8] dark:bg-[#181C24] space-y-2">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-[#111318] dark:text-[#F3F5F8] truncate">
              {t.music.originalAudio}
            </span>
            <button
              type="button"
              onClick={() =>
                onUpdateClipVolume(selectedClip.id, selectedClip.volume, !selectedClip.muted)
              }
              className="p-1.5 rounded-lg text-[#4B5260] dark:text-[#A3AAB8] hover:bg-black/5 dark:hover:bg-white/10 cursor-pointer"
              aria-label={selectedClip.muted ? t.unmute : t.mute}
            >
              {selectedClip.muted ? (
                <VolumeX className="w-4 h-4 text-rose-500" />
              ) : (
                <Volume2 className="w-4 h-4" />
              )}
            </button>
          </div>
          <div className="flex items-center gap-3">
            <input
              type="range"
              min={0}
              max={1}
              step={0.05}
              value={selectedClip.muted ? 0 : selectedClip.volume}
              onChange={(e) => {
                const v = parseFloat(e.target.value);
                onUpdateClipVolume(selectedClip.id, v, v === 0);
              }}
              className="editor-slider flex-1 bg-[#D4D9E2] dark:bg-[#2A303C]"
            />
            <span className="text-xs font-mono tabular-nums text-[#5C6370] dark:text-[#8E96A4] w-9 text-right">
              {Math.round((selectedClip.muted ? 0 : selectedClip.volume) * 100)}%
            </span>
          </div>
        </div>
      )}

      {/* Upload custom audio */}
      <button
        type="button"
        onClick={onImportAudio}
        className="w-full min-h-[42px] px-4 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
      >
        <Upload className="w-4 h-4" />
        {t.music.uploadAudio}
      </button>

      {/* Active music track controls */}
      {audioTrack && (
        <div className="p-3 rounded-xl border border-teal-500/40 bg-teal-500/8 space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <Music2 className="w-4 h-4 text-teal-600 dark:text-teal-400 shrink-0" />
              <span className="text-xs font-semibold text-[#111318] dark:text-[#F3F5F8] truncate">
                {audioTrack.name}
              </span>
            </div>
            <button
              type="button"
              onClick={onRemoveAudioTrack}
              className="text-xs text-rose-500 hover:text-rose-600 font-medium shrink-0 cursor-pointer"
            >
              {t.music.removeMusic}
            </button>
          </div>
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => onUpdateAudioTrack({ muted: !audioTrack.muted })}
              className="p-1 text-[#4B5260] dark:text-[#A3AAB8] cursor-pointer"
            >
              {audioTrack.muted ? (
                <VolumeX className="w-4 h-4 text-rose-500" />
              ) : (
                <Volume2 className="w-4 h-4 text-teal-600 dark:text-teal-400" />
              )}
            </button>
            <input
              type="range"
              min={0}
              max={1}
              step={0.05}
              value={audioTrack.muted ? 0 : audioTrack.volume}
              onChange={(e) => {
                const v = parseFloat(e.target.value);
                onUpdateAudioTrack({ volume: v, muted: v === 0 });
              }}
              className="editor-slider flex-1 bg-teal-500/25"
            />
            <span className="text-xs font-mono tabular-nums text-[#4B5260] dark:text-[#C5CBD6] w-9 text-right">
              {Math.round((audioTrack.muted ? 0 : audioTrack.volume) * 100)}%
            </span>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => onUpdateAudioTrack({ fadeIn: !audioTrack.fadeIn })}
              className={`flex-1 min-h-[34px] rounded-lg text-xs font-medium border transition-colors cursor-pointer ${
                audioTrack.fadeIn
                  ? 'border-teal-500 bg-teal-500/15 text-teal-700 dark:text-teal-300'
                  : 'border-[#DCE0E8] dark:border-[#2A303C] text-[#5C6370] dark:text-[#8E96A4]'
              }`}
            >
              {t.music.fadeIn}
            </button>
            <button
              type="button"
              onClick={() => onUpdateAudioTrack({ fadeOut: !audioTrack.fadeOut })}
              className={`flex-1 min-h-[34px] rounded-lg text-xs font-medium border transition-colors cursor-pointer ${
                audioTrack.fadeOut
                  ? 'border-teal-500 bg-teal-500/15 text-teal-700 dark:text-teal-300'
                  : 'border-[#DCE0E8] dark:border-[#2A303C] text-[#5C6370] dark:text-[#8E96A4]'
              }`}
            >
              {t.music.fadeOut}
            </button>
          </div>
        </div>
      )}

      {/* Built-in offline synthesized tracks */}
      <div className="space-y-1.5">
        <div className="text-[11px] font-medium text-[#5C6370] dark:text-[#8E96A4]">
          {t.music.builtInTracks}
        </div>
        <div className="grid grid-cols-1 gap-1.5">
          {BUILTIN_TRACKS.map((id) => {
            const active = audioTrack?.sourceType === 'builtin' && audioTrack.builtinId === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => onSelectBuiltInMusic(id)}
                className={`min-h-[42px] px-3 rounded-xl border flex items-center justify-between text-left transition-colors cursor-pointer ${
                  active
                    ? 'border-teal-500 bg-teal-500/10 text-teal-700 dark:text-teal-300'
                    : 'border-[#E2E5EA] dark:border-[#232833] bg-[#F7F8FA] dark:bg-[#161920] text-[#111318] dark:text-[#F3F5F8] hover:border-teal-500/50'
                }`}
              >
                <span className="text-xs font-medium">{t.music.trackNames[id]}</span>
                {active && <Check className="w-4 h-4 shrink-0" />}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );

  const renderRatio = () => (
    <div className="space-y-3.5">
      <div>
        <h2 className="text-sm font-semibold text-[#111318] dark:text-[#F3F5F8]">
          {t.ratio.title}
        </h2>
        <p className="text-xs text-[#5C6370] dark:text-[#8E96A4] mt-0.5 leading-snug">
          {t.ratio.hint}
        </p>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-2 gap-2">
        {RATIOS.map((r) => {
          const active = aspectRatio === r;
          const meta = t.ratio.options[r];
          const boxClass =
            r === '9:16'
              ? 'w-3.5 h-6'
              : r === '16:9'
                ? 'w-7 h-4'
                : r === '1:1'
                  ? 'w-5 h-5'
                  : r === '4:5'
                    ? 'w-4 h-5'
                    : 'w-6 h-4 border-dashed';
          return (
            <button
              key={r}
              type="button"
              onClick={() => onChangeAspectRatio(r)}
              className={`min-h-[60px] p-2.5 rounded-xl border flex flex-col items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                active
                  ? 'border-[#F97316] bg-[#F97316]/12 text-[#F97316]'
                  : 'border-[#E2E5EA] dark:border-[#262B36] bg-[#F7F8FA] dark:bg-[#171B22] text-[#323845] dark:text-[#D0D5DF] hover:border-[#F97316]/50'
              }`}
            >
              <div className={`rounded-[3px] border-2 border-current ${boxClass}`} />
              <div className="text-center leading-tight">
                <div className="text-xs font-semibold font-mono">{meta.label}</div>
                <div className="text-[10px] text-[#5C6370] dark:text-[#8E96A4]">{meta.desc}</div>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );

  return (
    <div className="p-3.5 sm:p-4 overflow-y-auto timeline-scroll h-full">
      {activeTool === 'trim' && renderTrim()}
      {activeTool === 'split' && renderSplit()}
      {activeTool === 'merge' && renderMerge()}
      {activeTool === 'transition' && renderTransition()}
      {activeTool === 'music' && renderMusic()}
      {activeTool === 'ratio' && renderRatio()}
    </div>
  );
}

function EmptySelection({ text }: { text: string }) {
  return (
    <div className="py-8 text-center text-xs text-[#5C6370] dark:text-[#8E96A4]">{text}</div>
  );
}
