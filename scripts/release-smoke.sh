#!/usr/bin/env bash
# نسخة الإصدار تمر بـ R8، وWebView فيها غير قابل للفحص، فنقرأ الشاشة نفسها.
set -euo pipefail
export PATH="$ANDROID_HOME/platform-tools:$PATH"
adb install -r "$1"
adb logcat -c
adb shell am start -W -n org.hayati.app/.MainActivity
for _ in $(seq 20); do
  adb shell uiautomator dump /sdcard/ui.xml >/dev/null 2>&1 || true
  # نص شاشة البداية لا يظهر إلا بعد أن تُقرأ قاعدة البيانات عبر الإضافة الأصلية
  if adb shell cat /sdcard/ui.xml 2>/dev/null | grep -q 'أين تقيم'; then echo "✓ نسخة الإصدار تفتح وتقرأ التخزين"; adb exec-out screencap -p > device-report/release.png; exit 0; fi
  sleep 3
done
adb logcat -d | grep -iE 'AndroidRuntime|Capacitor|chromium' | tail -40
echo "::error::لم تظهر شاشة البداية في نسخة الإصدار"; exit 1
