"""สร้าง public/sing-doi/wx/<แผนที่>.txt อากาศและฝุ่นรายชั่วโมงย้อนหลัง 1 ปีที่เส้นชัยของทุกแผนที่ ใช้เมื่อดึงพยากรณ์สดไม่ได้
ใช้: python3 tools/sing-map-year.py [แผนที่ ...]   อ่านพิกัดจาก sing-doi/maps.js  วันเริ่มจาก khen-khrok/wx-year.txt
รูปแบบรวมของสองไฟล์: "lat,lon" และ T จาก wx-year.py  P H W D E จาก sing-air-year.py"""
import datetime as D, json, pathlib, re, sys, time, urllib.request
from concurrent.futures import ThreadPoolExecutor
P = pathlib.Path(__file__).resolve().parent.parent / 'public'; O = P / 'sing-doi/wx'; O.mkdir(exist_ok=True)
day = (P / 'khen-khrok/wx-year.txt').open().readline().strip(); A = D.datetime.fromisoformat(day) - D.timedelta(hours=7)
H = [A + D.timedelta(hours=i) for i in range(365 * 24)]; a, b = H[0], H[-1]; c = lambda v: chr(max(33, min(126, round(33 + v))))
M = json.loads(re.search(r'window\.SingMaps=(.*?);?\s*$', (P / 'sing-doi/maps.js').read_text(), re.S)[1])
def get(u):
    for n in range(4):
        try: return json.load(urllib.request.urlopen(urllib.request.Request(u, headers={'User-Agent': 'khen-khrok-game/1.0'}), timeout=60))
        except Exception as e:
            if n == 3: raise
            time.sleep(4 * (n + 1))
def one(m):
    la, lo = (f'{v:.2f}' for v in m.get('wx') or m['ll']); k = f'{la},{lo} '
    q = get(f'https://air-quality-api.open-meteo.com/v1/air-quality?latitude={la}&longitude={lo}&hourly=pm2_5&start_date={a:%Y-%m-%d}&end_date={b:%Y-%m-%d}&timeformat=unixtime')['hourly']; pm = dict(zip(q['time'], q['pm2_5'])); t = [int(h.replace(tzinfo=D.timezone.utc).timestamp()) for h in H]
    j = get(f'https://power.larc.nasa.gov/api/temporal/hourly/point?parameters=PRECTOTCORR,CLOUD_AMT,T2M,RH2M,WS10M,WD10M&community=RE&latitude={la}&longitude={lo}&start={a:%Y%m%d}&end={b:%Y%m%d}&format=JSON&time-standard=UTC'); v = j['properties']['parameter']
    g = lambda n: [v[n][f'{h:%Y%m%d%H}'] for h in H]; r, C, T, R, W, N = map(g, ('PRECTOTCORR', 'CLOUD_AMT', 'T2M', 'RH2M', 'WS10M', 'WD10M'))
    if min(r + C + T + R + W + N) < -900 or any(pm.get(x) is None for x in t): return m['k'], 'ข้อมูลขาด'
    el = get(f'https://api.met.no/weatherapi/locationforecast/2.0/compact?lat={la}&lon={lo}')['geometry']['coordinates'][2]; lapse = (el - j['geometry']['coordinates'][2]) * .0065
    out = [day, k + ''.join(chr(65 + round(y / 100 * 3) * 5 + (4 if x >= 4 else 3 if x >= 1 else 2 if x >= .2 else 1 if h >= 98.5 else 0)) for x, y, h in zip(r, C, R)), 'T' + k + ''.join(chr(75 + max(-10, min(45, round(x - lapse)))) for x in T),
      'P' + k + ''.join(c(pm[x] ** .5 * 4.5) for x in t), 'H' + k + ''.join(c(x * .9) for x in R), 'W' + k + ''.join(c(x * 6) for x in W), 'D' + k + ''.join(chr(65 + round(x / 22.5) % 16) for x in N), f'E{k}{el}']
    (O / (m['k'] + '.txt')).write_text('\n'.join(out) + '\n'); return m['k'], el
with ThreadPoolExecutor(4) as ex:
    for k, e in ex.map(one, [m for m in M if not m.get('ok') and (not sys.argv[1:] or m['k'] in sys.argv[1:])]): print(k, e, flush=True)
