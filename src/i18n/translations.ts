import type { Locale, TransitionType, BuiltInMusicId, AspectRatio, ExportQuality } from '../types/editor';

export interface Translations {
  appName: string;
  exportBtn: string;
  undo: string;
  redo: string;
  projects: string;
  newProject: string;
  loadDemo: string;
  deleteProject: string;
  savedOnDevice: string;
  recoveredProject: string;
  dismiss: string;
  close: string;
  cancel: string;
  done: string;
  apply: string;
  delete: string;
  keep: string;
  reset: string;
  importVideo: string;
  importMultipleVideos: string;
  importAudio: string;
  addClip: string;
  emptyTitle: string;
  emptyDesc: string;
  sampleBtn: string;
  play: string;
  pause: string;
  mute: string;
  unmute: string;
  prevFrame: string;
  nextFrame: string;
  skipStart: string;
  skipEnd: string;
  originalDuration: string;
  trimmedDuration: string;
  totalDuration: string;
  selectedClip: string;
  noClipSelected: string;
  tools: {
    trim: string;
    split: string;
    merge: string;
    transition: string;
    music: string;
    ratio: string;
  };
  trim: {
    title: string;
    hint: string;
    startPoint: string;
    endPoint: string;
    before: string;
    after: string;
    removed: string;
    resetTrim: string;
    previewTrim: string;
    setStartHere: string;
    setEndHere: string;
  };
  split: {
    title: string;
    hint: string;
    splitAtPlayhead: string;
    cannotSplitEdge: string;
    splitSuccess: string;
    deleteSegment: string;
    keepOnlySelected: string;
    segmentsLabel: string;
    deletedToast: string;
    keptOnlyToast: string;
    needOneClip: string;
  };
  merge: {
    title: string;
    hint: string;
    addVideos: string;
    moveEarlier: string;
    moveLater: string;
    clipCount: string;
    applyTransitionAll: string;
    addedVideos: string;
  };
  transition: {
    title: string;
    hint: string;
    firstClipHint: string;
    duration: string;
    applyAll: string;
    appliedAll: string;
    preview: string;
    types: Record<TransitionType, string>;
  };
  music: {
    title: string;
    hint: string;
    originalAudio: string;
    bgMusic: string;
    uploadAudio: string;
    removeMusic: string;
    builtInTracks: string;
    fadeIn: string;
    fadeOut: string;
    noMusicSelected: string;
    trackNames: Record<BuiltInMusicId, string>;
    addedMusic: string;
  };
  ratio: {
    title: string;
    hint: string;
    options: Record<AspectRatio, { label: string; desc: string }>;
  };
  export: {
    title: string;
    subtitle: string;
    format: string;
    formatNote: string;
    codec: string;
    codecLabels: {
      h264: string;
      av1: string;
    };
    codecDescs: {
      h264: string;
      av1: string;
    };
    av1UnsupportedHint: string;
    av1SlowHint: string;
    codecFallbackNote: string;
    resolution: string;
    frameRate: string;
    quality: string;
    qualityLabels: Record<ExportQuality, string>;
    estimatedSize: string;
    duration: string;
    startExport: string;
    cancelExport: string;
    cancelled: string;
    saveToGallery: string;
    downloadVideo: string;
    exportAnother: string;
    phases: {
      preparing: string;
      rendering: string;
      encoding: string;
      finalizing: string;
      done: string;
      cancelled: string;
      error: string;
    };
    elapsed: string;
    eta: string;
    calculating: string;
    completeTitle: string;
    completeDesc: string;
    mp4FallbackNote: string;
    largeVideoWarn: string;
    highResWarn: string;
  };
  errors: {
    unsupportedVideo: string;
    videoLoadTimeout: string;
    unsupportedAudio: string;
    audioDecodeFailed: string;
    largeFileWarning: string;
    storageQuota: string;
    exportFailed: string;
    crashTitle: string;
    crashDesc: string;
    reloadSafe: string;
    missingMedia: string;
  };
  timeline: {
    zoomIn: string;
    zoomOut: string;
    fitTimeline: string;
    audioTrack: string;
    emptyAudio: string;
    tapToAddMusic: string;
    clipsWord: string;
  };
  theme: {
    dark: string;
    light: string;
  };
  language: string;
  loadingMedia: string;
  renameProject: string;
  confirmDeleteLast: string;
}

