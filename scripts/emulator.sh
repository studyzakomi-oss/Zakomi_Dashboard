#!/usr/bin/env bash
# يشغّل محاكيًا على GitHub Actions وينتظر اكتمال الإقلاع.
set -euo pipefail
image=$1
echo 'KERNEL=="kvm", GROUP="kvm", MODE="0666", OPTIONS+="static_node=kvm"' | sudo tee /etc/udev/rules.d/99-kvm.rules >/dev/null
sudo udevadm control --reload-rules && sudo udevadm trigger --name-match=kvm
export ANDROID_USER_HOME="$HOME/.android" ANDROID_AVD_HOME="$HOME/.android/avd"
mkdir -p "$ANDROID_AVD_HOME"
bin="$ANDROID_HOME/cmdline-tools/latest/bin"
yes | "$bin/sdkmanager" --licenses >/dev/null 2>&1 || true
"$bin/sdkmanager" emulator platform-tools "$image" >/dev/null
echo no | "$bin/avdmanager" create avd -n test -k "$image" -d pixel_5 --force
nohup "$ANDROID_HOME/emulator/emulator" -avd test -no-window -no-audio -no-boot-anim -no-snapshot -gpu swiftshader_indirect >/tmp/emulator.log 2>&1 &
export PATH="$ANDROID_HOME/platform-tools:$PATH"
trap '[ $? = 0 ] || tail -40 /tmp/emulator.log' EXIT
timeout 180 adb wait-for-device
timeout 300 bash -c 'until [ "$(adb shell getprop sys.boot_completed 2>/dev/null | tr -d "\r")" = 1 ]; do sleep 2; done'
adb shell input keyevent 82
# نافذة «System UI لا يستجيب» على جهاز CI بطيء تغطي التطبيق وتُفشل الفحص. فحوصنا تشترط نص التطبيق نفسه، فلا يُخفى عطل فيه.
adb shell settings put global hide_error_dialogs 1
