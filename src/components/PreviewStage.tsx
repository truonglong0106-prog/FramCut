import { useEffect, useMemo, useRef } from 'react';
import { Film, Play, Upload, Loader2 } from 'lucide-react';
import type { AspectRatio, VideoClip } from '../types/editor';
import type { Translations } from '../i18n/translations';
import { getResolutionDimensions } from '../lib/format';

interface PreviewStageProps {
  t: Translations;
  clips: VideoClip[];
  aspectRatio: AspectRatio;
  isPlaying: boolean;
  isLoadingMedia: boolean;
  canvasRef: React.RefObject<HTMLCanvasElement | null>;
  onTogglePlay: () => void;
  onImportVideo: () => void;
  onLoadSample: () => void;
  onCanvasReady: () => void;
}

export function PreviewStage({
  t,
  clips,
  aspectRatio,
  isPlaying,
  isLoadingMedia,
  canvasRef,
  onTogglePlay,
  onImportVideo,
  onLoadSample,
  onCanvasReady,
}: PreviewStageProps) {
  const readyOnce = useRef(false);

  const dims = useMemo(() => {
    // Keep preview canvas crisp & lightweight for mobile Android GPUs
    const base = getResolutionDimensions('720p', aspectRatio, clips[0]);
    const maxDim = 960;
    const scale = Math.min(1, maxDim / Math.max(base.width, base.height));
    return {
      width: Math.max(2, Math.round((base.width * scale) / 2) * 2),
      height: Math.max(2, Math.round((base.height * scale) / 2) * 2),
    };
  }, [aspectRatio, clips]);

  useEffect(() => {
    if (clips.length > 0 && !readyOnce.current) {
      readyOnce.current = true;
      onCanvasReady();
    } else if (clips.length > 0) {
      onCanvasReady();
    }
  }, [dims.width, dims.height, clips.length, onCanvasReady]);

  if (clips.length === 0) {
    return (
      <div className="flex-1 min-h-0 w-full flex items-center justify-center p-5 sm:p-8 bg-[#EEF0F4] dark:bg-[#090B0E]">
        <div className="max-w-md w-full text-center space-y-5">
          <div className="w-14 h-14 mx-auto rounded-2xl bg-white dark:bg-[#15181E] border border-[#E2E5EA] dark:border-[#262B36] flex items-center justify-center text-[#F97316]">
            <Film className="w-7 h-7" />
          </div>
          <div className="space-y-2">
            <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-[#111318] dark:text-[#F3F5F8] text-balance">
              {t.emptyTitle}
            </h1>
            <p className="text-sm text-[#5C6370] dark:text-[#8E96A4] leading-relaxed">
              {t.emptyDesc}
            </p>
          </div>
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-center gap-2.5 pt-1">
            <button
              type="button"
              onClick={onImportVideo}
              className="min-h-[48px] px-5 inline-flex items-center justify-center gap-2 rounded-xl bg-[#F97316] hover:bg-[#EA580C] text-white text-sm font-semibold transition-colors cursor-pointer active:scale-[0.98]"
            >
              <Upload className="w-4 h-4" />
              {t.importVideo}
            </button>
            <button
              type="button"
              onClick={onLoadSample}
              className="min-h-[48px] px-5 inline-flex items-center justify-center gap-2 rounded-xl bg-white dark:bg-[#15181E] hover:bg-[#F5F6F8] dark:hover:bg-[#1E222B] border border-[#E2E5EA] dark:border-[#262B36] text-[#111318] dark:text-[#F3F5F8] text-sm font-medium transition-colors cursor-pointer"
            >
              {t.sampleBtn}
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex-1 min-h-0 w-full flex items-center justify-center p-2.5 sm:p-5 bg-[#E9ECF1] dark:bg-[#090B0E] relative overflow-hidden">
      <div
        className="relative max-w-full max-h-full flex items-center justify-center rounded-xl overflow-hidden shadow-2xl shadow-black/25 dark:shadow-black/60 bg-black cursor-pointer group"
        style={{ aspectRatio: `${dims.width} / ${dims.height}` }}
        onClick={onTogglePlay}
        role="button"
        tabIndex={0}
        aria-label={isPlaying ? t.pause : t.play}
        onKeyDown={(e) => {
          if (e.key === ' ' || e.key === 'Enter') {
            e.preventDefault();
            onTogglePlay();
          }
        }}
      >
        <canvas
          ref={canvasRef}
          width={dims.width}
          height={dims.height}
          className="w-full h-full block object-contain"
        />

        {/* Subtle centered play overlay only when paused */}
        {!isPlaying && !isLoadingMedia && (
          <div className="absolute inset-0 bg-black/20 flex items-center justify-center transition-opacity group-hover:bg-black/30">
            <div className="w-14 h-14 rounded-full bg-black/55 backdrop-blur-sm border border-white/25 flex items-center justify-center text-white transition-transform group-active:scale-95">
              <Play className="w-6 h-6 fill-white ml-0.5" />
            </div>
          </div>
        )}

        {/* Resolution indicator tucked subtly at corner when hovered/paused */}
        {!isPlaying && (
          <div className="pointer-events-none absolute top-2.5 left-2.5 px-2 py-0.5 rounded bg-black/55 backdrop-blur-sm text-[11px] font-mono tabular-nums text-white/90">
            {aspectRatio === 'auto' ? `${clips[0]?.width ?? 1280}×${clips[0]?.height ?? 720}` : aspectRatio}
          </div>
        )}

        {isLoadingMedia && (
          <div className="absolute inset-0 bg-black/60 backdrop-blur-sm flex flex-col items-center justify-center gap-2 text-white">
            <Loader2 className="w-6 h-6 animate-spin text-[#F97316]" />
            <span className="text-xs font-medium">{t.loadingMedia}</span>
          </div>
        )}
      </div>
    </div>
  );
}
