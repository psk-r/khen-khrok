"""สร้าง public/khen-khrok/wx-year.txt อากาศรายชั่วโมงย้อนหลัง 1 ปีของทุกด่าน จาก NASA POWER
ใช้: python3 tools/wx-year.py 2025-10-01   (วันเริ่ม เวลาไทย เก็บ 365 วัน เมฆของ NASA ตามหลังราว 3 เดือน)
บรรทัดแรกคือวันเริ่ม บรรทัดต่อไป "lat,lon" เว้นวรรค แล้วชั่วโมงละ 1 ตัวอักษร = เมฆ (0-3) * 5 + สภาพ (0 แห้ง 1 หมอก 2-4 ฝนเบาถึงหนัก)
บรรทัด "Tlat,lon" คืออุณหภูมิ ชั่วโมงละ 1 ตัวอักษร = องศา + 75 (K = 0) ปรับจากความสูงเฉลี่ยของ NASA เป็นความสูงที่ MET Norway ใช้ ด้วย 6.5 องศาต่อ 1,000 ม."""
import datetime as D, json, pathlib, re, sys, urllib.request
from concurrent.futures import ThreadPoolExecutor

G = pathlib.Path(__file__).resolve().parent.parent / 'public/khen-khrok'
A = D.datetime.fromisoformat(sys.argv[1]) - D.timedelta(hours=7)
HOURS = [(A + D.timedelta(hours=i)).strftime('%Y%m%d%H') for i in range(365 * 24)]
POS = re.findall(r'pos:\[([\d.]+),\s*([\d.]+)\]', (G / 'game.js').read_text())

def get(u):
    return json.load(urllib.request.urlopen(urllib.request.Request(u, headers={'User-Agent': 'wx-year/1.0'}), timeout=100))

def row(p):
    p = [f'{float(x):.2f}' for x in p]
    u = ('https://power.larc.nasa.gov/api/temporal/hourly/point?parameters=PRECTOTCORR,CLOUD_AMT,RH2M,T2M&community=RE'
         f'&latitude={p[0]}&longitude={p[1]}&start={HOURS[0][:8]}&end={HOURS[-1][:8]}&format=JSON&time-standard=UTC')
    j = get(u); v = j['properties']['parameter']
    met = get(f'https://api.met.no/weatherapi/locationforecast/2.0/compact?lat={p[0]}&lon={p[1]}')['geometry']['coordinates'][2]
    lapse = (met - j['geometry']['coordinates'][2]) * .0065; out = tmp = ''
    for t in HOURS:
        r, c, h, d = (v[k][t] for k in ('PRECTOTCORR', 'CLOUD_AMT', 'RH2M', 'T2M'))
        if -999 in (r, c, h, d): sys.exit(f'ข้อมูลขาดที่ {t} ลองวันเริ่มที่เก่ากว่านี้')
        out += chr(65 + round(c / 100 * 3) * 5 + (4 if r >= 4 else 3 if r >= 1 else 2 if r >= .2 else 1 if h >= 98.5 else 0))
        tmp += chr(75 + max(-10, min(45, round(d - lapse))))
    return f'{p[0]},{p[1]} {out}\nT{p[0]},{p[1]} {tmp}'

with ThreadPoolExecutor(5) as ex: rows = list(ex.map(row, POS))
(G / 'wx-year.txt').write_text('\n'.join([sys.argv[1], *dict.fromkeys(rows)]) + '\n')
print(len(rows), 'ด่าน')
