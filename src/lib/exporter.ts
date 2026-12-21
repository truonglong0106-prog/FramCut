import { Muxer, ArrayBufferTarget } from 'mp4-muxer';
import type {
  AspectRatio,
  AudioTrack,
  ExportCodec,
  ExportProgress,
  ExportSettings,
  VideoClip,
} from '../types/editor';
import {
  computeTimelineLayout,
  getResolutionDimensions,
  getTargetBitrateBps,
} from './format';
import { generateBuiltInAudioBuffer } from './media';
import { renderCompositionFrame, resolveActiveFrame } from './renderer';
import { getMediaBlob } from './storage';

export interface ExportOptions {
  clips: VideoClip[];
  audioTrack: AudioTrack | null;
  aspectRatio: AspectRatio;
  settings: ExportSettings;
  signal: AbortSignal;
  onProgress: (p: ExportProgress) => void;
}

function getH264CodecForDims(width: number, height: number, fps: number): string {
  const macroblocks = Math.ceil(width / 16) * Math.ceil(height / 16);
  const mbps = macroblocks * fps;
  if (width >= 3840 || height >= 3840 || mbps > 500000) return 'avc1.640034'; // High L5.2
  if (width >= 2560 || height >= 2560 || mbps > 240000) return 'avc1.640032'; // High L5.0
  if (width >= 1920 || height >= 1920 || mbps > 120000) return 'avc1.64002a'; // High L4.2
  return 'avc1.42001f'; // Baseline L3.1 (broadest Android compatibility)
}

function getAv1CodecCandidates(width: number, height: number, fps: number): string[] {
  const pixels = width * height;
  if (pixels >= 3840 * 2000) {
    return fps >= 50
      ? ['av01.0.13M.08', 'av01.0.12M.08', 'av01.0.09M.08']
      : ['av01.0.12M.08', 'av01.0.13M.08', 'av01.0.08M.08'];
  }
  if (pixels >= 1900 * 1000) {
    return fps >= 50
      ? ['av01.0.09M.08', 'av01.0.08M.08', 'av01.0.12M.08']
      : ['av01.0.08M.08', 'av01.0.09M.08', 'av01.0.05M.08'];
  }
  return fps >= 50
    ? ['av01.0.05M.08', 'av01.0.04M.08', 'av01.0.08M.08']
    : ['av01.0.04M.08', 'av01.0.05M.08', 'av01.0.08M.08'];
}

function getH264CodecCandidates(width: number, height: number, fps: number): string[] {
  return [
    getH264CodecForDims(width, height, fps),
    'avc1.42001f',
    'avc1.42E01E',
  ];
}

export async function isCodecSupportedInBrowser(
  codec: ExportCodec,
  width: number,
  height: number,
  fps: number
): Promise<boolean> {
  if (typeof VideoEncoder !== 'undefined') {
    const candidates =
      codec === 'av1'
        ? getAv1CodecCandidates(width, height, fps)
        : getH264CodecCandidates(width, height, fps);
    for (const c of candidates) {
      try {
        const res = await VideoEncoder.isConfigSupported({
          codec: c,
          width,
          height,
          bitrate: codec === 'av1' ? 3_500_000 : 5_000_000,
          framerate: fps,
        });
        if (res.supported) return true;
      } catch {
        // try next candidate
      }
    }
  }
  if (typeof MediaRecorder !== 'undefined') {
    const mimes =
      codec === 'av1'
        ? ['video/mp4;codecs=av01.0.05M.08', 'video/mp4;codecs=av01', 'video/webm;codecs=av01']
        : ['video/mp4;codecs=avc1.42E01E,mp4a.40.2', 'video/mp4;codecs=avc1'];
    if (mimes.some((m) => MediaRecorder.isTypeSupported(m))) return true;
  }
  return false;
}

