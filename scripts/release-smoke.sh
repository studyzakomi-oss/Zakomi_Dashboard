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
# التشخيص: ما على الشاشة، والنافذة الأمامية، وسجل التطبيق وحده
adb exec-out screencap -p > device-report/release-failed.png || true
echo "--- النصوص الظاهرة"; adb shell uiautomator dump /sdcard/ui.xml || true
adb shell cat /sdcard/ui.xml | grep -oE '(text|package)="[^"]+"' | sort -u | head -40 || true
echo "--- النافذة"; adb shell dumpsys window | grep -E 'mCurrentFocus|mDreamingLockscreen' || true
echo "--- الأعطال"; adb logcat -b crash -d | tail -40 || true
echo "--- التطبيق"; pid=$(adb shell pidof org.hayati.app || true); echo "pid=$pid"; [ -z "$pid" ] || adb logcat -d --pid="$pid" | grep -vE 'nativeloader' | tail -50 || true
echo "::error::لم تظهر شاشة البداية في نسخة الإصدار"; exit 1
