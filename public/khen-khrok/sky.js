/* เวลาจริง ดวงอาทิตย์ ดวงจันทร์ และอากาศของแต่ละดอย
   ตำแหน่งดาวคำนวณเองในเครื่องผู้เล่น (สูตรดาราศาสตร์ความละเอียดต่ำ คลาดไม่เกินราว 1 องศา)
   อากาศจาก MET Norway (CC BY 4.0) ส่งไปแค่พิกัดของดอย ดึงไม่ได้ใช้อากาศวันเดียวกันจากสถิติ 1 ปีของ NASA POWER (wx-year.txt) ไม่มีอีกก็ฟ้าโปร่ง */
window.KrokSky = (() => {
  const rad = Math.PI / 180, HOUR = 36e5, TZ = 7 * HOUR, TTL = HOUR;
  const { sin, cos, tan, asin, atan2, acos } = Math, E = 23.4397 * rad;
  const days = ms => ms / 864e5 - 10957.5; // นับจาก J2000

  const equ = (l, b) => ({
    ra: atan2(sin(l) * cos(E) - tan(b) * sin(E), cos(l)),
    dec: asin(sin(b) * cos(E) + cos(b) * sin(E) * sin(l)),
  });
  function sunEqu(d) {
    const M = rad * (357.5291 + .98560028 * d);
    const C = rad * (1.9148 * sin(M) + .02 * sin(2 * M) + .0003 * sin(3 * M));
    return equ(M + C + rad * 102.9372 + Math.PI, 0);
  }
  function moonEqu(d) {
    const L = rad * (218.316 + 13.176396 * d), M = rad * (134.963 + 13.064993 * d), F = rad * (93.272 + 13.22935 * d);
    return { ...equ(L + rad * 6.289 * sin(M), rad * 5.128 * sin(F)), dist: 385001 - 20905 * cos(M) };
  }
  // ha มุมชั่วโมง (-90 ราว ๆ ขึ้น, 0 สูงสุด, 90 ราว ๆ ตก), alt องศาเหนือขอบฟ้า, az องศาเข็มทิศ (0 = เหนือ, 90 = ตะวันออก)
  function horizon(c, d, lat, lon) {
    const H = rad * (280.16 + 360.9856235 * d + lon) - c.ra, p = lat * rad;
    const alt = asin(sin(p) * sin(c.dec) + cos(p) * cos(c.dec) * cos(H));
    const az = atan2(sin(H), cos(H) * sin(p) - tan(c.dec) * cos(p)) + Math.PI;
    return { alt: alt / rad, az: (az / rad + 360) % 360, ha: atan2(sin(H), cos(H)) / rad };
  }
  const sunAt = (ms, lat, lon) => horizon(sunEqu(days(ms)), days(ms), lat, lon);
  function moonAt(ms, lat, lon) {
    const d = days(ms), m = moonEqu(d), s = sunEqu(d), SD = 149598000;
    const phi = acos(sin(s.dec) * sin(m.dec) + cos(s.dec) * cos(m.dec) * cos(s.ra - m.ra));
    const inc = atan2(SD * sin(phi), m.dist - SD * cos(phi));
    const waxing = atan2(cos(s.dec) * sin(s.ra - m.ra), sin(s.dec) * cos(m.dec) - cos(s.dec) * sin(m.dec) * cos(s.ra - m.ra)) < 0;
    return { ...horizon(m, d, lat, lon), lit: (1 + cos(inc)) / 2, waxing };
  }

  // วันและเวลาไทย ไม่ขึ้นกับโซนเวลาของเครื่อง
  const midnight = ms => Math.floor((ms + TZ) / 864e5) * 864e5 - TZ;
  const clock = ms => new Date(ms + TZ).toISOString().slice(11, 16);
  function sunTimes(ms, lat, lon) {
    const t0 = midnight(ms); let rise, set, was = sunAt(t0, lat, lon).alt > -.833;
    for (let t = t0 + 12e4; t < t0 + 864e5; t += 12e4) {
      const up = sunAt(t, lat, lon).alt > -.833;
      if (up && !was) rise = t; if (!up && was) set = t; was = up;
    }
    return { rise, set };
  }

  /* ---------- อากาศ ---------- */
  const mem = {};
  function parse(j) {
    return j.properties.timeseries.slice(0, 48).filter(x => x.data.next_1_hours).map(x => {
      const i = x.data.instant.details, n = x.data.next_1_hours, code = n.summary?.symbol_code || '';
      return {
        t: Date.parse(x.time), cloud: (i.cloud_area_fraction ?? 20) / 100,
        fog: code.includes('fog') ? 1 : (i.fog_area_fraction ?? 0) / 100,
        rain: n.details?.precipitation_amount ?? 0, temp: i.air_temperature, thunder: code.includes('thunder'),
        dew: i.dew_point_temperature, rh: (i.relative_humidity ?? 70) / 100, wind: i.wind_speed, dir: i.wind_from_direction, el: j.geometry?.coordinates?.[2],
      };
    });
  }
  // อากาศ 48 ชั่วโมงจากวันและชั่วโมงเดียวกันในสถิติ 1 ปี y = ปี พ.ศ. ของข้อมูล โหลดไฟล์เฉพาะตอนดึงพยากรณ์ไม่ได้
  const YEAR = new URL('wx-year.txt', globalThis.document?.currentScript?.src || 'https://x/'); // อยู่ข้างไฟล์นี้เสมอ ไม่ว่าเปิดจากเกมไหน
  let year = null;
  const RAIN = [0, 0, .5, 1.5, 4];
  function past(txt, k, ms) {
    const L = txt.split('\n'), get = k => L.find(l => l.startsWith(k + ' '))?.slice(k.length + 1), row = get(k), deg = get('T' + k), t0 = Date.parse(L[0] + 'T00:00:00+07:00');
    if (!row || !(t0 > 0)) return null;
    return Array.from({ length: 48 }, (_, i) => {
      const t = Math.floor(ms / HOUR) * HOUR + i * HOUR, d = new Date(t + TZ), Y = new Date(t0 + TZ).getUTCFullYear();
      const at = y => Date.UTC(y, d.getUTCMonth(), d.getUTCMonth() === 1 ? Math.min(28, d.getUTCDate()) : d.getUTCDate(), d.getUTCHours()) - TZ;
      const s = at(Y) >= t0 ? at(Y) : at(Y + 1), j = (s - t0) / HOUR, n = row.charCodeAt(j) - 65, q = n % 5;
      return { t, cloud: Math.floor(n / 5) / 3, fog: q === 1 ? .4 : 0, rain: RAIN[q], temp: deg ? deg.charCodeAt(j) - 75 : undefined, thunder: false, y: new Date(s + TZ).getUTCFullYear() + 543 };
    });
  }
  async function history(k, ms) {
    try { return past(await (year ??= fetch(YEAR).then(r => { if (!r.ok) throw r.status; return r.text(); })), k, ms); }
    catch { year = null; return null; }
  }
  async function load(lat, lon) {
    const k = lat.toFixed(2) + ',' + lon.toFixed(2), key = 'krok.wx.' + k;
    let c = mem[k]; if (!c) try { c = JSON.parse(localStorage.getItem(key)); } catch {}
    if (c && Date.now() - c.at < TTL) return (mem[k] = c).h;
    const stop = new AbortController(), timer = setTimeout(() => stop.abort(), 8000);
    try {
      const r = await fetch(`https://api.met.no/weatherapi/locationforecast/2.0/complete?lat=${lat.toFixed(2)}&lon=${lon.toFixed(2)}`, { signal: stop.signal, credentials: 'omit' });
      if (!r.ok) throw r.status;
      const f = { at: Date.now(), h: parse(await r.json()) };
      if (!f.h.length) throw 'empty';
      mem[k] = c = f; try { localStorage.setItem(key, JSON.stringify(c)); } catch {}
      return c.h;
    } catch { // ใช้พยากรณ์เก่าที่ยังครอบคลุมเวลานี้ ไม่มีก็ใช้สถิติปีก่อน แล้วรอ 5 นาทีค่อยลองใหม่
      const h = now(c?.h, Date.now()) ? c.h : await history(k, Date.now()); mem[k] = { at: Date.now() - TTL + 3e5, h }; return h;
    }
    finally { clearTimeout(timer); }
  }
  const CLEAR = { cloud: .2, fog: 0, rain: 0, thunder: false };
  const now = (h, ms) => h?.find(x => x.t <= ms && ms < x.t + HOUR) ?? null;
  const word = w => w.thunder ? 'ฝนฟ้าคะนอง' : w.rain >= 4 ? 'ฝนตกหนัก' : w.rain >= .2 ? 'ฝนตก' : w.fog >= .6 ? 'หมอกหนา' : w.fog >= .25 ? 'มีหมอก' : w.cloud >= .8 ? 'ฟ้าครึ้ม' : w.cloud >= .4 ? 'มีเมฆบางส่วน' : 'ฟ้าโปร่ง';

  // ช่วง 3 ชั่วโมงกลางวันที่ฝน ฟ้าคะนอง หมอก และแดดเที่ยงน้อยที่สุด ต้องจบก่อนพระอาทิตย์ตก 1 ชั่วโมง
  function best(h, ms, lat, lon) {
    if (!h || h[0]?.y) return null; let top = null;
    for (const day of [ms, ms + 864e5]) {
      const { rise, set } = sunTimes(day, lat, lon);
      h.forEach((a, i) => {
        const w = h.slice(i, i + 3);
        if (w.length < 3 || w[2].t - a.t !== 2 * HOUR || a.t < Math.max(rise - HOUR / 2, ms - HOUR / 2) || a.t + 3 * HOUR > set - HOUR) return;
        const cost = w.reduce((s, x) => { const hr = new Date(x.t + TZ).getUTCHours(); return s + (x.thunder ? 20 : 0) + Math.min(x.rain, 5) * 4 + x.fog * 2 + x.cloud * .5 + (hr >= 11 && hr < 15 ? 1.2 : 0) + (i && h[i - 1].rain >= .6 && x === a ? 1.5 : 0) + (x.temp >= 30 && x.cloud < .6 ? 1.5 : x.temp < 5 ? 1.5 : 0); }, 0);
        if (!top || cost < top.cost - .01) top = { cost, from: a.t, w };
      });
      if (top) break; // วันนี้ยังมีช่วงกลางวันเหลือ ไม่ต้องดูพรุ่งนี้
    }
    if (!top) return null;
    const rain = top.w.some(x => x.rain >= .2), thunder = top.w.some(x => x.thunder), fog = Math.max(...top.w.map(x => x.fog)), cloud = top.w.reduce((s, x) => s + x.cloud, 0) / 3;
    return {
      bad: rain || thunder, day: midnight(top.from) === midnight(ms) ? 'วันนี้' : 'พรุ่งนี้', span: `${clock(top.from)}–${clock(top.from + 3 * HOUR)}`,
      why: thunder ? 'แต่ยังมีฟ้าคะนอง' : rain ? 'แต่ยังมีฝน' : fog >= .25 ? 'ไม่มีฝน มีหมอกบ้าง' : top.w.some(x => x.temp >= 30 && x.cloud < .6) ? 'ไม่มีฝน แต่แดดร้อน' : cloud < .4 ? 'ฟ้าเปิด ไม่มีฝน' : 'ไม่มีฝน',
    };
  }
  const moonWord = m => m.lit > .97 ? 'จันทร์เต็มดวง' : m.lit < .03 ? 'คืนเดือนมืด' : `จันทร์${m.waxing ? 'ข้างขึ้น' : 'ข้างแรม'} ${Math.round(m.lit * 100)}%`;
  return { moonWord, sunAt, moonAt, sunTimes, load, past, now, best, word, clock, parse, CLEAR };
})();
