import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Blend,
  ChevronDown,
  Layers,
  Maximize2,
  Music2,
  Scissors,
  SlidersHorizontal,
} from 'lucide-react';
import type {
  AudioTrack,
  BuiltInMusicId,
  EditorTool,
  ExportProgress,
  ExportSettings,
  Locale,
  ProjectData,
  ThemeMode,
  ToastItem,
  TransitionType,
  VideoClip,
} from './types/editor';
import { TRANSLATIONS } from './i18n/translations';
import { computeTimelineLayout, uid } from './lib/format';
import {
  createBuiltInWaveform,
  createDemoClips,
  probeAndCreateAudioTrack,
  probeAndCreateVideoClip,
} from './lib/media';
import { renderCompositionFrame } from './lib/renderer';
import { runVideoExport } from './lib/exporter';
import {
  deleteProjectById,
  getLastProjectId,
  getSavedLocale,
  getSavedTheme,
  listProjects,
  loadProject,
  saveLocale,
  saveMediaBlob,
  saveProject,
  saveTheme,
} from './lib/storage';
import { useEditorHistory } from './hooks/useEditorHistory';
import { useVideoEngine } from './hooks/useVideoEngine';
import { usePWAInstall } from './hooks/usePWAInstall';
import { ErrorBoundary } from './components/ErrorBoundary';
import { TopBar } from './components/TopBar';
import { PreviewStage } from './components/PreviewStage';
import { TransportBar } from './components/TransportBar';
import { Timeline } from './components/Timeline';
import { ToolPanel } from './components/ToolPanel';
import { ExportSheet } from './components/ExportSheet';
import { ProjectsDrawer } from './components/ProjectsDrawer';
import { InstallSheet } from './components/InstallSheet';
import { ToastHost } from './components/ToastHost';

function buildInitialDemoProject(locale: Locale): ProjectData {
  const demoClips = createDemoClips();
  const trackName = TRANSLATIONS[locale].music.trackNames.lofi;
  return {
    id: uid('proj'),
    name: locale === 'vi' ? 'Dự án mẫu' : 'Sample Project',
    updatedAt: Date.now(),
    clips: demoClips,
    audioTrack: {
      id: uid('audio'),
      name: trackName,
      sourceType: 'builtin',
      builtinId: 'lofi',
      duration: 24,
      volume: 0.45,
      muted: false,
      fadeIn: true,
      fadeOut: true,
      waveform: createBuiltInWaveform('lofi'),
    },
    aspectRatio: '16:9',
  };
}

