import { Download, FolderOpen, Moon, Smartphone, Sun } from 'lucide-react';
import type { Locale, ThemeMode } from '../types/editor';
import type { Translations } from '../i18n/translations';

interface TopBarProps {
  t: Translations;
  theme: ThemeMode;
  locale: Locale;
  hasClips: boolean;
  onToggleTheme: () => void;
  onToggleLocale: () => void;
  onOpenProjects: () => void;
  onOpenInstall: () => void;
  onOpenExport: () => void;
}

export function TopBar({
  t,
  theme,
  locale,
  hasClips,
  onToggleTheme,
  onToggleLocale,
  onOpenProjects,
  onOpenInstall,
  onOpenExport,
}: TopBarProps) {
  return (
    <header className="pt-safe shrink-0 z-30 bg-white/95 dark:bg-[#12151B]/95 backdrop-blur-md border-b border-[#E2E5EA] dark:border-[#232833]">
      <div className="h-12 px-3 sm:px-5 flex items-center justify-between gap-4">
        {/* Zone 1: Clean single-line brand wordmark */}
        <div className="flex items-center gap-2 min-w-0">
          <span className="text-base sm:text-[17px] font-bold tracking-tight text-[#111318] dark:text-[#F3F5F8] whitespace-nowrap shrink-0">
            {t.appName}
          </span>
        </div>

        {/* Zone 2: Minimal functional utility controls */}
        <div className="flex items-center gap-1 sm:gap-2">
          <button
            type="button"
            onClick={onOpenProjects}
            className="min-h-[40px] min-w-[40px] sm:px-2.5 inline-flex items-center justify-center gap-1.5 rounded-lg text-[#4B5260] dark:text-[#A3AAB8] hover:bg-[#F0F2F5] dark:hover:bg-[#1E222B] hover:text-[#111318] dark:hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            title={t.projects}
            aria-label={t.projects}
          >
            <FolderOpen className="w-[18px] h-[18px]" />
            <span className="hidden sm:inline text-xs font-medium">{t.projects}</span>
          </button>

          <button
            type="button"
            onClick={onOpenInstall}
            className="min-h-[40px] min-w-[40px] sm:px-2.5 inline-flex items-center justify-center gap-1.5 rounded-lg text-[#4B5260] dark:text-[#A3AAB8] hover:bg-[#F0F2F5] dark:hover:bg-[#1E222B] hover:text-[#111318] dark:hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            title={locale === 'vi' ? 'Cài đặt Android / APK' : 'Install Android / APK'}
            aria-label={locale === 'vi' ? 'Cài đặt Android / APK' : 'Install Android / APK'}
          >
            <Smartphone className="w-[18px] h-[18px]" />
            <span className="hidden md:inline text-xs font-medium">
              {locale === 'vi' ? 'Cài app' : 'Install'}
            </span>
          </button>

          <button
            type="button"
            onClick={onToggleLocale}
            className="min-h-[40px] min-w-[40px] px-2 inline-flex items-center justify-center rounded-lg text-xs font-semibold font-mono text-[#4B5260] dark:text-[#A3AAB8] hover:bg-[#F0F2F5] dark:hover:bg-[#1E222B] hover:text-[#111318] dark:hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            title={locale === 'vi' ? 'Switch to English' : 'Chuyển sang Tiếng Việt'}
            aria-label={locale === 'vi' ? 'Switch to English' : 'Chuyển sang Tiếng Việt'}
          >
            {locale === 'vi' ? 'VI' : 'EN'}
          </button>

          <button
            type="button"
            onClick={onToggleTheme}
            className="min-h-[40px] min-w-[40px] inline-flex items-center justify-center rounded-lg text-[#4B5260] dark:text-[#A3AAB8] hover:bg-[#F0F2F5] dark:hover:bg-[#1E222B] hover:text-[#111318] dark:hover:text-white transition-colors shrink-0 cursor-pointer"
            title={theme === 'dark' ? t.theme.light : t.theme.dark}
            aria-label={theme === 'dark' ? t.theme.light : t.theme.dark}
          >
            {theme === 'dark' ? (
              <Sun className="w-[18px] h-[18px]" />
            ) : (
              <Moon className="w-[18px] h-[18px]" />
            )}
          </button>
        </div>

        {/* Zone 3: Primary Export action */}
        <button
          type="button"
          onClick={onOpenExport}
          disabled={!hasClips}
          className="h-9 px-3.5 sm:px-4 inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#F97316] hover:bg-[#EA580C] disabled:opacity-40 disabled:pointer-events-none text-white text-xs sm:text-[13px] font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer active:scale-[0.98]"
        >
          <Download className="w-3.5 h-3.5" />
          <span>{t.exportBtn}</span>
        </button>
      </div>
    </header>
  );
}
