/* อากาศที่มองเห็น: หมอก ฝุ่น PM2.5 ลม  คำนวณจากค่าพยากรณ์จริง ไม่ผูกกับภาพ ใช้ใน tools/sing-air-test.js ด้วย
   อุณหภูมิ ความชื้น ลม ฝน จาก MET Norway (ผ่าน khen-khrok/sky.js)   PM2.5 จาก Open-Meteo ซึ่งใช้แบบจำลอง CAMS ช่องละราว 40 กม. ไม่ใช่เครื่องวัดบนดอย */
(root => {
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), sm = (a, b, v) => { v = clamp((v - a) / (b - a), 0, 1); return v * v * (3 - 2 * v); }, HOUR = 36e5;
  const es = t => Math.exp(17.62 * t / (243.12 + t)); // Magnus
  // ย้ายอากาศจากความสูงของแบบจำลองมาที่ความสูงของถนน: เย็นลง 6.5 องศาต่อ กม. จุดน้ำค้างลด 1.8
  function at(x, y) { const dz = (y - (x.el ?? y)) / 1000, temp = x.temp == null ? null : x.temp - 6.5 * dz, dew = x.dew == null || temp == null ? null : Math.min(temp, x.dew - 1.8 * dz); return { temp, dew, rh: dew == null ? (x.rh ?? null) : es(dew) / es(temp) }; }
  // x = อากาศชั่วโมงนั้น  pm = ไมโครกรัม/ลบ.ม. หรือ null  y = ความสูงถนน (ม.)
  function look(x, pm, y) {
    const a = at(x, y), rh = a.rh ?? .7, wind = x.wind ?? 1;
    const fog = Math.max(x.fog || 0, x.rain >= .2 || a.rh == null ? 0 : sm(.93, .995, rh) * clamp((4 - wind) / 3, 0, 1)); // ชื้นเกือบอิ่มตัวและลมอ่อน = หมอกลง  ลมเกิน 4 ม./วินาที พัดหาย
    const grow = Math.min(4, 1 / Math.sqrt(Math.max(.05, 1 - rh))), dust = 3.5 * (pm || 0) * grow; // ฝุ่นอมน้ำแล้วบังแสงมากขึ้น
    const mist = fog > .02 ? 3.912e6 / (1000 * .11 ** fog) * sm(.02, .25, fog) : 0, rain = x.rain > 0 ? 250 * x.rain ** .63 : 0;
    return { ...a, wind, dir: x.dir ?? 0, pm, fog, haze: clamp(dust / 1200, 0, 1), vis: 3.912e6 / (10 + dust + mist + rain) }; // ระยะมองเห็น (ม.) = 3.912 / สัมประสิทธิ์บังแสง
  }
  // หมอกบางช่วงเช้ามืดที่เติมเพื่อบรรยากาศ ไม่ใช่พยากรณ์: เริ่มหลังตี 3 เต็มที่ 04:30-07:00 หมด 08:30  ฝนตกหรือลมเกิน 4 ม./วินาที ไม่เติม
  const dawn = (ms, x) => { const h = (ms / HOUR + 7) % 24; return x.rain >= .2 ? 0 : .45 * sm(3, 4.5, h) * (1 - sm(7, 8.5, h)) * clamp((4 - (x.wind ?? 1)) / 3, 0, 1); };
  // เกณฑ์สีของไทย พ.ศ. 2566 (เกณฑ์จริงใช้ค่าเฉลี่ย 24 ชม. ที่นี่เทียบจากค่ารายชั่วโมง)
  const LEVEL = [[15, 'ดีมาก', '#5cc8f2'], [25, 'ดี', '#7ed957'], [37.5, 'ปานกลาง', '#ffd93b'], [75, 'เริ่มมีผลต่อสุขภาพ', '#ff9f38'], [1e9, 'มีผลต่อสุขภาพ', '#ff6a5c']], level = pm => LEVEL.find(l => pm <= l[0]);
  const DIR = ['เหนือ', 'ตะวันออกเฉียงเหนือ', 'ตะวันออก', 'ตะวันออกเฉียงใต้', 'ใต้', 'ตะวันตกเฉียงใต้', 'ตะวันตก', 'ตะวันตกเฉียงเหนือ'], from = d => DIR[Math.round(d / 45) % 8];
  const far = v => v >= 2000 ? `${Math.round(v / 1000)} กม.` : `${Math.round(v / 50) * 50} ม.`;
  const hour = (h, ms) => h?.find(x => x.t <= ms && ms < x.t + HOUR) ?? null, dust = (p, ms) => { const i = p ? Math.floor((ms - p.t0) / HOUR) : -1; return p?.v[i] ?? null; };
  const URL_PM = (a, b) => `https://air-quality-api.open-meteo.com/v1/air-quality?latitude=${a.toFixed(2)}&longitude=${b.toFixed(2)}&hourly=pm2_5&forecast_days=3&timeformat=unixtime`, parsePm = j => ({ t0: j.hourly.time[0] * 1000, v: j.hourly.pm2_5 });
  async function json(u, ms = 8000) { const c = new AbortController(), t = setTimeout(() => c.abort(), ms); try { const r = await fetch(u, { signal: c.signal, credentials: 'omit' }); if (!r.ok) throw r.status; return await r.json(); } finally { clearTimeout(t); } }
  // วันและชั่วโมงเดียวกันในชุดข้อมูล 1 ปี วิธีเดียวกับเข็นครก (KrokSky.past)
  function past(txt, k, ms) { const L = txt.split('\n'), get = c => L.find(l => l.startsWith(c + k + ' '))?.slice(k.length + 2), R = { P: get('P'), H: get('H'), W: get('W'), D: get('D') }, t0 = Date.parse(L[0] + 'T00:00:00+07:00'), TZ = 7 * HOUR; if (!R.P || !(t0 > 0)) return null;
    const Y = new Date(t0 + TZ).getUTCFullYear(), el = +get('E'); return Array.from({ length: 48 }, (_, i) => { const t = Math.floor(ms / HOUR) * HOUR + i * HOUR, d = new Date(t + TZ), at = y => Date.UTC(y, d.getUTCMonth(), d.getUTCMonth() === 1 ? Math.min(28, d.getUTCDate()) : d.getUTCDate(), d.getUTCHours()) - TZ, s = at(Y) >= t0 ? at(Y) : at(Y + 1), j = (s - t0) / HOUR, c = q => R[q].charCodeAt(j) - 33;
      return { t, pm: (c('P') / 4.5) ** 2, rh: Math.min(1, c('H') / 90), wind: c('W') / 6, dir: (R.D.charCodeAt(j) - 65) * 22.5, el, y: new Date(s + TZ).getUTCFullYear() + 543 }; }); }
  const dewOf = (t, rh) => { const g = Math.log(Math.max(.02, rh)) + 17.62 * t / (243.12 + t); return 243.12 * g / (17.62 - g); };
  const keep = {}, files = {}, text = u => files[u] ??= fetch(u).then(r => { if (!r.ok) throw r.status; return r.text(); }).catch(e => { delete files[u]; throw e; });
  // ดึงค่าล่าสุดก่อน ไม่ได้จึงใช้ของวันและชั่วโมงเดียวกันเมื่อปีก่อน  คืน { h: อากาศรายชั่วโมง, pm, wy, py: ปี พ.ศ. ของข้อมูลเมื่อไม่ใช่ค่าสด }
  // name = แผนที่ที่ยังไม่มีฉาก ใช้ชุดข้อมูล 1 ปีของตัวเองใน wx/
  async function load(pos, name) { const k = pos.map(v => v.toFixed(2)).join(','), old = keep[k]; if (old && Date.now() - old.at < (old.ok ? HOUR : 3e5)) return old; const file = name ? `wx/${name}.txt` : 'air-year.txt', key = 'sing.pm.' + k; let c = null; try { c = JSON.parse(localStorage.getItem(key)); } catch {}
    const live = async () => { if (c && Date.now() - c.at < HOUR) return c.pm; try { const p = parsePm(await json(URL_PM(...pos))); try { localStorage.setItem(key, JSON.stringify({ at: Date.now(), pm: p })); } catch {} return p; } catch { return dust(c?.pm, Date.now()) != null ? c.pm : null; } };
    let [h, pm] = await Promise.all([root.KrokSky.load(...pos).catch(() => null), live()]); if (!h && name) h = await text(file).then(t => root.KrokSky.past(t, k, Date.now())).catch(() => null); const wy = h?.[0]?.y || 0; let py = 0;
    if (!h || wy || !pm) { const q = await text(file).then(t => past(t, k, Date.now())).catch(() => null);
      if (q && wy) h = h.map(x => { const o = hour(q, x.t); return o ? { ...x, rh: o.rh, wind: o.wind, dir: o.dir, el: o.el, dew: x.temp == null ? undefined : dewOf(x.temp, o.rh) } : x; }); if (q && !pm) { pm = { t0: q[0].t, v: q.map(x => x.pm) }; py = q[0].y; } }
    return keep[k] = { at: Date.now(), ok: !!h && !wy && !py && !!pm, h, pm, wy, py }; }
  root.SingAir = { at, look, dawn, level, from, far, hour, dust, load, past, dewOf, parsePm, URL_PM };
})(typeof window === 'undefined' ? globalThis : window);
