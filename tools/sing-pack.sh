#!/bin/sh
# รวมไฟล์ช่วงทดลองขับเป็นโฟลเดอร์เดียวที่เปิดจาก index.html ได้   sh tools/sing-pack.sh <ปลายทาง>
set -e; o=$1; cd "$(dirname "$0")/../public"; rm -rf "$o/sing"; mkdir -p "$o/sing/khen-khrok/fonts" "$o/sing/suthep" "$o/sing/car" "$o/sing/thai" "$o/sing/view" "$o/sing/wx"; o=$o/sing
for f in sedan post world marks maps views thai air ride sound live drive; do cp sing-doi/$f.js "$o/"; done; cp sing-doi/drive.css "$o/"; cp sing-doi/suthep/* "$o/suthep/"; cp sing-doi/car/* "$o/car/"; cp sing-doi/thai/* "$o/thai/"; cp sing-doi/view/* "$o/view/"; cp sing-doi/wx/* "$o/wx/"
cp khen-khrok/three.min.js khen-khrok/sky.js "$o/khen-khrok/"; cp khen-khrok/fonts/* "$o/khen-khrok/fonts/"; cp khen-khrok/wx-year.txt "$o/khen-khrok/"; cp sing-doi/air-year.txt "$o/"
sed 's#\.\./khen-khrok/#khen-khrok/#g' sing-doi/drive.html > "$o/index.html"; find "$o" -type f | wc -l; du -sh "$o"
