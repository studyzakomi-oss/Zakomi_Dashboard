#!/usr/bin/env bash
# يثبّت التطبيق على محاكٍ ويشغّل اختبارات الجهاز ثم الواجهة. التقارير في device-report/
set -euo pipefail
app=$1 test=$2
export PATH="$ANDROID_HOME/platform-tools:$PATH"
pkg=org.hayati.app.debug
mkdir -p device-report
trap 'adb logcat -d > device-report/logcat.txt || true' EXIT
adb install -r "$app"
adb install -r -t "$test"
adb shell pm grant $pkg android.permission.POST_NOTIFICATIONS || true
adb shell am instrument -w $pkg.test/androidx.test.runner.AndroidJUnitRunner | tee device-report/instrumentation.txt
grep -q '^OK (' device-report/instrumentation.txt
adb shell pm clear $pkg
if [ -f scripts/device-ui.mjs ]; then node scripts/device-ui.mjs; fi
