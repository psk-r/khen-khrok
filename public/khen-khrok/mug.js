/* หน้าคนเข็นตอนหันมาหากล้อง: 0 = ยิ้ม, 1-5 = ระดับความหอบ (5 = วิญญาณหลุด), 6 = เก๊กหล่อ, 7 = เก๊กสวย
   ตัวละครหันหน้าไปทาง -z หน้าเป็นแผ่นโค้งวาดด้วย canvas ติดหน้าหัว */
window.KrokMug = (T, { M, mesh, box, cyl, ico }, b) => {
  const PI = Math.PI, INK = '#2a1712';
  const draw = (lv, w) => {
    const c = document.createElement('canvas'); c.width = 320; c.height = 256; const x = c.getContext('2d'); x.lineCap = x.lineJoin = 'round';
    const el = (px, py, rx, ry, f, r = 0) => { x.beginPath(); x.ellipse(px, py, rx, ry, r, 0, 7); x.fillStyle = f; x.fill(); };
    const ln = (w, col, ...p) => { x.beginPath(); x.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) x.lineTo(p[i], p[i + 1]); x.lineWidth = w; x.strokeStyle = col; x.stroke(); };
    const arc = (px, py, r, a, z, w = 11) => { x.beginPath(); x.arc(px, py, r, a, z); x.lineWidth = w; x.strokeStyle = INK; x.stroke(); };
    const drop = (px, py, k) => { x.beginPath(); x.moveTo(px, py - 26 * k); x.quadraticCurveTo(px + 20 * k, py + 4 * k, px, py + 14 * k); x.quadraticCurveTo(px - 20 * k, py + 4 * k, px, py - 26 * k); x.fillStyle = '#9fdcff'; x.fill(); x.lineWidth = 3; x.strokeStyle = '#fff'; x.stroke(); };
    const own = '#' + new T.Color(w.skin).lerp(new T.Color('#ffd9a8'), .16).getHexString();
    el(160, 128, 150, 122, [own, '#cd7d4c', '#d86a45', '#e2513c', '#d8432f', '#c9d3d6', own, own][lv]);
    // ฟัน: เด็กมีแค่ฟันกระต่ายสองซี่ คุณตาฟันหลอหนึ่งซี่ คนอื่นครบแถว  (ty = ขอบบนของปากตรงกลาง)
    const teeth = (tx, y, tw, th, ty = y) => { const cx = tx + tw / 2, k = th / 36; x.fillStyle = '#fff';
      if (w.kid) { for (const s of [-1, 1]) { x.beginPath(); x.roundRect(cx + (s < 0 ? -20 : 1) * k, ty - 4, 19 * k, 30 * k + 4, [0, 0, 6, 6]); x.fill(); } }
      else { if (w.old && !w.f) th *= 1.5; x.fillRect(tx, y, tw, th); for (const d of w.old && !w.f ? [-51, -25, 0, 25, 50] : [-30, 0, 30]) ln(3, '#c9b9b0', cx + d, y, cx + d, y + th); if (w.old && !w.f) { x.fillStyle = '#4a1212'; x.fillRect(cx + 1, y, 23, th + 2); } } };
    const L = 98, R = 222;
    if (lv === 0) {
      for (const p of [L, R]) { arc(p, 104, 27, PI * 1.08, PI * 1.92, 13); el(p + (p < 160 ? -26 : 26), 142, 25, 16, '#f0776acc'); }
      x.beginPath(); x.moveTo(92, 146); x.quadraticCurveTo(160, 168, 228, 146); x.quadraticCurveTo(216, 226, 160, 228); x.quadraticCurveTo(104, 226, 92, 146); x.fillStyle = '#6b1a1a'; x.fill(); x.save(); x.clip(); el(160, 226, 40, 24, '#ff7d86'); teeth(80, 140, 160, 36, 158); x.restore();
    } else if (lv === 6) {
      // แว่นดำ ยิ้มมุมปาก ฟันวิ้ง
      ln(15, INK, 58, 66, 128, 74); ln(15, INK, 192, 62, 262, 42);
      for (const p of [L, R]) { x.beginPath(); x.moveTo(p - 48, 86); x.lineTo(p + 48, 86); x.quadraticCurveTo(p + 46, 140, p, 144); x.quadraticCurveTo(p - 46, 140, p - 48, 86); x.fillStyle = '#15131f'; x.fill(); ln(9, '#7f8fd0', p - 24, 98, p - 34, 118); ln(6, '#7f8fd0', p - 6, 98, p - 18, 122); }
      ln(12, '#15131f', 130, 92, 190, 92); x.beginPath(); x.moveTo(118, 190); x.quadraticCurveTo(176, 206, 224, 166); x.quadraticCurveTo(214, 226, 158, 216); x.quadraticCurveTo(130, 210, 118, 190); x.fillStyle = w.kid ? '#6b1a1a' : '#fff'; x.fill(); if (w.kid || w.old && !w.f) { x.save(); x.clip(); if (w.kid) teeth(118, 180, 106, 40, 196); else { x.fillStyle = '#4a1212'; for (const d of [138, 160, 180, 200]) ln(3, '#c9b9b0', d, 180, d - 3, 224); x.fillStyle = '#4a1212'; x.fillRect(161, 170, 18, 60); } x.restore(); x.beginPath(); x.moveTo(118, 190); x.quadraticCurveTo(176, 206, 224, 166); x.quadraticCurveTo(214, 226, 158, 216); x.quadraticCurveTo(130, 210, 118, 190); } x.lineWidth = 7; x.strokeStyle = INK; x.stroke();
      x.fillStyle = '#fff'; x.beginPath(); for (let i = 0; i < 8; i++) { const a = i * PI / 4, r = i % 2 ? 6 : 27; x.lineTo(226 + Math.cos(a) * r, 176 + Math.sin(a) * r); } x.fill();
    } else if (lv === 7) {
      // ขนตางอน ขยิบตา ปากแดง
      el(L - 22, 156, 30, 18, '#ff6f91aa'); el(R + 22, 156, 30, 18, '#ff6f91aa'); x.beginPath(); x.arc(L, 98, 46, PI * 1.2, PI * 1.8); x.lineWidth = 7; x.strokeStyle = INK; x.stroke(); x.beginPath(); x.arc(R, 98, 46, PI * 1.2, PI * 1.8); x.stroke();
      el(L, 112, 30, 32, '#fff'); el(L + 3, 114, 19, 23, '#5a2f1c'); el(L + 9, 104, 8, 9, '#fff'); el(L - 4, 124, 4, 5, '#fff'); x.beginPath(); x.arc(L, 112, 32, PI, PI * 2); x.lineWidth = 11; x.strokeStyle = INK; x.stroke(); for (const a of [-2.95, -2.6, -2.25]) ln(8, INK, L + Math.cos(a) * 32, 112 + Math.sin(a) * 32, L + Math.cos(a) * 54, 112 + Math.sin(a) * 52);
      x.beginPath(); x.arc(R, 100, 30, PI * .1, PI * .9); x.lineWidth = 12; x.stroke(); for (const a of [.35, .8, 1.25]) ln(8, INK, R + Math.cos(a) * 30, 100 + Math.sin(a) * 30, R + Math.cos(a) * 50, 100 + Math.sin(a) * 48);
      x.fillStyle = '#e0143c'; x.beginPath(); x.moveTo(122, 194); x.quadraticCurveTo(142, 172, 160, 184); x.quadraticCurveTo(178, 172, 198, 194); x.quadraticCurveTo(160, 232, 122, 194); x.fill(); ln(5, '#8a0a24', 126, 194, 160, 199, 194, 194); el(150, 208, 10, 4, '#ff8fa6'); el(214, 178, 5, 5, INK);
    } else {
      // คิ้วตก ตาตามระดับ
      ln(11, INK, L - 30, 76 + lv * 2, L + 20, 62 - lv); ln(11, INK, R + 30, 76 + lv * 2, R - 20, 62 - lv);
      for (const p of [L, R]) {
        const s = p < 160 ? 1 : -1;
        if (lv === 1) { el(p, 108, 22, 25, '#fff'); el(p + 3, 112, 11, 13, INK); }
        else if (lv === 2) { el(p, 108, 25, 27, '#fff'); el(p, 100, 9, 10, INK); ln(6, '#a5402c', p - 22, 140, p + 20, 144); }
        else if (lv === 3) { ln(13, INK, p - 24 * s, 88, p + 20 * s, 108, p - 24 * s, 128); }
        else if (lv === 4) { el(p, 108, 32, 32, '#fff'); x.beginPath(); for (let a = 0; a < 17; a += .2) x.lineTo(p + Math.cos(a * s) * a * 1.65, 108 + Math.sin(a * s) * a * 1.65); x.lineWidth = 6; x.strokeStyle = INK; x.stroke(); }
        else { ln(14, INK, p - 22, 86, p + 22, 130); ln(14, INK, p + 22, 86, p - 22, 130); }
        if (lv === 3 || lv === 4) el(p - s * 26, 152, 26, 17, '#ff2f2faa');
      }
      const mw = [0, 17, 33, 46, 58, 44][lv], mh = [0, 20, 26, 34, 42, 24][lv], my = [0, 176, 180, 184, 188, 190][lv];
      el(160, my, mw, mh, '#5c1414'); if (lv > 1 && lv < 5) { x.save(); x.beginPath(); x.ellipse(160, my, mw, mh, 0, 0, 7); x.clip(); el(160, my + mh, mw * .7, mh * .8, '#ff7d86'); teeth(160 - mw, my - mh, mw * 2, mh * .5); x.restore(); }
      if (lv === 5) for (let i = 0; i < 5; i++) ln(6, '#7f93a8', 112 + i * 24, 14, 112 + i * 24, 40 + (i % 2) * 12);
      if (lv < 5) drop(268, 82, .7 + lv * .16); if (lv > 1 && lv < 5) drop(48, 96, .5 + lv * .16); if (lv > 3) drop(160, 34, 1);
    }
    // วัยกับเพศ: ริ้วรอย คิ้วขาว หนวด แว่น กระ ขนตา
    if (w.old) { const wr = '#7a432888'; for (let i = 0; i < 3; i++) { x.beginPath(); x.arc(160, 74 + i * 12, 88, PI * 1.3, PI * 1.7); x.lineWidth = 4; x.strokeStyle = wr; x.stroke(); } for (const s of [-1, 1]) { ln(4, wr, 160 + s * 92, 112, 160 + s * 114, 104); ln(4, wr, 160 + s * 92, 120, 160 + s * 114, 124); ln(5, wr, 160 + s * 52, 140, 160 + s * 76, 172); } }
    if (w.old && !w.f) { for (const s of [-1, 1]) { ln(17, '#f4f1ea', 160 + s * 32, 66, 160 + s * 92, 74); x.beginPath(); x.moveTo(160, 128); x.quadraticCurveTo(160 + s * 44, 122, 160 + s * 80, 152); x.quadraticCurveTo(160 + s * 34, 152, 160, 146); x.fillStyle = '#f4f1ea'; x.fill(); x.lineWidth = 3; x.strokeStyle = '#a59c90'; x.stroke(); } }
    if (w.old && w.f && lv !== 6) { x.lineWidth = 7; x.strokeStyle = '#8a3418'; for (const p of [L, R]) { x.beginPath(); x.arc(p, 110, 41, 0, 7); x.stroke(); } ln(7, '#8a3418', 140, 106, 180, 106); }
    if (w.kid) for (const s of [-1, 1]) for (const [a, d] of [[74, 146], [88, 154], [100, 144]]) el(160 + s * a, d, 4, 4, '#9a532c');
    if (w.f && lv < 5) for (const p of [L, R]) { const s = p < 160 ? -1 : 1; ln(7, INK, p + s * 24, 92, p + s * 44, 78); ln(7, INK, p + s * 28, 102, p + s * 50, 94); }
    if (w.f && !w.kid && lv < 5) { x.lineWidth = 7; x.strokeStyle = '#d2324f'; if (lv === 0) { x.beginPath(); x.moveTo(92, 146); x.quadraticCurveTo(160, 168, 228, 146); x.quadraticCurveTo(216, 226, 160, 228); x.quadraticCurveTo(104, 226, 92, 146); x.stroke(); } }
    if (!w.kid && !w.old && !w.f) { for (let i = 0; i < 44; i++) el(96 + (i * 37 % 128), 200 + (i * 23 % 40), 2, 2, '#4a2a1a88'); }
    if (w.canvas) return c; const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; return t;
  };
  const tex = {}, face = new T.Mesh(new T.CylinderGeometry(.287, .287, .46, 14, 1, true, PI - 1.2, 2.4), new T.MeshStandardMaterial({ alphaTest: .5, roughness: 1 }));
  face.position.y = .03; face.visible = false; b.head.add(face);
  const tongue = new T.Group(), tm = mesh(box(.12, 1, .035), M('#ff6f7c'), 0, -.5, 0, tongue); tm.castShadow = false; tongue.visible = false; b.head.add(tongue);
  // วิญญาณ
  const soul = new T.Group(), sm = new T.MeshStandardMaterial({ color: '#f4fbff', emissive: '#bfe4ff', emissiveIntensity: .55, transparent: true, opacity: .86, roughness: 1 });
  const bit = (g, x, y, z, sx = 1, sy = 1, sz = 1, m = sm) => { const o = mesh(g, m, x, y, z, soul); o.scale.set(sx, sy, sz); o.castShadow = false; return o; };
  bit(ico(.27, 2), 0, .3, 0, 1, 1.1, .85); const tail = bit(new T.ConeGeometry(.24, .75, 10), 0, -.12, 0); tail.rotation.x = PI; tail.scale.z = .8;
  for (const s of [-1, 1]) { bit(ico(.1, 1), s * .3, .2, -.05, 1, .8, .8); bit(ico(.042, 1), s * .1, .36, -.23, 1, 1.4, .6, M('#2c3350')); }
  bit(ico(.05, 1), 0, .23, -.24, 1.2, 1, .5, M('#2c3350')); const halo = bit(new T.TorusGeometry(.2, .03, 6, 18), 0, .74, 0, 1, 1, 1, M('#ffd75e', { emissive: '#ffb52e', emissiveIntensity: .8 })); halo.rotation.x = PI / 2 - .25;
  soul.visible = false; b.man.add(soul);
  // วิ้ง ๆ ตอนเก๊ก: ดาวทองกับหัวใจชมพู
  const flat = (pts, col) => { const s = new T.Shape(); pts(s); return [new T.ShapeGeometry(s, 5), new T.MeshBasicMaterial({ color: col, side: T.DoubleSide })]; };
  const st = flat(s => { for (let i = 0; i < 8; i++) { const a = i * PI / 4, r = i % 2 ? .28 : 1; s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); } }, '#fff3a8');
  const ht = flat(s => { s.moveTo(0, -.9); s.bezierCurveTo(-1.5, .1, -.8, 1.1, 0, .4); s.bezierCurveTo(.8, 1.1, 1.5, .1, 0, -.9); }, '#ff5f8f');
  const glam = [st, ht].map(([g, m]) => Array.from({ length: 5 }, () => { const o = new T.Mesh(g, m); o.rotation.y = PI; o.visible = false; b.man.add(o); return o; }));
  let lvl = '', out = 0;
  // u 0-1 หันมาแค่ไหน  n ระดับ  t เวลา  fz ระยะหน้าจากหัว (ชุดที่มีฮู้ดหรือหมวกกันน็อก)
  function pose(u, n, t, dt, fz) {
    const on = u > .35; face.visible = on; b.eyes.forEach(o => o.visible = !on); b.head.scale.setScalar(b.who.hs * (1 + (b.who.kid ? .4 : .6) * u));
    if (on && b.who.n + n !== lvl) { lvl = b.who.n + n; const k = b.who.n + n; tex[k] = tex[k] || draw(n, b.who); face.material.map = tex[k]; face.material.needsUpdate = true; }
    face.position.z = -(fz || 0);
    { const a = .62 * u, c = .5 * u * b.tilt; b.hat.forEach((o, i) => { const y = i ? .115 : .27; o.rotation.x = a; o.position.set(0, y * Math.cos(a) + .1 * u, y * Math.sin(a) + .04 * u); }); b.cap.rotation.x = c; b.cap.position.set(0, .06 * u * b.tilt, .02 * u * b.tilt); }
    glam.forEach((l, k) => l.forEach((o, i) => { o.visible = on && n === 6 + k; if (!o.visible) return; const f = (t * .75 + i * .2) % 1, a = i * 2.4 + .6; if (k) o.position.set(Math.sin(a) * .75 + Math.sin(t * 3 + i) * .08, 1.5 + f * 1.3, -.5); else o.position.set(Math.cos(a) * .85, 1.95 + Math.sin(a) * .6, -.5); o.rotation.z = k ? Math.sin(t * 4 + i) * .3 : t; o.scale.setScalar(Math.sin(f * PI) * (k ? .16 : .2) + .001); }));
    tongue.visible = on && n > 1 && n < 6; if (tongue.visible) { const l = [0, 0, .1, .22, .36, .3][n]; tongue.position.set(0, -.115, -.3 - (fz || 0)); tm.scale.y = l * (1 + .2 * Math.sin(t * 13)); tm.position.y = -tm.scale.y / 2; tongue.rotation.set(.45 + Math.sin(t * 13) * .25, 0, n > 3 ? Math.sin(t * 6.5) * .5 : 0); }
    out += ((on && n === 5 ? 1 : 0) - out) * Math.min(1, dt * (n === 5 ? 1.6 : 6)); soul.visible = out > .04;
    if (soul.visible) { soul.position.set(-.85 * out + Math.sin(t * 2.2) * .12, 1.05 + out * 1.3 + Math.sin(t * 3.1) * .08, -.15); soul.scale.setScalar(.3 + out * .75); soul.rotation.set(0, Math.sin(t * 1.7) * .4, Math.sin(t * 2.2) * .2); sm.opacity = .86 * Math.min(1, out * 1.5); }
  }
  // รูปหัวเล็ก ๆ ในหน้าเลือกตัวละคร
  function icon(w, cv) {
    const f = draw(w.kid || w.old ? 0 : w.f ? 7 : 6, { ...w, canvas: 1 }), x = cv.getContext('2d'); cv.width = cv.height = 200; x.fillStyle = w.hair; const e = (a, c, r, s = r) => { x.beginPath(); x.ellipse(a, c, r, s, 0, 0, 7); x.fill(); };
    if (w.f && w.kid) for (const s of [-1, 1]) { e(100 + s * 80, 92, 18); x.beginPath(); x.moveTo(100 + s * 66, 98); x.lineTo(100 + s * 98, 98); x.lineTo(100 + s * 92, 158); x.fill(); }
    if (w.f && !w.kid && !w.old) { x.fillRect(24, 90, 152, 104); } if (w.f && w.old) e(100, 26, 28);
    e(100, 92, 78, 74); if (w.old && !w.f) { x.beginPath(); x.moveTo(64, 164); x.lineTo(136, 164); x.lineTo(100, 199); x.fill(); }
    x.drawImage(f, 18, 44, 164, 132); x.fillStyle = w.hair; x.beginPath(); if (w.old && !w.f) { e(30, 96, 14, 22); e(170, 96, 14, 22); } else { x.moveTo(26, 84); x.quadraticCurveTo(w.f ? 70 : 100, w.f ? 40 : 58, w.f ? 128 : 176, 52); x.quadraticCurveTo(160, 60, 174, 84); x.quadraticCurveTo(160, 16, 100, 18); x.quadraticCurveTo(36, 18, 26, 84); x.fill(); }
  }
  return { pose, icon };
};
