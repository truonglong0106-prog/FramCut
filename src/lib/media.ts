import type { BuiltInMusicId, SampleSceneId, VideoClip, AudioTrack } from '../types/editor';
import { uid } from './format';

const LARGE_FILE_BYTES = 250 * 1024 * 1024; // 250 MB warning threshold for mobile RAM

/**
 * Renders rich cinematic procedural video frames directly to canvas.
 * Shared identically between Live Preview, Timeline Thumbnails, and Video Export.
 */
export function drawSampleScene(
  ctx: CanvasRenderingContext2D,
  scene: SampleSceneId,
  timeSec: number,
  durationSec: number,
  width: number,
  height: number
): void {
  const t = Math.max(0, timeSec);
  const norm = durationSec > 0 ? (t % durationSec) / durationSec : 0;

  ctx.save();
  if (scene === 'coastal') {
    // Golden hour ocean horizon with shimmering water reflections and gentle drift
    const sky = ctx.createLinearGradient(0, 0, 0, height * 0.62);
    sky.addColorStop(0, '#1e293b');
    sky.addColorStop(0.45, '#7c3e4d');
    sky.addColorStop(0.82, '#e07a3f');
    sky.addColorStop(1, '#fbd38d');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, width, height * 0.64);

    // Setting sun
    const sunX = width * (0.48 + Math.sin(norm * Math.PI * 2) * 0.04);
    const sunY = height * (0.44 + Math.sin(t * 0.25) * 0.02);
    const sunR = Math.min(width, height) * 0.11;
    const sunGlow = ctx.createRadialGradient(sunX, sunY, sunR * 0.1, sunX, sunY, sunR * 3.2);
    sunGlow.addColorStop(0, 'rgba(255, 245, 200, 0.95)');
    sunGlow.addColorStop(0.28, 'rgba(255, 196, 112, 0.55)');
    sunGlow.addColorStop(1, 'rgba(255, 140, 60, 0)');
    ctx.fillStyle = sunGlow;
    ctx.fillRect(0, 0, width, height);

    ctx.beginPath();
    ctx.arc(sunX, sunY, sunR, 0, Math.PI * 2);
    ctx.fillStyle = '#fff3c4';
    ctx.fill();

    // Soft clouds
    ctx.fillStyle = 'rgba(255, 224, 190, 0.18)';
    for (let i = 0; i < 4; i++) {
      const cx = ((width * (0.2 + i * 0.28) + t * (12 + i * 4)) % (width * 1.4)) - width * 0.2;
      const cy = height * (0.18 + (i % 2) * 0.11);
      ctx.beginPath();
      ctx.ellipse(cx, cy, width * 0.14, height * 0.028, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // Ocean body
    const horizon = height * 0.6;
    const sea = ctx.createLinearGradient(0, horizon, 0, height);
    sea.addColorStop(0, '#432e4f');
    sea.addColorStop(0.35, '#1e293b');
    sea.addColorStop(1, '#0b1120');
    ctx.fillStyle = sea;
    ctx.fillRect(0, horizon, width, height - horizon);

    // Shimmering sun reflection ripples
    for (let i = 0; i < 24; i++) {
      const p = i / 24;
      const y = horizon + p * p * (height - horizon);
      const wave = Math.sin(t * 2.2 + i * 1.1) * width * 0.025 * (1 + p);
      const w = (width * 0.06 + p * width * 0.26) * (0.75 + 0.25 * Math.sin(t * 3 + i * 2.3));
      const h = Math.max(1.5, (1 + p * 4) * (height / 720));
      ctx.fillStyle = `rgba(255, 212, 138, ${0.55 - p * 0.35})`;
      ctx.fillRect(sunX - w / 2 + wave, y, w, h);
    }

    // Subtle foreground headland silhouette
    ctx.fillStyle = '#0a0f1a';
    ctx.beginPath();
    ctx.moveTo(0, height * 0.68);
    ctx.quadraticCurveTo(width * 0.18, height * 0.61, width * 0.32, height * 0.72);
    ctx.lineTo(width * 0.32, height);
    ctx.lineTo(0, height);
    ctx.closePath();
    ctx.fill();

    // Film grain-like soft vignette
    drawVignette(ctx, width, height, 0.32);
  } else if (scene === 'mountain') {
    // Misty blue-emerald alpine sunrise with drifting fog layers
    const sky = ctx.createLinearGradient(0, 0, 0, height);
    sky.addColorStop(0, '#0f172a');
    sky.addColorStop(0.42, '#1f4068');
    sky.addColorStop(0.75, '#4b7985');
    sky.addColorStop(1, '#d9c5a0');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, width, height);

    // Rising morning glow
    const glowX = width * 0.7;
    const glowY = height * (0.48 - norm * 0.06);
    const glow = ctx.createRadialGradient(glowX, glowY, 0, glowX, glowY, width * 0.45);
    glow.addColorStop(0, 'rgba(255, 232, 185, 0.65)');
    glow.addColorStop(0.45, 'rgba(232, 168, 124, 0.22)');
    glow.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, width, height);

    // Layered mountain ridges with subtle parallax
    const layers = [
      { y: 0.56, amp: 0.16, freq: 3.1, speed: 6, color: '#2b4c5e' },
      { y: 0.65, amp: 0.13, freq: 4.3, speed: 12, color: '#1b3544' },
      { y: 0.76, amp: 0.1, freq: 5.5, speed: 20, color: '#0f202a' },
    ];
    for (let l = 0; l < layers.length; l++) {
      const layer = layers[l];
      ctx.fillStyle = layer.color;
      ctx.beginPath();
      ctx.moveTo(0, height);
      const step = Math.max(8, Math.floor(width / 64));
      for (let x = 0; x <= width + step; x += step) {
        const px = (x + t * layer.speed) / width;
        const ridge =
          Math.sin(px * layer.freq * Math.PI) * layer.amp * 0.55 +
          Math.sin(px * layer.freq * 2.1 * Math.PI + l) * layer.amp * 0.28 +
          Math.cos(px * layer.freq * 0.7 * Math.PI + 1.5) * layer.amp * 0.25;
        ctx.lineTo(x, height * layer.y - Math.abs(ridge) * height);
      }
      ctx.lineTo(width, height);
      ctx.closePath();
      ctx.fill();

      // Mist ribbon between ridges
      const mist = ctx.createLinearGradient(0, height * (layer.y - 0.08), 0, height * (layer.y + 0.12));
      mist.addColorStop(0, 'rgba(240, 232, 218, 0)');
      mist.addColorStop(0.5, `rgba(240, 232, 218, ${0.14 - l * 0.03})`);
      mist.addColorStop(1, 'rgba(240, 232, 218, 0)');
      ctx.fillStyle = mist;
      ctx.fillRect(0, height * (layer.y - 0.08), width, height * 0.2);
    }

    drawVignette(ctx, width, height, 0.28);
  } else if (scene === 'neonCity') {
    // Cinematic night boulevard with warm amber/teal bokeh lights
    const bg = ctx.createLinearGradient(0, 0, 0, height);
    bg.addColorStop(0, '#090b10');
    bg.addColorStop(0.55, '#111827');
    bg.addColorStop(1, '#1c1917');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, width, height);

    // Subtle skyline blocks
    ctx.fillStyle = '#07090d';
    const bCount = 14;
    for (let i = 0; i < bCount; i++) {
      const bx = (i / bCount) * width - ((t * 14) % (width / bCount));
      const bw = width / bCount + 2;
      const bh = height * (0.28 + ((i * 37) % 10) * 0.038);
      ctx.fillRect(bx, height * 0.72 - bh, bw, bh + height * 0.3);
    }

    // Soft out-of-focus traffic & street bokeh orbs
    const orbColors = ['#fb923c', '#f59e0b', '#14b8a6', '#fef08a', '#f97316', '#38bdf8'];
    for (let i = 0; i < 26; i++) {
      const seed = i * 19.37;
      const depth = 0.4 + (i % 5) * 0.18;
      const rawX = ((Math.sin(seed) * 0.5 + 0.5) * width + t * 28 * depth) % (width * 1.2);
      const x = rawX - width * 0.1;
      const y = height * (0.42 + (Math.cos(seed * 1.3) * 0.5 + 0.5) * 0.45);
      const r = Math.min(width, height) * (0.02 + depth * 0.042);
      const col = orbColors[i % orbColors.length];
      ctx.save();
      ctx.globalAlpha = 0.22 + 0.16 * Math.sin(t * 2 + seed);
      const g = ctx.createRadialGradient(x, y, 0, x, y, r);
      g.addColorStop(0, col);
      g.addColorStop(0.65, col);
      g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Wet road light streak reflections
    const roadY = height * 0.74;
    const roadGrad = ctx.createLinearGradient(0, roadY, 0, height);
    roadGrad.addColorStop(0, '#0f1117');
    roadGrad.addColorStop(1, '#050608');
    ctx.fillStyle = roadGrad;
    ctx.fillRect(0, roadY, width, height - roadY);

    for (let i = 0; i < 12; i++) {
      const sx = ((i * 0.13 * width) + t * (40 + i * 8)) % (width * 1.2) - width * 0.1;
      const sy = roadY + ((i % 4) * 0.06 + 0.03) * height;
      const sw = width * 0.18;
      const streak = ctx.createLinearGradient(sx, sy, sx + sw, sy);
      const c = i % 2 === 0 ? 'rgba(251, 146, 60, 0.35)' : 'rgba(20, 184, 166, 0.3)';
      streak.addColorStop(0, 'rgba(0,0,0,0)');
      streak.addColorStop(0.5, c);
      streak.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = streak;
      ctx.fillRect(sx, sy, sw, Math.max(2, height * 0.012));
    }

    drawVignette(ctx, width, height, 0.42);
  } else {
    // Minimal architectural studio light study
    const bg = ctx.createLinearGradient(0, 0, width, height);
    bg.addColorStop(0, '#18181b');
    bg.addColorStop(1, '#27272a');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, width, height);

    const beamX = width * (0.2 + 0.6 * (0.5 + 0.5 * Math.sin(t * 0.6)));
    const beam = ctx.createRadialGradient(beamX, height * 0.3, 0, beamX, height * 0.4, Math.max(width, height) * 0.75);
    beam.addColorStop(0, 'rgba(249, 115, 22, 0.4)');
    beam.addColorStop(0.5, 'rgba(249, 115, 22, 0.08)');
    beam.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = beam;
    ctx.fillRect(0, 0, width, height);

    // Subtle geometric film bands
    ctx.strokeStyle = 'rgba(255,255,255,0.12)';
    ctx.lineWidth = Math.max(1.5, width / 420);
    for (let i = 0; i < 6; i++) {
      const y = height * (0.2 + i * 0.12) + Math.sin(t * 1.1 + i * 0.8) * height * 0.04;
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.bezierCurveTo(
        width * 0.33,
        y + Math.cos(t * 0.9 + i) * height * 0.08,
        width * 0.66,
        y - Math.sin(t * 1.2 + i) * height * 0.08,
        width,
        y
      );
      ctx.stroke();
    }

    drawVignette(ctx, width, height, 0.35);
  }
  ctx.restore();
}

