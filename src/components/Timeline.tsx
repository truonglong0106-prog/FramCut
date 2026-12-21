import React, { useMemo, useRef, useState } from 'react';
import { Blend, Music2, Plus, Scissors, ZoomIn, ZoomOut } from 'lucide-react';
import type { AudioTrack, VideoClip } from '../types/editor';
import type { Translations } from '../i18n/translations';
import {
  clamp,
  computeTimelineLayout,
  formatDurationShort,
  formatTimecode,
} from '../lib/format';

interface TimelineProps {
  t: Translations;
  clips: VideoClip[];
  audioTrack: AudioTrack | null;
  selectedClipId: string | null;
  playhead: number;
  zoomPxPerSec: number;
  onZoomChange: (px: number) => void;
  onSelectClip: (id: string) => void;
  onSeek: (timeSec: number) => void;
  onTrimStartGesture: () => void;
  onTrimUpdate: (clipId: string, trimStart: number, trimEnd: number) => void;
  onOpenTransition: (clipId: string) => void;
  onOpenMusic: () => void;
  onAddClip: () => void;
  onQuickSplit: () => void;
}

const LEFT_PAD = 20;
const RIGHT_PAD = 80;

export function Timeline({
  t,
  clips,
  audioTrack,
  selectedClipId,
  playhead,
  zoomPxPerSec,
  onZoomChange,
  onSelectClip,
  onSeek,
  onTrimStartGesture,
  onTrimUpdate,
  onOpenTransition,
  onOpenMusic,
  onAddClip,
  onQuickSplit,
}: TimelineProps) {
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const trackRef = useRef<HTMLDivElement | null>(null);

  const [draggingHandle, setDraggingHandle] = useState<{
    clipId: string;
    side: 'left' | 'right';
    startX: number;
    initTrimStart: number;
    initTrimEnd: number;
    sourceDuration: number;
    startTimeAtDown: number;
  } | null>(null);

  const scrubbingRef = useRef(false);

  const { spans, totalDuration } = useMemo(() => computeTimelineLayout(clips), [clips]);
  const contentWidth = Math.max(320, totalDuration * zoomPxPerSec) + LEFT_PAD + RIGHT_PAD;

  // Build crisp ruler tick marks depending on zoom density
  const tickStep = zoomPxPerSec >= 85 ? 1 : zoomPxPerSec >= 45 ? 2 : zoomPxPerSec >= 24 ? 5 : 10;
  const ticks = useMemo(() => {
    const arr: number[] = [];
    const maxSec = Math.ceil(totalDuration) + tickStep;
    for (let s = 0; s <= maxSec; s += tickStep) {
      arr.push(s);
    }
    return arr;
  }, [totalDuration, tickStep]);

  const timeFromClientX = (clientX: number): number => {
    const el = trackRef.current;
    if (!el) return 0;
    const rect = el.getBoundingClientRect();
    const x = clientX - rect.left - LEFT_PAD;
    return clamp(x / zoomPxPerSec, 0, Math.max(0.1, totalDuration));
  };

  const handleRulerPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    scrubbingRef.current = true;
    onSeek(timeFromClientX(e.clientX));
  };

  const handleRulerPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!scrubbingRef.current) return;
    onSeek(timeFromClientX(e.clientX));
  };

  const handleRulerPointerUp = () => {
    scrubbingRef.current = false;
  };

  const handleTrimPointerDown = (
    e: React.PointerEvent<HTMLDivElement>,
    clip: VideoClip,
    side: 'left' | 'right',
    startTime: number
  ) => {
    e.stopPropagation();
    e.currentTarget.setPointerCapture(e.pointerId);
    onSelectClip(clip.id);
    onTrimStartGesture();
    setDraggingHandle({
      clipId: clip.id,
      side,
      startX: e.clientX,
      initTrimStart: clip.trimStart,
      initTrimEnd: clip.trimEnd,
      sourceDuration: clip.sourceDuration,
      startTimeAtDown: startTime,
    });
  };

  const handleTrimPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!draggingHandle) return;
    e.stopPropagation();
    const dx = e.clientX - draggingHandle.startX;
    const dt = dx / zoomPxPerSec;
    const minLen = 0.4;

    if (draggingHandle.side === 'left') {
      const nextStart = clamp(
        draggingHandle.initTrimStart + dt,
        0,
        draggingHandle.initTrimEnd - minLen
      );
      onTrimUpdate(draggingHandle.clipId, nextStart, draggingHandle.initTrimEnd);
      // Keep preview synced to the trimmed start frame
      onSeek(draggingHandle.startTimeAtDown);
    } else {
      const nextEnd = clamp(
        draggingHandle.initTrimEnd + dt,
        draggingHandle.initTrimStart + minLen,
        draggingHandle.sourceDuration
      );
      onTrimUpdate(draggingHandle.clipId, draggingHandle.initTrimStart, nextEnd);
      onSeek(draggingHandle.startTimeAtDown + (nextEnd - draggingHandle.initTrimStart));
    }
  };

  const handleTrimPointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!draggingHandle) return;
    e.stopPropagation();
    setDraggingHandle(null);
  };

  const playheadX = LEFT_PAD + playhead * zoomPxPerSec;

  return (
    <div className="shrink-0 bg-[#F4F5F8] dark:bg-[#101318] border-b border-[#E2E5EA] dark:border-[#232833] select-none">
      {/* Compact timeline header bar */}
      <div className="h-9 px-3 flex items-center justify-between gap-2 border-b border-[#E5E7EC] dark:border-[#1E232D]">
        <div className="flex items-center gap-2 text-[11px] text-[#5C6370] dark:text-[#8E96A4] min-w-0">
          <span className="font-mono tabular-nums">
            {clips.length} {t.timeline.clipsWord}
          </span>
          <span aria-hidden="true">·</span>
          <span className="font-mono tabular-nums">{formatDurationShort(totalDuration)}</span>
          {selectedClipId && (
            <>
              <span aria-hidden="true" className="hidden sm:inline">·</span>
              <button
                type="button"
                onClick={onQuickSplit}
                className="hidden sm:inline-flex items-center gap-1 text-[#F97316] hover:text-[#EA580C] font-medium cursor-pointer"
              >
                <Scissors className="w-3 h-3" />
                {t.tools.split}
              </button>
            </>
          )}
        </div>

        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => onZoomChange(clamp(zoomPxPerSec - 16, 18, 160))}
            className="w-8 h-7 rounded-md inline-flex items-center justify-center text-[#5C6370] dark:text-[#8E96A4] hover:bg-black/5 dark:hover:bg-white/10 cursor-pointer"
            title={t.timeline.zoomOut}
            aria-label={t.timeline.zoomOut}
          >
            <ZoomOut className="w-3.5 h-3.5" />
          </button>
          <span className="text-[10px] font-mono tabular-nums text-[#5C6370] dark:text-[#8E96A4] w-9 text-center">
            {Math.round(zoomPxPerSec)}px
          </span>
          <button
            type="button"
            onClick={() => onZoomChange(clamp(zoomPxPerSec + 16, 18, 160))}
            className="w-8 h-7 rounded-md inline-flex items-center justify-center text-[#5C6370] dark:text-[#8E96A4] hover:bg-black/5 dark:hover:bg-white/10 cursor-pointer"
            title={t.timeline.zoomIn}
            aria-label={t.timeline.zoomIn}
          >
            <ZoomIn className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Scrollable multi-track timeline canvas */}
      <div
        ref={scrollRef}
        className="timeline-scroll overflow-x-auto overflow-y-hidden relative"
      >
        <div
          ref={trackRef}
          className="relative"
          style={{ width: `${contentWidth}px`, minWidth: '100%' }}
        >
          {/* Ruler (Scrubbable via pointer capture) */}
          <div
            className="relative h-7 touch-none cursor-ew-resize border-b border-[#E5E7EC] dark:border-[#1E232D]"
            onPointerDown={handleRulerPointerDown}
            onPointerMove={handleRulerPointerMove}
            onPointerUp={handleRulerPointerUp}
            onPointerCancel={handleRulerPointerUp}
          >
            {ticks.map((sec) => {
              const x = LEFT_PAD + sec * zoomPxPerSec;
              return (
                <div
                  key={sec}
                  className="absolute top-0 bottom-0 flex flex-col justify-end pointer-events-none"
                  style={{ left: `${x}px` }}
                >
                  <span className="text-[10px] font-mono tabular-nums text-[#6B7280] dark:text-[#788190] -translate-x-1/2 mb-0.5 whitespace-nowrap">
                    {formatTimecode(sec, false)}
                  </span>
                  <div className="w-px h-2 bg-[#CBD0D9] dark:bg-[#2F3644]" />
                </div>
              );
            })}
          </div>

          {/* Video Clip Track */}
          <div className="relative h-[74px] py-2">
            {spans.map(({ clip, index, startTime, duration }) => {
              const leftPx = LEFT_PAD + startTime * zoomPxPerSec;
              const widthPx = Math.max(36, duration * zoomPxPerSec);
              const isSelected = clip.id === selectedClipId;
              const thumbCount = clip.thumbnails?.length ?? 0;

              return (
                <div
                  key={clip.id}
                  onClick={() => onSelectClip(clip.id)}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') onSelectClip(clip.id);
                  }}
                  className={`absolute top-2 h-[58px] rounded-lg overflow-visible cursor-pointer transition-shadow ${
                    isSelected
                      ? 'ring-2 ring-[#F97316] z-20 shadow-md shadow-[#F97316]/20'
                      : 'ring-1 ring-[#D4D8E0] dark:ring-[#2A303C] z-10'
                  }`}
                  style={{ left: `${leftPx}px`, width: `${widthPx}px` }}
                >
                  {/* Filmstrip thumbnail background */}
                  <div className="w-full h-full rounded-lg overflow-hidden bg-[#1D222B] relative flex">
                    {thumbCount > 0 ? (
                      Array.from({ length: Math.max(1, Math.ceil(widthPx / 54)) }).map((_, idx) => {
                        const src =
                          clip.thumbnails[Math.floor((idx / Math.max(1, Math.ceil(widthPx / 54))) * thumbCount)] ||
                          clip.thumbnails[0];
                        return (
                          <img
                            key={idx}
                            src={src}
                            alt=""
                            draggable={false}
                            className="h-full flex-1 min-w-0 object-cover pointer-events-none select-none opacity-95"
                          />
                        );
                      })
                    ) : (
                      <div className="w-full h-full bg-gradient-to-br from-[#232833] to-[#13161C]" />
                    )}

                    {/* Contrast scrim for label & duration */}
                    <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-transparent to-black/25 pointer-events-none" />

                    <div className="absolute inset-x-2 bottom-1 flex items-center justify-between gap-2 pointer-events-none">
                      <span className="text-[10px] font-medium text-white truncate">
                        {index + 1}. {clip.name.replace(/\.[^.]+$/, '')}
                      </span>
                      <span className="text-[10px] font-mono tabular-nums text-white/90 shrink-0">
                        {formatDurationShort(duration)}
                      </span>
                    </div>
                  </div>

                  {/* Left Trim Handle (44px touch target area) */}
                  {isSelected && (
                    <div
                      onPointerDown={(e) => handleTrimPointerDown(e, clip, 'left', startTime)}
                      onPointerMove={handleTrimPointerMove}
                      onPointerUp={handleTrimPointerUp}
                      onPointerCancel={handleTrimPointerUp}
                      className="touch-none absolute -left-3 -top-1 -bottom-1 w-8 flex items-center justify-center cursor-ew-resize z-30"
                      title={t.trim.startPoint}
                    >
                      <div className="w-2.5 h-full rounded-l-md bg-[#F97316] shadow-md flex items-center justify-center">
                        <div className="w-[2px] h-5 rounded-full bg-white/90" />
                      </div>
                    </div>
                  )}

                  {/* Right Trim Handle (44px touch target area) */}
                  {isSelected && (
                    <div
                      onPointerDown={(e) => handleTrimPointerDown(e, clip, 'right', startTime)}
                      onPointerMove={handleTrimPointerMove}
                      onPointerUp={handleTrimPointerUp}
                      onPointerCancel={handleTrimPointerUp}
                      className="touch-none absolute -right-3 -top-1 -bottom-1 w-8 flex items-center justify-center cursor-ew-resize z-30"
                      title={t.trim.endPoint}
                    >
                      <div className="w-2.5 h-full rounded-r-md bg-[#F97316] shadow-md flex items-center justify-center">
                        <div className="w-[2px] h-5 rounded-full bg-white/90" />
                      </div>
                    </div>
                  )}
                </div>
              );
            })}

            {/* Transition Join Buttons between clips */}
            {spans.slice(1).map(({ clip, startTime }) => {
              const hasTransition = clip.transitionIn !== 'none';
              const x = LEFT_PAD + startTime * zoomPxPerSec;
              return (
                <button
                  key={`tr_${clip.id}`}
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onSelectClip(clip.id);
                    onOpenTransition(clip.id);
                  }}
                  style={{ left: `${x}px` }}
                  className={`absolute top-1/2 -translate-x-1/2 -translate-y-1/2 z-30 w-6 h-6 rounded-md flex items-center justify-center border shadow-md transition-transform active:scale-90 cursor-pointer ${
                    hasTransition
                      ? 'bg-[#F97316] border-white text-white'
                      : 'bg-white dark:bg-[#1E222B] border-[#CBD0D9] dark:border-[#3A4150] text-[#5C6370] dark:text-[#A3AAB8] hover:border-[#F97316]'
                  }`}
                  title={t.transition.title}
                  aria-label={t.transition.title}
                >
                  <Blend className="w-3 h-3" />
                </button>
              );
            })}

            {/* Quick "+" add clip tile at end of video track */}
            <button
              type="button"
              onClick={onAddClip}
              style={{ left: `${LEFT_PAD + totalDuration * zoomPxPerSec + 12}px` }}
              className="absolute top-2 h-[58px] w-11 rounded-lg border border-dashed border-[#C7CDD8] dark:border-[#333A48] bg-white/60 dark:bg-[#15181E]/80 hover:border-[#F97316] text-[#5C6370] dark:text-[#8E96A4] hover:text-[#F97316] inline-flex items-center justify-center transition-colors cursor-pointer"
              title={t.addClip}
              aria-label={t.addClip}
            >
              <Plus className="w-5 h-5" />
            </button>
          </div>

          {/* Background Music / Audio Track */}
          <div className="relative h-10 pb-2 px-0">
            <button
              type="button"
              onClick={onOpenMusic}
              style={{
                left: `${LEFT_PAD}px`,
                width: `${Math.max(120, totalDuration * zoomPxPerSec)}px`,
              }}
              className={`absolute top-0 h-8 rounded-md overflow-hidden flex items-center gap-2 px-2 transition-colors cursor-pointer ${
                audioTrack
                  ? 'bg-teal-500/15 dark:bg-teal-500/15 border border-teal-500/40 text-teal-700 dark:text-teal-300'
                  : 'bg-[#EBEEF3] dark:bg-[#151921] border border-dashed border-[#CFD5DF] dark:border-[#2C3340] text-[#5C6370] dark:text-[#8E96A4] hover:border-teal-500/60'
              }`}
            >
              <Music2 className="w-3.5 h-3.5 shrink-0" />
              {audioTrack ? (
                <div className="relative flex-1 h-full flex items-center overflow-hidden">
                  {/* Waveform visualization */}
                  <div className="absolute inset-0 flex items-center gap-[2px] opacity-65">
                    {Array.from({ length: Math.max(24, Math.floor((totalDuration * zoomPxPerSec) / 5)) }).map(
                      (_, idx) => {
                        const peak = audioTrack.waveform[idx % audioTrack.waveform.length] ?? 0.35;
                        const hPct = Math.max(16, Math.round(peak * 86));
                        return (
                          <div
                            key={idx}
                            className={`flex-1 min-w-[2px] rounded-full ${
                              audioTrack.muted ? 'bg-slate-400/50' : 'bg-teal-500'
                            }`}
                            style={{ height: `${hPct}%` }}
                          />
                        );
                      }
                    )}
                  </div>
                  <span className="relative z-10 text-[10px] font-medium truncate bg-white/75 dark:bg-[#101318]/75 px-1.5 py-0.5 rounded">
                    {audioTrack.name}
                    {audioTrack.muted ? ` (${t.mute})` : ''}
                  </span>
                </div>
              ) : (
                <span className="text-[11px] font-medium truncate">{t.timeline.tapToAddMusic}</span>
              )}
            </button>
          </div>

          {/* Global Playhead Indicator */}
          <div
            className="pointer-events-none absolute top-0 bottom-0 z-40"
            style={{ left: `${playheadX}px` }}
          >
            <div className="w-3 h-3 -ml-[5.5px] rounded-b-sm bg-[#F97316] shadow" />
            <div className="w-[2px] -ml-[0.5px] h-full bg-[#F97316] shadow-[0_0_8px_rgba(249,115,22,0.45)]" />
          </div>
        </div>
      </div>
    </div>
  );
}
