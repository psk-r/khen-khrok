/* ฟิสิกส์รถบนถนนดอย ไม่ผูกกับภาพ ใช้ได้ทั้งในเกมและใน tools/sing-ride-test.js
   h = ทิศหัวรถ ตามเข็มจากทิศเหนือ (-z)  u = เร็วไปข้างหน้า  v = ไถลไปทางขวา  w = อัตราหมุนตามเข็ม  หน่วย ม. วินาที เรเดียน */
(root => {
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t, G = 9.81;
  // แถวของ road: x, z, สูง, กว้างเลน, เลนขึ้นที่สอง 0..1, เลนลงที่สอง 0..1
  function track(road, step, HALF) {
    const N = road.length, out = {}, half = s => { if (HALF) return HALF; s = clamp(s, 0, N - 1.001); const i = Math.floor(s), f = s - i, h = r => .6 + r[3] * (2 + r[4] + r[5]) / 2; return lerp(h(road[i]), h(road[i + 1]), f); }, lane = s => { const r = road[Math.round(clamp(s, 0, N - 1))]; return .6 - half(s) + r[3] * (.5 + r[4]); }; // lane = กลางเลนขวาสุดของฝั่งขึ้น
    function at(s, o = {}) { s = clamp(s, 0, N - 1.001); const i = Math.floor(s), f = s - i, A = road[i], B = road[i + 1], a = road[Math.max(0, i - 1)], b = road[Math.min(N - 1, i + 2)], cr = k => .5 * (2 * A[k] + (B[k] - a[k]) * f + (2 * a[k] - 5 * A[k] + 4 * B[k] - b[k]) * f * f + (3 * A[k] - a[k] - 3 * B[k] + b[k]) * f * f * f), tx = lerp(B[0] - a[0], b[0] - A[0], f), tz = lerp(B[1] - a[1], b[1] - A[1], f), l = Math.hypot(tx, tz);
      o.x = cr(0); o.z = cr(1); o.y = cr(2); o.tx = tx / l; o.tz = tz / l; o.rise = lerp(B[2] - a[2], b[2] - A[2], f) / l; o.half = half(s); return o; } // rise = ความชัน
    function find(x, z, s) { for (let k = 0; k < 5; k++) { at(s, out); const d = ((x - out.x) * out.tx + (z - out.z) * out.tz) / step; s = clamp(s + clamp(d, -3, 3), 0, N - 1.001); if (Math.abs(d) < 1e-4) break; } at(s, out); out.s = s; out.off = -(x - out.x) * out.tz + (z - out.z) * out.tx; return out; } // off = ห่างกลางถนน + คือขวา
    return { at, find, N, step, half, lane };
  }
  // รถแต่ละรุ่น: curve = กราฟแรงบิด [รอบ, Nm]  gear = อัตราทด  fd = เฟืองท้าย  flame = ขนาดไฟออกท่อตอนตัดรอบ 0..1 (รถแรงตั้งได้ถึง 1)
  // ช่วงล่าง: a b = ระยะจากจุดศูนย์ถ่วงถึงล้อหน้า ล้อหลัง (ม.)  hcg = ความสูงจุดศูนย์ถ่วง  mu = ค่าเกาะถนนของยางเดิม  r = รัศมีล้อ  turn = ความเฉื่อยตอนหมุนตัวต่อน้ำหนัก 1 กก. (มาก = เปลี่ยนทิศช้า)
  // เพิ่มรุ่นใหม่ = เพิ่มแถว จังหวะออกตัว เปลี่ยนเกียร์ ดูดลม และตัวช่วยคันตามหลังคิดจากกราฟของรุ่นนั้นเอง
  const CARS = { hepma: { m: 1125, red: 6300, gear: [3.545, 1.904, 1.31, .969, .815], fd: 3.72, cda: .4, flame: .3, a: 1.05, b: 1.485, hcg: .55, mu: 1.06, r: .297, turn: 1.55, curve: [[700, 85], [1500, 112], [2500, 128], [4200, 141], [5200, 136], [6000, 130], [6600, 123], [7200, 114]] },
    // รถเกียร์ CVT: อัตราทดพูลเลย์ เฟืองท้าย แรงม้า แรงบิดสูงสุด น้ำหนัก ฐานล้อ ขนาดยาง = ค่าจริงจากรีวิว headlightmag  ค่าเกาะถนน จุดศูนย์ถ่วง แรงต้านลม เส้นแดง eff = ค่าประมาณ จูนให้ 0-100 และ 80-120 ใกล้ผลทดสอบจริง  m = รถเปล่า + 85 กก. เท่าเห็บหมา
    ativ: { m: 1135, red: 6200, cvt: { hi: 2.8, lo: .425, lever: ['D', 'PWR', 'M'], step: 5500, eff: .81 }, fd: 5.105, cda: .39, flame: .15, a: 1.07, b: 1.55, hcg: .55, mu: 1.04, r: .315, turn: 1.58, curve: [[700, 62], [1500, 86], [2500, 98], [3500, 106], [4400, 110], [6000, 110], [6600, 98], [7200, 85]] },
    city: { m: 1259, red: 6000, cvt: { hi: 2.544, lo: .402, lever: ['D', 'S', 'L'], eff: .79 }, fd: 4.992, cda: .4, flame: .35, a: 1.05, b: 1.539, hcg: .54, mu: 1.06, r: .3, turn: 1.56, curve: [[700, 70], [1200, 105], [2000, 173], [4500, 173], [5500, 156], [6000, 138], [6600, 110], [7200, 85]] },
    civic: { m: 1419, red: 6500, cvt: { hi: 2.645, lo: .405, lever: ['D', 'S', 'L'], eff: .715 }, fd: 4.811, cda: .39, flame: .45, a: 1.11, b: 1.623, hcg: .52, mu: 1.1, r: .3185, turn: 1.62, curve: [[700, 90], [1200, 165], [1700, 240], [4500, 240], [6000, 208], [6500, 186], [7200, 140]] } };
  // ล็อกพูลเลย์ 7 ตำแหน่ง M1 ถึง M7: อัตราทดแต่ละขั้นไม่มีค่าเปิดเผย จึงแบ่งเท่า ๆ กันแบบอัตราส่วนจากต่ำสุดถึงสูงสุด
  for (const c of Object.values(CARS)) if (c.cvt) c.gear = Array.from({ length: 7 }, (_, i) => c.cvt.hi * (c.cvt.lo / c.cvt.hi) ** (i / 6));
  // เก๋ง 1.5 ลิตร ขับหน้า  จุดบนกราฟนอกจากค่าสูงสุดเป็นค่าประมาณ
  // ของแต่งแต่ละชิ้นเปลี่ยนตัวเลขคนละเรื่อง
  function spec({ car = 'hepma', remap = 0, pipe = 0, wheel = 0, low = 0 } = {}) { const C = CARS[car], p = { curve: C.curve, cda: C.cda, flame: C.flame * (pipe ? 1.5 : 1) * (remap ? 1.15 : 1), m: C.m - (pipe ? 8 : 0), a: C.a, b: C.b, hcg: C.hcg - (low ? .08 : 0), turn: C.turn, mu: C.mu + (wheel ? .09 : 0) + (low ? .04 : 0), roll: low ? .55 : 1, r: C.r + (wheel ? .011 : 0), tq: (1 + (remap ? .15 : 0)) * (1 + (pipe ? .05 : 0)), red: C.red + (remap ? 600 : 0), top: pipe ? .07 : 0, gear: C.gear, cvt: C.cvt, fd: C.fd, shift: .26 };
    return Object.assign(p, windows(p));
  }
  // ช่วงรอบที่ดีของรถคันนั้น: ออกตัว = แรงบิดไม่ต่ำกว่า 97% ของสูงสุด  เปลี่ยนเกียร์ = แรงม้าไม่ต่ำกว่า 95% (เป๊ะ) หรือ 88% (ดี) จนถึงเส้นแดง
  function windows(p) { const R = []; for (let r = 1500; r <= p.red; r += 10) R.push([r, torque(r, p), torque(r, p) * r]); const t = Math.max(...R.map(v => v[1])), w = Math.max(...R.map(v => v[2])), a = R.filter(v => v[1] >= t * .97); return { go: [a[0][0], a[a.length - 1][0]], best: R.find(v => v[2] >= w * .95)[0], good: R.find(v => v[2] >= w * .88)[0] }; }
  // ดูดลม 0..1 จากระยะหลังคันหน้าและระยะเยื้องข้าง (ม.)   คันตามหลัง 0..1 จากระยะที่ตามผู้นำ (ม.) ใช้เฉพาะแข่งกับบอต
  const draft = (gap, side = 0) => gap <= 0 || gap > 40 ? 0 : Math.exp(-gap / 14) * clamp(1.4 - Math.abs(side), 0, 1), help = gap => clamp((gap - 30) / 270, 0, 1);
  const torque = (rpm, p) => { let i = 0; while (i < p.curve.length - 2 && rpm > p.curve[i + 1][0]) i++; const [a, x] = p.curve[i], [b, y] = p.curve[i + 1]; return lerp(x, y, clamp((rpm - a) / (b - a), 0, 1)) * p.tq * (1 + p.top * clamp((rpm - 4000) / 2000, 0, 1)); };
  // รอบเครื่องเปลี่ยนเป็นเส้นตรง  ประมาณจากเครื่อง 1NZ-FE: แรงหน่วงภายในราว 23 Nm แรงเฉื่อยรวมฟลายวีลราว .13 kg m2 = ตกราว 1,700 รอบ/วินาทีเมื่อเหยียบคลัตช์ เร่งเปล่าขึ้นราว 9,000
  const FALL = 1700, RISE = 9000, CLUTCH = 8000, rev = (rpm, to, dt, down = FALL) => rpm > to ? Math.max(to, rpm - down * dt) : Math.min(to, rpm + RISE * dt);
  function ride(T, opt) {
    const p = spec(opt), L = p.a + p.b, Iz = p.m * p.turn, S = { p, s: 0, off: 0, x: 0, z: 0, h: 0, u: 0, v: 0, w: 0, steer: 0, gear: 1, rpm: 800, cut: 0, ax: 0, ay: 0, slip: 0, spin: 0, hit: 0, scrape: 0, rise: 0, thr: 0, brk: 0, hits: 0, clutch: 0, lim: 0, dump: 0, open: 0, drift: 0, tuck: 0, cuts: 0 }; let wet = 0, man = 0, gr = 1, wind = 0, eng = 0, push = 0, kick = 109, foot = 0;
    const V = p.cvt; let cr = V ? V.hi : 0, held = 0, back7 = 0; if (V) { S.lever = V.lever[0]; S.m = 0; } // cr = อัตราทดพูลเลย์ตอนนี้  S.m = กำลังล็อกขั้น M1-M7
    const tyre = al => Math.sin(1.45 * Math.atan(9.5 * al));
    function place(s, off = 0) { const q = T.at(s); Object.assign(S, { s, off, x: q.x - q.tz * off, z: q.z + q.tx * off, h: Math.atan2(q.tx, -q.tz), u: 0, v: 0, w: 0, steer: 0, gear: 1, rpm: 800, cut: 0, ax: 0, ay: 0, rise: q.rise, hit: 0, scrape: 0, hits: 0, clutch: 0, lim: 0, dump: 0, open: 0, drift: 0, tuck: 0, cuts: 0 }); gr = 1; wind = eng = push = foot = 0; kick = 109; S.rate = null; if (V) { cr = V.hi; held = back7 = 0; S.m = +(S.lever === 'M'); } }
    // สมองเกียร์ CVT: เลือกรอบเครื่องที่อยากได้ แล้วเลื่อนพูลเลย์ไปหา (เลื่อนไม่ทันที จึงมีอาการรอบขึ้นก่อนรถ)
    // D = รอบต่ำประหยัด กดสุดค่อยลากรอบ  S และ PWR = รอบสูงกว่า ตอบไวกว่า  L = ล็อกช่วงทดสูง หน่วงลงเขา  M = ล็อกขั้น ชนเส้นแดงขึ้นเอง รอบต่ำลงเอง
    function belt(dt, gas, brake, back) { const w = Math.max(.1, Math.abs(S.u)) / p.r * 9.549 * p.fd, lv = S.lever, hot = lv !== 'D', fit = r => clamp(r / w, lv === 'L' ? 1.2 : V.lo, V.hi); let to, k = hot ? 2.8 : 1.5; if (back || w * V.hi < 900) { cr = V.hi; held = 0; S.gear = 1; return; }
      if (S.m) { if (back7 && (back7 -= dt) <= 0) { back7 = 0; S.m = 0; } if (w * p.gear[S.gear - 1] >= p.red - 30 && S.gear < 7) S.gear++; else if (S.gear > 1 && w * p.gear[S.gear - 1] < 1250) S.gear--; to = p.gear[S.gear - 1]; k = 6; }
      else if (gas > .85 && V.step && lv !== 'L') { const top = hot ? p.red - 150 : V.step; if (!held || w * held < top * .68) held = fit(top * (hot ? .92 : .86)); if (w * held > top) held = Math.max(V.lo, held * (hot ? .87 : .85)); to = held; k = w * cr > top - 60 ? 5 : k; } // Ativ จำลองขั้นเกียร์ตอนกดสุด
      else { held = 0; const full = hot ? p.red - 250 : p.red - 1400, off = lv === 'L' ? 4000 : hot ? 2600 : 1250; to = fit(brake && hot ? Math.max(off, 3200) : lerp(off, full, gas ** 1.4)); }
      cr = clamp(cr * Math.exp(clamp(Math.log(to / cr), -k * dt, k * dt)), V.lo, V.hi); if (!S.m) S.gear = p.gear.reduce((b, g, i) => Math.abs(Math.log(g / cr)) < Math.abs(Math.log(p.gear[b] / cr)) ? i : b, 0) + 1; }
    // เครื่องหมุนเปล่า (เกียร์ว่างหรือเหยียบคลัตช์): ถึงเส้นแดงตัดไฟจนตกราว 350 รอบแล้วจ่ายใหม่ เข็มสวิงเอง
    function spinFree(dt, gas) { S.clutch = S.dump = 1; wind = 0; if (S.rpm >= p.red) { if (!S.lim) S.cuts++; S.lim = 1; } else if (S.rpm < p.red - 350 || !gas) S.lim = 0; S.rpm = S.lim ? rev(S.rpm, 850, dt) : rev(S.rpm, gas ? p.red + 40 : 850, dt * (gas ? .35 + .65 * gas : 1)); S.thr = S.lim ? 0 : gas; }
    function sub(dt, c) {
      const gas = foot = clamp(c.gas || 0, 0, 1), sp = Math.hypot(S.u, S.v), open = S.gear === 0 || !!c.clutch, back = c.brake > .05 && S.u < .6 && !gas && !open, brake = back ? 0 : clamp(c.brake || 0, 0, 1);
      const out = Math.abs(S.off) > T.half(S.s) - .5, mu = p.mu * (wet ? .92 : 1) * (out ? .86 : 1);
      // พวงมาลัย: ยิ่งเร็วยิ่งหักได้น้อย พอดีกับแรงยึดเกาะ และช่วยแก้อาการเมื่อท้ายออก
      const beta = sp > 8 ? Math.atan2(S.v, Math.abs(S.u)) : 0, mx = Math.min(.78, L * mu * G * 1.15 * (1 + .45 * S.tuck) / Math.max(9, S.u * S.u) + .19), want = clamp(c.steer || 0, -1, 1) * mx + clamp(beta * (c.hand ? .15 : .55), -.3, .3); S.steer += clamp(want - S.steer, -6.5 * dt, 6.5 * dt);
      // เครื่องและเกียร์อัตโนมัติ
      if (V) { belt(dt, gas, brake, back); gr = S.gear; } const ratio = back ? 3.25 * p.fd : V ? cr * p.fd : p.gear[Math.max(0, S.gear - 1)] * p.fd, rw = Math.abs(S.u) / p.r * 9.549 * ratio; S.cut = Math.max(0, S.cut - dt); if (!S.cut) push = Math.max(0, push - dt);
      // รอบตอนออกตัว = คลัตช์ลื่นอยู่ ค่อย ๆ ไต่ไปเจอล้อ
      const slipTo = 850 + gas * (1750 + 60 * Math.max(0, S.u)) * clamp((8 - S.u) / 2, 0, 1), to = clamp(Math.max(rw, slipTo), 800, rw > p.red + 150 && man ? 7900 : p.red + 150); if (S.gear !== gr) { gr = S.gear; S.clutch = 1; }
      if (open) spinFree(dt, gas); else { S.lim = S.dump ? 0 : Math.max(0, S.lim - dt); if (gas && S.rpm >= p.red && !S.lim && !S.cut && !S.clutch) { S.lim = .1; S.cuts++; }
        if (S.cut) S.rpm = rev(S.rpm, to, dt); else if (S.clutch || rw < 1500) { S.rpm = rev(S.rpm, to, dt, CLUTCH); if (Math.abs(S.rpm - to) < 1) S.clutch = S.dump = 0, kick = 109; } // เหยียบคลัตช์ = ตกเอง, คลัตช์กำลังจับ = ถูกล้อดึง, จับแล้ว = ผูกกับล้อ
        else { wind = S.lim && rw < p.red + 150 ? Math.min(260, wind + 2600 * dt) : Math.max(0, wind - 5200 * dt); S.rpm = to - wind; } } // ตัดรอบ: จ่ายไฟเป็นจังหวะ เพลาคลายตัว เข็มจึงสวิง
      S.open = open; if (back || man && S.gear > 1 && Math.abs(S.u) < 1 && !gas && !open) S.gear = 1; if (!V && !man && !S.cut && !back && !open) { const dn = S.gear > 1 ? Math.abs(S.u) / p.r * 9.549 * p.gear[S.gear - 2] * p.fd : 1e9; if (rw > p.red - 120 && S.gear < p.gear.length && gas > .2 || rw > 3600 && gas < .3 && gas > 0 && S.gear < p.gear.length) { S.gear++; S.cut = p.shift; } else if (dn < (gas > .6 || brake ? p.red - 1150 : 2500)) { S.gear--; S.cut = p.shift * .6; } }
      let Fx = S.cut || open ? 0 : back ? -3200 * c.brake * clamp((7 + S.u) / 2, 0, 1) : S.lim || rw > p.red + 150 ? 0 : (gas * torque(Math.max(S.rpm, 1500), p) * (1 + (push ? .15 : 0) + .12 * (c.help || 0)) + (S.dump && S.rpm > to + 60 ? kick : 0)) * ratio * (V ? V.eff * (1 + .35 * clamp(1 - Math.abs(S.u) / 8, 0, 1)) : .88) / p.r; if (!gas && !back && !open && S.u > 1) Fx -= S.cut ? 0 : (10 + 2.2 * S.rpm / 1000) * ratio / p.r; const over = man && !back && !open && S.u > 1 ? clamp((rw - p.red - 150) / 1400, 0, 1) : 0; Fx -= over * p.m * G * .34; if (!over) eng = 0; { const t = eng && !c.hand && !S.drift ? .55 + .45 * over : 0; S.tuck += clamp(t - S.tuck, -2 * dt, 9 * dt); } // ลงเกียร์ทั้งที่เร็วเกิน: เครื่องหน่วงรถแรง ๆ จนรอบกลับลงมา  ระหว่างนั้น (และอีกครึ่งวินาที) หน้ารถจิกโค้ง = tuck 0..1
      const Nf = p.m * (G * p.b / L - S.ax * p.hcg / L), Nr = p.m * (G * p.a / L + S.ax * p.hcg / L), sg = Math.sign(S.u) || 0, Bt = brake * p.m * G * mu * 1.02, Bf = Bt * .66, Br = Bt * .34 + (c.hand ? Nr * mu * .1 : 0), ff = clamp(Fx - Bf * sg, -Nf * mu, Nf * mu), fr = clamp(-Br * sg, -Nr * mu, Nr * mu); S.spin = Math.max(0, Math.abs(Fx) / (Nf * mu) - 1);
      const left = (f, n, k = 1) => Math.sqrt(Math.max(.16, 1 - (k * f / (n * mu)) ** 2)), U = Math.max(Math.abs(S.u), 2.5), d = S.steer * (S.u < -.3 ? -1 : 1), af = Math.atan2(S.v + p.a * S.w, U) - d, ar = Math.atan2(S.v - p.b * S.w, U);
      const k = clamp(1 - (Math.abs(S.u) - 2) / 4, 0, 1), Yf = (k - 1) * Nf * mu * 1.16 * (1 + .4 * S.tuck) * left(ff, Nf, .5) * tyre(af), Yr = (k - 1) * Nr * mu * (c.hand ? .42 : 1.25 + .5 * S.tuck) * left(fr, Nr) * tyre(ar), cd = Math.cos(d), sd = Math.sin(d), q = T.at(S.s, tmp), al = Math.sin(S.h) * q.tx - Math.cos(S.h) * q.tz, lat = Math.cos(S.h) * q.tx + Math.sin(S.h) * q.tz;
      const drag = p.cda * (1 - .45 * (c.draft || 0)) * S.u * Math.abs(S.u) + (Math.abs(S.u) > .1 ? sg * p.m * G * (out ? .05 : .013) : 0); let ax = (ff * cd - Yf * sd + fr - drag) / p.m - G * q.rise * al, ay = (Yf * cd + ff * sd + Yr) / p.m - G * q.rise * lat;
      if (sp < .5 && (!gas || open) && !back) { ax = -S.u * 8; ay = -S.v * 8; } // จอดนิ่ง เบรกค้างให้
      const pu = S.u; S.u += (ax + S.v * S.w) * dt; if (brake && pu * S.u < 0) S.u = 0; S.v += (ay - S.u * S.w) * dt; S.w += ((p.a * (Yf * cd + ff * sd) - p.b * Yr) / Iz - S.w * .35) * dt;
      if (c.hand && S.u > 6) S.w += clamp(c.steer || 0, -1, 1) * 2.2 * dt * clamp(1.2 - Math.abs(Math.atan2(S.v, S.u)) * 1.3, 0, 1); // เบรกหลังพร้อมหักเลี้ยว = ท้ายกวาดออก แต่ไม่หมุนรอบตัว
      { // ดริฟต์แบบเกม: ดึงเบรกหลังให้ท้ายออก แล้วกดคันเร่งค้างเลี้ยงต่อได้  หักเข้า = มุมมากขึ้น หักสวนหรือถอนคันเร่ง = คืนตัว  ความเร็วแทบไม่ตก
        const be = Math.atan2(S.v, S.u), mag = Math.abs(be), on = S.drift; if (S.u > 6 && c.hand && mag > .14) S.drift = 1; else if (S.u < 5 || mag < .1 && !c.hand) S.drift = 0;
        if (S.drift) { const v0 = on ? sp : Math.hypot(S.u, S.v), dir = -Math.sign(be), st = clamp(c.steer || 0, -1, 1) * dir, hold = c.hand || gas > .2 && !brake, tgt = hold ? clamp(.3 + st * (st > 0 ? .38 : .7), 0, .68) : 0, r = clamp((tgt - mag) * 5, -2.4, 2.8), v = Math.max(0, v0 + ((gas > .2 ? .5 : -1.8) - brake * 6.5 - G * q.rise * al * .5 - (out ? 2 : 0)) * dt), m = mag + r * dt;
          S.w += (dir * (mu * G * (.7 + .5 * Math.max(0, st)) / Math.max(v, 6) + r) - S.w) * Math.min(1, dt * 14); S.u = v * Math.cos(m); S.v = -dir * v * Math.sin(m); } }
      if (!c.hand && !S.drift && S.u > 6) { // ตัวช่วยทรงตัว: ท้ายเริ่มออกเกิน 6 องศา หรือหมุนเร็วกว่าที่ยางรับไหว ก็ดึงกลับ  ดึงเบรกมือ = ปิด ให้ดริฟต์ได้
        const be = Math.atan2(S.v, S.u), ex = Math.sign(be) * Math.max(0, Math.abs(be) - .1), wm = 1.15 * (1 + .4 * S.tuck) * mu * G / S.u; S.w += ex * 26 * dt; S.w += (clamp(S.w, -wm, wm) - S.w) * Math.min(1, dt * 14); }
      if (k) { S.w = lerp(S.w, S.u * Math.tan(S.steer) / L, k * Math.min(1, dt * 20)); S.v = lerp(S.v, S.w * p.b, k * Math.min(1, dt * 20)); }
      S.ax += (ax - S.ax) * Math.min(1, dt * 9); S.ay += (ay - S.ay) * Math.min(1, dt * 9); S.slip = sp > 4 ? Math.max(Math.abs(af), Math.abs(ar)) : 0; if (!open) S.thr = S.lim ? 0 : gas; S.brk = brake;
      S.h += S.w * dt; const ch = Math.cos(S.h), sh = Math.sin(S.h); S.x += (sh * S.u + ch * S.v) * dt; S.z += (-ch * S.u + sh * S.v) * dt;
      // ขอบทาง: ราวกันตกหรือไหล่เขา
      const f = T.find(S.x, S.z, S.s); S.s = f.s; S.off = f.off; S.rise = f.rise; const rel = Math.atan2(Math.sin(S.h - Math.atan2(f.tx, -f.tz)), Math.cos(S.h - Math.atan2(f.tx, -f.tz))), ext = .84 * Math.abs(Math.cos(rel)) + 2.1 * Math.abs(Math.sin(rel)), lim = f.half + .66, o = Math.abs(S.off) + ext - lim; S.scrape = Math.max(0, S.scrape - dt * 5);
      if (o > 0) { const sd2 = Math.sign(S.off), nx = -f.tz * sd2, nz = f.tx * sd2; S.x -= nx * o; S.z -= nz * o; S.off -= sd2 * o; let vx = sh * S.u + ch * S.v, vz = -ch * S.u + sh * S.v; const vn = vx * nx + vz * nz; if (vn > 0) { if (vn > 3) S.drift = 0; if (vn > 1.2) { S.hit = Math.max(S.hit, vn); S.hits++; } S.scrape = 1; vx -= nx * vn * 1.25; vz -= nz * vn * 1.25; const V = Math.hypot(vx, vz), e = V > .1 ? Math.max(0, 1 - Math.min(.5 * vn, V) / V - .5 * dt) : 0; vx *= e; vz *= e; S.u = sh * vx - ch * vz; S.v = ch * vx + sh * vz; S.w *= .6; if (S.u > 0) { S.h -= clamp(rel, -.5, .5) * Math.min(.25, .05 + vn * .03); } } }
      if (S.s < 2) { const g = T.at(2), k = (g.x - S.x) * g.tx + (g.z - S.z) * g.tz; if (k > 0) { S.x += g.tx * k; S.z += g.tz * k; S.u = Math.max(0, S.u); } } // ถอยเลยต้นทางไม่ได้
    }
    const tmp = {};
    // เกียร์มือ: +1 ขึ้น -1 ลง  คืน false เมื่อสุดเกียร์  ลงเกียร์ได้ทุกความเร็ว
    // CVT: กดเกียร์ตอนอยู่ D = เข้า M ชั่วคราว 8 วินาทีแล้วกลับ D  อยู่ S = ล็อก M ไปจนกว่าจะเปลี่ยนคันเกียร์  Ativ ไม่มีแป้นหลังพวงมาลัย กดแล้วโยกไปช่อง M
    function pad(d) { const g = S.gear + d, w = Math.abs(S.u) / p.r * 9.549 * p.fd; if (S.lever === 'L' || g < 1 || g > 7 || d < 0 && w * p.gear[g - 1] > p.red - 100) return false; let k = 0; if (d > 0 && S.m && foot > .5) { k = S.rpm >= p.best ? 2 : S.rpm >= p.good ? 1 : 0; S.rate = { kind: 'shift', k }; push = [0, .4, 1][k]; } S.gear = g; S.m = 1; if (V.lever[2] === 'M') S.lever = 'M'; else back7 = S.lever === 'D' ? 8 : 0; return true; }
    function lever(x) { if (!V) return ''; S.lever = V.lever.includes(x) ? x : V.lever[(V.lever.indexOf(S.lever) + 1) % V.lever.length]; S.m = +(S.lever === 'M'); held = back7 = 0; return S.lever; }
    function shift(d) { if (V) return pad(d); const g = S.gear + d; if (!man || g < 0 || g > p.gear.length) return false; let k = 0; if (d > 0 && g > 1 && foot > .5 && !S.cut && !S.clutch) { k = S.lim || wind > 40 || S.rpm > p.red + 60 ? -1 : S.rpm >= p.best ? 2 : S.rpm >= p.good ? 1 : 0; S.rate = { kind: 'shift', k }; push = [0, .4, 1][k] || 0; } S.gear = g; S.cut = d > 0 ? k < 0 ? .22 : .13 : .08; eng = d < 0 && g ? 1 : 0; return true; }
    // ไฟเขียว: ให้คะแนนรอบตอนปล่อยตัวตามกราฟแรงบิดของรถ  รอบสูงไป = ล้อฟรี แรงเหวี่ยงส่งลงถนนได้น้อย
    function start() { const k = S.rpm > p.go[1] ? -1 : S.rpm >= p.go[0] ? 2 : S.rpm >= p.go[0] - 900 ? 1 : 0; kick = k < 0 ? 35 : 109; push = k === 2 ? 1.5 : 0; return S.rate = { kind: 'go', k }; }
    return { S, place, shift, lever, start, idle(dt, gas) { spinFree(dt, gas); }, set manual(v) { man = V ? 0 : v; }, set wet(v) { wet = v; }, step(dt, c) { const n = Math.max(1, Math.ceil(dt * 120)); for (let i = 0; i < n; i++) sub(dt / n, c); } };
  }
  // คนขับอัตโนมัติ ใช้ทดสอบ: มองไปข้างหน้า เบรกตามรัศมีโค้ง
  function pilot(T, S, skill = .82) {
    const q = {}, a = {}, b = {}; let lim = 60; const look = 5 + Math.abs(S.u) * .55; T.at(S.s + look / T.step, q); const d = Math.atan2(q.x - S.x, -(q.z - S.z)) - S.h, e = Math.atan2(Math.sin(d), Math.cos(d));
    for (let m = 0; m < 75; m += 4) { T.at(S.s + (m - 7) / T.step, a); T.at(S.s + (m + 7) / T.step, b); const t = Math.abs(Math.atan2(a.tx * b.tz - a.tz * b.tx, a.tx * b.tx + a.tz * b.tz)) / 14, v = Math.sqrt(S.p.mu * G * skill / Math.max(t, .002)); lim = Math.min(lim, Math.sqrt(v * v + 2 * 5.5 * Math.max(0, m - 3))); }
    return { steer: clamp(e * 2.6, -1, 1), gas: S.u < lim - .5 ? 1 : S.u < lim ? .4 : 0, brake: S.u > lim + .8 ? clamp((S.u - lim) / 4, .2, 1) : 0 };
  }
  root.SingRide = { rev, CARS, draft, help, torque, power: p => r => torque(r, p) * r / 7127, track, spec, ride, pilot };
})(typeof window === 'undefined' ? globalThis : window);