function drawVignette(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  strength: number
): void {
  const g = ctx.createRadialGradient(
    width / 2,
    height / 2,
    Math.min(width, height) * 0.3,
    width / 2,
    height / 2,
    Math.max(width, height) * 0.75
  );
  g.addColorStop(0, 'rgba(0,0,0,0)');
  g.addColorStop(1, `rgba(0,0,0,${strength})`);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, width, height);
}

export function generateSampleThumbnails(
  scene: SampleSceneId,
  duration: number,
  count = 6
): string[] {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 72;
  const ctx = canvas.getContext('2d');
  if (!ctx) return [];
  const thumbs: string[] = [];
  for (let i = 0; i < count; i++) {
    const t = (i / Math.max(1, count - 1)) * duration * 0.95;
    drawSampleScene(ctx, scene, t, duration, canvas.width, canvas.height);
    thumbs.push(canvas.toDataURL('image/jpeg', 0.65));
  }
  return thumbs;
}

export function createDemoClips(): VideoClip[] {
  const clip1Dur = 8;
  const clip2Dur = 7;
  const clip3Dur = 6;
  return [
    {
      id: uid('clip'),
      mediaId: 'sample:coastal',
      name: 'Hoang_hon_bien.mp4',
      sourceType: 'sample',
      sampleScene: 'coastal',
      sourceDuration: clip1Dur,
      trimStart: 0,
      trimEnd: clip1Dur,
      width: 1280,
      height: 720,
      volume: 1,
      muted: false,
      transitionIn: 'none',
      transitionDuration: 0.6,
      thumbnails: generateSampleThumbnails('coastal', clip1Dur, 7),
    },
    {
      id: uid('clip'),
      mediaId: 'sample:mountain',
      name: 'Binh_minh_nui.mp4',
      sourceType: 'sample',
      sampleScene: 'mountain',
      sourceDuration: clip2Dur,
      trimStart: 0,
      trimEnd: clip2Dur,
      width: 1280,
      height: 720,
      volume: 1,
      muted: false,
      transitionIn: 'fade',
      transitionDuration: 0.7,
      thumbnails: generateSampleThumbnails('mountain', clip2Dur, 6),
    },
    {
      id: uid('clip'),
      mediaId: 'sample:neonCity',
      name: 'Pho_dem_bokeh.mp4',
      sourceType: 'sample',
      sampleScene: 'neonCity',
      sourceDuration: clip3Dur,
      trimStart: 0,
      trimEnd: clip3Dur,
      width: 1280,
      height: 720,
      volume: 1,
      muted: false,
      transitionIn: 'slideLeft',
      transitionDuration: 0.6,
      thumbnails: generateSampleThumbnails('neonCity', clip3Dur, 5),
    },
  ];
}