export const TRANSLATIONS: Record<Locale, Translations> = {
  vi: {
    appName: 'FrameCut',
    exportBtn: 'Xuất video',
    undo: 'Hoàn tác',
    redo: 'Làm lại',
    projects: 'Dự án',
    newProject: 'Dự án mới',
    loadDemo: 'Tải mẫu demo',
    deleteProject: 'Xóa',
    savedOnDevice: 'Tự động lưu trên máy',
    recoveredProject: 'Đã khôi phục dự án chưa hoàn tất từ bộ nhớ thiết bị.',
    dismiss: 'Đóng',
    close: 'Đóng',
    cancel: 'Hủy',
    done: 'Xong',
    apply: 'Áp dụng',
    delete: 'Xóa đoạn',
    keep: 'Giữ lại',
    reset: 'Đặt lại',
    importVideo: 'Chọn video',
    importMultipleVideos: 'Thêm nhiều video',
    importAudio: 'Chọn nhạc từ máy',
    addClip: 'Thêm clip',
    emptyTitle: 'Bắt đầu chỉnh sửa ngay trên điện thoại',
    emptyDesc: 'Chọn một hoặc nhiều video từ thư viện để cắt, chia đoạn, ghép chuyển cảnh và chèn nhạc nền mà không cần máy tính.',
    sampleBtn: 'Dùng video mẫu',
    play: 'Phát',
    pause: 'Tạm dừng',
    mute: 'Tắt tiếng',
    unmute: 'Bật tiếng',
    prevFrame: 'Lùi 1 giây',
    nextFrame: 'Tiến 1 giây',
    skipStart: 'Về đầu',
    skipEnd: 'Đến cuối',
    originalDuration: 'Gốc',
    trimmedDuration: 'Sau cắt',
    totalDuration: 'Tổng',
    selectedClip: 'Đoạn đang chọn',
    noClipSelected: 'Chạm vào một đoạn trên timeline để chỉnh sửa',
    tools: {
      trim: 'Cắt',
      split: 'Chia',
      merge: 'Ghép',
      transition: 'Chuyển cảnh',
      music: 'Nhạc nền',
      ratio: 'Tỷ lệ',
    },
    trim: {
      title: 'Cắt video (Trim)',
      hint: 'Kéo hai đầu màu cam trên timeline hoặc chỉnh chính xác mốc bắt đầu và kết thúc.',
      startPoint: 'Bắt đầu',
      endPoint: 'Kết thúc',
      before: 'Trước cắt',
      after: 'Sau cắt',
      removed: 'Đã bỏ',
      resetTrim: 'Khôi phục độ dài gốc',
      previewTrim: 'Xem trước đoạn cắt',
      setStartHere: 'Đặt đầu tại đây',
      setEndHere: 'Đặt cuối tại đây',
    },
    split: {
      title: 'Chia video (Split)',
      hint: 'Tua thanh phát tới vị trí muốn cắt đôi, sau đó nhấn Chia tại con trỏ.',
      splitAtPlayhead: 'Chia tại con trỏ',
      cannotSplitEdge: 'Hãy di chuyển con trỏ vào bên trong đoạn video (cách mép ít nhất 0,3 giây).',
      splitSuccess: 'Đã chia video thành 2 đoạn.',
      deleteSegment: 'Xóa đoạn này',
      keepOnlySelected: 'Chỉ giữ đoạn này',
      segmentsLabel: 'Các đoạn hiện có',
      deletedToast: 'Đã xóa đoạn video. Nhấn Hoàn tác để khôi phục.',
      keptOnlyToast: 'Đã giữ lại đoạn đang chọn.',
      needOneClip: 'Cần giữ lại ít nhất 1 đoạn video.',
    },
    merge: {
      title: 'Ghép video (Merge)',
      hint: 'Thêm nhiều video, thay đổi thứ tự phát và chọn hiệu ứng chuyển cảnh giữa các đoạn.',
      addVideos: 'Chọn nhiều video',
      moveEarlier: 'Đưa lên trước',
      moveLater: 'Đưa ra sau',
      clipCount: 'Số đoạn',
      applyTransitionAll: 'Áp dụng chuyển cảnh cho tất cả',
      addedVideos: 'Đã thêm video vào timeline.',
    },
    transition: {
      title: 'Chuyển cảnh',
      hint: 'Chọn hiệu ứng khi chuyển từ đoạn trước sang đoạn đang chọn.',
      firstClipHint: 'Đoạn đầu tiên không có chuyển cảnh vào. Chọn đoạn thứ 2 trở đi để chỉnh.',
      duration: 'Thời lượng chuyển cảnh',
      applyAll: 'Áp dụng cho tất cả',
      appliedAll: 'Đã áp dụng chuyển cảnh cho toàn bộ điểm nối.',
      preview: 'Xem thử',
      types: {
        none: 'Không có',
        fade: 'Mờ dần',
        dipBlack: 'Tối dần',
        slideLeft: 'Trượt trái',
        slideRight: 'Trượt phải',
        zoomIn: 'Thu phóng',
      },
    },
    music: {
      title: 'Nhạc nền & Âm thanh',
      hint: 'Điều chỉnh âm thanh gốc của video và chèn nhạc nền từ thiết bị hoặc kho nhạc có sẵn.',
      originalAudio: 'Âm thanh video gốc',
      bgMusic: 'Nhạc nền',
      uploadAudio: 'Chọn tệp nhạc (MP3/M4A/WAV)',
      removeMusic: 'Gỡ nhạc',
      builtInTracks: 'Nhạc nền có sẵn',
      fadeIn: 'Tăng dần đầu',
      fadeOut: 'Nhỏ dần cuối',
      noMusicSelected: 'Chưa chèn nhạc nền',
      trackNames: {
        lofi: 'Lo-fi Hoàng Hôn',
        acoustic: 'Acoustic Nhẹ Nhàng',
        cinematic: 'Nhịp Điện Ảnh',
      },
      addedMusic: 'Đã thêm nhạc nền vào dự án.',
    },
    ratio: {
      title: 'Tỷ lệ khung hình',
      hint: 'Tối ưu khung hình cho điện thoại dọc, ngang hoặc mạng xã hội.',
      options: {
        auto: { label: 'Gốc', desc: 'Theo video đầu tiên' },
        '9:16': { label: '9:16', desc: 'Dọc · Reels / Shorts' },
        '16:9': { label: '16:9', desc: 'Ngang · YouTube' },
        '1:1': { label: '1:1', desc: 'Vuông · Feed' },
        '4:5': { label: '4:5', desc: 'Chân dung' },
      },
    },
    export: {
      title: 'Xuất video',
      subtitle: 'Xử lý trực tiếp trên thiết bị, giữ nguyên độ sắc nét bạn chọn.',
      format: 'Định dạng',
      formatNote: 'MP4 tương thích hầu hết điện thoại Android & mạng xã hội.',
      codec: 'Codec video',
      codecLabels: {
        h264: 'H.264',
        av1: 'AV1',
      },
      codecDescs: {
        h264: 'Tương thích rộng · Xuất nhanh',
        av1: 'Nén gọn hơn ~32% · Thiết bị mới',
      },
      av1UnsupportedHint: 'Trình duyệt trên thiết bị này chưa hỗ trợ mã hóa AV1 — khi xuất sẽ tự động chuyển về H.264.',
      av1SlowHint: 'AV1 cho dung lượng nhỏ hơn nhưng thời gian mã hóa có thể chậm hơn H.264 trên một số máy Android.',
      codecFallbackNote: 'Thiết bị chưa hỗ trợ mã hóa AV1 nên video đã được xuất bằng codec {codec} để đảm bảo ổn định.',
      resolution: 'Độ phân giải',
      frameRate: 'Tốc độ khung hình (FPS)',
      quality: 'Chất lượng video',
      qualityLabels: {
        low: 'Thấp',
        medium: 'Trung bình',
        high: 'Cao',
      },
      estimatedSize: 'Dung lượng ước tính',
      duration: 'Thời lượng xuất',
      startExport: 'Bắt đầu xuất MP4',
      cancelExport: 'Hủy xuất',
      cancelled: 'Đã hủy quá trình xuất video.',
      saveToGallery: 'Lưu vào thư viện',
      downloadVideo: 'Tải xuống tệp',
      exportAnother: 'Chỉnh tùy chọn khác',
      phases: {
        preparing: 'Đang chuẩn bị bộ mã hóa...',
        rendering: 'Đang kết xuất khung hình...',
        encoding: 'Đang ghép âm thanh & nén video...',
        finalizing: 'Đang hoàn tất tệp...',
        done: 'Xuất video thành công!',
        cancelled: 'Đã hủy',
        error: 'Có lỗi khi xuất video',
      },
      elapsed: 'Đã chạy',
      eta: 'Còn khoảng',
      calculating: 'Đang tính...',
      completeTitle: 'Video đã sẵn sàng',
      completeDesc: 'Bạn có thể lưu trực tiếp vào thư viện điện thoại hoặc tải xuống ngay.',
      mp4FallbackNote: 'Trình duyệt trên thiết bị này xuất định dạng WebM thay cho MP4 để đảm bảo xử lý mượt và không mất chất lượng.',
      largeVideoWarn: 'Dung lượng dự kiến lớn. Hãy giữ màn hình sáng khi xuất video trên điện thoại.',
      highResWarn: 'Xuất 2K/4K 60fps cần nhiều RAM. Nếu máy nóng hoặc giật, hãy thử 1080p 30fps.',
    },
    errors: {
      unsupportedVideo: 'Không thể đọc tệp video này. Định dạng hoặc codec có thể không tương thích với trình duyệt Android (nên dùng MP4 H.264).',
      videoLoadTimeout: 'Quá thời gian đọc video. Tệp có thể quá lớn hoặc bị hỏng.',
      unsupportedAudio: 'Định dạng âm thanh không được hỗ trợ. Hãy thử MP3, M4A, WAV hoặc OGG.',
      audioDecodeFailed: 'Không thể giải mã tệp nhạc nền đã chọn.',
      largeFileWarning: 'Video có dung lượng lớn — đã bật chế độ tối ưu RAM khi tạo ảnh xem trước.',
      storageQuota: 'Bộ nhớ trình duyệt sắp đầy. Dự án vẫn mở bình thường nhưng có thể không tự lưu video dung lượng lớn.',
      exportFailed: 'Không thể xuất video trên thiết bị này. Hãy thử giảm độ phân giải xuống 1080p hoặc 720p.',
      crashTitle: 'Đã xảy ra sự cố tạm thời',
      crashDesc: 'Dữ liệu dự án đã được bảo vệ trong bộ nhớ thiết bị. Tải lại để tiếp tục chỉnh sửa.',
      reloadSafe: 'Khôi phục ứng dụng',
      missingMedia: 'Một tệp video gốc không còn trên thiết bị.',
    },
    timeline: {
      zoomIn: 'Phóng to timeline',
      zoomOut: 'Thu nhỏ timeline',
      fitTimeline: 'Vừa màn hình',
      audioTrack: 'Nhạc nền',
      emptyAudio: 'Chưa có nhạc nền',
      tapToAddMusic: 'Chạm để thêm nhạc',
      clipsWord: 'đoạn',
    },
    theme: {
      dark: 'Chế độ tối',
      light: 'Chế độ sáng',
    },
    language: 'EN',
    loadingMedia: 'Đang đọc video...',
    renameProject: 'Đổi tên dự án',
    confirmDeleteLast: 'Không thể xóa đoạn video duy nhất còn lại.',
  },
  en: {
    appName: 'FrameCut',
    exportBtn: 'Export',
    undo: 'Undo',
    redo: 'Redo',
    projects: 'Projects',
    newProject: 'New project',
    loadDemo: 'Load demo clips',
    deleteProject: 'Delete',
    savedOnDevice: 'Auto-saved on device',
    recoveredProject: 'Recovered your unsaved project from device storage.',
    dismiss: 'Dismiss',
    close: 'Close',
    cancel: 'Cancel',
    done: 'Done',
    apply: 'Apply',
    delete: 'Delete clip',
    keep: 'Keep',
    reset: 'Reset',
    importVideo: 'Import video',
    importMultipleVideos: 'Add multiple videos',
    importAudio: 'Import audio',
    addClip: 'Add clip',
    emptyTitle: 'Edit video right on your phone',
    emptyDesc: 'Import one or more videos from your gallery to trim, split, merge with transitions, and add background music on-device.',
    sampleBtn: 'Try sample clips',
    play: 'Play',
    pause: 'Pause',
    mute: 'Mute',
    unmute: 'Unmute',
    prevFrame: 'Back 1s',
    nextFrame: 'Forward 1s',
    skipStart: 'Jump to start',
    skipEnd: 'Jump to end',
    originalDuration: 'Original',
    trimmedDuration: 'Trimmed',
    totalDuration: 'Total',
    selectedClip: 'Selected clip',
    noClipSelected: 'Tap a clip on the timeline to edit',
    tools: {
      trim: 'Trim',
      split: 'Split',
      merge: 'Merge',
      transition: 'Transition',
      music: 'Music',
      ratio: 'Ratio',
    },
    trim: {
      title: 'Trim video',
      hint: 'Drag the amber handles on the timeline or fine-tune start and end points.',
      startPoint: 'Start',
      endPoint: 'End',
      before: 'Before',
      after: 'After',
      removed: 'Removed',
      resetTrim: 'Reset full length',
      previewTrim: 'Preview trim',
      setStartHere: 'Set start here',
      setEndHere: 'Set end here',
    },
    split: {
      title: 'Split video',
      hint: 'Move the playhead to the exact cut point, then tap Split at playhead.',
      splitAtPlayhead: 'Split at playhead',
      cannotSplitEdge: 'Move the playhead inside the clip (at least 0.3s away from edges).',
      splitSuccess: 'Split clip into 2 segments.',
      deleteSegment: 'Delete segment',
      keepOnlySelected: 'Keep only this',
      segmentsLabel: 'Timeline segments',
      deletedToast: 'Segment deleted. Tap Undo to restore.',
      keptOnlyToast: 'Kept only the selected segment.',
      needOneClip: 'At least 1 clip must remain in the project.',
    },
    merge: {
      title: 'Merge videos',
      hint: 'Add multiple videos, reorder playback sequence, and set transitions between clips.',
      addVideos: 'Select multiple videos',
      moveEarlier: 'Move earlier',
      moveLater: 'Move later',
      clipCount: 'Clips',
      applyTransitionAll: 'Apply transition to all joins',
      addedVideos: 'Added video clips to timeline.',
    },
    transition: {
      title: 'Transitions',
      hint: 'Choose how the previous clip transitions into the selected clip.',
      firstClipHint: 'The first clip has no incoming transition. Select clip 2 or later.',
      duration: 'Transition duration',
      applyAll: 'Apply to all',
      appliedAll: 'Applied transition to every clip join.',
      preview: 'Preview',
      types: {
        none: 'None',
        fade: 'Crossfade',
        dipBlack: 'Dip black',
        slideLeft: 'Slide left',
        slideRight: 'Slide right',
        zoomIn: 'Zoom in',
      },
    },
    music: {
      title: 'Music & Audio',
      hint: 'Balance original clip audio and layer background music from your phone or built-in loops.',
      originalAudio: 'Original clip audio',
      bgMusic: 'Background music',
      uploadAudio: 'Import audio (MP3/M4A/WAV)',
      removeMusic: 'Remove',
      builtInTracks: 'Built-in music',
      fadeIn: 'Fade in',
      fadeOut: 'Fade out',
      noMusicSelected: 'No background music added',
      trackNames: {
        lofi: 'Sunset Lo-fi',
        acoustic: 'Warm Acoustic',
        cinematic: 'Cinema Pulse',
      },
      addedMusic: 'Background music added to project.',
    },
    ratio: {
      title: 'Aspect ratio',
      hint: 'Frame your edit for vertical mobile, widescreen, or social feeds.',
      options: {
        auto: { label: 'Auto', desc: 'Match first clip' },
        '9:16': { label: '9:16', desc: 'Vertical · Reels / Shorts' },
        '16:9': { label: '16:9', desc: 'Wide · YouTube' },
        '1:1': { label: '1:1', desc: 'Square · Feed' },
        '4:5': { label: '4:5', desc: 'Portrait' },
      },
    },
    export: {
      title: 'Export video',
      subtitle: 'Processed directly on your device at your chosen quality.',
      format: 'Format',
      formatNote: 'MP4 plays across Android phones, galleries, and social apps.',
      codec: 'Video codec',
      codecLabels: {
        h264: 'H.264',
        av1: 'AV1',
      },
      codecDescs: {
        h264: 'Wide compatibility · Faster',
        av1: '~32% smaller size · Newer devices',
      },
      av1UnsupportedHint: 'This browser does not support AV1 encoding yet — exporting will fall back to H.264.',
      av1SlowHint: 'AV1 yields smaller files at equal quality, though encoding may take longer than H.264 on some Android devices.',
      codecFallbackNote: 'This device does not support AV1 encoding, so the video was exported using {codec} instead.',
      resolution: 'Resolution',
      frameRate: 'Frame rate (FPS)',
      quality: 'Video quality',
      qualityLabels: {
        low: 'Low',
        medium: 'Medium',
        high: 'High',
      },
      estimatedSize: 'Estimated size',
      duration: 'Output duration',
      startExport: 'Export MP4',
      cancelExport: 'Cancel export',
      cancelled: 'Export cancelled.',
      saveToGallery: 'Save to gallery',
      downloadVideo: 'Download file',
      exportAnother: 'Change settings',
      phases: {
        preparing: 'Preparing encoder...',
        rendering: 'Rendering frames...',
        encoding: 'Muxing audio & compressing...',
        finalizing: 'Finalizing file...',
        done: 'Export complete!',
        cancelled: 'Cancelled',
        error: 'Export failed',
      },
      elapsed: 'Elapsed',
      eta: 'Remaining',
      calculating: 'Calculating...',
      completeTitle: 'Your video is ready',
      completeDesc: 'Save directly to your phone gallery or download the file now.',
      mp4FallbackNote: 'This browser exported WebM instead of MP4 to maintain smooth quality and stability.',
      largeVideoWarn: 'Large estimated file size. Keep your screen awake while exporting on mobile.',
      highResWarn: '2K/4K at 60fps uses significant RAM. If your phone slows down, try 1080p at 30fps.',
    },
    errors: {
      unsupportedVideo: 'Could not read this video file. The format or codec may not be supported in your browser (MP4 H.264 recommended).',
      videoLoadTimeout: 'Timed out loading video. The file may be too large or corrupted.',
      unsupportedAudio: 'Unsupported audio format. Please try MP3, M4A, WAV, or OGG.',
      audioDecodeFailed: 'Could not decode the selected audio file.',
      largeFileWarning: 'Large video detected — RAM-saving mode enabled for thumbnails.',
      storageQuota: 'Browser storage is nearly full. Editing works, but large clips may not auto-save.',
      exportFailed: 'Could not export on this device. Try lowering resolution to 1080p or 720p.',
      crashTitle: 'Temporary interruption',
      crashDesc: 'Your project state is safely stored on this device. Reload to resume editing.',
      reloadSafe: 'Recover editor',
      missingMedia: 'One of the original video files is no longer available on this device.',
    },
    timeline: {
      zoomIn: 'Zoom in timeline',
      zoomOut: 'Zoom out timeline',
      fitTimeline: 'Fit view',
      audioTrack: 'Music',
      emptyAudio: 'No music',
      tapToAddMusic: 'Tap to add music',
      clipsWord: 'clips',
    },
    theme: {
      dark: 'Dark mode',
      light: 'Light mode',
    },
    language: 'VI',
    loadingMedia: 'Loading video...',
    renameProject: 'Rename project',
    confirmDeleteLast: 'Cannot delete the last remaining clip.',
  },
};