export default function App() {
  const [theme, setTheme] = useState<ThemeMode>(() => getSavedTheme());
  const [locale, setLocale] = useState<Locale>(() => getSavedLocale());
  const t = TRANSLATIONS[locale];

  const [projectId, setProjectId] = useState<string>(() => uid('proj'));
  const [projectName, setProjectName] = useState<string>(() =>
    getSavedLocale() === 'vi' ? 'Dự án mẫu' : 'Sample Project'
  );
  const [projectsList, setProjectsList] = useState<ProjectData[]>([]);
  const [hydrated, setHydrated] = useState(false);

  const initialDemo = useMemo(() => buildInitialDemoProject(getSavedLocale()), []);
  const history = useEditorHistory({
    clips: initialDemo.clips,
    audioTrack: initialDemo.audioTrack,
    aspectRatio: initialDemo.aspectRatio,
    selectedClipId: initialDemo.clips[0]?.id ?? null,
  });

  const { clips, audioTrack, aspectRatio, selectedClipId } = history.state;

  const [playhead, setPlayhead] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [zoomPxPerSec, setZoomPxPerSec] = useState(44);
  const [activeTool, setActiveTool] = useState<EditorTool>('trim');
  const [mobileTrayOpen, setMobileTrayOpen] = useState(false);
  const [isLoadingMedia, setIsLoadingMedia] = useState(false);

  const [exportOpen, setExportOpen] = useState(false);
  const [projectsOpen, setProjectsOpen] = useState(false);
  const [installOpen, setInstallOpen] = useState(false);
  const pwa = usePWAInstall();
  const [exportSettings, setExportSettings] = useState<ExportSettings>({
    format: 'mp4',
    codec: 'h264',
    resolution: '1080p',
    fps: 30,
    quality: 'high',
  });
  const [exportProgress, setExportProgress] = useState<ExportProgress | null>(null);
  const exportAbortRef = useRef<AbortController | null>(null);

  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const videoInputRef = useRef<HTMLInputElement | null>(null);
  const audioInputRef = useRef<HTMLInputElement | null>(null);

  const pushToast = useCallback((kind: ToastItem['kind'], message: string, ms = 3600) => {
    const id = uid('toast');
    setToasts((prev) => [...prev.slice(-2), { id, kind, message }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((item) => item.id !== id));
    }, ms);
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((item) => item.id !== id));
  }, []);

  // Sync Tailwind v4 .dark class & Android status bar theme-color
  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    const metaTheme = document.getElementById('meta-theme-color');
    if (metaTheme) {
      metaTheme.setAttribute('content', theme === 'dark' ? '#0D0F12' : '#FFFFFF');
    }
    saveTheme(theme);
  }, [theme]);

  useEffect(() => {
    document.documentElement.lang = locale;
    saveLocale(locale);
  }, [locale]);

  // Canvas render callback shared by playback engine
  const renderAtTime = useCallback(
    (timeSec: number) => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      renderCompositionFrame(
        ctx,
        clips,
        timeSec,
        canvas.width,
        canvas.height,
        videoMapRef.current
      );
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [clips]
  );

  const { videoMapRef, playheadRef, seek } = useVideoEngine({
    clips,
    audioTrack,
    playhead,
    setPlayhead,
    isPlaying,
    setIsPlaying,
    onRenderRequest: renderAtTime,
    onMediaError: () => {
      pushToast('warning', t.errors.missingMedia, 4500);
    },
  });

  // Update renderAtTime closure target cleanly whenever canvas/clips ready
  const handleCanvasReady = useCallback(() => {
    renderAtTime(playheadRef.current);
  }, [renderAtTime, playheadRef]);

  // Hydrate last saved project from IndexedDB on startup (crash/close recovery)
  useEffect(() => {
    let cancelled = false;
    const init = async () => {
      const lastId = getLastProjectId();
      const saved = lastId ? await loadProject(lastId) : null;
      const all = await listProjects();
      if (cancelled) return;

      if (saved && saved.clips) {
        setProjectId(saved.id);
        setProjectName(saved.name);
        history.resetHistory({
          clips: saved.clips,
          audioTrack: saved.audioTrack,
          aspectRatio: saved.aspectRatio || '16:9',
          selectedClipId: saved.clips[0]?.id ?? null,
        });
        setProjectsList(all);
        if (saved.clips.length > 0) {
          pushToast('info', TRANSLATIONS[getSavedLocale()].recoveredProject, 3200);
        }
      } else if (all.length > 0) {
        const first = all[0];
        setProjectId(first.id);
        setProjectName(first.name);
        history.resetHistory({
          clips: first.clips,
          audioTrack: first.audioTrack,
          aspectRatio: first.aspectRatio || '16:9',
          selectedClipId: first.clips[0]?.id ?? null,
        });
        setProjectsList(all);
      } else {
        setProjectId(initialDemo.id);
        setProjectName(initialDemo.name);
        setProjectsList([initialDemo]);
        await saveProject(initialDemo).catch(() => {});
      }
      setHydrated(true);
    };
    void init();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Debounced auto-save to IndexedDB so sudden Android closes never lose project edits
  const latestProjectRef = useRef<ProjectData | null>(null);
  useEffect(() => {
    const data: ProjectData = {
      id: projectId,
      name: projectName,
      updatedAt: Date.now(),
      clips,
      audioTrack,
      aspectRatio,
    };
    latestProjectRef.current = data;
    if (!hydrated) return;

    const timer = window.setTimeout(() => {
      void saveProject(data)
        .then(() => listProjects())
        .then((list) => setProjectsList(list))
        .catch(() => {
          pushToast('warning', t.errors.storageQuota, 5000);
        });
    }, 450);
    return () => window.clearTimeout(timer);
  }, [projectId, projectName, clips, audioTrack, aspectRatio, hydrated, pushToast, t.errors.storageQuota]);

  useEffect(() => {
    const flush = () => {
      if (hydrated && latestProjectRef.current) {
        void saveProject(latestProjectRef.current).catch(() => {});
      }
    };
    window.addEventListener('pagehide', flush);
    window.addEventListener('beforeunload', flush);
    return () => {
      window.removeEventListener('pagehide', flush);
      window.removeEventListener('beforeunload', flush);
    };
  }, [hydrated]);

  const { totalDuration } = useMemo(() => computeTimelineLayout(clips), [clips]);

  // Clamp playhead when clips shorten after trim/delete
  useEffect(() => {
    if (playhead > totalDuration) {
      seek(totalDuration);
    }
  }, [totalDuration, playhead, seek]);

  const allMuted =
    clips.every((c) => c.muted) && (!audioTrack || audioTrack.muted);

  const handleTogglePlay = useCallback(() => {
    if (clips.length === 0) return;
    setIsPlaying((p) => !p);
  }, [clips.length]);

  const handleUndo = useCallback(() => {
    setIsPlaying(false);
    history.undo();
  }, [history]);

  const handleRedo = useCallback(() => {
    setIsPlaying(false);
    history.redo();
  }, [history]);

  const handleToggleMuteAll = useCallback(() => {
    const nextMuted = !allMuted;
    history.commit((prev) => ({
      ...prev,
      clips: prev.clips.map((c) => ({ ...c, muted: nextMuted })),
      audioTrack: prev.audioTrack ? { ...prev.audioTrack, muted: nextMuted } : null,
    }));
  }, [allMuted, history]);

  // Import one or multiple video files safely
  const handleVideoFilesSelected = useCallback(
    async (e: React.ChangeEvent<HTMLInputElement>) => {
      const files = Array.from(e.target.files ?? []);
      e.target.value = '';
      if (files.length === 0) return;

      setIsPlaying(false);
      setIsLoadingMedia(true);

      const newClips: VideoClip[] = [];
      let showedLargeWarn = false;

      try {
        for (const file of files) {
          if (file.type && !file.type.startsWith('video/')) {
            pushToast('error', t.errors.unsupportedVideo, 4500);
            continue;
          }
          const mediaId = uid('media');
          try {
            const { clip, largeFileWarning } = await probeAndCreateVideoClip(file, mediaId);
            if (largeFileWarning && !showedLargeWarn) {
              showedLargeWarn = true;
              pushToast('warning', t.errors.largeFileWarning, 4500);
            }
            try {
              await saveMediaBlob(mediaId, file, file.name);
            } catch {
              pushToast('warning', t.errors.storageQuota, 5000);
            }
            newClips.push(clip);
          } catch (err) {
            const code = err instanceof Error ? err.message : '';
            if (code === 'VIDEO_TIMEOUT') {
              pushToast('error', t.errors.videoLoadTimeout, 5000);
            } else {
              pushToast('error', t.errors.unsupportedVideo, 5000);
            }
          }
        }

        if (newClips.length > 0) {
          history.setClips(
            (prev) => [...prev, ...newClips],
            newClips[0].id
          );
          if (clips.length === 0 && newClips[0].width && newClips[0].height) {
            setProjectName(newClips[0].name.replace(/\.[^.]+$/, ''));
          }
          pushToast('success', `${t.merge.addedVideos} (+${newClips.length})`);
        }
      } finally {
        setIsLoadingMedia(false);
      }
    },
    [clips.length, history, pushToast, t]
  );

  // Import custom background music file
  const handleAudioFileSelected = useCallback(
    async (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      e.target.value = '';
      if (!file) return;

      if (file.type && !file.type.startsWith('audio/')) {
        pushToast('error', t.errors.unsupportedAudio, 4500);
        return;
      }

      setIsLoadingMedia(true);
      try {
        const mediaId = uid('audio_blob');
        const track = await probeAndCreateAudioTrack(file, mediaId);
        try {
          await saveMediaBlob(mediaId, file, file.name);
        } catch {
          pushToast('warning', t.errors.storageQuota, 5000);
        }
        history.setAudioTrack(track);
        pushToast('success', t.music.addedMusic);
      } catch {
        pushToast('error', t.errors.audioDecodeFailed, 4500);
      } finally {
        setIsLoadingMedia(false);
      }
    },
    [history, pushToast, t]
  );

  // Trim update (transient while dragging slider/handle; undo snapshot recorded on pointerDown)
  const handleTrimStartGesture = useCallback(() => {
    setIsPlaying(false);
    history.pushUndoPoint(history.state);
  }, [history]);

  const handleTrimUpdate = useCallback(
    (clipId: string, trimStart: number, trimEnd: number) => {
      history.updateTransient((prev) => ({
        ...prev,
        clips: prev.clips.map((c) =>
          c.id === clipId ? { ...c, trimStart, trimEnd } : c
        ),
      }));
    },
    [history]
  );

  const handleResetTrim = useCallback(
    (clipId: string) => {
      history.setClips((prev) =>
        prev.map((c) =>
          c.id === clipId ? { ...c, trimStart: 0, trimEnd: c.sourceDuration } : c
        )
      );
    },
    [history]
  );

  // Split clip precisely at current playhead position
  const handleSplitAtPlayhead = useCallback(() => {
    setIsPlaying(false);
    const { spans } = computeTimelineLayout(clips);
    const targetSpan = spans.find(
      (s) => playhead >= s.startTime && playhead <= s.endTime
    );
    if (!targetSpan) {
      pushToast('warning', t.split.cannotSplitEdge);
      return;
    }

    const splitOffsetInClip = playhead - targetSpan.startTime;
    const minSeg = 0.3;
    if (splitOffsetInClip < minSeg || targetSpan.duration - splitOffsetInClip < minSeg) {
      pushToast('warning', t.split.cannotSplitEdge);
      return;
    }

    const clip = targetSpan.clip;
    const cutSourceTime = clip.trimStart + splitOffsetInClip;

    const firstHalf: VideoClip = {
      ...clip,
      id: clip.id,
      trimEnd: cutSourceTime,
    };
    const secondHalf: VideoClip = {
      ...clip,
      id: uid('clip'),
      trimStart: cutSourceTime,
      transitionIn: 'none',
      transitionDuration: 0.5,
    };

    history.setClips((prev) => {
      const next: VideoClip[] = [];
      for (const c of prev) {
        if (c.id === clip.id) {
          next.push(firstHalf, secondHalf);
        } else {
          next.push(c);
        }
      }
      return next;
    }, secondHalf.id);

    pushToast('success', t.split.splitSuccess);
  }, [clips, playhead, history, pushToast, t.split.cannotSplitEdge, t.split.splitSuccess]);

  const handleDeleteClip = useCallback(
    (clipId: string) => {
      setIsPlaying(false);
      if (clips.length <= 1) {
        pushToast('warning', t.confirmDeleteLast);
        return;
      }
      const idx = clips.findIndex((c) => c.id === clipId);
      const nextClips = clips.filter((c) => c.id !== clipId);
      const nextSelected = nextClips[Math.max(0, Math.min(idx, nextClips.length - 1))]?.id ?? null;
      history.setClips(() => nextClips, nextSelected);
      pushToast('info', t.split.deletedToast);
    },
    [clips, history, pushToast, t.confirmDeleteLast, t.split.deletedToast]
  );

  const handleKeepOnlyClip = useCallback(
    (clipId: string) => {
      setIsPlaying(false);
      const keep = clips.find((c) => c.id === clipId);
      if (!keep) return;
      history.setClips(() => [{ ...keep, transitionIn: 'none' }], keep.id);
      seek(0);
      pushToast('success', t.split.keptOnlyToast);
    },
    [clips, history, seek, pushToast, t.split.keptOnlyToast]
  );

  const handleMoveClip = useCallback(
    (clipId: string, direction: -1 | 1) => {
      setIsPlaying(false);
      const idx = clips.findIndex((c) => c.id === clipId);
      if (idx < 0) return;
      const targetIdx = idx + direction;
      if (targetIdx < 0 || targetIdx >= clips.length) return;
      const next = [...clips];
      const [item] = next.splice(idx, 1);
      next.splice(targetIdx, 0, item);
      // Ensure clip 0 never holds an incoming transition
      if (next[0].transitionIn !== 'none') {
        next[0] = { ...next[0], transitionIn: 'none' };
      }
      history.setClips(() => next, clipId);
    },
    [clips, history]
  );

  const handleUpdateClipVolume = useCallback(
    (clipId: string, volume: number, muted: boolean) => {
      history.updateTransient((prev) => ({
        ...prev,
        clips: prev.clips.map((c) =>
          c.id === clipId ? { ...c, volume, muted } : c
        ),
      }));
    },
    [history]
  );

  const handleUpdateTransition = useCallback(
    (clipId: string, type: TransitionType, duration: number) => {
      history.setClips((prev) =>
        prev.map((c) =>
          c.id === clipId ? { ...c, transitionIn: type, transitionDuration: duration } : c
        )
      );
    },
    [history]
  );

  const handleApplyTransitionAll = useCallback(
    (type: TransitionType, duration: number) => {
      history.setClips((prev) =>
        prev.map((c, idx) =>
          idx === 0
            ? { ...c, transitionIn: 'none' }
            : { ...c, transitionIn: type, transitionDuration: duration }
        )
      );
      pushToast('success', t.transition.appliedAll);
    },
    [history, pushToast, t.transition.appliedAll]
  );

  const handleSelectBuiltInMusic = useCallback(
    (id: BuiltInMusicId) => {
      const track: AudioTrack = {
        id: uid('audio'),
        name: t.music.trackNames[id],
        sourceType: 'builtin',
        builtinId: id,
        duration: 24,
        volume: audioTrack?.volume ?? 0.5,
        muted: false,
        fadeIn: audioTrack?.fadeIn ?? true,
        fadeOut: audioTrack?.fadeOut ?? true,
        waveform: createBuiltInWaveform(id),
      };
      history.setAudioTrack(track);
      pushToast('success', t.music.addedMusic);
    },
    [audioTrack, history, pushToast, t.music.addedMusic, t.music.trackNames]
  );

  const handleUpdateAudioTrack = useCallback(
    (patch: Partial<AudioTrack>) => {
      if (!audioTrack) return;
      history.updateTransient((prev) => ({
        ...prev,
        audioTrack: prev.audioTrack ? { ...prev.audioTrack, ...patch } : null,
      }));
    },
    [audioTrack, history]
  );

  const handlePlayRange = useCallback(
    (startSec: number) => {
      seek(startSec);
      setIsPlaying(true);
    },
    [seek]
  );

  // Keyboard shortcuts for desktop users
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || exportOpen || projectsOpen) return;

      if (e.code === 'Space') {
        e.preventDefault();
        handleTogglePlay();
      } else if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        if (e.shiftKey) handleRedo();
        else handleUndo();
      } else if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'y') {
        e.preventDefault();
        handleRedo();
      } else if (e.key.toLowerCase() === 's' && !e.metaKey && !e.ctrlKey) {
        e.preventDefault();
        handleSplitAtPlayhead();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [exportOpen, projectsOpen, handleTogglePlay, handleUndo, handleRedo, handleSplitAtPlayhead]);

  // Project management
  const handleSelectProject = useCallback(
    (p: ProjectData) => {
      setIsPlaying(false);
      setProjectId(p.id);
      setProjectName(p.name);
      history.resetHistory({
        clips: p.clips,
        audioTrack: p.audioTrack,
        aspectRatio: p.aspectRatio || '16:9',
        selectedClipId: p.clips[0]?.id ?? null,
      });
      seek(0);
    },
    [history, seek]
  );

  const handleNewProject = useCallback(() => {
    setIsPlaying(false);
    const id = uid('proj');
    setProjectId(id);
    setProjectName(locale === 'vi' ? 'Dự án mới' : 'New Project');
    history.resetHistory({
      clips: [],
      audioTrack: null,
      aspectRatio: 'auto',
      selectedClipId: null,
    });
    seek(0);
  }, [history, locale, seek]);

  const handleLoadDemo = useCallback(() => {
    setIsPlaying(false);
    const demo = buildInitialDemoProject(locale);
    setProjectId(demo.id);
    setProjectName(demo.name);
    history.resetHistory({
      clips: demo.clips,
      audioTrack: demo.audioTrack,
      aspectRatio: demo.aspectRatio,
      selectedClipId: demo.clips[0]?.id ?? null,
    });
    seek(0);
  }, [history, locale, seek]);

  const handleDeleteProject = useCallback(
    async (id: string) => {
      await deleteProjectById(id);
      const remaining = await listProjects();
      setProjectsList(remaining);
      if (id === projectId && remaining.length > 0) {
        handleSelectProject(remaining[0]);
      }
    },
    [handleSelectProject, projectId]
  );

  // Export lifecycle
  const handleOpenExport = useCallback(() => {
    setIsPlaying(false);
    setExportProgress(null);
    setExportOpen(true);
  }, []);

  const handleCloseExport = useCallback(() => {
    if (exportProgress?.outputUrl) {
      URL.revokeObjectURL(exportProgress.outputUrl);
    }
    setExportProgress(null);
    setExportOpen(false);
  }, [exportProgress]);

  const handleStartExport = useCallback(async () => {
    setIsPlaying(false);
    if (exportProgress?.outputUrl) {
      URL.revokeObjectURL(exportProgress.outputUrl);
    }
    const controller = new AbortController();
    exportAbortRef.current = controller;

    try {
      await runVideoExport({
        clips,
        audioTrack,
        aspectRatio,
        settings: exportSettings,
        signal: controller.signal,
        onProgress: (p) => setExportProgress(p),
      });
    } catch {
      setExportProgress({
        phase: 'error',
        percent: 0,
        elapsedSec: 0,
        etaSec: null,
        message: t.errors.exportFailed,
      });
    } finally {
      exportAbortRef.current = null;
    }
  }, [clips, audioTrack, aspectRatio, exportSettings, exportProgress, t.errors.exportFailed]);

  const handleCancelExport = useCallback(() => {
    exportAbortRef.current?.abort();
    setExportProgress({
      phase: 'cancelled',
      percent: 0,
      elapsedSec: 0,
      etaSec: null,
    });
    pushToast('info', t.export.cancelled);
  }, [pushToast, t.export.cancelled]);

  const toolItems: { id: EditorTool; label: string; icon: React.ReactNode }[] = [
    { id: 'trim', label: t.tools.trim, icon: <SlidersHorizontal className="w-[18px] h-[18px]" /> },
    { id: 'split', label: t.tools.split, icon: <Scissors className="w-[18px] h-[18px]" /> },
    { id: 'merge', label: t.tools.merge, icon: <Layers className="w-[18px] h-[18px]" /> },
    { id: 'transition', label: t.tools.transition, icon: <Blend className="w-[18px] h-[18px]" /> },
    { id: 'music', label: t.tools.music, icon: <Music2 className="w-[18px] h-[18px]" /> },
    { id: 'ratio', label: t.tools.ratio, icon: <Maximize2 className="w-[18px] h-[18px]" /> },
  ];

  const handleMobileToolTap = (id: EditorTool) => {
    if (activeTool === id && mobileTrayOpen) {
      setMobileTrayOpen(false);
    } else {
      setActiveTool(id);
      setMobileTrayOpen(true);
    }
  };

  return (
    <ErrorBoundary t={t}>
      <div className="h-dvh w-full flex flex-col overflow-hidden bg-[#F7F8FA] text-[#111318] dark:bg-[#0D0F12] dark:text-[#F3F5F8]">
        {/* Hidden file inputs */}
        <input
          ref={videoInputRef}
          type="file"
          accept="video/*"
          multiple
          className="hidden"
          onChange={handleVideoFilesSelected}
        />
        <input
          ref={audioInputRef}
          type="file"
          accept="audio/*"
          className="hidden"
          onChange={handleAudioFileSelected}
        />

        {/* Top Bar */}
        <TopBar
          t={t}
          theme={theme}
          locale={locale}
          hasClips={clips.length > 0}
          onToggleTheme={() => setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'))}
          onToggleLocale={() => setLocale((prev) => (prev === 'vi' ? 'en' : 'vi'))}
          onOpenProjects={() => setProjectsOpen(true)}
          onOpenInstall={() => setInstallOpen(true)}
          onOpenExport={handleOpenExport}
        />

        {/* Main Responsive Workspace */}
        <div className="flex-1 min-h-0 flex flex-col lg:flex-row overflow-hidden">
          {/* Left / Primary Stage: Preview + Transport */}
          <div className="flex-1 min-h-0 min-w-0 flex flex-col overflow-hidden">
            <PreviewStage
              t={t}
              clips={clips}
              aspectRatio={aspectRatio}
              isPlaying={isPlaying}
              isLoadingMedia={isLoadingMedia}
              canvasRef={canvasRef}
              onTogglePlay={handleTogglePlay}
              onImportVideo={() => videoInputRef.current?.click()}
              onLoadSample={handleLoadDemo}
              onCanvasReady={handleCanvasReady}
            />

            {clips.length > 0 && (
              <TransportBar
                t={t}
                playhead={playhead}
                totalDuration={totalDuration}
                isPlaying={isPlaying}
                canUndo={history.canUndo}
                canRedo={history.canRedo}
                allMuted={allMuted}
                hasClips={clips.length > 0}
                onTogglePlay={handleTogglePlay}
                onSkipStart={() => seek(0)}
                onSkipEnd={() => seek(totalDuration)}
                onStepBack={() => seek(playhead - 1)}
                onStepForward={() => seek(playhead + 1)}
                onUndo={handleUndo}
                onRedo={handleRedo}
                onToggleMuteAll={handleToggleMuteAll}
              />
            )}
          </div>

          {/* Desktop Right Inspector Panel */}
          {clips.length > 0 && (
            <aside className="hidden lg:flex w-[360px] xl:w-[390px] shrink-0 border-l border-[#E2E5EA] dark:border-[#232833] bg-white dark:bg-[#12151B] flex-col overflow-hidden">
              <div className="grid grid-cols-6 border-b border-[#E2E5EA] dark:border-[#232833] shrink-0">
                {toolItems.map((item) => {
                  const active = activeTool === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setActiveTool(item.id)}
                      className={`h-14 flex flex-col items-center justify-center gap-1 text-[10px] font-medium transition-colors border-b-2 cursor-pointer ${
                        active
                          ? 'border-[#F97316] text-[#F97316] bg-[#F97316]/6'
                          : 'border-transparent text-[#5C6370] dark:text-[#8E96A4] hover:text-[#111318] dark:hover:text-white'
                      }`}
                    >
                      {item.icon}
                      <span className="truncate max-w-full px-1">{item.label}</span>
                    </button>
                  );
                })}
              </div>

              <div className="flex-1 min-h-0">
                <ToolPanel
                  t={t}
                  activeTool={activeTool}
                  clips={clips}
                  audioTrack={audioTrack}
                  aspectRatio={aspectRatio}
                  selectedClipId={selectedClipId}
                  playhead={playhead}
                  onSelectClip={history.selectClip}
                  onSeek={seek}
                  onPlayRange={handlePlayRange}
                  onTrimStartGesture={handleTrimStartGesture}
                  onTrimUpdate={handleTrimUpdate}
                  onResetTrim={handleResetTrim}
                  onSplitAtPlayhead={handleSplitAtPlayhead}
                  onDeleteClip={handleDeleteClip}
                  onKeepOnlyClip={handleKeepOnlyClip}
                  onImportMultipleVideos={() => videoInputRef.current?.click()}
                  onMoveClip={handleMoveClip}
                  onUpdateClipVolume={handleUpdateClipVolume}
                  onUpdateTransition={handleUpdateTransition}
                  onApplyTransitionAll={handleApplyTransitionAll}
                  onImportAudio={() => audioInputRef.current?.click()}
                  onSelectBuiltInMusic={handleSelectBuiltInMusic}
                  onUpdateAudioTrack={handleUpdateAudioTrack}
                  onRemoveAudioTrack={() => history.setAudioTrack(null)}
                  onChangeAspectRatio={history.setAspectRatio}
                />
              </div>
            </aside>
          )}
        </div>

        {/* Multi-Track Timeline (Bottom dock on both mobile & desktop) */}
        {clips.length > 0 && (
          <Timeline
            t={t}
            clips={clips}
            audioTrack={audioTrack}
            selectedClipId={selectedClipId}
            playhead={playhead}
            zoomPxPerSec={zoomPxPerSec}
            onZoomChange={setZoomPxPerSec}
            onSelectClip={history.selectClip}
            onSeek={seek}
            onTrimStartGesture={handleTrimStartGesture}
            onTrimUpdate={handleTrimUpdate}
            onOpenTransition={(clipId) => {
              history.selectClip(clipId);
              setActiveTool('transition');
              setMobileTrayOpen(true);
            }}
            onOpenMusic={() => {
              setActiveTool('music');
              setMobileTrayOpen(true);
            }}
            onAddClip={() => videoInputRef.current?.click()}
            onQuickSplit={handleSplitAtPlayhead}
          />
        )}

        {/* Mobile Contextual Tool Tray (collapsible inline above thumb bar) */}
        {clips.length > 0 && mobileTrayOpen && (
          <div className="lg:hidden shrink-0 max-h-[38dvh] bg-white dark:bg-[#12151B] border-b border-[#E2E5EA] dark:border-[#232833] flex flex-col animate-sheet-in overflow-hidden">
            <div className="flex justify-end px-2 pt-1.5 shrink-0">
              <button
                type="button"
                onClick={() => setMobileTrayOpen(false)}
                className="inline-flex items-center gap-1 px-2 py-0.5 text-[11px] font-medium text-[#5C6370] dark:text-[#8E96A4] cursor-pointer"
                aria-label={t.close}
              >
                <ChevronDown className="w-4 h-4" />
                {t.done}
              </button>
            </div>
            <div className="flex-1 min-h-0 overflow-y-auto timeline-scroll">
              <ToolPanel
                t={t}
                activeTool={activeTool}
                clips={clips}
                audioTrack={audioTrack}
                aspectRatio={aspectRatio}
                selectedClipId={selectedClipId}
                playhead={playhead}
                onSelectClip={history.selectClip}
                onSeek={seek}
                onPlayRange={handlePlayRange}
                onTrimStartGesture={handleTrimStartGesture}
                onTrimUpdate={handleTrimUpdate}
                onResetTrim={handleResetTrim}
                onSplitAtPlayhead={handleSplitAtPlayhead}
                onDeleteClip={handleDeleteClip}
                onKeepOnlyClip={handleKeepOnlyClip}
                onImportMultipleVideos={() => videoInputRef.current?.click()}
                onMoveClip={handleMoveClip}
                onUpdateClipVolume={handleUpdateClipVolume}
                onUpdateTransition={handleUpdateTransition}
                onApplyTransitionAll={handleApplyTransitionAll}
                onImportAudio={() => audioInputRef.current?.click()}
                onSelectBuiltInMusic={handleSelectBuiltInMusic}
                onUpdateAudioTrack={handleUpdateAudioTrack}
                onRemoveAudioTrack={() => history.setAudioTrack(null)}
                onChangeAspectRatio={history.setAspectRatio}
              />
            </div>
          </div>
        )}

        {/* Mobile Bottom Thumb-Zone Tool Bar */}
        {clips.length > 0 && (
          <nav
            className="lg:hidden shrink-0 pb-safe bg-white dark:bg-[#12151B] border-t border-[#E2E5EA] dark:border-[#232833] z-20"
            aria-label="Editing tools"
          >
            <div className="grid grid-cols-6 h-14 items-center">
              {toolItems.map((item) => {
                const active = activeTool === item.id && mobileTrayOpen;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleMobileToolTap(item.id)}
                    className={`h-full min-h-[44px] flex flex-col items-center justify-center gap-0.5 text-[10px] font-medium transition-colors cursor-pointer ${
                      active
                        ? 'text-[#F97316]'
                        : 'text-[#5C6370] dark:text-[#8E96A4]'
                    }`}
                  >
                    {item.icon}
                    <span className="truncate max-w-full px-0.5">{item.label}</span>
                  </button>
                );
              })}
            </div>
          </nav>
        )}

        {/* Export Modal / Bottom Sheet */}
        <ExportSheet
          open={exportOpen}
          t={t}
          clips={clips}
          audioTrack={audioTrack}
          aspectRatio={aspectRatio}
          settings={exportSettings}
          progress={exportProgress}
          onChangeSettings={setExportSettings}
          onStartExport={handleStartExport}
          onCancelExport={handleCancelExport}
          onResetProgress={() => {
            if (exportProgress?.outputUrl) {
              URL.revokeObjectURL(exportProgress.outputUrl);
            }
            setExportProgress(null);
          }}
          onClose={handleCloseExport}
        />

        {/* Projects Drawer */}
        <ProjectsDrawer
          open={projectsOpen}
          t={t}
          projects={projectsList}
          currentProjectId={projectId}
          onSelectProject={handleSelectProject}
          onNewProject={handleNewProject}
          onLoadDemo={handleLoadDemo}
          onDeleteProject={handleDeleteProject}
          onClose={() => setProjectsOpen(false)}
        />

        {/* Android Install & APK Packaging Sheet */}
        <InstallSheet
          open={installOpen}
          locale={locale}
          isInstallable={pwa.isInstallable}
          isInstalled={pwa.isInstalled}
          isIOS={pwa.isIOS}
          onInstall={pwa.install}
          onClose={() => setInstallOpen(false)}
        />

        {/* Non-blocking Toasts */}
        <ToastHost toasts={toasts} onDismiss={dismissToast} />
      </div>
    </ErrorBoundary>
  );
}
