import { Film, Plus, Trash2, X } from 'lucide-react';
import type { ProjectData } from '../types/editor';
import type { Translations } from '../i18n/translations';
import { computeTimelineLayout, formatDurationShort } from '../lib/format';

interface ProjectsDrawerProps {
  open: boolean;
  t: Translations;
  projects: ProjectData[];
  currentProjectId: string;
  onSelectProject: (p: ProjectData) => void;
  onNewProject: () => void;
  onLoadDemo: () => void;
  onDeleteProject: (id: string) => void;
  onClose: () => void;
}

export function ProjectsDrawer({
  open,
  t,
  projects,
  currentProjectId,
  onSelectProject,
  onNewProject,
  onLoadDemo,
  onDeleteProject,
  onClose,
}: ProjectsDrawerProps) {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-black/55 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label={t.projects}
    >
      <div className="animate-sheet-in w-full sm:max-w-md rounded-t-3xl sm:rounded-2xl bg-white dark:bg-[#15181E] border border-[#E2E5EA] dark:border-[#262B36] shadow-2xl overflow-hidden max-h-[85dvh] flex flex-col">
        <div className="px-5 py-4 flex items-center justify-between border-b border-[#ECEFF3] dark:border-[#222731]">
          <div>
            <h2 className="text-base font-bold text-[#111318] dark:text-[#F3F5F8]">
              {t.projects}
            </h2>
            <p className="text-[11px] text-[#5C6370] dark:text-[#8E96A4]">
              {t.savedOnDevice}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-9 h-9 rounded-lg inline-flex items-center justify-center text-[#5C6370] dark:text-[#8E96A4] hover:bg-[#F0F2F5] dark:hover:bg-[#1E222B] cursor-pointer"
            aria-label={t.close}
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-4 overflow-y-auto timeline-scroll space-y-2 flex-1">
          {projects.map((p) => {
            const { totalDuration } = computeTimelineLayout(p.clips);
            const active = p.id === currentProjectId;
            return (
              <div
                key={p.id}
                onClick={() => {
                  onSelectProject(p);
                  onClose();
                }}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    onSelectProject(p);
                    onClose();
                  }
                }}
                className={`flex items-center gap-3 p-2.5 rounded-xl border transition-colors cursor-pointer ${
                  active
                    ? 'border-[#F97316] bg-[#F97316]/8'
                    : 'border-[#E2E5EA] dark:border-[#232833] bg-[#F7F8FA] dark:bg-[#181C24] hover:border-[#F97316]/45'
                }`}
              >
                <div className="w-14 h-9 rounded-lg overflow-hidden bg-[#1D222B] shrink-0 flex items-center justify-center text-[#8E96A4]">
                  {p.clips[0]?.thumbnails?.[0] ? (
                    <img
                      src={p.clips[0].thumbnails[0]}
                      alt=""
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <Film className="w-4 h-4" />
                  )}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="text-xs font-semibold text-[#111318] dark:text-[#F3F5F8] truncate">
                    {p.name}
                  </div>
                  <div className="text-[11px] font-mono tabular-nums text-[#5C6370] dark:text-[#8E96A4]">
                    {p.clips.length} {t.timeline.clipsWord} · {formatDurationShort(totalDuration)}
                  </div>
                </div>
                {projects.length > 1 && (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onDeleteProject(p.id);
                    }}
                    className="w-8 h-8 rounded-lg inline-flex items-center justify-center text-[#5C6370] dark:text-[#8E96A4] hover:text-rose-500 cursor-pointer shrink-0"
                    title={t.deleteProject}
                    aria-label={t.deleteProject}
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
              </div>
            );
          })}
        </div>

        <div className="px-4 pt-3 pb-safe border-t border-[#ECEFF3] dark:border-[#222731] grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => {
              onNewProject();
              onClose();
            }}
            className="min-h-[44px] px-3 rounded-xl bg-[#F97316] hover:bg-[#EA580C] text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            {t.newProject}
          </button>
          <button
            type="button"
            onClick={() => {
              onLoadDemo();
              onClose();
            }}
            className="min-h-[44px] px-3 rounded-xl bg-[#F0F2F5] dark:bg-[#1E222B] hover:bg-[#E4E7ED] dark:hover:bg-[#262C38] text-[#111318] dark:text-[#F3F5F8] text-xs font-semibold cursor-pointer"
          >
            {t.loadDemo}
          </button>
        </div>
      </div>
    </div>
  );
}
