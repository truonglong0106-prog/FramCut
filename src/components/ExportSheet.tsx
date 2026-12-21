import { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Download,
  Loader2,
  Share2,
  X,
} from 'lucide-react';
import type {
  AspectRatio,
  AudioTrack,
  ExportCodec,
  ExportFps,
  ExportProgress,
  ExportQuality,
  ExportResolution,
  ExportSettings,
  VideoClip,
} from '../types/editor';
import type { Translations } from '../i18n/translations';
import {
  computeTimelineLayout,
  estimateExportSizeBytes,
  formatDurationShort,
  formatFileSize,
  getResolutionDimensions,
} from '../lib/format';
import { isCodecSupportedInBrowser } from '../lib/exporter';

interface ExportSheetProps {
  open: boolean;
  t: Translations;
  clips: VideoClip[];
  audioTrack: AudioTrack | null;
  aspectRatio: AspectRatio;
  settings: ExportSettings;
  progress: ExportProgress | null;
  onChangeSettings: (next: ExportSettings) => void;
  onStartExport: () => void;
  onCancelExport: () => void;
  onResetProgress: () => void;
  onClose: () => void;
}

const RESOLUTIONS: { id: ExportResolution; label: string }[] = [
  { id: '720p', label: '720p' },
  { id: '1080p', label: '1080p' },
  { id: '2k', label: '2K' },
  { id: '4k', label: '4K' },
];

const CODECS: ExportCodec[] = ['h264', 'av1'];
const FPS_OPTIONS: ExportFps[] = [24, 30, 60];
const QUALITIES: ExportQuality[] = ['low', 'medium', 'high'];