async function prepareVideoElements(
  clips: VideoClip[],
  signal: AbortSignal
): Promise<{ videoMap: Map<string, HTMLVideoElement>; urls: string[] }> {
  const videoMap = new Map<string, HTMLVideoElement>();
  const urls: string[] = [];

  for (const clip of clips) {
    if (signal.aborted) break;
    if (clip.sourceType !== 'file') continue;
    if (videoMap.has(clip.mediaId)) continue;

    const blob = await getMediaBlob(clip.mediaId);
    if (!blob) continue;

    const url = URL.createObjectURL(blob);
    urls.push(url);

    const video = document.createElement('video');
    video.muted = true;
    video.playsInline = true;
    video.preload = 'auto';
    video.src = url;

    await new Promise<void>((resolve) => {
      const timer = window.setTimeout(resolve, 10000);
      video.onloadeddata = () => {
        window.clearTimeout(timer);
        resolve();
      };
      video.onerror = () => {
        window.clearTimeout(timer);
        resolve();
      };
    });

    videoMap.set(clip.mediaId, video);
  }
  return { videoMap, urls };
}

function releaseVideoElements(videoMap: Map<string, HTMLVideoElement>, urls: string[]): void {
  videoMap.forEach((v) => {
    v.pause();
    v.removeAttribute('src');
    v.load();
  });
  videoMap.clear();
  for (const u of urls) {
    URL.revokeObjectURL(u);
  }
}

async function seekVideoPrecise(video: HTMLVideoElement, targetSec: number): Promise<void> {
  const clamped = Math.max(0, Math.min(Math.max(0, (video.duration || targetSec) - 0.01), targetSec));
  if (Math.abs(video.currentTime - clamped) < 0.015 && video.readyState >= 2) {
    return;
  }
  await new Promise<void>((resolve) => {
    const timer = window.setTimeout(resolve, 1200);
    const onSeeked = () => {
      window.clearTimeout(timer);
      video.removeEventListener('seeked', onSeeked);
      resolve();
    };
    video.addEventListener('seeked', onSeeked);
    video.currentTime = clamped;
  });
}

async function buildMixedAudioBuffer(
  clips: VideoClip[],
  audioTrack: AudioTrack | null,
  totalDuration: number,
  sampleRate = 48000
): Promise<AudioBuffer | null> {
  const hasMusic = Boolean(audioTrack && !audioTrack.muted && audioTrack.volume > 0);
  const hasClipAudio = clips.some((c) => c.sourceType === 'file' && !c.muted && c.volume > 0);
  if (!hasMusic && !hasClipAudio) return null;

  const length = Math.max(1, Math.ceil(totalDuration * sampleRate));
  const offline = new OfflineAudioContext(2, length, sampleRate);
  let scheduledAny = false;

  // Mix background music track (looped if shorter than total timeline)
  if (hasMusic && audioTrack) {
    let musicBuf: AudioBuffer | null = null;
    if (audioTrack.sourceType === 'builtin' && audioTrack.builtinId) {
      musicBuf = await generateBuiltInAudioBuffer(
        audioTrack.builtinId,
        sampleRate,
        Math.min(24, Math.max(8, totalDuration))
      );
    } else if (audioTrack.sourceType === 'file' && audioTrack.mediaId) {
      const blob = await getMediaBlob(audioTrack.mediaId);
      if (blob) {
        const arr = await blob.arrayBuffer();
        musicBuf = await offline.decodeAudioData(arr.slice(0)).catch(() => null);
      }
    }

    if (musicBuf) {
      const src = offline.createBufferSource();
      src.buffer = musicBuf;
      src.loop = musicBuf.duration < totalDuration;
      const g = offline.createGain();
      const targetVol = Math.max(0, Math.min(1, audioTrack.volume));

      if (audioTrack.fadeIn) {
        g.gain.setValueAtTime(0.001, 0);
        g.gain.linearRampToValueAtTime(targetVol, Math.min(1.5, totalDuration * 0.25));
      } else {
        g.gain.setValueAtTime(targetVol, 0);
      }
      if (audioTrack.fadeOut && totalDuration > 1.2) {
        const fadeStart = Math.max(0, totalDuration - Math.min(2.0, totalDuration * 0.25));
        g.gain.setValueAtTime(targetVol, fadeStart);
        g.gain.linearRampToValueAtTime(0.001, totalDuration);
      }

      src.connect(g);
      g.connect(offline.destination);
      src.start(0);
      src.stop(totalDuration);
      scheduledAny = true;
    }
  }

  // Mix original clip audio tracks
  if (hasClipAudio) {
    const { spans } = computeTimelineLayout(clips);
    const decodedCache = new Map<string, AudioBuffer>();
    for (const span of spans) {
      const c = span.clip;
      if (c.sourceType !== 'file' || c.muted || c.volume <= 0) continue;
      let buf = decodedCache.get(c.mediaId);
      if (!buf) {
        const blob = await getMediaBlob(c.mediaId);
        if (!blob) continue;
        try {
          const arr = await blob.arrayBuffer();
          buf = await offline.decodeAudioData(arr.slice(0));
          decodedCache.set(c.mediaId, buf);
        } catch {
          continue;
        }
      }
      if (!buf) continue;
      const offset = Math.max(0, Math.min(buf.duration - 0.05, c.trimStart));
      const dur = Math.min(span.duration, Math.max(0.05, buf.duration - offset));
      const src = offline.createBufferSource();
      src.buffer = buf;
      const g = offline.createGain();
      g.gain.value = Math.max(0, Math.min(1, c.volume));
      src.connect(g);
      g.connect(offline.destination);
      src.start(span.startTime, offset, dur);
      scheduledAny = true;
    }
  }

  if (!scheduledAny) return null;
  return offline.startRendering();
}

