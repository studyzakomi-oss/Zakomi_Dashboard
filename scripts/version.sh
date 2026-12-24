#!/usr/bin/env bash
# يحوّل رقم الإصدار إلى name وcode. يزيد versionCode تلقائيًا مع كل إصدار: 1.2.3 تصبح 1002003.
set -euo pipefail
name="${1#v}"
if ! [[ "$name" =~ ^(0|[1-9][0-9]{0,2})\.(0|[1-9][0-9]{0,2})\.(0|[1-9][0-9]{0,2})$ ]]; then
  echo "::error::رقم الإصدار يجب أن يكون مثل 0.1.0" >&2; exit 1
fi
code() { local a b c; IFS=. read -r a b c <<< "$1"; echo $((a * 1000000 + b * 1000 + c)); }
new=$(code "$name")
if [ -n "${GH_TOKEN:-}" ]; then
  # لا يقبل Android التحديث إلى رقم أقل أو مساوٍ
  last=$(gh release list --repo "$GITHUB_REPOSITORY" --exclude-drafts --limit 100 --json tagName --jq '.[].tagName' | sed -nE 's/^v([0-9]+\.[0-9]+\.[0-9]+)$/\1/p' | sort -V | tail -1)
  if [ -n "$last" ] && [ "$new" -le "$(code "$last")" ]; then
    echo "::error::الإصدار $name ليس أحدث من آخر إصدار منشور ($last)" >&2; exit 1
  fi
fi
echo "name=$name"
echo "code=$new"
