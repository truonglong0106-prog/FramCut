#!/usr/bin/env bash
set -euo pipefail

echo "1/4 Installing web dependencies..."
npm install --legacy-peer-deps --no-audit --no-fund

echo "2/4 Building FrameCut web bundle..."
npm run build

echo "3/4 Setting up Capacitor Android project..."
npm install --no-save --legacy-peer-deps @capacitor/core@^7 @capacitor/cli@^7 @capacitor/android@^7
if [ ! -d "android" ]; then
  npx cap add android
fi
npx cap sync android

echo "4/4 Compiling FrameCut.apk with Gradle..."
cd android
chmod +x gradlew
./gradlew assembleDebug --no-daemon
cd ..

cp android/app/build/outputs/apk/debug/app-debug.apk FrameCut.apk
echo "Done! Installable APK saved to: $(pwd)/FrameCut.apk"
