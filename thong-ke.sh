#!/bin/bash
# Xuất ảnh thống kê người đã có lượt quay hôm nay ra thong-ke/thong-ke-YYYY-MM-DD-HHMM.png và in đường dẫn ảnh
set -euo pipefail
DIR="$(cd "$(dirname "$0")" && pwd)"
OUT="$DIR/thong-ke/thong-ke-$(date +%Y-%m-%d-%H%M).png"
PROFILE="$(mktemp -d)"
"/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" --headless=new --disable-gpu --no-first-run \
  --user-data-dir="$PROFILE" --virtual-time-budget=15000 --dump-dom "file://$DIR/index.html?thongke" 2>/dev/null \
  | python3 -I -c '
import sys, re, base64
m = re.search(r"data-png=\"([^\"]*)\"", sys.stdin.read())
if not m: sys.exit("Không lấy được ảnh từ trang")
v = m.group(1)
if v.startswith("ERR:"): sys.exit("Trang báo lỗi: " + v[4:])
open(sys.argv[1], "wb").write(base64.b64decode(v.split(",", 1)[1]))
' "$OUT"
rm -rf "${PROFILE:?}"
echo "$OUT"
