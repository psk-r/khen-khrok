/* เสียงสังเคราะห์ทั้งหมด: เครื่อง ท่อ ยาง ลม ฝน ชน  เริ่มได้หลังผู้เล่นแตะจอเท่านั้น */
window.SingSound = () => {
  let A, out, n = {}, on = true;
  function start() {
    if (A) { A.resume(); return; } const C = window.AudioContext || window.webkitAudioContext; if (!C) return; A = new C(); out = A.createGain(); out.gain.value = on ? .7 : 0; const cp = A.createDynamicsCompressor(); out.connect(cp); cp.connect(A.destination);
    const nb = A.createBuffer(1, A.sampleRate * 2, A.sampleRate), d = nb.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; n.nb = nb;
    const gain = (v, to) => { const g = A.createGain(); g.gain.value = v; g.connect(to); return g; }, filt = (t, f, q, to) => { const b = A.createBiquadFilter(); b.type = t; b.frequency.value = f; b.Q.value = q; b.connect(to); return b; }, hiss = to => { const s = A.createBufferSource(); s.buffer = nb; s.loop = true; s.connect(to); s.start(); };
    n.eng = gain(0, out); n.lp = filt('lowpass', 700, .8, n.eng); const sh = A.createWaveShaper(), cv = new Float32Array(1024); for (let i = 0; i < 1024; i++) { const x = i / 512 - 1; cv[i] = Math.tanh(x * 2.6) ; } sh.curve = cv; sh.connect(n.lp);
    n.osc = [[.5, 'triangle', .5], [1, 'sawtooth', .34], [2, 'sawtooth', .16], [3, 'square', .05]].map(([m, t, v]) => { const o = A.createOscillator(); o.type = t; o.detune.value = (Math.random() - .5) * 9; o.connect(gain(v, sh)); o.start(); return [o, m]; });
    n.ex = gain(0, out); hiss(n.exF = filt('bandpass', 180, 1.2, n.ex)); n.sq = gain(0, out); hiss(n.sqF = filt('bandpass', 950, 7, n.sq)); n.wi = gain(0, out); hiss(filt('lowpass', 520, .4, n.wi)); n.ra = gain(0, out); hiss(filt('highpass', 2600, .3, n.ra)); n.sc = gain(0, out); hiss(filt('bandpass', 2300, 2.5, n.sc));
  }
  const set = (p, v, t = .05) => p.setTargetAtTime(v, A.currentTime, t);
  function update(S, { pipe, rain, mute }) {
    if (!A) return; const f = S.rpm / 30, k = mute ? 0 : 1, sp = Math.abs(S.u), load = S.cut ? .25 : .35 + S.thr * .65; for (const [o, m] of n.osc) set(o.frequency, f * m, .03); set(n.lp.frequency, (pipe ? 480 : 340) + S.rpm * (pipe ? .32 : .2) * load + S.thr * 500); set(n.eng.gain, k * (pipe ? .3 : .19) * load); set(n.exF.frequency, f * 1.5); set(n.ex.gain, k * (pipe ? .5 : .14) * load);
    set(n.sq.gain, k * Math.min(.5, Math.max(0, S.slip - .13) * 2.4 + (sp < 12 ? S.spin * .2 : 0)) * (rain ? .35 : 1)); set(n.sqF.frequency, 820 + S.slip * 500 + sp * 5); set(n.wi.gain, k * Math.min(.5, sp * sp * .0005)); set(n.ra.gain, k * (rain ? .05 : 0), .5); set(n.sc.gain, k * S.scrape * Math.min(.35, sp * .03));
  }
  function thud(v) { if (!A) return; const s = A.createBufferSource(), g = A.createGain(), f = A.createBiquadFilter(); s.buffer = n.nb; f.type = 'lowpass'; f.frequency.value = 260; g.gain.setValueAtTime(Math.min(1, v * .12), A.currentTime); g.gain.exponentialRampToValueAtTime(.001, A.currentTime + .3); s.connect(f); f.connect(g); g.connect(out); s.start(); s.stop(A.currentTime + .32); }
  function beep(f, l = .16) { if (!A) return; const o = A.createOscillator(), g = A.createGain(); o.frequency.value = f; g.gain.setValueAtTime(.16, A.currentTime); g.gain.exponentialRampToValueAtTime(.001, A.currentTime + l); o.connect(g); g.connect(out); o.start(); o.stop(A.currentTime + l); }
  return { start, update, thud, beep, get on() { return on; }, toggle() { on = !on; if (A) set(out.gain, on ? .7 : 0); return on; } };
};
