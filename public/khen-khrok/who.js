/* คนเข็น 6 แบบ: รูปร่าง ผม ของติดตัว  เล่นเหมือนกันทุกคน ต่างแค่หน้าตา ท่าทาง และคำพูด
   s ขนาดตัว  hs ขนาดหัว  w ความกว้างลำตัว  hump หลังค่อม  f ผู้หญิง  old/kid วัย  p ระดับเสียงหอบ  dz ขยับตัวเข้าหาครกเมื่อแขนสั้น */
window.KrokWho = (T, { M, mesh, box, cyl, ico }, b) => {
  const LIST = [
    { n: 'เด็กชาย', kid: 1, s: .64, hs: 1.42, w: .98, dz: .46, p: 1.85, hair: '#1d1614', skin: '#cf8c57' },
    { n: 'เด็กหญิง', kid: 1, f: 1, s: .62, hs: 1.42, w: .95, dz: .48, p: 2, hair: '#2a1b14', skin: '#d6955f' },
    { n: 'ผู้ชาย', s: 1, hs: 1, w: 1, dz: 0, p: 1, hair: '#1d1614', skin: '#b5713f' },
    { n: 'ผู้หญิง', f: 1, s: .96, hs: 1, w: .84, dz: .05, p: 1.4, hair: '#241612', skin: '#c4804c' },
    { n: 'คุณตา', old: 1, thumb: 1, s: .93, hs: 1.03, w: .95, hump: .3, dz: .1, p: .85, hair: '#e9e6df', skin: '#a9683c' },
    { n: 'คุณยาย', old: 1, f: 1, s: .87, hs: 1.05, w: .92, hump: .34, dz: .17, p: 1.2, hair: '#d9d6d0', skin: '#b9774a' },
  ];
  const hm = M('#1d1614'), sk = b.skin, put = (o, p, x, y, z, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) => { o.position.set(x, y, z); o.rotation.set(rx, ry, rz); o.scale.set(sx, sy, sz); p.add(o); return o; };
  const cap = put(mesh(ico(.255, 1), hm), b.head, 0, .13, .035, 0, 0, 0, 1, .8, 1), sets = LIST.map(() => []), skirtM = M('#27457f');
  const H = (i, g, m, ...a) => sets[i].push(put(mesh(g, m), b.head, ...a)), B = (i, g, m, ...a) => sets[i].push(put(mesh(g, m), b.torso, ...a));
  for (const s of [-1, 1]) for (let i = 0; i < 6; i++) H(i, ico(.055, 1), sk, s * .245, .03, 0, 0, 0, 0, .6, 1, 1); // หู
  // เด็กชาย: จุกหน้าม้า  เด็กหญิง: ผมแกละสองข้าง
  H(0, new T.ConeGeometry(.07, .2, 5), hm, .04, .36, .05, .3, 0, -.4);
  for (const s of [-1, 1]) { H(1, ico(.1, 1), hm, s * .31, .08, .08, 0, 0, 0, .9, 1, .9); H(1, new T.ConeGeometry(.085, .3, 6), hm, s * .36, -.1, .09, Math.PI, 0, s * .25); H(1, ico(.05, 0), M('#ff5f8f'), s * .27, .12, .07); }
  // ผู้หญิง: ผมยาวรวบหาง  คุณตา: ผมข้างหู หนวดเครา  คุณยาย: มวยต่ำ แว่นกลม
  H(3, box(.4, .3, .12), hm, 0, -.04, .19); H(3, new T.ConeGeometry(.13, .62, 7), hm, .02, -.33, .26, Math.PI - .15); H(3, ico(.055, 0), M('#d92b2b'), 0, -.06, .28, 0, 0, 0, 2, .8, 1);
  for (const s of [-1, 1]) { H(3, ico(.03, 0), M('#ffc53d'), s * .25, -.06, -.01); H(5, ico(.03, 0), M('#ffc53d'), s * .25, -.06, -.01); H(4, ico(.1, 0), hm, s * .22, .06, .08, 0, 0, 0, .7, 1, 1.2); }
  H(4, new T.ConeGeometry(.1, .2, 5), hm, 0, -.24, -.15, Math.PI + .25); H(5, ico(.13, 1), hm, 0, .02, .27); H(5, new T.CylinderGeometry(.012, .012, .3, 5), M('#c4552a'), 0, .04, .29, 0, 0, 1.2);
  for (const i of [4, 5]) B(i, ico(.27, 1), b.shirt, 0, .58, .17, 0, 0, 0, 1.05, .85, .72); // หลังค่อม
  B(3, ico(.15, 1), b.shirt, 0, .53, -.2, 0, 0, 0, 1.6, .85, .8);
  // ผ้าซิ่น (เฉพาะชุดที่มี) หมุนตามขาตอนนั่ง
  const skirt = new T.Group(); skirt.position.y = .95; b.man.add(skirt);
  put(mesh(new T.CylinderGeometry(.27, .37, .62, 10, 1, true), skirtM), skirt, 0, -.3, 0); skirtM.side = T.DoubleSide; const hem = put(mesh(new T.CylinderGeometry(.362, .374, .12, 10, 1, true), M('#d92b2b', { side: T.DoubleSide })), skirt, 0, -.55, 0);
  const stool = new T.Group(); put(mesh(box(.8, .12, .6), M('#a06c3a')), stool, 0, .5, 0); for (const x of [-.3, .3]) for (const z of [-.2, .2]) put(mesh(box(.1, .46, .1), M('#7b4a26')), stool, x, .22, z); stool.scale.y = 1.4; stool.visible = false; b.hero.add(stool);
  // กำปั้นชูนิ้วโป้ง
  const thumb = new T.Group(); thumb.position.y = -.46; put(mesh(ico(.14, 1), sk), thumb, 0, 0, 0); put(mesh(cyl(.05, .06, .26, 7), sk), thumb, 0, .02, -.2, -Math.PI / 2); put(mesh(ico(.055, 1), sk), thumb, 0, .02, -.33); thumb.scale.setScalar(1.5); thumb.visible = false; b.arms[0].f.add(thumb);
  let at = -1;
  function be(i, wear) {
    const c = LIST[i]; at = i; b.who = c; sets.forEach((l, k) => l.forEach(o => o.visible = k === i));
    hm.color.set(c.hair); sk.color.set(c.skin); if (!wear.fa) b.fore.color.set(c.skin); if (!wear.sn) b.shin.color.set(c.skin);
    cap.visible = !wear.f; if (wear.f) sets[i].forEach(o => { if (o.parent === b.head && o.position.y > -.2) o.visible = false; });
    b.man.scale.setScalar(c.s); skirt.visible = !!(c.f && wear.sk); if (skirt.visible) { skirtM.color.set(wear.sk[0]); hem.material.color.set(wear.sk[1]); }
    (b.only || []).forEach(o => o.visible = o.visible && !c.f);
  }
  return { LIST, be, skirt, stool, thumb };
};
