/* เสียงบรรยากาศ สังเคราะห์ในเครื่องทั้งหมด ไม่มีไฟล์เสียง
   ฝนเบา ฝนหนัก พายุ ลม หมอก นกตอนเช้า จักจั่นกลางวัน จิ้งหรีดกับนกฮูกกลางคืน กระดิ่งควาย */
window.KrokSound = (A, out, noise) => {
  const R = Math.random, cl = (v, a, b) => Math.min(b, Math.max(a, v)), ramp = (a, b, v) => { v = cl((v - a) / (b - a), 0, 1); return v * v * (3 - 2 * v); };
  const gain = (v, to) => { const g = A.createGain(); g.gain.value = v; g.connect(to); return g; };
  const filt = (type, f, q, to) => { const b = A.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q; b.connect(to); return b; };
  const set = (p, v, t = .5) => p.setTargetAtTime(v, A.currentTime, t);

  const bus = gain(0, out);              // เงียบตอนพัก
  const far = filt('lowpass', 16000, .3, bus); // เสียงไกล ๆ อู้ลงเมื่อหมอกหรือฝนหนา
  const echo = A.createDelay(1), wet = gain(0, bus); echo.delayTime.value = .31; echo.connect(wet); const fb = gain(.38, echo); echo.connect(fb);

  // เสียงต่อเนื่องจาก noise ก้อนเดียว
  const layer = (type, f, q, to) => { const g = gain(0, to), b = filt(type, f, q, g); noise.connect(b); return { g: g.gain, f: b.frequency }; };
  const hiss = layer('highpass', 3800, .3, bus), pour = layer('bandpass', 950, .35, bus), roar = layer('lowpass', 260, .4, bus);
  const wind = layer('bandpass', 320, 1.6, bus), whis = layer('bandpass', 780, 9, bus);
  const cic = gain(0, far), am = gain(.5, cic), lfo = A.createOscillator(), depth = gain(.5, am.gain); lfo.frequency.value = 43; lfo.connect(depth); lfo.start(); noise.connect(filt('bandpass', 4700, 14, am));

  function note(f, to, t, d, g, { type = 'sine', pan = 0, dest = far, a = .008 } = {}) {
    const w = A.currentTime + t, o = A.createOscillator(), v = A.createGain(); o.type = type;
    o.frequency.setValueAtTime(f, w); if (to !== f) o.frequency.exponentialRampToValueAtTime(to, w + d);
    v.gain.setValueAtTime(.0001, w); v.gain.exponentialRampToValueAtTime(g, w + a); v.gain.exponentialRampToValueAtTime(.0001, w + d);
    o.connect(v); if (pan && A.createStereoPanner) { const p = A.createStereoPanner(); p.pan.value = pan; v.connect(p).connect(dest); } else v.connect(dest);
    o.start(w); o.stop(w + d + .02); return v;
  }
  const side = () => R() * 1.6 - .8;
  const bird = () => { const p = side(), b = 2300 + R() * 1500, k = R();
    if (k < .4) for (let i = 0; i < 3; i++) note(b * 1.25, b, i * .16, .12, .05, { pan: p });
    else if (k < .75) { note(b, b * 1.35, 0, .14, .05, { pan: p }); note(b * 1.3, b * .9, .18, .22, .045, { pan: p }); }
    else for (let i = 0; i < 7; i++) note(b * (i % 2 ? 1.15 : 1), b, i * .065, .05, .035, { pan: p }); };
  const cricket = () => { const p = side(), f = 4100 + R() * 500; for (let i = 0; i < 3; i++) note(f, f, i * .055, .04, .028, { pan: p }); };
  const owl = () => { const p = side(); note(395, 350, 0, .3, .07, { pan: p, a: .06 }); note(400, 330, .5, .6, .085, { pan: p, a: .09 }); };
  const drip = g => { const f = 900 + R() * 1300; note(f, f * 1.7, 0, .07, g, { pan: side(), dest: bus, a: .003 }).connect(echo); };
  const patter = g => note(1500 + R() * 2500, 700, 0, .03, g, { pan: side(), dest: bus, a: .002 });
  const clonk = (g, p) => { const f = 610 + R() * 30; note(f, f, 0, .28, g, { type: 'triangle', pan: p, dest: bus, a: .003 }); note(f * 1.51, f * 1.5, 0, .16, g * .6, { pan: p, dest: bus, a: .003 }); note(f * 2.7, f * 2.7, 0, .06, g * .35, { pan: p, dest: bus, a: .002 }); };

  // เสียงเตือนของอุปสรรคที่เดินตัดหน้า
  function cue(k, g, pan) {
    const o = { pan, dest: bus };
    if (k === 'engine') note(72 + R() * 8, 66, 0, .2, g * .8, { ...o, type: 'sawtooth', a: .03 });
    else if (k === 'thump') note(78, 38, 0, .3, g * 2, o);
    else if (k === 'step') for (let i = 0; i < 2; i++) note(190, 90, i * .13, .07, g * 1.2, { ...o, type: 'triangle', a: .003 });
    else if (k === 'croak') for (let i = 0; i < 4; i++) note(230, 170, i * .05, .045, g, { ...o, type: 'square', a: .004 });
    else if (k === 'air') note(1250 + R() * 500, 1700, 0, .35, g * .45, { ...o, a: .1 });
    else if (k === 'splash') note(420 + R() * 200, 1100, 0, .1, g, o);
    else clonk(g, pan);
  }
  // ฟ้าร้อง d = 0 ใกล้ (เปรี้ยงแล้วครืน) ถึง 1 ไกล (มาช้าและทุ้ม)
  function thunder(d = R()) {
    const w = A.currentTime + .12 + d * 2.4, n = 3.2 + d * 2, g = gain(0, bus), f = filt('lowpass', 1800 - d * 1500, .5, g), pk = .6 - d * .3; noise.connect(f);
    g.gain.setValueAtTime(0, w); g.gain.linearRampToValueAtTime(pk, w + .03 + d * .5);
    for (let t = .35 + d * .5, v = pk; t < n - .4; t += .3 + R() * .3) { v *= .72; g.gain.linearRampToValueAtTime(v * (.45 + R() * .55), w + t); }
    g.gain.linearRampToValueAtTime(0, w + n); f.frequency.setValueAtTime(1800 - d * 1500, w); f.frequency.exponentialRampToValueAtTime(110, w + n);
    setTimeout(() => { try { noise.disconnect(f); g.disconnect(); } catch {} }, (n + 4) * 1000);
  }

  let gust = 0, bell = 0, clock = 0;
  // s = {on, rain, fog, thunder, sun องศา, up 0-1 ใกล้ยอด, buf: {d เมตร, x} | null}
  function tick(dt, s) {
    if (!(dt > 0)) return; clock += dt;
    set(bus.gain, s.on ? 1.9 : 0, .15); if (!s.on) return;
    const r = s.rain >= .2 ? .25 + .75 * ramp(.2, 5, s.rain) : 0, heavy = s.rain >= .2 ? ramp(1, 5, s.rain) : 0, dry = 1 - Math.min(1, r * 1.6), storm = s.thunder ? 1 : 0, hit = p => R() < dt * p;
    set(hiss.g, r * .075); set(pour.g, heavy * .34); set(roar.g, heavy * .3 + storm * .12);
    if (r) { if (hit(5 + r * 9)) patter(.02 + .03 * (1 - heavy)); }
    if (hit(storm ? .45 : .12)) gust = 1; gust *= Math.exp(-dt / 1.6); // ลมกระโชก
    const calm = .035 + .07 * s.up + heavy * .06;
    set(wind.g, calm + gust * (storm ? .55 : .1), .6); set(wind.f, 230 + 160 * s.up + gust * 330 + 40 * Math.sin(clock * .5), .5);
    set(whis.g, s.fog * .16 * (.6 + .4 * Math.sin(clock * .37)) + storm * gust * .3, .8); set(whis.f, 520 + 170 * Math.sin(clock * .23) + gust * 260, .8);
    set(far.frequency, 16000 * Math.pow(.07, Math.max(s.fog, heavy * .7))); set(wet.gain, s.fog * .55);
    if (s.fog > .2 && hit(1.1 * s.fog)) drip(.075);
    const h = s.sun;
    if (hit(1.1 * ramp(-6, 2, h) * (1 - .8 * ramp(18, 40, h)) * dry)) bird();
    set(cic.gain, .5 * ramp(22, 36, h) * dry * (.35 + .65 * Math.max(0, Math.sin(clock * .45))), .7);
    const night = 1 - ramp(-10, -2, h);
    if (hit(2.6 * night * dry)) cricket(); if (hit(.07 * night * dry)) owl();
    if (s.buf && (bell -= dt) <= 0) { const n = 1 - s.buf.d / 34; cue(s.buf.cue, .05 + .2 * n * n, cl(s.buf.x / 4, -.8, .8)); bell = s.buf.cue === 'engine' ? .16 : .42 + R() * .5; }
  }
  return { tick, thunder, bird, cricket, owl };
};