export interface VideoProbeResult {
  clip: VideoClip;
  largeFileWarning: boolean;
}

export async function probeAndCreateVideoClip(
  file: File,
  mediaId: string
): Promise<VideoProbeResult> {
  const objectUrl = URL.createObjectURL(file);
  const video = document.createElement('video');
  video.preload = 'metadata';
  video.muted = true;
  video.playsInline = true;
  video.src = objectUrl;

  try {
    await new Promise<void>((resolve, reject) => {
      const timer = window.setTimeout(() => {
        reject(new Error('VIDEO_TIMEOUT'));
      }, 15000);

      video.onloadedmetadata = () => {
        window.clearTimeout(timer);
        if (!Number.isFinite(video.duration) || video.duration <= 0) {
          reject(new Error('UNSUPPORTED_VIDEO'));
          return;
        }
        resolve();
      };
      video.onerror = () => {
        window.clearTimeout(timer);
        reject(new Error('UNSUPPORTED_VIDEO'));
      };
    });

    const duration = Math.max(0.4, video.duration);
    const width = video.videoWidth || 1280;
    const height = video.videoHeight || 720;
    const isLarge = file.size > LARGE_FILE_BYTES;

    // Throttled, RAM-friendly thumbnail count
    const thumbCount = isLarge ? 4 : Math.min(8, Math.max(4, Math.ceil(duration / 3)));
    const thumbnails = await extractVideoThumbnails(video, duration, thumbCount, width, height);

    const clip: VideoClip = {
      id: uid('clip'),
      mediaId,
      name: file.name,
      sourceType: 'file',
      sourceDuration: duration,
      trimStart: 0,
      trimEnd: duration,
      width,
      height,
      volume: 1,
      muted: false,
      transitionIn: 'none',
      transitionDuration: 0.6,
      thumbnails,
      fileSize: file.size,
      mimeType: file.type || 'video/mp4',
    };

    return { clip, largeFileWarning: isLarge };
  } finally {
    video.pause();
    video.removeAttribute('src');
    video.load();
    URL.revokeObjectURL(objectUrl);
  }
}

