/* รถ: ปั้นด้วยโค้ด ไม่มีไฟล์โมเดล  หัวรถหันไปทาง -z ล้อแตะพื้นที่ y = 0 */
window.SingCar = T => {
  const P = (c, o) => new T.MeshPhysicalMaterial({ color: c, metalness: .35, roughness: .38, clearcoat: 1, clearcoatRoughness: .06, ...o });
  const M = (c, o) => new T.MeshStandardMaterial({ color: c, roughness: .7, ...o });
  const black = M('#0c0d0f', { roughness: .55 }), glass = new T.MeshPhysicalMaterial({ color: '#07090b', roughness: .04, metalness: .2, clearcoat: 1 });
  const chrome = M('#c9ccd0', { metalness: .9, roughness: .25 }), rubber = M('#121214', { roughness: .95 });
  const red = new T.MeshStandardMaterial({ color: '#6a0404', emissive: '#ff0a04', emissiveIntensity: 1.2 }), white = new T.MeshStandardMaterial({ color: '#fff', emissive: '#fff3d6', emissiveIntensity: 1 });
  const put = (g, geo, m, x = 0, y = 0, z = 0) => { const o = new T.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = true; o.receiveShadow = true; g.add(o); return o; };
  // หน้าตัดตามยาว: st = [z, จุดครึ่งขวา [x,y] จากล่างกลางขึ้นไปบนกลาง]  เชื่อมเป็นผิวโค้งด้วย Catmull-Rom
  function loft(st, sub = 5) {
    const cr = (a, b, c, d, t) => .5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3), at = (r, i) => r[Math.max(0, Math.min(r.length - 1, i))];
    const rows = [];
    for (let i = 0; i < st.length - 1; i++) for (let k = 0; k < sub + (i === st.length - 2 ? 1 : 0); k++) {
      const t = k / sub, s = [at(st, i - 1), at(st, i), at(st, i + 1), at(st, i + 2)], lin = st[i][0] + (st[i + 1][0] - st[i][0]) * t;
      const half = st[i][1].map((_, j) => [0, 1].map(a => cr(s[0][1][j][a], s[1][1][j][a], s[2][1][j][a], s[3][1][j][a], t))), fine = [];
      for (let j = 0; j < half.length - 1; j++) for (let q = 0; q < 4; q++) fine.push([0, 1].map(a => { const v = cr(at(half, j - 1)[a], half[j][a], half[j + 1][a], at(half, j + 2)[a], q / 4), l = half[j][a] + (half[j + 1][a] - half[j][a]) * q / 4; return l * .45 + v * .55; }));
      fine.push(half[half.length - 1]);
      rows.push([lin, [...fine, ...fine.slice(1, -1).reverse().map(([x, y]) => [-x, y])]]);
    }
    const n = rows[0][1].length, pos = [], ix = [];
    rows.forEach(([z, r]) => r.forEach(([x, y]) => pos.push(x, y, z)));
    for (let i = 0; i < rows.length - 1; i++) for (let j = 0; j < n; j++) { const a = i * n + j, b = i * n + (j + 1) % n; ix.push(a, b, a + n, b, b + n, a + n); }
    for (const [i, f] of [[0, 1], [rows.length - 1, 0]]) { const c = pos.length / 3, r = rows[i]; pos.push(0, r[1].reduce((s, p) => s + p[1], 0) / n, r[0]); for (let j = 0; j < n; j++) { const a = i * n + j, b = i * n + (j + 1) % n; f ? ix.push(c, b, a) : ix.push(c, a, b); } }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setIndex(ix); g.computeVertexNormals(); return g;
  }
  function wheel(r, w, rim) {
    const g = new T.Group(), cy = (a, h, m, n = 28) => { const c = new T.CylinderGeometry(a, a, h, n); c.rotateZ(Math.PI / 2); return put(g, c, m); };
    cy(r, w, rubber); cy(r * .7, w + .012, black); const ring = new T.TorusGeometry(r * .69, .018, 6, 28); ring.rotateY(Math.PI / 2);
    for (const s of [-1, 1]) { put(g, ring, rim, s * (w / 2 + .004)); for (let i = 0; i < 5; i++) { const b = new T.BoxGeometry(.03, r * .66, .06); b.translate(0, r * .35, 0); b.rotateX(i / 5 * 6.2832); put(g, b, rim, s * (w / 2)); } const h = new T.CylinderGeometry(.05, .05, .05, 10); h.rotateZ(Math.PI / 2); put(g, h, rim, s * (w / 2)); }
    return g;
  }
  function label(w, h, draw) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; return t; }
  const plate = (a, b) => new T.MeshStandardMaterial({ roughness: .5, map: label(256, 116, (x, w, h) => { x.fillStyle = '#f7f7f2'; x.fillRect(0, 0, w, h); x.strokeStyle = '#111'; x.lineWidth = 4; x.strokeRect(5, 5, w - 10, h - 10); x.fillStyle = '#111'; x.textAlign = 'center'; x.font = '600 60px Mitr'; x.fillText(a, w / 2, 64); x.font = '500 26px Mitr'; x.fillText(b, w / 2, 98); }) });
  const wheels = (g, r, w, x, zf, zb, rim) => { for (const s of [-1, 1]) for (const z of [zf, zb]) { const o = wheel(r, w, rim); o.position.set(s * x, r, z); if (z === zf) o.userData.front = true; g.add(o); const a = new T.CylinderGeometry(r * 1.17, r * 1.17, .22, 28); a.rotateZ(Math.PI / 2); put(g, a, black, s * (x - .075), r + .01, z); } };

  // รถแฮตช์แบ็กแต่งแข่ง
  function hatch(color, no = '1') {
    const g = new T.Group(), paint = P(color);
    const sec = (z, w, yb, belt, deck) => [z, [[0, yb], [w * .86, yb], [w * .985, yb + .12], [w, (yb + belt) / 2 + .04], [w * .97, belt], [w * .86, deck], [w * .45, deck + .025], [0, deck + .032]]];
    put(g, loft([sec(-2.06, .6, .32, .52, .56), sec(-1.98, .76, .22, .6, .66), sec(-1.7, .87, .19, .68, .77), sec(-1.1, .9, .19, .78, .88), sec(-.6, .9, .19, .84, .94), sec(.2, .9, .19, .87, .95), sec(1, .91, .19, .9, .97), sec(1.6, .89, .22, .9, .98), sec(1.92, .83, .28, .88, .96), sec(2.02, .74, .36, .82, .9)]), paint);
    const top = (z, b, y, w) => [z, [[0, .86], [b, .86], [b * .985, .93], [lerp(b, w, .5), lerp(.93, y, .55)], [w, y - .05], [w * .8, y], [0, y + .015]]], lerp = (a, b, t) => a + (b - a) * t;
    put(g, loft([top(-.86, .74, .97, .72), top(-.5, .77, 1.17, .68), top(-.1, .79, 1.37, .64), top(.5, .8, 1.43, .64), top(1.15, .8, 1.4, .63), top(1.55, .78, 1.25, .64), top(1.86, .74, .99, .66)]), glass);
    put(g, loft([[-.16, [[0, 1.33], [.56, 1.33], [.6, 1.36], [0, 1.385]]], [.1, [[0, 1.36], [.63, 1.35], [.655, 1.38], [0, 1.437]]], [.55, [[0, 1.38], [.64, 1.37], [.66, 1.4], [0, 1.468]]], [1.15, [[0, 1.35], [.63, 1.345], [.65, 1.372], [0, 1.44]]], [1.42, [[0, 1.3], [.6, 1.28], [.62, 1.31], [0, 1.36]]]]), paint);
    for (const s of [-1, 1]) { // เสา A B C
      for (const [z0, y0, x0, z1, y1, x1, t] of [[-.84, .95, .755, -.1, 1.37, .635, .05], [.42, .93, .8, .46, 1.38, .66, .07], [1.84, .95, .75, 1.25, 1.36, .635, .13]]) { const a = new T.Vector3(s * x0, y0, z0), b = new T.Vector3(s * x1, y1, z1), o = put(g, new T.BoxGeometry(.035, a.distanceTo(b), t), paint); o.position.copy(a).lerp(b, .5); o.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), b.clone().sub(a).normalize()); }
      const mir = put(g, new T.SphereGeometry(.1, 12, 8), paint, s * .95, 1, -.52); mir.scale.set(1.05, .7, .8);
      const hl = put(g, new T.SphereGeometry(.13, 16, 10), white, s * .64, .62, -1.86); hl.scale.set(1.35, .55, .9);
      const tl = put(g, new T.BoxGeometry(.3, .13, .1), red, s * .63, .8, 1.975); tl.rotation.y = s * .28;
      const ex = new T.CylinderGeometry(.045, .045, .16, 14); ex.rotateX(Math.PI / 2); put(g, ex, chrome, s * .5, .27, 2.0);
      put(g, new T.BoxGeometry(.05, .07, 2), black, s * .895, .21, -.02); put(g, new T.BoxGeometry(.02, .1, .12), black, s * .6, 1.45, 1.5);
      const n = put(g, new T.PlaneGeometry(.52, .52), new T.MeshStandardMaterial({ transparent: true, roughness: .4, polygonOffset: true, polygonOffsetFactor: -2, map: label(128, 128, (x) => { x.fillStyle = '#fff'; x.beginPath(); x.arc(64, 64, 60, 0, 7); x.fill(); x.fillStyle = '#111'; x.font = '600 82px Mitr'; x.textAlign = 'center'; x.fillText(no, 64, 93); }) }), s * .925, .6, .12); n.rotation.y = s * Math.PI / 2; n.castShadow = false;
    }
    put(g, new T.BoxGeometry(1.3, .035, .3), paint, 0, 1.49, 1.55); put(g, new T.BoxGeometry(1.1, .17, .1), black, 0, .36, -2.0); put(g, new T.BoxGeometry(1.3, .17, .12), black, 0, .32, 1.96);
    put(g, new T.PlaneGeometry(.44, .2), plate('กข 1004', 'เชียงใหม่'), 0, .6, 2.045);
    wheels(g, .325, .225, .8, -1.28, 1.24, M('#d8dade', { metalness: .85, roughness: .3 })); g.userData.len = 4.1; return g;
  }
  // รถแดงเชียงใหม่ (สองแถว)
  function songthaew() {
    const g = new T.Group(), paint = P('#c01515', { clearcoat: .6 }), cream = M('#e9e2d0');
    const side = (pts, w, m, b = .05) => { const s = new T.Shape(pts.map(p => new T.Vector2(-p[0], p[1]))), e = new T.ExtrudeGeometry(s, { depth: w - 2 * b, bevelEnabled: true, bevelSize: b, bevelThickness: b, bevelSegments: 3 }); e.translate(0, 0, -(w - 2 * b) / 2); e.rotateY(Math.PI / 2); return put(g, e, m); };
    side([[-2.4, .5], [-2.42, .82], [-2.3, .98], [-1.35, 1.1], [-.25, 1.12], [-.25, .45], [-2.3, .42]], 1.72, paint, .07);
    side([[-1.34, 1.08], [-.78, 1.66], [-.25, 1.7], [-.25, 1.08]], 1.5, glass, .05); side([[-.84, 1.64], [-.8, 1.72], [-.2, 1.76], [-.2, 1.66]], 1.52, paint, .04);
    side([[-.18, .55], [-.18, 1.12], [2.45, 1.12], [2.45, .55]], 1.74, paint, .04);
    side([[-.12, 1.98], [-.12, 2.08], [2.4, 2.08], [2.45, 1.98]], 1.72, paint, .05); side([[-.1, 1.14], [-.1, 1.95], [0, 1.95], [0, 1.14]], 1.6, paint, .02);
    for (const s of [-1, 1]) { for (const z of [.05, .85, 1.65, 2.36]) put(g, new T.BoxGeometry(.05, .9, .07), paint, s * .8, 1.55, z); put(g, new T.BoxGeometry(.03, .05, 2.4), chrome, s * .81, 1.4, 1.2); put(g, new T.BoxGeometry(.36, .07, 2.3), black, s * .5, 1.0, 1.2); put(g, new T.BoxGeometry(.3, .17, .06), white, s * .62, .8, -2.44); put(g, new T.BoxGeometry(.16, .3, .05), red, s * .74, .85, 2.5); put(g, new T.BoxGeometry(.04, .2, .12), black, s * .95, 1.3, -.95); put(g, new T.BoxGeometry(.04, .05, 2.3), chrome, s * .76, 2.22, 1.2); }
    put(g, new T.BoxGeometry(1.9, .14, .12), chrome, 0, .5, -2.48); put(g, new T.BoxGeometry(.9, .16, .05), black, 0, .78, -2.46); put(g, new T.BoxGeometry(1, .06, .35), black, 0, .42, 2.62); put(g, new T.BoxGeometry(1.5, .05, .05), chrome, 0, 2.22, 2.3); put(g, new T.BoxGeometry(1.5, .05, .05), chrome, 0, 2.22, .1);
    const sg = put(g, new T.PlaneGeometry(1.25, .2), new T.MeshStandardMaterial({ map: label(512, 84, (x, w, h) => { x.fillStyle = '#f4efe0'; x.fillRect(0, 0, w, h); x.fillStyle = '#a11'; x.font = '600 52px Mitr'; x.textAlign = 'center'; x.fillText('ช้างเผือก – ดอยสุเทพ', w / 2, 60); }) }), 0, 1.95, 2.49);
    put(g, new T.PlaneGeometry(.44, .2), plate('10-1004', 'เชียงใหม่'), 0, .72, 2.5);
    wheels(g, .35, .22, .78, -1.55, 1.45, cream); g.userData.len = 5; return g;
  }
  return { hatch, songthaew, lights: { red, white } };
};
