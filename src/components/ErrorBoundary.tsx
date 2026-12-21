import React from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';
import type { Translations } from '../i18n/translations';

interface Props {
  t: Translations;
  children: React.ReactNode;
}

interface State {
  hasError: boolean;
}

export class ErrorBoundary extends React.Component<Props, State> {
  constructor(props: Props) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(): State {
    return { hasError: true };
  }

  componentDidCatch(error: Error): void {
    // Log silently for diagnostics without disturbing saved IndexedDB state
    console.error('FrameCut ErrorBoundary caught:', error);
  }

  render() {
    if (this.state.hasError) {
      const { t } = this.props;
      return (
        <div className="min-h-dvh w-full flex items-center justify-center bg-[#F7F8FA] dark:bg-[#0D0F12] text-[#111318] dark:text-[#F3F5F8] p-6">
          <div className="max-w-sm w-full rounded-2xl bg-white dark:bg-[#15181E] border border-[#E2E5EA] dark:border-[#262B36] p-6 text-center space-y-4">
            <div className="w-12 h-12 mx-auto rounded-full bg-amber-500/15 text-amber-500 flex items-center justify-center">
              <AlertTriangle className="w-6 h-6" />
            </div>
            <h1 className="text-lg font-semibold">{t.errors.crashTitle}</h1>
            <p className="text-sm text-[#5C6370] dark:text-[#8E96A4] leading-relaxed">
              {t.errors.crashDesc}
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="inline-flex items-center justify-center gap-2 w-full min-h-[44px] rounded-xl bg-[#F97316] hover:bg-[#EA580C] text-white font-medium text-sm transition-colors cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              {t.errors.reloadSafe}
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
