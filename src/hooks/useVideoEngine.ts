import { useCallback, useEffect, useRef } from 'react';
import type { AudioTrack, VideoClip } from '../types/editor';
import { computeTimelineLayout } from '../lib/format';
import { generateBuiltInAudioBuffer } from '../lib/media';
import { resolveActiveFrame } from '../lib/renderer';
import { getMediaBlob } from '../lib/storage';

interface EngineOptions {
  clips: VideoClip[];
  audioTrack: AudioTrack | null;
  playhead: number;
  setPlayhead: (t: number) => void;
  isPlaying: boolean;
  setIsPlaying: (p: boolean) => void;
  onRenderRequest: (timeSec: number) => void;
  onMediaError?: (mediaId: string) => void;
}

/**
 * Manages real-time playback clock, cached <video> elements from IndexedDB,
 * and synchronized Web Audio API background music preview.
 */
export function useVideoEngine({
  clips,
  audioTrack,
  playhead,
  setPlayhead,
  isPlaying,
  setIsPlaying,
  onRenderRequest,
  onMediaError,
}: EngineOptions) {
  const videoMapRef = useRef<Map<string, HTMLVideoElement>>(new Map());
  const urlMapRef = useRef<Map<string, string>>(new Map());
  const loadingSetRef = useRef<Set<string>>(new Set());

  const playheadRef = useRef(playhead);
  const clipsRef = useRef(clips);
  const audioTrackRef = useRef(audioTrack);
  const isPlayingRef = useRef(isPlaying);
  const onRenderRef = useRef(onRenderRequest);
  const onMediaErrorRef = useRef(onMediaError);

  playheadRef.current = playhead;
  clipsRef.current = clips;
  audioTrackRef.current = audioTrack;
  isPlayingRef.current = isPlaying;
  onRenderRef.current = onRenderRequest;
  onMediaErrorRef.current = onMediaError;

  // Web Audio background music playback state
  const audioCtxRef = useRef<AudioContext | null>(null);
  const musicBufferRef = useRef<{ key: string; buffer: AudioBuffer } | null>(null);
  const musicNodeRef = useRef<AudioBufferSourceNode | null>(null);
  const musicGainRef = useRef<GainNode | null>(null);

  const ensureVideoLoaded = useCallback(async (mediaId: string) => {
    if (videoMapRef.current.has(mediaId) || loadingSetRef.current.has(mediaId)) return;
    loadingSetRef.current.add(mediaId);
    try {
      const blob = await getMediaBlob(mediaId);
      if (!blob) {
        onMediaErrorRef.current?.(mediaId);
        return;
      }
      const url = URL.createObjectURL(blob);
      const video = document.createElement('video');
      video.playsInline = true;
      video.preload = 'auto';
      video.muted = true; // toggled dynamically during playback
      video.src = url;
      video.onloadeddata = () => {
        onRenderRef.current(playheadRef.current);
      };
      urlMapRef.current.set(mediaId, url);
      videoMapRef.current.set(mediaId, video);
    } finally {
      loadingSetRef.current.delete(mediaId);
    }
  }, []);

  // Load new file clips & clean up unused Object URLs to save Android RAM
  useEffect(() => {
    const activeMediaIds = new Set(
      clips.filter((c) => c.sourceType === 'file').map((c) => c.mediaId)
    );

    activeMediaIds.forEach((id) => {
      void ensureVideoLoaded(id);
    });

    videoMapRef.current.forEach((video, id) => {
      if (!activeMediaIds.has(id)) {
        video.pause();
        video.removeAttribute('src');
        video.load();
        videoMapRef.current.delete(id);
        const url = urlMapRef.current.get(id);
        if (url) {
          URL.revokeObjectURL(url);
          urlMapRef.current.delete(id);
        }
      }
    });
  }, [clips, ensureVideoLoaded]);

  // Preload/decode music buffer whenever audioTrack source changes
  useEffect(() => {
    let cancelled = false;
    const track = audioTrack;
    if (!track) {
      musicBufferRef.current = null;
      return;
    }
    const key = track.sourceType === 'builtin' ? `builtin:${track.builtinId}` : `file:${track.mediaId}`;
    if (musicBufferRef.current?.key === key) return;

    const load = async () => {
      try {
        if (track.sourceType === 'builtin' && track.builtinId) {
          const buf = await generateBuiltInAudioBuffer(track.builtinId, 44100, 24);
          if (!cancelled) musicBufferRef.current = { key, buffer: buf };
        } else if (track.sourceType === 'file' && track.mediaId) {
          const blob = await getMediaBlob(track.mediaId);
          if (!blob) return;
          const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
          if (!AudioCtx) return;
          const ctx = new AudioCtx();
          const arr = await blob.arrayBuffer();
          const buf = await ctx.decodeAudioData(arr.slice(0));
          await ctx.close().catch(() => {});
          if (!cancelled) musicBufferRef.current = { key, buffer: buf };
        }
      } catch {
        if (!cancelled) musicBufferRef.current = null;
      }
    };
    void load();
    return () => {
      cancelled = true;
    };
  }, [audioTrack]);

  const stopMusic = useCallback(() => {
    if (musicNodeRef.current) {
      try {
        musicNodeRef.current.stop();
        musicNodeRef.current.disconnect();
      } catch {
        // ignore
      }
      musicNodeRef.current = null;
    }
  }, []);

  const startMusicAt = useCallback(
    (timelineSec: number) => {
      stopMusic();
      const track = audioTrackRef.current;
      const loaded = musicBufferRef.current;
      if (!track || track.muted || track.volume <= 0 || !loaded) return;

      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;
      if (!audioCtxRef.current || audioCtxRef.current.state === 'closed') {
        audioCtxRef.current = new AudioCtx();
      }
      const ctx = audioCtxRef.current;
      if (ctx.state === 'suspended') {
        void ctx.resume().catch(() => {});
      }

      const src = ctx.createBufferSource();
      src.buffer = loaded.buffer;
      src.loop = true;

      const gain = ctx.createGain();
      gain.gain.value = Math.max(0, Math.min(1, track.volume));

      src.connect(gain);
      gain.connect(ctx.destination);

      const offset = timelineSec % Math.max(0.5, loaded.buffer.duration);
      src.start(0, offset);
      musicNodeRef.current = src;
      musicGainRef.current = gain;
    },
    [stopMusic]
  );

  // Sync live music volume when sliders change during playback
  useEffect(() => {
    if (!isPlaying) return;
    const track = audioTrack;
    if (!track || track.muted || track.volume <= 0) {
      if (musicGainRef.current) musicGainRef.current.gain.value = 0;
      return;
    }
    if (musicGainRef.current) {
      musicGainRef.current.gain.value = Math.max(0, Math.min(1, track.volume));
    } else if (musicBufferRef.current) {
      startMusicAt(playheadRef.current);
    }
  }, [audioTrack, isPlaying, startMusicAt]);

  const syncVideoElements = useCallback((timelineSec: number, playing: boolean) => {
    const active = resolveActiveFrame(clipsRef.current, timelineSec);
    const activeMediaTimes = new Map<string, { time: number; volume: number; muted: boolean }>();

    if (active.current && active.current.span.clip.sourceType === 'file') {
      const c = active.current.span.clip;
      activeMediaTimes.set(c.mediaId, {
        time: active.current.sourceTime,
        volume: active.incoming ? c.volume * (1 - active.incoming.progress) : c.volume,
        muted: c.muted,
      });
    }
    if (active.incoming && active.incoming.span.clip.sourceType === 'file') {
      const c = active.incoming.span.clip;
      activeMediaTimes.set(c.mediaId, {
        time: active.incoming.sourceTime,
        volume: c.volume * active.incoming.progress,
        muted: c.muted,
      });
    }

    videoMapRef.current.forEach((video, mediaId) => {
      const target = activeMediaTimes.get(mediaId);
      if (!target) {
        if (!video.paused) video.pause();
        video.muted = true;
        return;
      }

      const targetVol = Math.max(0, Math.min(1, target.volume));
      video.muted = target.muted || !playing;
      video.volume = targetVol;

      const drift = Math.abs(video.currentTime - target.time);
      if (!playing) {
        if (!video.paused) video.pause();
        if (drift > 0.03) {
          try {
            video.currentTime = target.time;
          } catch {
            // ignore seek before ready
          }
        }
      } else {
        if (drift > 0.28) {
          try {
            video.currentTime = target.time;
          } catch {
            // ignore
          }
        }
        if (video.paused && video.readyState >= 2) {
          void video.play().catch(() => {});
        }
      }
    });
  }, []);

  const seek = useCallback(
    (timeSec: number) => {
      const { totalDuration } = computeTimelineLayout(clipsRef.current);
      const clamped = Math.max(0, Math.min(totalDuration, timeSec));
      playheadRef.current = clamped;
      setPlayhead(clamped);
      syncVideoElements(clamped, isPlayingRef.current);
      if (isPlayingRef.current) {
        startMusicAt(clamped);
      }
      onRenderRef.current(clamped);
    },
    [setPlayhead, syncVideoElements, startMusicAt]
  );

  // Playback loop
  useEffect(() => {
    if (!isPlaying) {
      stopMusic();
      syncVideoElements(playheadRef.current, false);
      onRenderRef.current(playheadRef.current);
      return;
    }

    const { totalDuration } = computeTimelineLayout(clipsRef.current);
    if (totalDuration <= 0.05) {
      setIsPlaying(false);
      return;
    }

    if (playheadRef.current >= totalDuration - 0.05) {
      playheadRef.current = 0;
      setPlayhead(0);
    }

    startMusicAt(playheadRef.current);
    let lastTs = performance.now();
    let rafId = 0;
    let lastReactSync = 0;

    const frame = (now: number) => {
      if (!isPlayingRef.current) return;
      const dt = Math.min(0.1, (now - lastTs) / 1000);
      lastTs = now;

      const { totalDuration: curTotal } = computeTimelineLayout(clipsRef.current);
      const next = playheadRef.current + dt;

      if (next >= curTotal) {
        playheadRef.current = curTotal;
        setPlayhead(curTotal);
        setIsPlaying(false);
        stopMusic();
        syncVideoElements(curTotal, false);
        onRenderRef.current(curTotal);
        return;
      }

      playheadRef.current = next;
      syncVideoElements(next, true);

      // Apply fade-in / fade-out envelope for live background music preview
      const tr = audioTrackRef.current;
      if (musicGainRef.current && tr && !tr.muted) {
        let env = 1;
        if (tr.fadeIn) {
          const fi = Math.min(1.5, curTotal * 0.25);
          if (fi > 0 && next < fi) env *= next / fi;
        }
        if (tr.fadeOut && curTotal > 1.2) {
          const fo = Math.min(2.0, curTotal * 0.25);
          if (next > curTotal - fo) env *= Math.max(0, (curTotal - next) / fo);
        }
        musicGainRef.current.gain.value = Math.max(0, Math.min(1, tr.volume * env));
      }

      onRenderRef.current(next);

      // Throttle React state updates slightly (~30fps) while canvas runs smooth 60fps
      if (now - lastReactSync > 32) {
        lastReactSync = now;
        setPlayhead(next);
      }

      rafId = requestAnimationFrame(frame);
    };

    rafId = requestAnimationFrame(frame);
    return () => {
      cancelAnimationFrame(rafId);
      stopMusic();
    };
  }, [isPlaying, setIsPlaying, setPlayhead, startMusicAt, stopMusic, syncVideoElements]);

  // Redraw when clips/aspectRatio/playhead change while paused
  useEffect(() => {
    if (!isPlaying) {
      syncVideoElements(playhead, false);
      onRenderRef.current(playhead);
    }
  }, [clips, playhead, isPlaying, syncVideoElements]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      stopMusic();
      videoMapRef.current.forEach((v) => {
        v.pause();
        v.removeAttribute('src');
        v.load();
      });
      videoMapRef.current.clear();
      urlMapRef.current.forEach((u) => URL.revokeObjectURL(u));
      urlMapRef.current.clear();
      if (audioCtxRef.current && audioCtxRef.current.state !== 'closed') {
        void audioCtxRef.current.close().catch(() => {});
      }
    };
  }, [stopMusic]);

  return {
    videoMapRef,
    playheadRef,
    seek,
  };
}
