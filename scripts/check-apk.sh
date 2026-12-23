#!/usr/bin/env bash
# يفشل إن طلب التطبيق صلاحية لا نتوقعها، وأهمها INTERNET.
set -euo pipefail
apk=$1
aapt2=$(ls -d "$ANDROID_HOME"/build-tools/*/aapt2 | sort -V | tail -1)
perms=$("$aapt2" dump permissions "$apk" | sed -n "s/^uses-permission: name='\([^']*\)'.*/\1/p" | sort)
echo "$perms"
extra=$(echo "$perms" | grep -vE '^(android\.permission\.(POST_NOTIFICATIONS|SCHEDULE_EXACT_ALARM|RECEIVE_BOOT_COMPLETED)|org\.hayati\.app(\.debug)?\.DYNAMIC_RECEIVER_NOT_EXPORTED_PERMISSION)$' || true)
if [ -n "$extra" ]; then echo "::error::صلاحيات غير متوقعة: $extra"; exit 1; fi