export function ExportSheet({
  open,
  t,
  clips,
  audioTrack,
  aspectRatio,
  settings,
  progress,
  onChangeSettings,
  onStartExport,
  onCancelExport,
  onResetProgress,
  onClose,
}: ExportSheetProps) {
  const { totalDuration } = useMemo(() => computeTimelineLayout(clips), [clips]);
  const dims = useMemo(
    () => getResolutionDimensions(settings.resolution, aspectRatio, clips[0]),
    [settings.resolution, aspectRatio, clips]
  );

  const estBytes = useMemo(
    () =>
      estimateExportSizeBytes(
        totalDuration,
        settings.resolution,
        settings.fps,
        settings.quality,
        Boolean(audioTrack && !audioTrack.muted) || clips.some((c) => c.sourceType === 'file' && !c.muted),
        settings.codec
      ),
    [totalDuration, settings, audioTrack, clips]
  );

  const [av1Supported, setAv1Supported] = useState<boolean | null>(null);
  useEffect(() => {
    if (!open) return;
    let cancelled = false;
    void isCodecSupportedInBrowser('av1', dims.width, dims.height, settings.fps).then((ok) => {
      if (!cancelled) setAv1Supported(ok);
    });
    return () => {
      cancelled = true;
    };
  }, [open, dims.width, dims.height, settings.fps]);

  if (!open) return null;

  const isRunning =
    progress &&
    (progress.phase === 'preparing' ||
      progress.phase === 'rendering' ||
      progress.phase === 'encoding' ||
      progress.phase === 'finalizing');
  const isDone = progress?.phase === 'done' && Boolean(progress.outputUrl);
  const isError = progress?.phase === 'error';

  const codecSuffix = progress?.actualCodec ?? settings.codec;
  const fileName = `FrameCut_${settings.resolution}_${settings.fps}fps_${codecSuffix}.${progress?.actualExt ?? 'mp4'}`;

  const handleDownload = () => {
    if (!progress?.outputUrl) return;
    const a = document.createElement('a');
    a.href = progress.outputUrl;
    a.download = fileName;
    document.body.appendChild(a);
    a.click();
    a.remove();
  };

  const handleShareToGallery = async () => {
    if (!progress?.outputBlob) return;
    const mime = progress.actualMime || 'video/mp4';
    try {
      const file = new File([progress.outputBlob], fileName, { type: mime });
      if (navigator.canShare && navigator.canShare({ files: [file] })) {
        await navigator.share({
          files: [file],
          title: fileName,
        });
        return;
      }
    } catch (err) {
      if ((err as Error)?.name === 'AbortError') return;
    }
    handleDownload();
  };

  const canShareFiles =
    typeof navigator !== 'undefined' && typeof navigator.share === 'function';

  const showHighResWarn =
    (settings.resolution === '2k' || settings.resolution === '4k') && settings.fps === 60;
  const showLargeSizeWarn = estBytes > 120 * 1024 * 1024;

  return (
    <div
      className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label={t.export.title}
    >
      <div className="animate-sheet-in w-full sm:max-w-lg rounded-t-3xl sm:rounded-2xl bg-white dark:bg-[#15181E] border border-[#E2E5EA] dark:border-[#262B36] shadow-2xl overflow-hidden max-h-[92dvh] flex flex-col">
        {/* Grab handle on mobile */}
        <div className="sm:hidden pt-2.5 flex justify-center">
          <div className="w-10 h-1 rounded-full bg-[#D0D5DF] dark:bg-[#323947]" />
        </div>

        {/* Header */}
        <div className="px-5 pt-4 pb-3 flex items-start justify-between gap-3 border-b border-[#ECEFF3] dark:border-[#222731]">
          <div>
            <h2 className="text-base font-bold text-[#111318] dark:text-[#F3F5F8]">
              {t.export.title}
            </h2>
            <p className="text-xs text-[#5C6370] dark:text-[#8E96A4] mt-0.5">
              {t.export.subtitle}
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              if (isRunning) {
                onCancelExport();
              } else {
                onClose();
              }
            }}
            className="w-9 h-9 -mr-1 rounded-lg inline-flex items-center justify-center text-[#5C6370] dark:text-[#8E96A4] hover:bg-[#F0F2F5] dark:hover:bg-[#1E222B] cursor-pointer"
            aria-label={t.close}
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="px-5 py-4 overflow-y-auto timeline-scroll space-y-5 flex-1">
          {!isRunning && !isDone && (
            <>
              {/* Format row */}
              <div className="flex items-center justify-between gap-3">
                <div>
                  <div className="text-xs font-semibold text-[#111318] dark:text-[#F3F5F8]">
                    {t.export.format}
                  </div>
                  <div className="text-[11px] text-[#5C6370] dark:text-[#8E96A4]">
                    {t.export.formatNote}
                  </div>
                </div>
                <span className="font-mono text-xs font-semibold text-[#F97316] shrink-0">
                  MP4
                </span>
              </div>

              {/* Codec selector (H.264 / AV1) */}
              <div className="space-y-2">
                <span className="block text-xs font-semibold text-[#111318] dark:text-[#F3F5F8]">
                  {t.export.codec}
                </span>
                <div className="grid grid-cols-2 gap-2">
                  {CODECS.map((codec) => {
                    const active = settings.codec === codec;
                    return (
                      <button
                        key={codec}
                        type="button"
                        onClick={() => onChangeSettings({ ...settings, codec })}
                        className={`min-h-[52px] px-3 py-2 rounded-xl border text-left transition-colors cursor-pointer ${
                          active
                            ? 'border-[#F97316] bg-[#F97316]/12 text-[#F97316]'
                            : 'border-[#E2E5EA] dark:border-[#262B36] bg-[#F7F8FA] dark:bg-[#191D25] text-[#323845] dark:text-[#D0D5DF]'
                        }`}
                      >
                        <div className="text-xs font-bold font-mono">
                          {t.export.codecLabels[codec]}
                        </div>
                        <div className="text-[10px] leading-tight text-[#5C6370] dark:text-[#8E96A4] mt-0.5">
                          {t.export.codecDescs[codec]}
                        </div>
                      </button>
                    );
                  })}
                </div>
                {settings.codec === 'av1' && (
                  <p className="text-[11px] text-[#5C6370] dark:text-[#8E96A4] leading-snug">
                    {av1Supported === false ? t.export.av1UnsupportedHint : t.export.av1SlowHint}
                  </p>
                )}
              </div>

              {/* Resolution */}
              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-[#111318] dark:text-[#F3F5F8]">
                    {t.export.resolution}
                  </span>
                  <span className="font-mono tabular-nums text-[#5C6370] dark:text-[#8E96A4]">
                    {dims.width}×{dims.height}
                  </span>
                </div>
                <div className="grid grid-cols-4 gap-2">
                  {RESOLUTIONS.map((res) => {
                    const active = settings.resolution === res.id;
                    return (
                      <button
                        key={res.id}
                        type="button"
                        onClick={() => onChangeSettings({ ...settings, resolution: res.id })}
                        className={`min-h-[42px] rounded-xl border text-xs font-semibold font-mono transition-colors cursor-pointer ${
                          active
                            ? 'border-[#F97316] bg-[#F97316]/12 text-[#F97316]'
                            : 'border-[#E2E5EA] dark:border-[#262B36] bg-[#F7F8FA] dark:bg-[#191D25] text-[#323845] dark:text-[#D0D5DF]'
                        }`}
                      >
                        {res.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Frame Rate */}
              <div className="space-y-2">
                <span className="block text-xs font-semibold text-[#111318] dark:text-[#F3F5F8]">
                  {t.export.frameRate}
                </span>
                <div className="grid grid-cols-3 gap-2">
                  {FPS_OPTIONS.map((fps) => {
                    const active = settings.fps === fps;
                    return (
                      <button
                        key={fps}
                        type="button"
                        onClick={() => onChangeSettings({ ...settings, fps })}
                        className={`min-h-[42px] rounded-xl border text-xs font-semibold font-mono transition-colors cursor-pointer ${
                          active
                            ? 'border-[#F97316] bg-[#F97316]/12 text-[#F97316]'
                            : 'border-[#E2E5EA] dark:border-[#262B36] bg-[#F7F8FA] dark:bg-[#191D25] text-[#323845] dark:text-[#D0D5DF]'
                        }`}
                      >
                        {fps} FPS
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Quality */}
              <div className="space-y-2">
                <span className="block text-xs font-semibold text-[#111318] dark:text-[#F3F5F8]">
                  {t.export.quality}
                </span>
                <div className="grid grid-cols-3 gap-2">
                  {QUALITIES.map((q) => {
                    const active = settings.quality === q;
                    return (
                      <button
                        key={q}
                        type="button"
                        onClick={() => onChangeSettings({ ...settings, quality: q })}
                        className={`min-h-[42px] rounded-xl border text-xs font-semibold transition-colors cursor-pointer ${
                          active
                            ? 'border-[#F97316] bg-[#F97316]/12 text-[#F97316]'
                            : 'border-[#E2E5EA] dark:border-[#262B36] bg-[#F7F8FA] dark:bg-[#191D25] text-[#323845] dark:text-[#D0D5DF]'
                        }`}
                      >
                        {t.export.qualityLabels[q]}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Summary metrics (unboxed clean dividers) */}
              <div className="pt-3 border-t border-[#ECEFF3] dark:border-[#222731] flex items-center justify-between text-xs">
                <div className="space-y-0.5">
                  <span className="text-[#5C6370] dark:text-[#8E96A4] block">{t.export.duration}</span>
                  <span className="font-mono tabular-nums font-semibold text-[#111318] dark:text-[#F3F5F8]">
                    {formatDurationShort(totalDuration)}
                  </span>
                </div>
                <div className="space-y-0.5 text-right">
                  <span className="text-[#5C6370] dark:text-[#8E96A4] block">
                    {t.export.estimatedSize}
                  </span>
                  <span className="font-mono tabular-nums font-semibold text-[#111318] dark:text-[#F3F5F8]">
                    ~{formatFileSize(estBytes)}
                  </span>
                </div>
              </div>

              {/* Hardware/size warnings */}
              {(showHighResWarn || showLargeSizeWarn) && (
                <div className="flex items-start gap-2.5 p-3 rounded-xl bg-amber-500/10 border border-amber-500/30 text-xs text-amber-800 dark:text-amber-300 leading-snug">
                  <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{showHighResWarn ? t.export.highResWarn : t.export.largeVideoWarn}</span>
                </div>
              )}

              {isError && (
                <div className="flex items-start gap-2.5 p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-xs text-rose-700 dark:text-rose-300 leading-snug">
                  <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{progress?.message || t.errors.exportFailed}</span>
                </div>
              )}
            </>
          )}

          {/* Running progress view */}
          {isRunning && progress && (
            <div className="py-6 space-y-5">
              <div className="flex flex-col items-center text-center gap-2">
                <Loader2 className="w-8 h-8 animate-spin text-[#F97316]" />
                <div className="text-sm font-semibold text-[#111318] dark:text-[#F3F5F8]">
                  {t.export.phases[progress.phase]}
                </div>
                <div className="text-3xl font-bold font-mono tabular-nums text-[#F97316]">
                  {progress.percent}%
                </div>
              </div>

              <div className="h-2.5 w-full rounded-full bg-[#E5E8EE] dark:bg-[#232833] overflow-hidden">
                <div
                  className="h-full bg-[#F97316] rounded-full transition-all duration-150"
                  style={{ width: `${progress.percent}%` }}
                />
              </div>

              <div className="flex items-center justify-between text-xs text-[#5C6370] dark:text-[#8E96A4] font-mono tabular-nums">
                <span>
                  {t.export.elapsed}: {Math.floor(progress.elapsedSec)}s
                </span>
                <span>
                  {t.export.eta}:{' '}
                  {progress.etaSec !== null && Number.isFinite(progress.etaSec)
                    ? `${Math.max(1, Math.ceil(progress.etaSec))}s`
                    : t.export.calculating}
                </span>
              </div>
            </div>
          )}

          {/* Completed view */}
          {isDone && progress && (
            <div className="space-y-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-emerald-500/15 text-emerald-500 flex items-center justify-center shrink-0">
                  <CheckCircle2 className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <h3 className="text-sm font-bold text-[#111318] dark:text-[#F3F5F8]">
                    {t.export.completeTitle}
                  </h3>
                  <p className="text-xs text-[#5C6370] dark:text-[#8E96A4]">
                    {t.export.completeDesc}
                  </p>
                </div>
              </div>

              <div className="rounded-xl overflow-hidden bg-black aspect-video flex items-center justify-center">
                <video
                  src={progress.outputUrl}
                  controls
                  playsInline
                  className="w-full h-full object-contain"
                />
              </div>

              <div className="flex items-center justify-between text-xs font-mono tabular-nums text-[#5C6370] dark:text-[#8E96A4]">
                <span>
                  {progress.actualExt?.toUpperCase()} ·{' '}
                  {(progress.actualCodec === 'h264'
                    ? 'H.264'
                    : progress.actualCodec?.toUpperCase()) || settings.codec.toUpperCase()}{' '}
                  · {dims.width}×{dims.height} · {settings.fps} FPS
                </span>
                <span>{formatFileSize(progress.outputBlob?.size ?? 0)}</span>
              </div>

              {progress.codecFallbackFrom && (
                <div className="p-2.5 rounded-xl bg-amber-500/10 border border-amber-500/30 text-[11px] text-amber-800 dark:text-amber-300 leading-snug">
                  {t.export.codecFallbackNote.replace(
                    '{codec}',
                    progress.actualCodec === 'h264'
                      ? 'H.264'
                      : (progress.actualCodec || 'H.264').toUpperCase()
                  )}
                </div>
              )}

              {progress.actualExt === 'webm' && (
                <div className="p-2.5 rounded-xl bg-amber-500/10 border border-amber-500/30 text-[11px] text-amber-800 dark:text-amber-300 leading-snug">
                  {t.export.mp4FallbackNote}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Footer actions */}
        <div className="px-5 pt-3 pb-safe border-t border-[#ECEFF3] dark:border-[#222731] bg-white dark:bg-[#15181E] flex flex-col gap-2">
          {!isRunning && !isDone && (
            <button
              type="button"
              onClick={onStartExport}
              className="w-full min-h-[48px] rounded-xl bg-[#F97316] hover:bg-[#EA580C] text-white text-sm font-semibold transition-colors cursor-pointer active:scale-[0.98]"
            >
              {t.export.startExport}
            </button>
          )}

          {isRunning && (
            <button
              type="button"
              onClick={onCancelExport}
              className="w-full min-h-[48px] rounded-xl bg-rose-500/12 hover:bg-rose-500/20 text-rose-600 dark:text-rose-400 text-sm font-semibold transition-colors cursor-pointer"
            >
              {t.export.cancelExport}
            </button>
          )}

          {isDone && (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {canShareFiles && (
                  <button
                    type="button"
                    onClick={handleShareToGallery}
                    className="min-h-[46px] px-4 rounded-xl bg-[#F97316] hover:bg-[#EA580C] text-white text-sm font-semibold inline-flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <Share2 className="w-4 h-4" />
                    {t.export.saveToGallery}
                  </button>
                )}
                <button
                  type="button"
                  onClick={handleDownload}
                  className={`min-h-[46px] px-4 rounded-xl text-sm font-semibold inline-flex items-center justify-center gap-2 cursor-pointer ${
                    canShareFiles
                      ? 'bg-[#F0F2F5] dark:bg-[#1E222B] text-[#111318] dark:text-[#F3F5F8] hover:bg-[#E4E7ED] dark:hover:bg-[#262C38]'
                      : 'bg-[#F97316] hover:bg-[#EA580C] text-white'
                  }`}
                >
                  <Download className="w-4 h-4" />
                  {t.export.downloadVideo}
                </button>
              </div>
              <button
                type="button"
                onClick={onResetProgress}
                className="min-h-[38px] text-xs font-medium text-[#5C6370] dark:text-[#8E96A4] hover:text-[#111318] dark:hover:text-white cursor-pointer"
              >
                {t.export.exportAnother}
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