async function extractVideoThumbnails(
  video: HTMLVideoElement,
  duration: number,
  count: number,
  srcW: number,
  srcH: number
): Promise<string[]> {
  const thumbs: string[] = [];
  const targetH = 68;
  const targetW = Math.max(48, Math.min(136, Math.round((srcW / Math.max(1, srcH)) * targetH)));
  const canvas = document.createElement('canvas');
  canvas.width = targetW;
  canvas.height = targetH;
  const ctx = canvas.getContext('2d');
  if (!ctx) return thumbs;

  for (let i = 0; i < count; i++) {
    const time = Math.min(duration - 0.05, Math.max(0, (i / Math.max(1, count - 1)) * duration * 0.96));
    try {
      await new Promise<void>((resolve) => {
        const timer = window.setTimeout(resolve, 2500);
        const onSeeked = () => {
          window.clearTimeout(timer);
          video.removeEventListener('seeked', onSeeked);
          resolve();
        };
        video.addEventListener('seeked', onSeeked);
        video.currentTime = time;
      });
      ctx.drawImage(video, 0, 0, targetW, targetH);
      thumbs.push(canvas.toDataURL('image/jpeg', 0.55));
    } catch {
      // Skip frame silently if seek fails on certain codecs
    }
  }
  return thumbs;
}