async function encodeWithWebCodecsMp4(
  options: ExportOptions,
  targetCodec: ExportCodec,
  width: number,
  height: number,
  totalDuration: number,
  startWallTime: number
): Promise<{ blob: Blob; actualCodec: ExportCodec } | null> {
  if (typeof VideoEncoder === 'undefined' || typeof VideoFrame === 'undefined') {
    return null;
  }

  const { clips, audioTrack, settings, signal, onProgress } = options;
  const bitrate = getTargetBitrateBps(
    settings.resolution,
    settings.fps,
    settings.quality,
    targetCodec
  );

  const codecCandidates =
    targetCodec === 'av1'
      ? getAv1CodecCandidates(width, height, settings.fps)
      : getH264CodecCandidates(width, height, settings.fps);

  let selectedCodec: string | null = null;
  for (const codec of codecCandidates) {
    try {
      const support = await VideoEncoder.isConfigSupported({
        codec,
        width,
        height,
        bitrate,
        framerate: settings.fps,
      });
      if (support.supported) {
        selectedCodec = codec;
        break;
      }
    } catch {
      // try next candidate
    }
  }

  if (!selectedCodec) return null;

  // Prepare mixed audio (and check AAC encoding support)
  let audioBuffer: AudioBuffer | null = null;
  let audioEncoderSupported = false;
  const audioSampleRate = 48000;
  try {
    audioBuffer = await buildMixedAudioBuffer(clips, audioTrack, totalDuration, audioSampleRate);
    if (audioBuffer && typeof AudioEncoder !== 'undefined' && typeof AudioData !== 'undefined') {
      const sup = await AudioEncoder.isConfigSupported({
        codec: 'mp4a.40.2',
        numberOfChannels: 2,
        sampleRate: audioSampleRate,
        bitrate: 160_000,
      });
      audioEncoderSupported = Boolean(sup.supported);
    }
  } catch {
    audioBuffer = null;
    audioEncoderSupported = false;
  }

  const target = new ArrayBufferTarget();
  const muxer = new Muxer({
    target,
    video: {
      codec: targetCodec === 'av1' ? 'av1' : 'avc',
      width,
      height,
    },
    audio: audioEncoderSupported
      ? {
          codec: 'aac',
          numberOfChannels: 2,
          sampleRate: audioSampleRate,
        }
      : undefined,
    fastStart: 'in-memory',
  });

  let encodeError: Error | null = null;
  const videoEncoder = new VideoEncoder({
    output: (chunk, meta) => muxer.addVideoChunk(chunk, meta),
    error: (err) => {
      encodeError = err instanceof Error ? err : new Error(String(err));
    },
  });

  videoEncoder.configure({
    codec: selectedCodec,
    width,
    height,
    bitrate,
    framerate: settings.fps,
    latencyMode: 'quality',
  });

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('CANVAS_UNAVAILABLE');

  const { videoMap, urls } = await prepareVideoElements(clips, signal);

  try {
    const totalFrames = Math.max(1, Math.ceil(totalDuration * settings.fps));
    const frameDurationUs = Math.round(1_000_000 / settings.fps);

    for (let f = 0; f < totalFrames; f++) {
      if (signal.aborted) {
        videoEncoder.close();
        return null;
      }
      if (encodeError) throw encodeError;

      const t = f / settings.fps;
      const active = resolveActiveFrame(clips, t);

      // Frame-accurate seeking for uploaded video files
      if (active.current && active.current.span.clip.sourceType === 'file') {
        const v = videoMap.get(active.current.span.clip.mediaId);
        if (v) await seekVideoPrecise(v, active.current.sourceTime);
      }
      if (active.incoming && active.incoming.span.clip.sourceType === 'file') {
        const v = videoMap.get(active.incoming.span.clip.mediaId);
        if (v) await seekVideoPrecise(v, active.incoming.sourceTime);
      }

      renderCompositionFrame(ctx, clips, t, width, height, videoMap);

      const frame = new VideoFrame(canvas, {
        timestamp: f * frameDurationUs,
        duration: frameDurationUs,
      });

      const keyFrame = f % Math.max(1, settings.fps * 2) === 0;
      videoEncoder.encode(frame, { keyFrame });
      frame.close();

      // Prevent RAM queue buildup on mobile Android devices
      if (videoEncoder.encodeQueueSize > 6) {
        await new Promise<void>((resolve) => {
          const check = () => {
            if (videoEncoder.encodeQueueSize <= 2 || signal.aborted) {
              resolve();
            } else {
              window.setTimeout(check, 8);
            }
          };
          check();
        });
      }

      if (f % Math.max(1, Math.floor(settings.fps / 4)) === 0 || f === totalFrames - 1) {
        const ratio = (f + 1) / totalFrames;
        const elapsed = (performance.now() - startWallTime) / 1000;
        const eta = ratio > 0.04 ? (elapsed / ratio) * (1 - ratio) : null;
        onProgress({
          phase: 'rendering',
          percent: Math.min(86, Math.round(ratio * 84) + 2),
          elapsedSec: elapsed,
          etaSec: eta,
        });
        // Yield briefly to keep UI responsive and Cancel button instant
        await new Promise((r) => window.setTimeout(r, 0));
      }
    }

    onProgress({
      phase: 'encoding',
      percent: 90,
      elapsedSec: (performance.now() - startWallTime) / 1000,
      etaSec: 2,
    });

    await videoEncoder.flush();
    videoEncoder.close();

    // Encode mixed audio into AAC packets
    if (audioEncoderSupported && audioBuffer) {
      const audioEncoder = new AudioEncoder({
        output: (chunk, meta) => muxer.addAudioChunk(chunk, meta),
        error: () => {
          // Non-fatal; keep video track
        },
      });
      audioEncoder.configure({
        codec: 'mp4a.40.2',
        numberOfChannels: 2,
        sampleRate: audioSampleRate,
        bitrate: 160_000,
      });

      const left = audioBuffer.getChannelData(0);
      const right = audioBuffer.numberOfChannels > 1 ? audioBuffer.getChannelData(1) : left;
      const chunkSize = 1024;
      const totalSamples = audioBuffer.length;

      for (let pos = 0; pos < totalSamples; pos += chunkSize) {
        if (signal.aborted) {
          audioEncoder.close();
          return null;
        }
        const frames = Math.min(chunkSize, totalSamples - pos);
        const planar = new Float32Array(frames * 2);
        planar.set(left.subarray(pos, pos + frames), 0);
        planar.set(right.subarray(pos, pos + frames), frames);

        const audioData = new AudioData({
          format: 'f32-planar',
          sampleRate: audioSampleRate,
          numberOfFrames: frames,
          numberOfChannels: 2,
          timestamp: Math.round((pos / audioSampleRate) * 1_000_000),
          data: planar,
        });
        audioEncoder.encode(audioData);
        audioData.close();
      }
      await audioEncoder.flush();
      audioEncoder.close();
    }

    onProgress({
      phase: 'finalizing',
      percent: 97,
      elapsedSec: (performance.now() - startWallTime) / 1000,
      etaSec: 0.5,
    });

    muxer.finalize();
    const { buffer } = target;
    return {
      blob: new Blob([buffer], { type: 'video/mp4' }),
      actualCodec: targetCodec,
    };
  } finally {
    releaseVideoElements(videoMap, urls);
  }
}

