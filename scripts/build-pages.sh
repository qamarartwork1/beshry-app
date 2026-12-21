#!/usr/bin/env bash
# يبني مجلد pages-build/ اللي بيترفع على Cloudflare Pages (beshry-app.pages.dev).
# المصدر هو ملفات التطبيق في جذر المستودع. شغّله بعد أي تعديل في التطبيق أو أي صورة جديدة،
# وبعدها ارفع محتوى pages-build/ كمشروع Pages (Direct Upload).
set -euo pipefail
cd "$(dirname "$0")/.."
OUT=pages-build
rm -rf "$OUT"; mkdir -p "$OUT/fonts" "$OUT/images/products"

copy() { [ -e "$1" ] && cp -a "$1" "$OUT/" || true; }

# النسخة الحقيقية للتطبيق في app.html — مش index.html (اللي بقى صفحة تحويل
# على لينك جيت هاب القديم). كده التحويل مستحيل يتنشر على الموقع الحقيقي بالغلط.
copy app.html
if [ -e "$OUT/app.html" ]; then mv "$OUT/app.html" "$OUT/index.html"; fi
copy beshry.css
copy beshry-config.js
copy live-config.js
copy db-v41.js
copy beshry-v40.js
copy beshry-sw.js
copy manifest.webmanifest
copy logo-eagle.webp
copy logo-full.webp
copy og-image.png
copy favicon-16.png; copy favicon-24.png; copy favicon-32.png
copy icon-180.png; copy icon-192.png; copy icon-512.png; copy icon-512-maskable.png
cp -a fonts/. "$OUT/fonts/" 2>/dev/null || true
cp -a images/products/. "$OUT/images/products/" 2>/dev/null || true

# كل الروابط المطلقة القديمة (qamarartwork1.github.io/beshry-app/...) تبقى من جذر الموقع الجديد
python3 - "$OUT" <<'PY'
import sys, pathlib
out = pathlib.Path(sys.argv[1])
old = 'https://qamarartwork1.github.io/beshry-app/'
for f in ['index.html', 'beshry.css', 'beshry-v40.js', 'db-v41.js']:
    p = out / f
    if not p.exists():
        continue
    s = p.read_text(encoding='utf-8')
    s = s.replace(old, '/')
    s = s.replace("font-src 'self' https://qamarartwork1.github.io;", "font-src 'self';")
    s = s.replace("img-src 'self' data: blob: https://qamarartwork1.github.io;", "img-src 'self' data: blob:;")
    s = s.replace("manifest-src 'self' https://qamarartwork1.github.io;", "manifest-src 'self';")
    p.write_text(s, encoding='utf-8')
PY

echo "pages-build/ جاهز: $(find "$OUT" -type f | wc -l) ملف"
echo "الخطوة اللي بعده: ارفع محتوى pages-build/ كـ Direct Upload على مشروع Pages اسمه beshry-app."
