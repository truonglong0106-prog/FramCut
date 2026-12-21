import { Check, Copy, Download, Smartphone, X } from 'lucide-react';
import { useState } from 'react';
import type { Locale } from '../types/editor';

interface InstallSheetProps {
  open: boolean;
  locale: Locale;
  isInstallable: boolean;
  isInstalled: boolean;
  isIOS: boolean;
  onInstall: () => Promise<boolean>;
  onClose: () => void;
}

export function InstallSheet({
  open,
  locale,
  isInstallable,
  isInstalled,
  isIOS,
  onInstall,
  onClose,
}: InstallSheetProps) {
  const [copiedCmd, setCopiedCmd] = useState(false);

  if (!open) return null;
  const isVi = locale === 'vi';

  const currentOrigin =
    typeof window !== 'undefined' ? window.location.origin : 'https://your-app-url';

  const capacitorCmd = [
    'npm install @capacitor/core@^7 @capacitor/cli@^7 @capacitor/android@^7',
    'npm run build',
    'npx cap add android',
    'npx cap sync android',
    'npx cap open android',
  ].join('\n');

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(capacitorCmd);
      setCopiedCmd(true);
      window.setTimeout(() => setCopiedCmd(false), 2000);
    } catch {
      // ignore clipboard errors
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label={isVi ? 'Cài đặt trên Android' : 'Install on Android'}
    >
      <div className="animate-sheet-in w-full sm:max-w-lg rounded-t-3xl sm:rounded-2xl bg-white dark:bg-[#15181E] border border-[#E2E5EA] dark:border-[#262B36] shadow-2xl overflow-hidden max-h-[90dvh] flex flex-col">
        <div className="sm:hidden pt-2.5 flex justify-center">
          <div className="w-10 h-1 rounded-full bg-[#D0D5DF] dark:bg-[#323947]" />
        </div>

        <div className="px-5 pt-4 pb-3 flex items-start justify-between gap-3 border-b border-[#ECEFF3] dark:border-[#222731]">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-[#F97316]/12 text-[#F97316] flex items-center justify-center shrink-0">
              <Smartphone className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-base font-bold text-[#111318] dark:text-[#F3F5F8]">
                {isVi ? 'Cài đặt trên điện thoại Android' : 'Install on Android'}
              </h2>
              <p className="text-xs text-[#5C6370] dark:text-[#8E96A4]">
                {isVi
                  ? 'Cài app trực tiếp & tạo tệp .APK miễn phí'
                  : 'Direct install & free .APK build workflow'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-9 h-9 -mr-1 rounded-lg inline-flex items-center justify-center text-[#5C6370] dark:text-[#8E96A4] hover:bg-[#F0F2F5] dark:hover:bg-[#1E222B] cursor-pointer"
            aria-label={isVi ? 'Đóng' : 'Close'}
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="px-5 py-4 overflow-y-auto timeline-scroll space-y-5 flex-1 text-xs leading-relaxed">
          {/* Option 1: Direct PWA / WebAPK Install */}
          <div className="space-y-2.5">
            <h3 className="text-sm font-semibold text-[#111318] dark:text-[#F3F5F8]">
              {isVi
                ? '1. Cài trực tiếp lên Android (không cần tải APK)'
                : '1. Install directly on Android (no APK file needed)'}
            </h3>
            <p className="text-[#5C6370] dark:text-[#8E96A4]">
              {isVi
                ? 'FrameCut đạt chuẩn PWA. Khi mở trên Chrome Android, máy tự tạo gói ứng dụng WebAPK toàn màn hình và hỗ trợ ngoại tuyến.'
                : 'FrameCut is a standalone offline-capable PWA. Chrome on Android installs it as a full-screen WebAPK with its own icon.'}
            </p>

            {isInstalled ? (
              <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-700 dark:text-emerald-300 font-medium">
                {isVi
                  ? 'Ứng dụng đã được cài đặt trên thiết bị này.'
                  : 'FrameCut is already installed on this device.'}
              </div>
            ) : isInstallable ? (
              <button
                type="button"
                onClick={async () => {
                  await onInstall();
                }}
                className="w-full min-h-[46px] px-4 rounded-xl bg-[#F97316] hover:bg-[#EA580C] text-white text-sm font-semibold inline-flex items-center justify-center gap-2 cursor-pointer"
              >
                <Download className="w-4 h-4" />
                {isVi ? 'Cài đặt FrameCut ngay' : 'Install FrameCut now'}
              </button>
            ) : isIOS ? (
              <div className="p-3 rounded-xl bg-[#F4F5F8] dark:bg-[#191D25] text-[#323845] dark:text-[#D0D5DF]">
                {isVi
                  ? 'Trên Safari iOS: nhấn Chia sẻ → "Thêm vào Màn hình chính".'
                  : 'On iOS Safari: tap Share → "Add to Home Screen".'}
              </div>
            ) : (
              <div className="p-3 rounded-xl bg-[#F4F5F8] dark:bg-[#191D25] text-[#323845] dark:text-[#D0D5DF]">
                {isVi
                  ? 'Mở liên kết bằng Chrome trên Android → nhấn ⋮ → "Cài đặt ứng dụng" / "Thêm vào màn hình chính".'
                  : 'Open in Chrome on Android → tap ⋮ → "Install app" or "Add to Home screen".'}
              </div>
            )}
          </div>

          <div className="h-px bg-[#ECEFF3] dark:bg-[#222731]" />

          {/* Option 2: Automated GitHub Actions APK Build (reliable, works without PWABuilder or Android Studio!) */}
          <div className="space-y-2.5">
            <h3 className="text-sm font-semibold text-[#111318] dark:text-[#F3F5F8]">
              {isVi
                ? '2. Tạo tệp .APK thật tự động bằng GitHub Actions (khuyên dùng)'
                : '2. Build a real .APK automatically via GitHub Actions'}
            </h3>
            <p className="text-[#5C6370] dark:text-[#8E96A4]">
              {isVi
                ? 'Dự án đã được thêm sẵn tệp cấu hình tự động biên dịch APK trên máy chủ GitHub (.github/workflows/build-android-apk.yml). Bạn không cần cài Android Studio hay dùng máy tính mạnh:'
                : 'This project already includes capacitor.config.json and .github/workflows/build-android-apk.yml to compile a real APK on GitHub cloud runners without Android Studio:'}
            </p>
            <ol className="list-decimal list-inside space-y-1 text-[#323845] dark:text-[#D0D5DF]">
              <li>
                {isVi
                  ? 'Nhấn nút GitHub trên thanh công cụ AI Studio để đẩy mã nguồn lên kho GitHub của bạn.'
                  : 'Use the GitHub button in AI Studio toolbar to push this project to your repository.'}
              </li>
              <li>
                {isVi
                  ? 'Mở kho GitHub → chọn tab Actions → đợi workflow "Build Android APK" chạy xong (~3 phút).'
                  : 'Open your repo on GitHub → Actions tab → wait for "Build Android APK" (~3 minutes).'}
              </li>
              <li>
                {isVi
                  ? 'Kéo xuống mục Artifacts → tải tệp FrameCut-APK → giải nén lấy FrameCut.apk và cài lên điện thoại Android.'
                  : 'Download FrameCut-APK under Artifacts → unzip FrameCut.apk and install on Android.'}
              </li>
            </ol>
          </div>

          <div className="h-px bg-[#ECEFF3] dark:bg-[#222731]" />

          {/* Option 3: Why PWABuilder failed & how to retry + local Capacitor */}
          <div className="space-y-2.5">
            <h3 className="text-sm font-semibold text-[#111318] dark:text-[#F3F5F8]">
              {isVi
                ? '3. Khắc phục lỗi PWABuilder / Build cục bộ'
                : '3. Why PWABuilder fails & local Capacitor build'}
            </h3>
            <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-800 dark:text-amber-300 text-[11px] leading-snug">
              {isVi
                ? `PWABuilder không đọc được đường dẫn xem trước (ais-dev / ais-pre) vì các URL này có lớp xác thực. Hãy nhấn Publish để lấy URL công khai, kiểm tra mở được ${currentOrigin}/manifest.webmanifest trong tab ẩn danh rồi mới dán vào pwabuilder.com.`
                : `PWABuilder cannot crawl AI Studio preview URLs (ais-dev / ais-pre) because of preview authentication. Publish to a public URL first, confirm ${currentOrigin}/manifest.webmanifest opens in an incognito tab, then submit to pwabuilder.com.`}
            </div>

            <div className="space-y-1.5 pt-1">
              <div className="flex items-center justify-between">
                <p className="font-semibold text-[#323845] dark:text-[#D0D5DF]">
                  {isVi ? 'Build APK trên máy tính (Capacitor)' : 'Build locally (Capacitor + Android Studio)'}
                </p>
                <button
                  type="button"
                  onClick={handleCopy}
                  className="inline-flex items-center gap-1 text-[11px] font-medium text-[#F97316] hover:text-[#EA580C] cursor-pointer"
                >
                  {copiedCmd ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                  {copiedCmd ? (isVi ? 'Đã chép' : 'Copied') : isVi ? 'Sao chép' : 'Copy'}
                </button>
              </div>
              <pre className="p-3 rounded-xl bg-[#0D0F12] text-[#E5E7EB] font-mono text-[11px] overflow-x-auto leading-relaxed">
                {capacitorCmd}
              </pre>
            </div>
          </div>
        </div>

        <div className="px-5 pt-3 pb-safe border-t border-[#ECEFF3] dark:border-[#222731]">
          <button
            type="button"
            onClick={onClose}
            className="w-full min-h-[44px] rounded-xl bg-[#F0F2F5] dark:bg-[#1E222B] hover:bg-[#E4E7ED] dark:hover:bg-[#262C38] text-[#111318] dark:text-[#F3F5F8] text-xs font-semibold cursor-pointer"
          >
            {isVi ? 'Đóng' : 'Close'}
          </button>
        </div>
      </div>
    </div>
  );
}