async function encodeWithMediaRecorder(
  options: ExportOptions,
  width: number,
  height: number,
  totalDuration: number,
  startWallTime: number
): Promise<{
  blob: Blob;
  mime: string;
  ext: 'mp4' | 'webm';
  actualCodec: 'h264' | 'av1' | 'vp9' | 'vp8';
} | null> {
  if (typeof MediaRecorder === 'undefined') {
    throw new Error('MEDIARECORDER_UNAVAILABLE');
  }

  const { clips, audioTrack, settings, signal, onProgress } = options;

  const av1Candidates: { mime: string; ext: 'mp4' | 'webm'; codec: 'av1' }[] = [
    { mime: 'video/mp4;codecs=av01.0.08M.08,mp4a.40.2', ext: 'mp4', codec: 'av1' },
    { mime: 'video/mp4;codecs=av01.0.05M.08', ext: 'mp4', codec: 'av1' },
    { mime: 'video/mp4;codecs=av01', ext: 'mp4', codec: 'av1' },
    { mime: 'video/webm;codecs=av01,opus', ext: 'webm', codec: 'av1' },
    { mime: 'video/webm;codecs=av01', ext: 'webm', codec: 'av1' },
  ];

  const h264Candidates: { mime: string; ext: 'mp4' | 'webm'; codec: 'h264' | 'vp9' | 'vp8' }[] = [
    { mime: 'video/mp4;codecs=avc1.42E01E,mp4a.40.2', ext: 'mp4', codec: 'h264' },
    { mime: 'video/mp4;codecs=avc1', ext: 'mp4', codec: 'h264' },
    { mime: 'video/mp4', ext: 'mp4', codec: 'h264' },
    { mime: 'video/webm;codecs=vp9,opus', ext: 'webm', codec: 'vp9' },
    { mime: 'video/webm;codecs=vp8,opus', ext: 'webm', codec: 'vp8' },
    { mime: 'video/webm', ext: 'webm', codec: 'vp8' },
  ];

  const mimeCandidates =
    settings.codec === 'av1'
      ? [...av1Candidates, ...h264Candidates]
      : h264Candidates;

  const chosen = mimeCandidates.find((c) => MediaRecorder.isTypeSupported(c.mime));
  if (!chosen) throw new Error('NO_SUPPORTED_CODEC');

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('CANVAS_UNAVAILABLE');

  const { videoMap, urls } = await prepareVideoElements(clips, signal);
  const canvasStream = canvas.captureStream(settings.fps);

  // Mix audio via Web Audio API into stream
  let audioCtx: AudioContext | null = null;
  let audioSource: AudioBufferSourceNode | null = null;
  try {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    const mixed = await buildMixedAudioBuffer(clips, audioTrack, totalDuration, 44100);
    if (mixed && AudioCtx) {
      audioCtx = new AudioCtx();
      const dest = audioCtx.createMediaStreamDestination();
      audioSource = audioCtx.createBufferSource();
      audioSource.buffer = mixed;
      audioSource.connect(dest);
      dest.stream.getAudioTracks().forEach((tr) => canvasStream.addTrack(tr));
    }
  } catch {
    // Proceed video-only if audio track fails
  }

  const chunks: BlobPart[] = [];
  const recorder = new MediaRecorder(canvasStream, {
    mimeType: chosen.mime,
    videoBitsPerSecond: getTargetBitrateBps(
      settings.resolution,
      settings.fps,
      settings.quality,
      chosen.codec === 'av1' ? 'av1' : 'h264'
    ),
  });

  recorder.ondataavailable = (ev) => {
    if (ev.data && ev.data.size > 0) {
      chunks.push(ev.data);
    }
  };

  const stopPromise = new Promise<Blob>((resolve, reject) => {
    recorder.onstop = () => {
      resolve(new Blob(chunks, { type: chosen.mime.split(';')[0] }));
    };
    recorder.onerror = () => reject(new Error('RECORDER_ERROR'));
  });

  try {
    // Pre-draw frame 0
    renderCompositionFrame(ctx, clips, 0, width, height, videoMap);
    recorder.start(250);
    if (audioSource && audioCtx) {
      audioSource.start(0);
    }

    const playbackStart = performance.now();
    await new Promise<void>((resolve) => {
      const tick = () => {
        if (signal.aborted) {
          resolve();
          return;
        }
        const elapsedSec = (performance.now() - playbackStart) / 1000;
        const clampedT = Math.min(totalDuration, elapsedSec);

        // Sync real video elements smoothly during real-time recording
        const active = resolveActiveFrame(clips, clampedT);
        if (active.current && active.current.span.clip.sourceType === 'file') {
          const v = videoMap.get(active.current.span.clip.mediaId);
          if (v && Math.abs(v.currentTime - active.current.sourceTime) > 0.25) {
            v.currentTime = active.current.sourceTime;
          }
          if (v && v.paused) v.play().catch(() => {});
        }
        if (active.incoming && active.incoming.span.clip.sourceType === 'file') {
          const v = videoMap.get(active.incoming.span.clip.mediaId);
          if (v && Math.abs(v.currentTime - active.incoming.sourceTime) > 0.25) {
            v.currentTime = active.incoming.sourceTime;
          }
          if (v && v.paused) v.play().catch(() => {});
        }

        renderCompositionFrame(ctx, clips, clampedT, width, height, videoMap);

        const ratio = Math.min(1, clampedT / Math.max(0.1, totalDuration));
        onProgress({
          phase: 'rendering',
          percent: Math.min(95, Math.round(ratio * 94) + 1),
          elapsedSec: (performance.now() - startWallTime) / 1000,
          etaSec: Math.max(0, totalDuration - clampedT),
        });

        if (elapsedSec >= totalDuration) {
          resolve();
        } else {
          requestAnimationFrame(tick);
        }
      };
      requestAnimationFrame(tick);
    });

    if (recorder.state !== 'inactive') {
      recorder.stop();
    }
    if (signal.aborted) {
      return null;
    }

    onProgress({
      phase: 'finalizing',
      percent: 98,
      elapsedSec: (performance.now() - startWallTime) / 1000,
      etaSec: 0.3,
    });

    const blob = await stopPromise;
    return {
      blob,
      mime: chosen.mime.split(';')[0],
      ext: chosen.ext,
      actualCodec: chosen.codec,
    };
  } finally {
    canvasStream.getTracks().forEach((tr) => tr.stop());
    if (audioSource) {
      try {
        audioSource.stop();
      } catch {
        // ignore
      }
    }
    if (audioCtx) {
      await audioCtx.close().catch(() => {});
    }
    releaseVideoElements(videoMap, urls);
  }
}

