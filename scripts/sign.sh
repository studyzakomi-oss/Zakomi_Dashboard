#!/usr/bin/env bash
# يوقّع APK بالمفتاح المحفوظ في الأسرار. لا يُكتب المفتاح إلا في ملف مؤقت يُحذف عند الخروج.
set -euo pipefail
in=$1 out=$2
tools=$(ls -d "$ANDROID_HOME"/build-tools/* | sort -V | tail -1)
tmp=$(mktemp -d); trap 'rm -rf "$tmp"' EXIT
mkdir -p "$(dirname "$out")"
printf '%s' "$KEYSTORE_BASE64" | tr -d '[:space:]' | base64 -d > "$tmp/key.p12" || { echo "::error::KEYSTORE_BASE64 ليس نص base64 كاملًا"; exit 1; }
"$tools/zipalign" -P 16 -f 4 "$in" "$tmp/aligned.apk"
"$tools/apksigner" sign --ks "$tmp/key.p12" --ks-type PKCS12 --ks-pass env:KEYSTORE_PASSWORD --out "$out" "$tmp/aligned.apk" \
  || { echo "::error::فشل التوقيع. تأكد أن KEYSTORE_PASSWORD هي كلمة السر نفسها التي كتبتها عند إنشاء الملف"; exit 1; }
rm -f "$out.idsig"
"$tools/apksigner" verify --print-certs "$out"
