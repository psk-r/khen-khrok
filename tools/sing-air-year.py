"""สร้าง public/sing-doi/air-year.txt ฝุ่น PM2.5 ความชื้น และลม รายชั่วโมงย้อนหลัง 1 ปี คู่กับ khen-khrok/wx-year.txt
ใช้: python3 tools/sing-air-year.py   (วันเริ่มอ่านจาก wx-year.txt ตำแหน่งอ่านจาก wx ใน sing-doi/*/map.json)
PM2.5 จาก Open-Meteo (แบบจำลอง CAMS)  ความชื้นกับลมจาก NASA POWER
บรรทัดแรก = วันเริ่ม  ต่อไป "Xlat,lon" เว้นวรรค ชั่วโมงละ 1 ตัวอักษร: P = 33+รากที่สองของฝุ่นx4.5  H = 33+ความชื้น%x0.9  W = 33+ลม ม./วินาทีx6  D = 65+ทิศลม/22.5
บรรทัด "Elat,lon" = ความสูงที่ใช้กับอุณหภูมิใน wx-year.txt (ความสูงของ MET Norway)"""
import datetime as D, json, pathlib, urllib.request
P = pathlib.Path(__file__).resolve().parent.parent / 'public'; day = (P / 'khen-khrok/wx-year.txt').open().readline().strip(); A = D.datetime.fromisoformat(day) - D.timedelta(hours=7)
H = [A + D.timedelta(hours=i) for i in range(365 * 24)]; a, b = H[0], H[-1]; out = [day]; c = lambda v: chr(max(33, min(126, round(33 + v))))
get = lambda u: json.load(urllib.request.urlopen(urllib.request.Request(u, headers={'User-Agent': 'khen-khrok-game/1.0'}), timeout=100))
for la, lo in sorted({tuple(f'{v:.2f}' for v in json.loads(f.read_text())['wx']) for f in P.glob('sing-doi/*/map.json')}):
    q = get(f'https://air-quality-api.open-meteo.com/v1/air-quality?latitude={la}&longitude={lo}&hourly=pm2_5&start_date={a:%Y-%m-%d}&end_date={b:%Y-%m-%d}&timeformat=unixtime')['hourly']; pm = dict(zip(q['time'], q['pm2_5'])); t = [int(h.replace(tzinfo=D.timezone.utc).timestamp()) for h in H]
    v = get(f'https://power.larc.nasa.gov/api/temporal/hourly/point?parameters=RH2M,WS10M,WD10M&community=RE&latitude={la}&longitude={lo}&start={a:%Y%m%d}&end={b:%Y%m%d}&format=JSON&time-standard=UTC')['properties']['parameter']; g = lambda k: [v[k][f'{h:%Y%m%d%H}'] for h in H]
    R, W, N = g('RH2M'), g('WS10M'), g('WD10M'); assert min(R + W + N) > -900 and all(pm[x] is not None for x in t), 'ข้อมูลขาด'
    el = get(f'https://api.met.no/weatherapi/locationforecast/2.0/compact?lat={la}&lon={lo}')['geometry']['coordinates'][2]; k = f'{la},{lo} '
    out += ['P' + k + ''.join(c(pm[x] ** .5 * 4.5) for x in t), 'H' + k + ''.join(c(x * .9) for x in R), 'W' + k + ''.join(c(x * 6) for x in W), 'D' + k + ''.join(chr(65 + round(x / 22.5) % 16) for x in N), f'E{k}{el}']
(P / 'sing-doi/air-year.txt').write_text('\n'.join(out) + '\n'); print([len(l) for l in out])