export function computeWaveform(buffer: AudioBuffer, bars = 88): number[] {
  const channel = buffer.getChannelData(0);
  const blockSize = Math.max(1, Math.floor(channel.length / bars));
  const peaks: number[] = [];
  let maxPeak = 0.001;
  for (let i = 0; i < bars; i++) {
    const start = i * blockSize;
    const end = Math.min(channel.length, start + blockSize);
    let sum = 0;
    const stride = Math.max(1, Math.floor((end - start) / 64));
    let count = 0;
    for (let j = start; j < end; j += stride) {
      sum += Math.abs(channel[j]);
      count++;
    }
    const val = count > 0 ? sum / count : 0;
    if (val > maxPeak) maxPeak = val;
    peaks.push(val);
  }
  return peaks.map((p) => Math.max(0.08, Math.min(1, p / maxPeak)));
}

export async function probeAndCreateAudioTrack(
  file: File,
  mediaId: string
): Promise<AudioTrack> {
  const arrayBuffer = await file.arrayBuffer();
  const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
  if (!AudioCtx) throw new Error('AUDIO_DECODE_FAILED');
  const ctx = new AudioCtx();
  try {
    const decoded = await ctx.decodeAudioData(arrayBuffer.slice(0));
    const waveform = computeWaveform(decoded, 88);
    return {
      id: uid('audio'),
      name: file.name,
      sourceType: 'file',
      mediaId,
      duration: Math.max(0.5, decoded.duration),
      volume: 0.65,
      muted: false,
      fadeIn: true,
      fadeOut: true,
      waveform,
    };
  } catch {
    throw new Error('AUDIO_DECODE_FAILED');
  } finally {
    await ctx.close().catch(() => {});
  }
}

/**
 * Generates warm, royalty-free procedural background music loops using Web Audio API.
 * Zero external requests, instant offline playback and export mixing.
 */
