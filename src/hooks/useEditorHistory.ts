import { useCallback, useRef, useState } from 'react';
import type { AspectRatio, AudioTrack, HistorySnapshot, VideoClip } from '../types/editor';

const MAX_HISTORY = 36;

function cloneSnapshot(s: HistorySnapshot): HistorySnapshot {
  return {
    clips: s.clips.map((c) => ({ ...c, thumbnails: c.thumbnails })),
    audioTrack: s.audioTrack ? { ...s.audioTrack } : null,
    aspectRatio: s.aspectRatio,
    selectedClipId: s.selectedClipId,
  };
}

export function useEditorHistory(initial: HistorySnapshot) {
  const [present, setPresent] = useState<HistorySnapshot>(initial);
  const pastRef = useRef<HistorySnapshot[]>([]);
  const futureRef = useRef<HistorySnapshot[]>([]);
  const [historyMeta, setHistoryMeta] = useState({ canUndo: false, canRedo: false });

  const syncMeta = useCallback(() => {
    setHistoryMeta({
      canUndo: pastRef.current.length > 0,
      canRedo: futureRef.current.length > 0,
    });
  }, []);

  /** Commits a new state and records the previous state on the Undo stack */
  const commit = useCallback(
    (updater: (prev: HistorySnapshot) => HistorySnapshot) => {
      setPresent((prev) => {
        const next = updater(prev);
        pastRef.current = [...pastRef.current.slice(-(MAX_HISTORY - 1)), cloneSnapshot(prev)];
        futureRef.current = [];
        // Update history flags on next microtask so React state stays pure
        queueMicrotask(syncMeta);
        return next;
      });
    },
    [syncMeta]
  );

  /** Updates state without adding an Undo entry (used for continuous drag/slider gestures) */
  const updateTransient = useCallback(
    (updater: (prev: HistorySnapshot) => HistorySnapshot) => {
      setPresent((prev) => updater(prev));
    },
    []
  );

  /** Pushes an explicit snapshot onto Undo stack before a drag/slider interaction begins */
  const pushUndoPoint = useCallback((snapshot: HistorySnapshot) => {
    pastRef.current = [...pastRef.current.slice(-(MAX_HISTORY - 1)), cloneSnapshot(snapshot)];
    futureRef.current = [];
    syncMeta();
  }, [syncMeta]);

  const undo = useCallback((): boolean => {
    if (pastRef.current.length === 0) return false;
    const previous = pastRef.current.pop()!;
    setPresent((cur) => {
      futureRef.current = [cloneSnapshot(cur), ...futureRef.current.slice(0, MAX_HISTORY - 1)];
      queueMicrotask(syncMeta);
      return previous;
    });
    return true;
  }, [syncMeta]);

  const redo = useCallback((): boolean => {
    if (futureRef.current.length === 0) return false;
    const next = futureRef.current.shift()!;
    setPresent((cur) => {
      pastRef.current = [...pastRef.current.slice(-(MAX_HISTORY - 1)), cloneSnapshot(cur)];
      queueMicrotask(syncMeta);
      return next;
    });
    return true;
  }, [syncMeta]);

  const resetHistory = useCallback(
    (next: HistorySnapshot) => {
      pastRef.current = [];
      futureRef.current = [];
      setPresent(next);
      syncMeta();
    },
    [syncMeta]
  );

  const selectClip = useCallback((clipId: string | null) => {
    setPresent((prev) => (prev.selectedClipId === clipId ? prev : { ...prev, selectedClipId: clipId }));
  }, []);

  const setClips = useCallback(
    (updater: (clips: VideoClip[]) => VideoClip[], nextSelectedId?: string | null) => {
      commit((prev) => ({
        ...prev,
        clips: updater(prev.clips),
        selectedClipId: nextSelectedId !== undefined ? nextSelectedId : prev.selectedClipId,
      }));
    },
    [commit]
  );

  const setAudioTrack = useCallback(
    (track: AudioTrack | null) => {
      commit((prev) => ({ ...prev, audioTrack: track }));
    },
    [commit]
  );

  const setAspectRatio = useCallback(
    (ratio: AspectRatio) => {
      commit((prev) => ({ ...prev, aspectRatio: ratio }));
    },
    [commit]
  );

  return {
    state: present,
    canUndo: historyMeta.canUndo,
    canRedo: historyMeta.canRedo,
    commit,
    updateTransient,
    pushUndoPoint,
    undo,
    redo,
    resetHistory,
    selectClip,
    setClips,
    setAudioTrack,
    setAspectRatio,
  };
}
