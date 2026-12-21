export type Locale = 'vi' | 'en';
export type ThemeMode = 'dark' | 'light';

export type TransitionType =
  | 'none'
  | 'fade'
  | 'dipBlack'
  | 'slideLeft'
  | 'slideRight'
  | 'zoomIn';

export type AspectRatio = 'auto' | '16:9' | '9:16' | '1:1' | '4:5';

export type SampleSceneId = 'coastal' | 'mountain' | 'neonCity' | 'studio';

export type BuiltInMusicId = 'lofi' | 'acoustic' | 'cinematic';

export type ExportCodec = 'h264' | 'av1';
export type ExportResolution = '720p' | '1080p' | '2k' | '4k';
export type ExportFps = 24 | 30 | 60;
export type ExportQuality = 'low' | 'medium' | 'high';

export type EditorTool = 'trim' | 'split' | 'merge' | 'transition' | 'music' | 'ratio';

export interface VideoClip {
  id: string;
  /** References an IndexedDB media blob id (for uploaded files) or sample:<id> for built-in clips */
  mediaId: string;
  name: string;
  sourceType: 'file' | 'sample';
  sampleScene?: SampleSceneId;
  /** Full original duration of the source clip in seconds */
  sourceDuration: number;
  /** Start trim point inside sourceDuration (seconds) */
  trimStart: number;
  /** End trim point inside sourceDuration (seconds) */
  trimEnd: number;
  width: number;
  height: number;
  volume: number; // 0..1
  muted: boolean;
  /** Transition applied when entering this clip from the previous clip */
  transitionIn: TransitionType;
  /** Transition duration in seconds (clamped dynamically to fit adjacent clips) */
  transitionDuration: number;
  /** Lightweight base64 JPEG thumbnails for timeline filmstrip */
  thumbnails: string[];
  fileSize?: number;
  mimeType?: string;
  /** Marks clip removed/hidden? We remove from clips[] on delete and keep in Undo stack */
  deleted?: boolean;
}

export interface AudioTrack {
  id: string;
  name: string;
  sourceType: 'file' | 'builtin';
  mediaId?: string;
  builtinId?: BuiltInMusicId;
  duration: number;
  volume: number; // 0..1
  muted: boolean;
  fadeIn: boolean;
  fadeOut: boolean;
  /** Normalized waveform peaks 0..1 (length ~80) */
  waveform: number[];
}

export interface ExportSettings {
  format: 'mp4';
  codec: ExportCodec;
  resolution: ExportResolution;
  fps: ExportFps;
  quality: ExportQuality;
}

export interface ProjectData {
  id: string;
  name: string;
  updatedAt: number;
  clips: VideoClip[];
  audioTrack: AudioTrack | null;
  aspectRatio: AspectRatio;
}

export interface HistorySnapshot {
  clips: VideoClip[];
  audioTrack: AudioTrack | null;
  aspectRatio: AspectRatio;
  selectedClipId: string | null;
}

export interface ToastItem {
  id: string;
  kind: 'info' | 'success' | 'warning' | 'error';
  message: string;
}

export interface ExportProgress {
  phase: 'preparing' | 'rendering' | 'encoding' | 'finalizing' | 'done' | 'cancelled' | 'error';
  percent: number;
  elapsedSec: number;
  etaSec: number | null;
  message?: string;
  outputBlob?: Blob;
  outputUrl?: string;
  actualMime?: string;
  actualExt?: 'mp4' | 'webm';
  actualCodec?: 'h264' | 'av1' | 'vp9' | 'vp8';
  codecFallbackFrom?: ExportCodec;
}