export async function generateBuiltInAudioBuffer(
  id: BuiltInMusicId,
  sampleRate = 44100,
  durationSec = 24
): Promise<AudioBuffer> {
  const length = Math.ceil(sampleRate * durationSec);
  const offline = new OfflineAudioContext(2, length, sampleRate);

  const master = offline.createGain();
  master.gain.value = 0.45;
  master.connect(offline.destination);

  const chords: Record<BuiltInMusicId, number[][]> = {
    lofi: [
      [220, 261.63, 329.63, 392.0], // Am7
      [174.61, 220, 261.63, 329.63], // Fmaj7
      [196.0, 246.94, 293.66, 392.0], // G6
      [164.81, 196.0, 246.94, 329.63], // Em7
    ],
    acoustic: [
      [261.63, 329.63, 392.0], // C
      [196.0, 246.94, 293.66], // G
      [220.0, 261.63, 329.63], // Am
      [174.61, 220.0, 261.63], // F
    ],
    cinematic: [
      [146.83, 220.0, 293.66, 349.23], // Dm
      [116.54, 174.61, 233.08, 293.66], // Bb
      [130.81, 196.0, 261.63, 329.63], // C
      [110.0, 164.81, 220.0, 261.63], // Am
    ],
  };

  const bpm = id === 'lofi' ? 78 : id === 'acoustic' ? 104 : 92;
  const beat = 60 / bpm;
  const bar = beat * 4;
  const prog = chords[id];

  for (let start = 0; start < durationSec; start += bar) {
    const chordIdx = Math.floor(start / bar) % prog.length;
    const notes = prog[chordIdx];

    if (id === 'lofi') {
      // Soft Rhodes-like pad
      for (const freq of notes) {
        const osc = offline.createOscillator();
        const g = offline.createGain();
        const filter = offline.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.value = 880;
        osc.type = 'triangle';
        osc.frequency.value = freq;
        g.gain.setValueAtTime(0.0001, start);
        g.gain.linearRampToValueAtTime(0.14, start + 0.25);
        g.gain.exponentialRampToValueAtTime(0.03, Math.min(durationSec, start + bar - 0.08));
        g.gain.linearRampToValueAtTime(0.0001, Math.min(durationSec, start + bar));
        osc.connect(filter);
        filter.connect(g);
        g.connect(master);
        osc.start(start);
        osc.stop(Math.min(durationSec, start + bar + 0.05));
      }
      // Gentle muted kick on 1 and 3
      for (const b of [0, 2.0, 2.5]) {
        const kt = start + b * beat;
        if (kt >= durationSec) continue;
        const kick = offline.createOscillator();
        const kg = offline.createGain();
        kick.type = 'sine';
        kick.frequency.setValueAtTime(115, kt);
        kick.frequency.exponentialRampToValueAtTime(42, kt + 0.14);
        kg.gain.setValueAtTime(0.32, kt);
        kg.gain.exponentialRampToValueAtTime(0.001, kt + 0.22);
        kick.connect(kg);
        kg.connect(master);
        kick.start(kt);
        kick.stop(Math.min(durationSec, kt + 0.25));
      }
    } else if (id === 'acoustic') {
      // Warm plucked arpeggio
      for (let i = 0; i < 8; i++) {
        const nt = start + i * (beat / 2);
        if (nt >= durationSec) continue;
        const freq = notes[i % notes.length] * (i >= 4 ? 2 : 1);
        const osc = offline.createOscillator();
        const g = offline.createGain();
        const filter = offline.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(2200, nt);
        filter.frequency.exponentialRampToValueAtTime(520, nt + 0.55);
        osc.type = 'triangle';
        osc.frequency.value = freq;
        g.gain.setValueAtTime(0.0001, nt);
        g.gain.linearRampToValueAtTime(0.18, nt + 0.015);
        g.gain.exponentialRampToValueAtTime(0.001, Math.min(durationSec, nt + 0.72));
        osc.connect(filter);
        filter.connect(g);
        g.connect(master);
        osc.start(nt);
        osc.stop(Math.min(durationSec, nt + 0.75));
      }
    } else {
      // Cinematic pulsing bass + warm strings
      for (const freq of notes) {
        const osc = offline.createOscillator();
        const g = offline.createGain();
        const filter = offline.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.value = 640;
        osc.type = 'sawtooth';
        osc.frequency.value = freq;
        g.gain.setValueAtTime(0.0001, start);
        g.gain.linearRampToValueAtTime(0.055, start + 0.55);
        g.gain.linearRampToValueAtTime(0.04, Math.min(durationSec, start + bar - 0.2));
        g.gain.linearRampToValueAtTime(0.0001, Math.min(durationSec, start + bar));
        osc.connect(filter);
        filter.connect(g);
        g.connect(master);
        osc.start(start);
        osc.stop(Math.min(durationSec, start + bar + 0.05));
      }
      for (let i = 0; i < 4; i++) {
        const pt = start + i * beat;
        if (pt >= durationSec) continue;
        const bass = offline.createOscillator();
        const bg = offline.createGain();
        bass.type = 'sine';
        bass.frequency.value = notes[0] / 2;
        bg.gain.setValueAtTime(0.0001, pt);
        bg.gain.linearRampToValueAtTime(0.28, pt + 0.02);
        bg.gain.exponentialRampToValueAtTime(0.001, Math.min(durationSec, pt + beat * 0.85));
        bass.connect(bg);
        bg.connect(master);
        bass.start(pt);
        bass.stop(Math.min(durationSec, pt + beat * 0.9));
      }
    }
  }

  return offline.startRendering();
}

export function createBuiltInWaveform(id: BuiltInMusicId, bars = 88): number[] {
  const arr: number[] = [];
  for (let i = 0; i < bars; i++) {
    const p = i / bars;
    let v = 0.5;
    if (id === 'lofi') {
      v = 0.35 + 0.32 * Math.abs(Math.sin(p * Math.PI * 10)) + 0.18 * Math.sin(p * Math.PI * 37);
    } else if (id === 'acoustic') {
      v = 0.28 + 0.45 * Math.abs(Math.sin(p * Math.PI * 22)) + 0.2 * Math.cos(p * Math.PI * 9);
    } else {
      v = 0.25 + 0.6 * (0.5 - 0.5 * Math.cos(p * Math.PI * 2)) + 0.15 * Math.sin(p * Math.PI * 16);
    }
    arr.push(Math.max(0.1, Math.min(0.98, Math.abs(v))));
  }
  return arr;
}
