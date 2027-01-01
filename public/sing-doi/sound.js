/* เสียงสังเคราะห์ทั้งหมด: เครื่อง ท่อ ยาง ลม ฝน ชน  เริ่มได้หลังผู้เล่นแตะจอเท่านั้น */
(root => {
  const RPM = [850, 1400, 2200, 3200, 4300, 5400, 6600];
  function engine(sr, rpm, load, pipe) { // คืนเสียงวนต่อกันสนิทที่รอบนี้
    let sd = rpm * 7 + load * 3 + 1 | 0; const rnd = () => { sd = Math.imul(sd ^ sd >>> 15, 1 | sd) + 0x6D2B79F5 | 0; return ((sd ^ sd >>> 14) >>> 0) / 4294967296; }, cyc = 120 / rpm, nc = Math.max(8, Math.round(1.4 / cyc)), N = Math.round(nc * cyc * sr), st = N / nc, ex = new Float32Array(N), inn = new Float32Array(N), tk = new Float32Array(N);
    const cg = [1, .84, 1.1, .92], dl = [0, .24, .1, .36], jit = rpm < 1200 ? .16 : load ? .05 : .12, add = (b, t, len, f) => { const a = Math.ceil(t); for (let i = 0; i < len; i++) b[((a + i) % N + N) % N] += f(a + i - t); };
    for (let c = 0; c < nc; c++) for (let k = 0; k < 4; k++) { const t = (c + k / 4) * st + dl[k] * sr / 1000 + (rnd() - .5) * st * .004, g = cg[k] * (1 + (rnd() - .5) * 2 * jit) * (load ? 1 : .42), w = st * .02 + sr * .0004, hs = load ? .32 : .18;
      add(ex, t, Math.ceil(w * 14), n => { const x = n / w, y = (n - w * 4) / (w * 1.6); return g * (x * Math.exp(1 - x) * (1 + (rnd() - .5) * 2 * hs) - (y > 0 ? .38 * y * Math.exp(1 - y) : 0)); });
      const iw = st / 4; add(inn, t + st * .11, Math.ceil(iw), n => g * Math.sin(Math.PI * Math.min(1, n / iw)) ** 2 * (1 + (rnd() - .5) * .5));
      for (let v = 0; v < 4; v++) { const a = (.5 + rnd() * .5) * (v % 2 ? .6 : 1); add(tk, t + st * (.03 + v * .061), sr * .004 | 0, n => a * (rnd() * 2 - 1) * Math.exp(-n / (sr * .0007))); } }
    const two = f => { for (let p = 0; p < 2; p++) for (let i = 0; i < N; i++) f(i, p); }; // วนสองรอบให้ตัวกรองเข้าที่ รอยต่อจึงเรียบ
    const bq = (b, type, fc, Q) => { const w = 2 * Math.PI * Math.min(fc, sr * .45) / sr, c = Math.cos(w), al = Math.sin(w) / 2 / Q, a0 = 1 + al, B = type === 'lp' ? [(1 - c) / 2, 1 - c, (1 - c) / 2] : type === 'hp' ? [(1 + c) / 2, -1 - c, (1 + c) / 2] : [al, 0, -al], o = new Float32Array(N); let x1 = 0, x2 = 0, y1 = 0, y2 = 0; two(i => { const x = b[i], y = (B[0] * x + B[1] * x1 + B[2] * x2 + 2 * c * y1 - (1 - al) * y2) / a0; x2 = x1; x1 = x; y2 = y1; y1 = y; o[i] = y; }); return o; };
    const D = Math.round(sr * .0146), R = pipe ? .5 : .34, line = new Float32Array(D), px = new Float32Array(N); let p = 0, lp = 0; two(i => { lp += (line[p] - lp) * .35; const y = ex[i] - R * lp; line[p] = y; p = (p + 1) % D; px[i] = y; }); // คลื่นสะท้อนในท่อยาวราว 3.6 ม.
    const main = bq(bq(px, 'lp', pipe ? 1500 + load * 1500 : 760 + load * 700 + rpm * .08, .75), 'hp', 150, .6), body = bq(px, 'bp', pipe ? 118 : 92, 1.6), edge = bq(px, 'bp', pipe ? 1150 : 820, .8), i1 = bq(inn, 'bp', 235, 1.8), i2 = bq(inn, 'bp', 510 + rpm * .03, 2.4), me = bq(tk, 'bp', 3100, .9), o = new Float32Array(N);
    const ki = load * (pipe ? .35 : .5), km = .22 + .3 * rpm / 6500; let e = 0; for (let i = 0; i < N; i++) { o[i] = main[i] + body[i] * (pipe ? .3 : .16) + edge[i] * (pipe ? 1.5 : .8) + (i1[i] + i2[i] * .9) * ki + me[i] * km * (pipe ? .7 : 1); e += o[i] * o[i]; }
    e = .17 / Math.sqrt(e / N); for (let i = 0; i < N; i++) o[i] = Math.tanh(o[i] * e * 1.5) / 1.5; return o; }
root.SingSound = () => {
  let A, out, n = {}, on = true;
  function start() {
    if (A) { A.resume(); return; } const C = window.AudioContext || window.webkitAudioContext; if (!C) return; A = new C(); out = A.createGain(); out.gain.value = on ? .7 : 0; const cp = A.createDynamicsCompressor(); out.connect(cp); cp.connect(A.destination);
    const nb = A.createBuffer(1, A.sampleRate * 2, A.sampleRate), d = nb.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; n.nb = nb;
    const gain = (v, to) => { const g = A.createGain(); g.gain.value = v; g.connect(to); return g; }, filt = (t, f, q, to) => { const b = A.createBiquadFilter(); b.type = t; b.frequency.value = f; b.Q.value = q; b.connect(to); return b; }, hiss = to => { const s = A.createBufferSource(); s.buffer = nb; s.loop = true; s.connect(to); s.start(); };
    n.eng = gain(0, out); n.fl = gain(1, n.eng);
    n.sq = gain(0, out); hiss(n.sqF = filt('bandpass', 950, 7, n.sq)); n.wi = gain(0, out); hiss(filt('lowpass', 520, .4, n.wi)); n.ra = gain(0, out); hiss(filt('highpass', 2600, .3, n.ra)); n.sc = gain(0, out); hiss(filt('bandpass', 2300, 2.5, n.sc));
  }
  /* เสียงเครื่อง: ต่อจังหวะจุดระเบิดทีละสูบ (1-3-4-2 ทุก 180 องศา) ผ่านเฮดเดอร์ยาวไม่เท่ากัน ท่อ หม้อพัก ไอดี และเสียงวาล์วกับโซ่ราวลิ้น
     ทำเป็นวงเสียงหลายรอบเครื่อง แล้วไล่ผสมตามรอบจริงกับคันเร่ง  ไม่ใช่เสียงอัดจากรถจริง */
  let made = -1, prev = 0, pops = 0;
  function build(pipe) { if (made === pipe) return; made = pipe; const old = n.lay; n.lay = []; let q = RPM.flatMap((_, i) => [[i, 1], [i, 0]]); const go = () => { if (made !== pipe) return; const e = q.shift(); if (!e) { old?.forEach(l => { l.s.stop(); l.g.disconnect(); }); return; } const d = engine(A.sampleRate, RPM[e[0]], e[1], pipe), b = A.createBuffer(1, d.length, A.sampleRate); b.getChannelData(0).set(d); const s = A.createBufferSource(), g = A.createGain(); s.buffer = b; s.loop = true; g.gain.value = 0; s.connect(g); g.connect(n.fl); s.start(); n.lay.push({ i: e[0], on: e[1], s, g }); setTimeout(go, 0); }; old?.forEach(l => set(l.g.gain, 0, .1)); go(); }
  function crack(v) { const s = A.createBufferSource(), g = A.createGain(), f = A.createBiquadFilter(), t = A.currentTime; s.buffer = n.nb; f.type = 'bandpass'; f.frequency.value = 260 + Math.random() * 500; f.Q.value = .8; g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.001, t + .07); s.connect(f); f.connect(g); g.connect(n.eng); s.start(t, Math.random()); s.stop(t + .09); }
  const set = (p, v, t = .05) => p.setTargetAtTime(v, A.currentTime, t);
  function update(S, { pipe, rain, mute }) {
    if (!A) return; const k = mute ? 0 : 1, sp = Math.abs(S.u), r = Math.max(700, S.rpm), on2 = S.cut || S.lim ? 0 : S.thr; build(+!!pipe);
    const x = Math.log(r); for (const l of n.lay || []) { const a = l.i ? Math.log(RPM[l.i - 1]) : -1e9, b = Math.log(RPM[l.i]), c = l.i < RPM.length - 1 ? Math.log(RPM[l.i + 1]) : 1e9, w = x <= a || x >= c ? 0 : x < b ? (l.i ? (x - a) / (b - a) : 1) : l.i < RPM.length - 1 ? (c - x) / (c - b) : 1; set(l.s.playbackRate, r / RPM[l.i], .012); set(l.g.gain, Math.sin(w * Math.PI / 2) * Math.sqrt(l.on ? on2 : 1 - on2), .018); }
    set(n.eng.gain, k * (pipe ? .95 : .62) * (.42 + .5 * r / 6300) * (.5 + .5 * on2), .03);
    if (k && pipe && prev > .5 && on2 < .1 && r > 3600) pops = S.lim ? 1 : 2 + Math.random() * 4 | 0; prev = on2; if (pops && Math.random() < .22) { pops--; crack(.25 + Math.random() * .3); }
    set(n.sq.gain, k * Math.min(.5, Math.max(0, S.slip - .13) * 2.4 + (sp < 12 ? S.spin * .2 : 0)) * (rain ? .35 : 1)); set(n.sqF.frequency, 820 + S.slip * 500 + sp * 5); set(n.wi.gain, k * Math.min(.5, sp * sp * .0005)); set(n.ra.gain, k * (rain ? .05 : 0), .5); set(n.sc.gain, k * S.scrape * Math.min(.35, sp * .03));
  }
  function thud(v) { if (!A) return; const s = A.createBufferSource(), g = A.createGain(), f = A.createBiquadFilter(); s.buffer = n.nb; f.type = 'lowpass'; f.frequency.value = 260; g.gain.setValueAtTime(Math.min(1, v * .12), A.currentTime); g.gain.exponentialRampToValueAtTime(.001, A.currentTime + .3); s.connect(f); f.connect(g); g.connect(out); s.start(); s.stop(A.currentTime + .32); }
  function beep(f, l = .16) { if (!A) return; const o = A.createOscillator(), g = A.createGain(); o.frequency.value = f; g.gain.setValueAtTime(.16, A.currentTime); g.gain.exponentialRampToValueAtTime(.001, A.currentTime + l); o.connect(g); g.connect(out); o.start(); o.stop(A.currentTime + l); }
  return { start, update, thud, beep, get on() { return on; }, toggle() { on = !on; if (A) set(out.gain, on ? .7 : 0); return on; } };
};
root.SingSound.engine = engine;
})(typeof window === 'undefined' ? globalThis : window);