export async function runVideoExport(options: ExportOptions): Promise<void> {
  const { clips, aspectRatio, settings, signal, onProgress } = options;
  const startWallTime = performance.now();
  const { totalDuration } = computeTimelineLayout(clips);

  if (clips.length === 0 || totalDuration <= 0.05) {
    throw new Error('EMPTY_TIMELINE');
  }

  onProgress({
    phase: 'preparing',
    percent: 2,
    elapsedSec: 0,
    etaSec: null,
  });

  const { width, height } = getResolutionDimensions(settings.resolution, aspectRatio, clips[0]);

  try {
    // 1. Try requested codec via WebCodecs + mp4-muxer (H.264 or AV1 inside true MP4)
    const primaryRes = await encodeWithWebCodecsMp4(
      options,
      settings.codec,
      width,
      height,
      totalDuration,
      startWallTime
    );
    if (signal.aborted) {
      onProgress({ phase: 'cancelled', percent: 0, elapsedSec: 0, etaSec: null });
      return;
    }
    if (primaryRes && primaryRes.blob.size > 0) {
      const url = URL.createObjectURL(primaryRes.blob);
      onProgress({
        phase: 'done',
        percent: 100,
        elapsedSec: (performance.now() - startWallTime) / 1000,
        etaSec: 0,
        outputBlob: primaryRes.blob,
        outputUrl: url,
        actualMime: 'video/mp4',
        actualExt: 'mp4',
        actualCodec: primaryRes.actualCodec,
      });
      return;
    }

    // 2. If user asked for AV1 and WebCodecs AV1 isn't available, try MediaRecorder AV1 first
    if (settings.codec === 'av1' && typeof MediaRecorder !== 'undefined') {
      const hasMrAv1 = [
        'video/mp4;codecs=av01.0.08M.08,mp4a.40.2',
        'video/mp4;codecs=av01.0.05M.08',
        'video/mp4;codecs=av01',
        'video/webm;codecs=av01,opus',
        'video/webm;codecs=av01',
      ].some((m) => MediaRecorder.isTypeSupported(m));
      if (hasMrAv1) {
        const mrAv1 = await encodeWithMediaRecorder(options, width, height, totalDuration, startWallTime);
        if (signal.aborted) {
          onProgress({ phase: 'cancelled', percent: 0, elapsedSec: 0, etaSec: null });
          return;
        }
        if (mrAv1 && mrAv1.blob.size > 0) {
          const url = URL.createObjectURL(mrAv1.blob);
          onProgress({
            phase: 'done',
            percent: 100,
            elapsedSec: (performance.now() - startWallTime) / 1000,
            etaSec: 0,
            outputBlob: mrAv1.blob,
            outputUrl: url,
            actualMime: mrAv1.mime,
            actualExt: mrAv1.ext,
            actualCodec: mrAv1.actualCodec,
          });
          return;
        }
      }

      // 3. Otherwise fall back to H.264 MP4 via WebCodecs so output stays genuine MP4
      const h264Fallback = await encodeWithWebCodecsMp4(
        options,
        'h264',
        width,
        height,
        totalDuration,
        startWallTime
      );
      if (signal.aborted) {
        onProgress({ phase: 'cancelled', percent: 0, elapsedSec: 0, etaSec: null });
        return;
      }
      if (h264Fallback && h264Fallback.blob.size > 0) {
        const url = URL.createObjectURL(h264Fallback.blob);
        onProgress({
          phase: 'done',
          percent: 100,
          elapsedSec: (performance.now() - startWallTime) / 1000,
          etaSec: 0,
          outputBlob: h264Fallback.blob,
          outputUrl: url,
          actualMime: 'video/mp4',
          actualExt: 'mp4',
          actualCodec: 'h264',
          codecFallbackFrom: 'av1',
        });
        return;
      }
    }

    // 4. Final fallback to MediaRecorder (probes MP4 first, then WebM)
    const fallback = await encodeWithMediaRecorder(options, width, height, totalDuration, startWallTime);
    if (signal.aborted) {
      onProgress({ phase: 'cancelled', percent: 0, elapsedSec: 0, etaSec: null });
      return;
    }
    if (!fallback || fallback.blob.size === 0) {
      throw new Error('EXPORT_EMPTY');
    }
    const url = URL.createObjectURL(fallback.blob);
    onProgress({
      phase: 'done',
      percent: 100,
      elapsedSec: (performance.now() - startWallTime) / 1000,
      etaSec: 0,
      outputBlob: fallback.blob,
      outputUrl: url,
      actualMime: fallback.mime,
      actualExt: fallback.ext,
      actualCodec: fallback.actualCodec,
      codecFallbackFrom:
        settings.codec !== fallback.actualCodec ? settings.codec : undefined,
    });
  } catch (err) {
    if (signal.aborted) {
      onProgress({ phase: 'cancelled', percent: 0, elapsedSec: 0, etaSec: null });
      return;
    }
    throw err;
  }
}
