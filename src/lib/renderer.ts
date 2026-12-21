import type { TransitionType, VideoClip } from '../types/editor';
import { computeTimelineLayout, type TimelineClipSpan } from './format';
import { drawSampleScene } from './media';

export interface ActiveFrameState {
  current: { span: TimelineClipSpan; sourceTime: number } | null;
  incoming: { span: TimelineClipSpan; sourceTime: number; transition: TransitionType; progress: number } | null;
}

/**
 * Resolves which clip(s) are visible at a given timeline playhead time,
 * including overlap transition windows between adjacent clips.
 */
export function resolveActiveFrame(clips: VideoClip[], playheadSec: number): ActiveFrameState {
  const { spans } = computeTimelineLayout(clips);
  if (spans.length === 0) return { current: null, incoming: null };

  const t = Math.max(0, playheadSec);

  // Check if t lies inside a transition overlap window between span[i-1] and span[i]
  for (let i = 1; i < spans.length; i++) {
    const prev = spans[i - 1];
    const cur = spans[i];
    if (cur.transitionInDuration > 0 && cur.clip.transitionIn !== 'none') {
      const trStart = cur.startTime;
      const trEnd = cur.startTime + cur.transitionInDuration;
      if (t >= trStart && t < trEnd) {
        const progress = Math.max(0, Math.min(1, (t - trStart) / cur.transitionInDuration));
        return {
          current: {
            span: prev,
            sourceTime: prev.clip.trimStart + (t - prev.startTime),
          },
          incoming: {
            span: cur,
            sourceTime: cur.clip.trimStart + (t - cur.startTime),
            transition: cur.clip.transitionIn,
            progress,
          },
        };
      }
    }
  }

  // Otherwise locate single active span
  for (let i = spans.length - 1; i >= 0; i--) {
    const s = spans[i];
    if (t >= s.startTime && t <= s.endTime + 0.001) {
      return {
        current: {
          span: s,
          sourceTime: Math.min(s.clip.trimEnd, Math.max(s.clip.trimStart, s.clip.trimStart + (t - s.startTime))),
        },
        incoming: null,
      };
    }
  }

  const last = spans[spans.length - 1];
  return {
    current: { span: last, sourceTime: last.clip.trimEnd },
    incoming: null,
  };
}

/**
 * Draws a clip (either decoded HTMLVideoElement or procedural sample scene)
 * centered with cover scaling inside destination canvas bounds.
 */
export function drawClipFrame(
  ctx: CanvasRenderingContext2D,
  clip: VideoClip,
  sourceTime: number,
  width: number,
  height: number,
  videoMap: Map<string, HTMLVideoElement>
): void {
  if (clip.sourceType === 'sample' && clip.sampleScene) {
    drawSampleScene(ctx, clip.sampleScene, sourceTime, clip.sourceDuration, width, height);
    return;
  }

  const video = videoMap.get(clip.mediaId);
  if (video && video.readyState >= 2 && video.videoWidth > 0 && video.videoHeight > 0) {
    const srcW = video.videoWidth;
    const srcH = video.videoHeight;
    const scale = Math.max(width / srcW, height / srcH);
    const dw = srcW * scale;
    const dh = srcH * scale;
    const dx = (width - dw) / 2;
    const dy = (height - dh) / 2;
    ctx.drawImage(video, dx, dy, dw, dh);
    return;
  }

  // Graceful frame placeholder while video buffers / decodes
  ctx.fillStyle = '#111318';
  ctx.fillRect(0, 0, width, height);
  if (clip.thumbnails && clip.thumbnails.length > 0) {
    const img = getCachedThumb(clip.thumbnails[0]);
    if (img && img.complete && img.naturalWidth > 0) {
      const scale = Math.max(width / img.naturalWidth, height / img.naturalHeight);
      const dw = img.naturalWidth * scale;
      const dh = img.naturalHeight * scale;
      ctx.drawImage(img, (width - dw) / 2, (height - dh) / 2, dw, dh);
    }
  }
}

