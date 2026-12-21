import type {
  AspectRatio,
  ExportCodec,
  ExportFps,
  ExportQuality,
  ExportResolution,
  VideoClip,
} from '../types/editor';

export function uid(prefix = 'id'): string {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
}

export function clamp(val: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, val));
}

export function formatTimecode(seconds: number, showTenths = true): string {
  if (!Number.isFinite(seconds) || seconds < 0) seconds = 0;
  const totalSec = Math.floor(seconds);
  const mins = Math.floor(totalSec / 60);
  const secs = totalSec % 60;
  const tenths = Math.floor((seconds - totalSec) * 10);
  const mm = String(mins).padStart(2, '0');
  const ss = String(secs).padStart(2, '0');
  if (!showTenths) return `${mm}:${ss}`;
  return `${mm}:${ss}.${tenths}`;
}

export function formatDurationShort(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) seconds = 0;
  if (seconds < 60) {
    return `${seconds.toFixed(1)}s`;
  }
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  return `${mins}:${String(secs).padStart(2, '0')}`;
}

export function formatFileSize(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 MB';
  const mb = bytes / (1024 * 1024);
  if (mb < 1) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  if (mb >= 1024) return `${(mb / 1024).toFixed(2)} GB`;
  return `${mb.toFixed(mb >= 10 ? 0 : 1)} MB`;
}

export function getClipDuration(clip: VideoClip): number {
  return Math.max(0.1, clip.trimEnd - clip.trimStart);
}

export function getClipEffectiveTransitionDuration(
  clips: VideoClip[],
  index: number
): number {
  if (index <= 0) return 0;
  const cur = clips[index];
  const prev = clips[index - 1];
  if (!cur || !prev || cur.transitionIn === 'none') return 0;
  const maxAllowed = Math.min(getClipDuration(prev), getClipDuration(cur)) * 0.45;
  return clamp(cur.transitionDuration, 0, Math.max(0, maxAllowed));
}

export interface TimelineClipSpan {
  clip: VideoClip;
  index: number;
  startTime: number;
  endTime: number;
  duration: number;
  transitionInDuration: number;
}

export function computeTimelineLayout(clips: VideoClip[]): {
  spans: TimelineClipSpan[];
  totalDuration: number;
} {
  const spans: TimelineClipSpan[] = [];
  let cursor = 0;
  for (let i = 0; i < clips.length; i++) {
    const clip = clips[i];
    const duration = getClipDuration(clip);
    const transDur = getClipEffectiveTransitionDuration(clips, i);
    const startTime = i === 0 ? 0 : Math.max(0, cursor - transDur);
    const endTime = startTime + duration;
    spans.push({
      clip,
      index: i,
      startTime,
      endTime,
      duration,
      transitionInDuration: transDur,
    });
    cursor = endTime;
  }
  return { spans, totalDuration: cursor };
}

export function getResolutionDimensions(
  resolution: ExportResolution,
  aspectRatio: AspectRatio,
  firstClip?: VideoClip
): { width: number; height: number } {
  const shortSideMap: Record<ExportResolution, number> = {
    '720p': 720,
    '1080p': 1080,
    '2k': 1440,
    '4k': 2160,
  };
  const shortSide = shortSideMap[resolution];

  let ratio = 16 / 9;
  if (aspectRatio === 'auto' && firstClip && firstClip.width > 0 && firstClip.height > 0) {
    ratio = firstClip.width / firstClip.height;
  } else if (aspectRatio === '9:16') {
    ratio = 9 / 16;
  } else if (aspectRatio === '16:9') {
    ratio = 16 / 9;
  } else if (aspectRatio === '1:1') {
    ratio = 1;
  } else if (aspectRatio === '4:5') {
    ratio = 4 / 5;
  }

  let width: number;
  let height: number;
  if (ratio >= 1) {
    height = shortSide;
    width = Math.round(shortSide * ratio);
  } else {
    width = shortSide;
    height = Math.round(shortSide / ratio);
  }

  // H.264 requires even dimensions
  width = Math.max(2, Math.round(width / 2) * 2);
  height = Math.max(2, Math.round(height / 2) * 2);
  return { width, height };
}

export function getTargetBitrateBps(
  resolution: ExportResolution,
  fps: ExportFps,
  quality: ExportQuality,
  codec: ExportCodec = 'h264'
): number {
  const baseMbps: Record<ExportResolution, number> = {
    '720p': 4.5,
    '1080p': 8.5,
    '2k': 16,
    '4k': 30,
  };
  const qualityMult: Record<ExportQuality, number> = {
    low: 0.55,
    medium: 1.0,
    high: 1.55,
  };
  const fpsMult = fps === 60 ? 1.45 : fps === 24 ? 0.88 : 1.0;
  // AV1 achieves comparable visual fidelity at ~32% lower bitrate than H.264
  const codecMult = codec === 'av1' ? 0.68 : 1.0;
  return Math.round(baseMbps[resolution] * qualityMult[quality] * fpsMult * codecMult * 1_000_000);
}

export function estimateExportSizeBytes(
  durationSec: number,
  resolution: ExportResolution,
  fps: ExportFps,
  quality: ExportQuality,
  hasAudio: boolean,
  codec: ExportCodec = 'h264'
): number {
  const videoBps = getTargetBitrateBps(resolution, fps, quality, codec);
  const audioBps = hasAudio ? 160_000 : 0;
  return Math.round(((videoBps + audioBps) / 8) * Math.max(0.5, durationSec));
}
