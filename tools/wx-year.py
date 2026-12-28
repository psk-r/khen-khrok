"""สร้าง public/khen-khrok/wx-year.txt อากาศรายชั่วโมงย้อนหลัง 1 ปีของทุกด่าน จาก NASA POWER
ใช้: python3 tools/wx-year.py 2025-10-01   (วันเริ่ม เวลาไทย เก็บ 365 วัน เมฆของ NASA ตามหลังราว 3 เดือน)
บรรทัดแรกคือวันเริ่ม บรรทัดต่อไป "lat,lon" เว้นวรรค แล้วชั่วโมงละ 1 ตัวอักษร = เมฆ (0-3) * 5 + สภาพ (0 แห้ง 1 หมอก 2-4 ฝนเบาถึงหนัก)"""
import datetime as D, json, pathlib, re, sys, urllib.request
from concurrent.futures import ThreadPoolExecutor

G = pathlib.Path(__file__).resolve().parent.parent / 'public/khen-khrok'
A = D.datetime.fromisoformat(sys.argv[1]) - D.timedelta(hours=7)
HOURS = [(A + D.timedelta(hours=i)).strftime('%Y%m%d%H') for i in range(365 * 24)]
POS = re.findall(r'pos:\[([\d.]+),\s*([\d.]+)\]', (G / 'game.js').read_text())

def row(p):
    u = ('https://power.larc.nasa.gov/api/temporal/hourly/point?parameters=PRECTOTCORR,CLOUD_AMT,RH2M&community=RE'
         f'&latitude={p[0]}&longitude={p[1]}&start={HOURS[0][:8]}&end={HOURS[-1][:8]}&format=JSON&time-standard=UTC')
    v = json.load(urllib.request.urlopen(u, timeout=100))['properties']['parameter']
    out = ''
    for t in HOURS:
        r, c, h = v['PRECTOTCORR'][t], v['CLOUD_AMT'][t], v['RH2M'][t]
        if -999 in (r, c, h): sys.exit(f'ข้อมูลขาดที่ {t} ลองวันเริ่มที่เก่ากว่านี้')
        out += chr(65 + round(c / 100 * 3) * 5 + (4 if r >= 4 else 3 if r >= 1 else 2 if r >= .2 else 1 if h >= 98.5 else 0))
    return f'{float(p[0]):.2f},{float(p[1]):.2f} {out}'

with ThreadPoolExecutor(5) as ex: rows = list(ex.map(row, POS))
(G / 'wx-year.txt').write_text('\n'.join([sys.argv[1], *dict.fromkeys(rows)]) + '\n')
print(len(rows), 'ด่าน')