const thumbCache = new Map<string, HTMLImageElement>();
function getCachedThumb(src: string): HTMLImageElement | null {
  if (!src) return null;
  let img = thumbCache.get(src);
  if (!img) {
    img = new Image();
    img.src = src;
    if (thumbCache.size > 40) {
      const firstKey = thumbCache.keys().next().value;
      if (firstKey) thumbCache.delete(firstKey);
    }
    thumbCache.set(src, img);
  }
  return img;
}

function easeInOut(t: number): number {
  return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
}

/**
 * Renders the full composited video frame at `playheadSec` onto `ctx`,
 * handling transitions smoothly. Used by BOTH Live Preview and Export.
 */
export function renderCompositionFrame(
  ctx: CanvasRenderingContext2D,
  clips: VideoClip[],
  playheadSec: number,
  width: number,
  height: number,
  videoMap: Map<string, HTMLVideoElement>
): void {
  ctx.save();
  ctx.fillStyle = '#090a0d';
  ctx.fillRect(0, 0, width, height);

  const active = resolveActiveFrame(clips, playheadSec);
  if (!active.current) {
    ctx.restore();
    return;
  }

  if (!active.incoming) {
    drawClipFrame(ctx, active.current.span.clip, active.current.sourceTime, width, height, videoMap);
    ctx.restore();
    return;
  }

  const p = easeInOut(active.incoming.progress);
  const tr = active.incoming.transition;

  if (tr === 'fade') {
    drawClipFrame(ctx, active.current.span.clip, active.current.sourceTime, width, height, videoMap);
    ctx.save();
    ctx.globalAlpha = p;
    drawClipFrame(ctx, active.incoming.span.clip, active.incoming.sourceTime, width, height, videoMap);
    ctx.restore();
  } else if (tr === 'dipBlack') {
    if (p < 0.5) {
      drawClipFrame(ctx, active.current.span.clip, active.current.sourceTime, width, height, videoMap);
      ctx.fillStyle = `rgba(0,0,0,${p * 2})`;
      ctx.fillRect(0, 0, width, height);
    } else {
      drawClipFrame(ctx, active.incoming.span.clip, active.incoming.sourceTime, width, height, videoMap);
      ctx.fillStyle = `rgba(0,0,0,${(1 - p) * 2})`;
      ctx.fillRect(0, 0, width, height);
    }
  } else if (tr === 'slideLeft') {
    ctx.save();
    ctx.translate(-p * width, 0);
    drawClipFrame(ctx, active.current.span.clip, active.current.sourceTime, width, height, videoMap);
    ctx.restore();
    ctx.save();
    ctx.translate((1 - p) * width, 0);
    drawClipFrame(ctx, active.incoming.span.clip, active.incoming.sourceTime, width, height, videoMap);
    ctx.restore();
  } else if (tr === 'slideRight') {
    ctx.save();
    ctx.translate(p * width, 0);
    drawClipFrame(ctx, active.current.span.clip, active.current.sourceTime, width, height, videoMap);
    ctx.restore();
    ctx.save();
    ctx.translate(-(1 - p) * width, 0);
    drawClipFrame(ctx, active.incoming.span.clip, active.incoming.sourceTime, width, height, videoMap);
    ctx.restore();
  } else if (tr === 'zoomIn') {
    ctx.save();
    const outScale = 1 + p * 0.25;
    ctx.translate(width / 2, height / 2);
    ctx.scale(outScale, outScale);
    ctx.translate(-width / 2, -height / 2);
    drawClipFrame(ctx, active.current.span.clip, active.current.sourceTime, width, height, videoMap);
    ctx.restore();

    ctx.save();
    const inScale = 1.25 - p * 0.25;
    ctx.globalAlpha = p;
    ctx.translate(width / 2, height / 2);
    ctx.scale(inScale, inScale);
    ctx.translate(-width / 2, -height / 2);
    drawClipFrame(ctx, active.incoming.span.clip, active.incoming.sourceTime, width, height, videoMap);
    ctx.restore();
  } else {
    drawClipFrame(ctx, active.incoming.span.clip, active.incoming.sourceTime, width, height, videoMap);
  }

  ctx.restore();
}
