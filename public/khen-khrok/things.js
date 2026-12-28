/* อุปสรรคจากของขึ้นชื่อประจำแต่ละดอย (ที่มาและข้อที่ยังไม่ยืนยันอยู่ใน README)
   ชิ้นส่วนที่ขยับได้ตั้งชื่อไว้: leg ขา, head หัว, wing ปีก, wheel ล้อ, puff ไอน้ำ */
window.KrokThings = (T, { M, mesh, box, cyl, ico, sign }) => {
  const G = () => new T.Group(), cone = (r, h, n = 7) => new T.ConeGeometry(r, h, n);
  const at = (o, x, y, z, rx = 0, ry = 0, rz = 0) => { o.position.set(x, y, z); o.rotation.set(rx, ry, rz); return o; };
  const sc = (o, x, y, z) => { o.scale.set(x, y, z); return o; };
  const named = (n, o) => { o.name = n; return o; };
  const part = (n, x, y, z, g) => { const p = named(n, G()); p.position.set(x, y, z); g.add(p); return p; };

  // สัตว์สี่ขา หันหน้าไปทาง +x
  function quad(g, { c, d = c, L = 1.5, H = .7, W = .6, leg = .8, neck = .5, hd = .5, up = .5 }) {
    const b = M(c), k = M(d), y = leg + H / 2;
    mesh(box(L, H, W), b, 0, y, 0, g);
    for (const [x, z] of [[.4, .32], [.4, -.32], [-.4, .32], [-.4, -.32]]) { const l = part('leg', x * L, leg, z * W, g); mesh(box(.17, leg, .17), k, 0, -leg / 2, 0, l); }
    at(mesh(box(neck, .34 * H + .12, W * .55), b, 0, 0, 0, g), L / 2 + neck * .18, y + up * .5, 0, 0, 0, .9);
    const h = part('head', L / 2 + neck * .5, y + up, 0, g); mesh(box(hd, .32, .3), b, hd * .3, 0, 0, h); mesh(box(.14, .2, .26), k, hd * .85, -.05, 0, h);
    for (const s of [-1, 1]) { mesh(box(.06, .07, .03), M('#14111a'), hd * .35, .06, s * .16, h); at(mesh(box(.1, .22, .05), k, 0, 0, 0, h), -.05, .14, s * .2, s * .7); }
    at(mesh(box(.3, .1, .1), k, 0, 0, 0, g), -L / 2 - .1, y + H * .3, 0, 0, 0, .9); return h;
  }
  const horns = (h, c, r, l, tilt) => { for (const s of [-1, 1]) at(mesh(cone(r, l, 5), M(c), 0, 0, 0, h), -.12, .16 + l * .42, s * .1, s * .15, 0, tilt); };
  function person(g, shirt, hat) {
    for (const s of [-1, 1]) { const l = part('leg', 0, .75, s * .15, g); mesh(box(.2, .75, .2), M('#2c3350'), 0, -.37, 0, l); }
    mesh(box(.36, .7, .55), M(shirt), 0, 1.1, 0, g); mesh(ico(.24, 1), M('#a9683f'), .03, 1.68, 0, g); if (hat) mesh(cone(.46, .28, 9), M(hat), 0, 1.92, 0, g);
  }
  function truck(g, c) {
    mesh(box(2.5, .55, 1.15), M(c), 0, .68, 0, g); mesh(box(.75, .62, 1.05), M(c), .62, 1.22, 0, g); mesh(box(.5, .4, 1.09), M('#a9d3e6'), .68, 1.27, 0, g);
    for (const x of [-.8, .8]) for (const z of [-.56, .56]) { const w = part('wheel', x, .34, z, g); at(mesh(cyl(.34, .34, .2, 10), M('#232028'), 0, 0, 0, w), 0, 0, 0, Math.PI / 2); mesh(box(.3, .1, .22), M('#d8d4cc'), 0, 0, 0, w); }
    mesh(box(.06, .16, .9), M('#fff3c4', { emissive: '#ffd98a', emissiveIntensity: .7 }), 1.26, .74, 0, g);
  }
  function rock(g, c, x, y, z, a, b, d, n = 1) { const m = sc(mesh(ico(1, n), M(c), x, y, z, g), a, b, d); m.rotation.y = x * 3 + z; return m; }
  const cabbage = (r, x, y, z, g) => { mesh(ico(r, 1), M('#a9d66a'), x, y, z, g); for (let i = 0; i < 6; i++) { const a = i * 1.047, p = sc(mesh(ico(r * .62, 0), M(i % 2 ? '#6fae45' : '#8cc455'), x + Math.cos(a) * r * .62, y + Math.sin(a) * r * .62, z + (i % 2 ? .3 : -.3) * r, g), 1, 1, .8); p.rotation.z = a; } };
  const berry = (r, x, y, z, g) => { sc(mesh(ico(r, 1), M('#e0263a'), x, y, z, g), .95, 1.15, .95); const l = mesh(cone(r * .75, r * .35, 6), M('#4c9a3a'), x, y + r * 1.12, z, g); return l; };
  const sack = (c, x, y, z, g, r = 0) => { const m = sc(mesh(ico(.42, 1), M(c), x, y, z, g), 1.25, .55, .8); m.rotation.y = r; return m; };
  const bag = (c, x, y, z, g, r = 0) => { const p = at(G(), x, y, z, 0, r); g.add(p); mesh(box(.6, .8, .42), M(c), 0, .4, 0, p); mesh(box(.44, .34, .16), M('#2c3350'), 0, .3, .28, p); at(mesh(cyl(.13, .13, .66, 8), M('#d9c08a'), 0, 0, 0, p), 0, .9, 0, 0, 0, Math.PI / 2); return p; };
  function spring(g, rim) {
    sc(mesh(cyl(1.15, 1.3, .28, 11), M(rim), 0, .12, 0, g), 1, 1, .85); const w = sc(mesh(cyl(.9, .9, .06, 11), M('#6fd0cf', { roughness: .2 }), 0, .28, 0, g), 1, 1, .85); w.castShadow = false;
    for (let i = 0; i < 7; i++) rock(g, i % 2 ? '#c9b79a' : '#a8937a', Math.cos(i * .9) * 1.15, .22, Math.sin(i * .9) * .95, .28, .26, .28, 0);
    for (let i = 0; i < 5; i++) { const p = named('puff', mesh(ico(.36, 1), new T.MeshBasicMaterial({ color: '#fff', transparent: true, opacity: .5, depthWrite: false }), 0, .6, 0, g)); p.castShadow = false; p.userData.i = i / 5; }
  }

  const B = {
    // เดินตัดหน้า
    deer(g) { const h = quad(g, { c: '#a8693a', d: '#7a4726', L: 1.4, leg: .95, H: .6, up: .75 }); for (const s of [-1, 1]) { at(mesh(cyl(.035, .05, .75, 5), M('#e6cfa2'), 0, 0, 0, h), -.12, .5, s * .22, s * .5); at(mesh(cyl(.03, .04, .4, 5), M('#e6cfa2'), 0, 0, 0, h), .06, .62, s * .3, s * .3, 0, -.9); at(mesh(cyl(.03, .04, .36, 5), M('#e6cfa2'), 0, 0, 0, h), -.2, .82, s * .42, s * .2, 0, .6); } mesh(box(.5, .12, .4), M('#efd9b4'), -.45, .98, 0, g); },
    goat(g) { const h = quad(g, { c: '#efe9dc', d: '#bfb3a0', L: 1.2, leg: .6, H: .6, up: .5 }); horns(h, '#8d7b62', .07, .42, .7); mesh(cone(.09, .3, 5), M('#d8cfbd'), .3, -.28, 0, h).rotation.x = Math.PI; },
    mist(g) { for (const [x, y, z, r] of [[-.8, .8, 0, .6], [0, 1, .1, .85], [.8, .8, -.1, .62], [.3, .55, .35, .55], [-.4, .5, -.3, .55]]) mesh(ico(r, 1), M('#eef4f7', { transparent: true, opacity: .86 }), x, y, z, g); for (const s of [0, .36]) mesh(ico(.07, 0), M('#2c3350'), .25 + s, 1.12, .92 - s * .2, g); },
    songthaew(g) { truck(g, '#c92a2a'); mesh(box(1.55, .1, 1.25), M('#c92a2a'), -.42, 1.78, 0, g); for (const x of [-1.1, -.4]) for (const z of [-.52, .52]) mesh(box(.06, .85, .06), M('#e9dcc0'), x, 1.35, z, g); mesh(box(1.4, .1, .3), M('#2c3350'), -.45, 1.02, .4, g); },
    cabbageTruck(g) { truck(g, '#3f7fb8'); for (let i = 0; i < 7; i++) cabbage(.3, -1 + (i % 4) * .36 + (i > 3 ? .18 : 0), 1.15 + (i > 3 ? .4 : 0), i % 2 ? .22 : -.22, g); },
    horse(g) { const h = quad(g, { c: '#8a5230', d: '#4a2c1c', L: 1.6, leg: 1, H: .68, up: .8, neck: .75, hd: .62 }); at(mesh(box(.7, .14, .1), M('#2e1c14'), 0, 0, 0, g), .85, 2.1, 0, 0, 0, .9); mesh(box(.5, .14, .72), M('#d92b2b'), 0, 1.72, 0, g); h.position.y += .1; },
    elephant(g) { const c = '#7f8089', b = M(c), d = M('#686973'); sc(mesh(ico(1, 1), b, -.1, 1.55, 0, g), 1.15, .88, .8); for (const [x, z] of [[.55, .38], [.55, -.38], [-.7, .38], [-.7, -.38]]) { const l = part('leg', x, 1.1, z, g); mesh(cyl(.21, .25, 1.1, 7), d, 0, -.55, 0, l); } const h = part('head', 1.05, 1.95, 0, g); mesh(ico(.56, 1), b, .1, 0, 0, h); for (const s of [-1, 1]) { at(sc(mesh(ico(.5, 0), d, 0, 0, 0, h), .22, 1, .7), -.12, 0, s * .62, 0, s * .5); at(mesh(cone(.07, .6, 6), M('#fff6e2'), 0, 0, 0, h), .62, -.42, s * .24, 0, 0, -2.2); mesh(box(.06, .08, .04), M('#14111a'), .5, .14, s * .33, h); } at(mesh(cyl(.17, .13, .7, 7), b, 0, 0, 0, h), .62, -.38, 0, 0, 0, .35); at(mesh(cyl(.13, .09, .75, 7), b, 0, 0, 0, h), .78, -1, 0); at(mesh(cyl(.04, .03, .8, 5), d, 0, 0, 0, g), -1.2, 1.35, 0, 0, 0, -.25); },
    frog(g) { const c = '#6b7a3a', d = '#4e5a2a'; sc(mesh(ico(.75, 1), M(c), 0, .62, 0, g), 1.2, .75, .95); sc(mesh(ico(.5, 1), M('#d9cf9a'), .2, .42, 0, g), 1.2, .6, .95); for (const s of [-1, 1]) { mesh(ico(.2, 1), M(c), .5, 1.1, s * .33, g); mesh(ico(.11, 0), M('#f2c14b'), .6, 1.16, s * .4, g); at(sc(mesh(ico(.42, 0), M(d), 0, 0, 0, g), 1.3, .5, .5), -.5, .32, s * .72, 0, s * .4); at(mesh(box(.5, .12, .16), M(d), 0, 0, 0, g), .62, .1, s * .5); } for (let i = 0; i < 9; i++) mesh(cone(.07, .16, 4), M('#2f3718'), Math.cos(i * 2.4) * .5, .98 + (i % 3) * .05, Math.sin(i * 2.4) * .42, g); },
    porter(g) { person(g, '#d97b2b', '#d9b25a'); at(mesh(cyl(.045, .045, 2.6, 6), M('#8a5a30'), 0, 0, 0, g), 0, 1.48, .32, 0, 0, Math.PI / 2); for (const s of [-1, 1]) { mesh(cyl(.015, .015, .5, 4), M('#5b4028'), s * 1.15, 1.22, .32, g); bag(s < 0 ? '#3f7fb8' : '#4c9a3a', s * 1.15, .22, .32, g); } },
    sage(g) { for (const [x, y, r] of [[-.75, .55, .45], [0, .5, .6], [.75, .55, .45], [.3, .35, .5]]) mesh(ico(r, 1), M('#fff'), x, y, 0, g); mesh(cone(.55, 1.2, 8), M('#e8c14a'), 0, 1.45, 0, g); mesh(ico(.27, 1), M('#e0a57a'), .04, 2.1, 0, g); at(mesh(cone(.2, .75, 6), M('#fff'), 0, 0, 0, g), .16, 1.72, 0, Math.PI); mesh(ico(.13, 0), M('#2c3350'), 0, 2.4, 0, g); at(mesh(cyl(.035, .045, 1.9, 5), M('#8a5a30'), 0, 0, 0, g), .62, 1.45, .2, 0, 0, -.15); mesh(ico(.15, 0), M('#c4552a'), .76, 2.4, .2, g); },
    star(g) { const m = M('#ffd75e', { emissive: '#ffb52e', emissiveIntensity: .75 }), s = new T.Shape(); for (let i = 0; i < 10; i++) { const a = i * .6283 + 1.5708, r = i % 2 ? .42 : 1; s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); } const o = named('spin', mesh(new T.ExtrudeGeometry(s, { depth: .3, bevelEnabled: false }), m, 0, 1.15, -.15, g)); o.castShadow = true; for (let i = 1; i < 5; i++) mesh(ico(.28 - i * .05, 0), M('#fff0b8', { transparent: true, opacity: .75 - i * .13, emissive: '#ffd98a', emissiveIntensity: .6 }), -.75 - i * .42, 1.15 + i * .1, 0, g); },
    goral(g) { const h = quad(g, { c: '#8d8478', d: '#5d554c', L: 1.25, leg: .7, H: .62, up: .5 }); horns(h, '#26222a', .06, .34, .55); mesh(box(.18, .22, .36), M('#f1eadb'), .78, 1.18, 0, g); mesh(box(1.2, .08, .16), M('#3d3732'), 0, 1.35, 0, g); },
    serow(g) { const h = quad(g, { c: '#38343c', d: '#231f27', L: 1.45, leg: .85, H: .72, up: .6 }); horns(h, '#121016', .07, .4, .6); for (const s of [-1, 1]) at(mesh(box(.16, .34, .05), M('#5a5058'), 0, 0, 0, h), -.12, .2, s * .26, s * .8); at(mesh(box(.65, .26, .08), M('#b9ab98'), 0, 0, 0, g), .7, 1.85, 0, 0, 0, .8); },
    butterfly(o) { const y = G(), g = G(); y.rotation.y = Math.PI / 2; y.position.y = 1.3; g.rotation.z = .75; o.add(y); y.add(g); sc(mesh(ico(.2, 1), M('#33402a'), 0, 0, 0, g), 3, .9, .9); for (const s of [-1, 1]) { const w = part('wing', 0, .05, s * .1, g); w.userData.s = s; sc(mesh(ico(.62, 0), M('#4fa352', { emissive: '#1d5a30', emissiveIntensity: .35 }), .3, 0, s * .72, w), 1, .07, 1.15); sc(mesh(ico(.46, 0), M('#3a7d46'), -.4, 0, s * .55, w), 1, .07, 1.1); sc(mesh(ico(.2, 0), M('#f5c838'), -.42, .03, s * .62, w), 1.3, .1, 1); at(mesh(box(.5, .03, .1), M('#f5c838'), 0, 0, 0, w), -.95, 0, s * .8); at(mesh(cyl(.015, .015, .45, 4), M('#33402a'), 0, 0, 0, g), .75, .2, s * .12, 0, 0, -.9); } },
    trout(g) { const h = named('fish', G()); g.add(h); h.position.y = .9; sc(mesh(ico(.6, 1), M('#9fb4a4'), 0, 0, 0, h), 1.7, .62, .42); sc(mesh(ico(.5, 1), M('#e8788a'), 0, 0, 0, h), 1.8, .2, .56); sc(mesh(ico(.5, 1), M('#e9eee6'), .05, -.16, 0, h), 1.5, .4, .4); at(mesh(cone(.42, .6, 4), M('#7f9685'), 0, 0, 0, h), -1.15, 0, 0, 0, 0, -1.57).scale.z = .3; mesh(cone(.2, .35, 4), M('#7f9685'), -.05, .45, 0, h).scale.z = .3; for (const s of [-1, 1]) { mesh(ico(.08, 0), M('#14111a'), .72, .08, s * .19, h); for (let i = 0; i < 5; i++) mesh(ico(.04, 0), M('#3a463f'), .45 - i * .24, .2 - (i % 2) * .08, s * .22, h); } },
    // ขวางทาง
    luggage(g) { mesh(box(2, .5, 1.1), M('#8a5a30'), 0, .25, 0, g); bag('#d92b2b', -.62, .5, 0, g, .3); bag('#3f7fb8', 0, .5, .1, g, -.2); bag('#e9a12f', .62, .5, 0, g, .15); at(mesh(cyl(.24, .24, 1.7, 9), M('#4c9a3a'), 0, 0, 0, g), 0, 1.55, 0, 0, 0, Math.PI / 2); },
    pointRock(g) { rock(g, '#8b8478', 0, .4, 0, 1.15, .6, .8); at(mesh(cone(.75, 2.3, 5), M('#9a9286'), 0, 0, 0, g), .25, 1.15, 0, 0, .4, -.62); at(mesh(cone(.5, .8, 5), M('#7fae3f'), 0, 0, 0, g), -.35, .95, .1, 0, 0, -.5); },
    geyser(g) { spring(g, '#b7a287'); },
    kaepmu(g) { mesh(cyl(1.02, .74, .7, 12), M('#c79a55'), 0, .35, 0, g); mesh(cyl(1.08, 1.05, .1, 12), M('#9a6b34'), 0, .7, 0, g); for (let i = 0; i < 16; i++) { const a = i * 2.4, r = .75 * Math.sqrt((i % 11) / 11); at(mesh(new T.TorusGeometry(.2, .085, 5, 7, 4.3), M(i % 3 ? '#e8b25c' : '#f4d08c'), 0, 0, 0, g), Math.cos(a) * r, .85 + (.8 - r) * .55, Math.sin(a) * r, a, a * 2, a); } },
    berryCrate(g) { mesh(box(1.9, .75, 1.1), M('#c08a4c'), 0, .38, 0, g); for (const y of [.2, .55]) mesh(box(1.96, .12, 1.16), M('#99692f'), 0, y, 0, g); for (let i = 0; i < 11; i++) berry(.25, -.72 + (i % 4) * .48 + (i > 7 ? .25 : 0), .88 + (i > 7 ? .34 : 0), i > 7 ? 0 : i % 8 < 4 ? .26 : -.26, g); },
    bunker(g) { for (let r = 0; r < 4; r++) for (let i = 0; i < 4 - (r > 2 ? 1 : 0); i++) sack(['#b59b68', '#a58b5a', '#c2a977'][(r + i) % 3], -.78 + i * .52 + (r % 2 ? .18 : 0), .22 + r * .38, 0, g, .1 * (i - r)); mesh(cyl(.03, .03, 1.1, 5), M('#7b4a26'), .85, 1.9, 0, g); at(mesh(cone(.24, .5, 3), M('#4c9a3a'), 0, 0, 0, g), .62, 2.25, 0, 0, 0, 1.57); },
    lionRock(g) { rock(g, '#9a7d55', 0, .6, -.2, 1.15, .8, .8); for (let i = 0; i < 9; i++) { const a = i * .698; rock(g, i % 2 ? '#8a6238' : '#a87840', Math.cos(a) * .72, 1.35 + Math.sin(a) * .66, .12, .32, .36, .3, 0); } rock(g, '#c49a62', 0, 1.35, .32, .6, .56, .5); mesh(box(.42, .28, .3), M('#d9b57f'), 0, 1.18, .8, g); mesh(box(.18, .12, .12), M('#3a2a20'), 0, 1.32, .95, g); for (const s of [-1, 1]) mesh(ico(.075, 0), M('#2a1d18'), s * .24, 1.5, .8, g); },
    palm(g) { at(mesh(cyl(.3, .4, 2.6, 8), M('#8a7a62'), 0, 0, 0, g), 0, .42, 0, 0, 0, 1.5); for (let i = 0; i < 5; i++) at(mesh(cyl(.41, .41, .06, 8), M('#5f5342'), 0, 0, 0, g), -1 + i * .5, .42, 0, 0, 0, 1.5); for (let i = 0; i < 8; i++) { const a = i * .785, l = at(G(), 1.15, .6, 0, a, 0, .5); g.add(l); mesh(box(1, .06, .1), M('#4b7f35'), .1, .5, 0, l).rotation.z = .8; at(sc(mesh(cone(.32, .7, 4), M(i % 2 ? '#5f9a3a' : '#74ad45'), 0, 0, 0, l), 1, 1, .25), .35, .95, 0, 0, 0, -.5); } },
    bags(g) { bag('#7a4fa3', -.65, 0, 0, g, .4); bag('#d92b2b', .05, 0, .2, g, -.15); bag('#2f9f8f', .72, 0, 0, g, -.4); bag('#e9a12f', -.25, .8, .05, g, .6); bag('#3f7fb8', .4, .8, .05, g, -.5); },
    gear(g) { rock(g, '#8a7468', 0, .3, -.1, 1.1, .45, .7); for (const [x, r] of [[-.5, .5], [0, .1], [.5, -.4]]) at(mesh(cyl(.04, .05, 2, 5), M('#a06c3a'), 0, 0, 0, g), x, 1.1, 0, 0, 0, r); for (const s of [-1, 1]) { mesh(box(.62, .26, .34), M('#6b4526'), s * .62, .78, .34, g); mesh(box(.3, .34, .34), M('#7d5330'), s * .62 - .16, 1, .34, g); mesh(box(.7, .09, .38), M('#231c1c'), s * .62, .6 - (s > 0 ? .1 : 0), .36, g); mesh(ico(.09, 0), M('#f0b48c'), s * .62 + .34, .82, .4, g); } },
    flowers(g) { for (let i = 0; i < 6; i++) sc(mesh(ico(.55, 0), M(i % 2 ? '#5d9140' : '#76a848'), -.8 + (i % 3) * .8, .35, i < 3 ? .25 : -.3, g), 1, .75, 1); for (let i = 0; i < 20; i++) { const x = -1.1 + (i % 7) * .37, z = -.45 + (i * .37 % 1) * .95, y = .95 + (i * .61 % 1) * .45; mesh(cyl(.02, .02, .6, 4), M('#4c7a34'), x, y - .3, z, g); mesh(cone(.14, .2, 5), M('#7c4fc4'), x, y, z, g).rotation.x = Math.PI; mesh(ico(.05, 0), M('#ffd75e'), x, y + .12, z, g); } },
    limestone(g) { for (const [x, z, h, r] of [[0, 0, 2.3, .62], [-.65, .1, 1.5, .5], [.62, .05, 1.7, .5], [.25, .42, 1, .4], [-.3, .4, .8, .4]]) at(mesh(cone(r, h, 5), M(x > 0 ? '#b9b6ae' : '#9d9a94'), 0, 0, 0, g), x, h / 2, z, 0, x * 3, -x * .12); },
    fangSpring(g) { spring(g, '#9c8f86'); mesh(cyl(.36, .26, .34, 9), M('#c79a55'), .85, .5, .62, g); for (let i = 0; i < 4; i++) sc(mesh(ico(.13, 1), M('#fff3dc'), .75 + (i % 2) * .2, .72, .54 + (i > 1 ? .18 : 0), g), 1, 1.25, 1); at(mesh(cyl(.03, .03, 1.5, 5), M('#8a5a30'), 0, 0, 0, g), .7, .95, .4, .5, 0, .5); },
    rhodo(g) { for (const [x, r] of [[-.2, .25], [.25, -.3], [0, 0]]) at(mesh(cyl(.09, .15, 1.4, 6), M('#6b4a35'), 0, 0, 0, g), x * 1.6, .7, 0, 0, 0, r); for (const [x, y, z] of [[-.7, 1.45, 0], [.7, 1.45, 0], [0, 1.85, 0], [0, 1.35, .4]]) sc(mesh(ico(.62, 0), M('#3d6b3a'), x, y, z, g), 1.1, .75, .9); for (let i = 0; i < 13; i++) { const a = i * 2.4; mesh(ico(.21, 0), M(i % 3 ? '#d3203a' : '#ef4a5c'), Math.cos(a) * (.35 + i * .06), 1.6 + Math.sin(i * 1.7) * .42, .45 + Math.sin(a) * .2, g); } },
    summit(g) { rock(g, '#8b8478', 0, .25, 0, 1.25, .38, .7); for (const s of [-1, 1]) mesh(box(.16, 1.7, .16), M('#6b4526'), s * .9, .95, 0, g); mesh(box(2.3, 1.05, .14), M('#6b4526'), 0, 1.5, 0, g); const p = sign('สูงสุดแดนสยาม', 2.1, .86, '#4a2c1c', '#ffd75e'); p.position.set(0, 1.5, .1); g.add(p); },
    // กลิ้งลงมา รัศมีราว 0.9 จุดกลางอยู่ที่ 0
    cabbage(g) { cabbage(.86, 0, 0, 0, g); },
    barrel(g) { at(mesh(cyl(.82, .82, 1.7, 14), M('#c4552a'), 0, 0, 0, g), 0, 0, 0, 0, 0, Math.PI / 2); for (const x of [-.8, -.27, .27, .8]) at(mesh(cyl(.88, .88, .1, 14), M('#8a3418'), 0, 0, 0, g), x, 0, 0, 0, 0, Math.PI / 2); mesh(box(.5, .1, 1.7), M('#ffc53d'), 0, 0, 0, g); },
    salt(g) { sc(mesh(ico(.9, 1), M('#efe6d2'), 0, 0, 0, g), 1.1, .95, .85); mesh(cone(.34, .5, 7), M('#d8c9a8'), 0, .95, 0, g); mesh(cyl(.2, .2, .1, 8), M('#d92b2b'), 0, .82, 0, g); mesh(box(.8, .5, 1.6), M('#3f7fb8'), 0, 0, 0, g).scale.set(.8, .5, .98); },
    pack(g) { const p = G(); g.add(p); p.scale.setScalar(1.7); bag('#d92b2b', 0, -.48, 0, p); },
    gourd(g) { mesh(ico(.72, 1), M('#d9a441'), 0, -.3, 0, g); mesh(ico(.46, 1), M('#e6b858'), 0, .52, 0, g); mesh(cyl(.09, .12, .3, 6), M('#7b4a26'), 0, 1, 0, g); at(mesh(new T.TorusGeometry(.4, .07, 5, 10), M('#d92b2b'), 0, 0, 0, g), 0, .18, 0, Math.PI / 2); },
    pinecone(g) { sc(mesh(ico(.66, 1), M('#6b4526'), 0, 0, 0, g), .95, 1.25, .95); for (let r = 0; r < 5; r++) for (let i = 0; i < 7; i++) { const a = i * .898 + r * .45, k = [.42, .68, .74, .62, .34][r]; at(mesh(cone(.19, .34, 4), M(r % 2 ? '#9a6b3c' : '#83562e'), 0, 0, 0, g), Math.cos(a) * k, -.62 + r * .32, Math.sin(a) * k, Math.sin(a) * 1.1, 0, -Math.cos(a) * 1.1); } },
    limeBall(g) { rock(g, '#b9b6ae', 0, 0, 0, .9, .85, .9); for (const [x, y, z] of [[.5, .5, .3], [-.55, .2, .5], [.1, -.6, -.5], [-.2, .5, -.6]]) rock(g, '#8f8c86', x, y, z, .4, .4, .4, 0); },
    orange(g) { mesh(ico(.88, 2), M('#ff9420'), 0, 0, 0, g); mesh(cyl(.06, .08, .22, 5), M('#5d7a34'), 0, .92, 0, g); for (const s of [-1, 1]) at(sc(mesh(ico(.34, 0), M('#4c9a3a'), 0, 0, 0, g), 1.2, .18, .6), s * .3, .95, 0, 0, 0, s * .3); for (let i = 0; i < 8; i++) mesh(ico(.05, 0), M('#e87a10'), Math.cos(i * 2.4) * .8, -.3 + (i % 3) * .3, Math.sin(i * 2.4) * .8, g); },
    berry(g) { sc(mesh(ico(.86, 1), M('#e0263a'), 0, 0, 0, g), .95, 1.05, .95); mesh(cone(.3, .7, 7), M('#e0263a'), 0, -.85, 0, g).rotation.x = Math.PI; mesh(cone(.72, .35, 7), M('#4c9a3a'), 0, .88, 0, g); for (let i = 0; i < 16; i++) { const a = i * 2.4, y = -.55 + (i % 6) * .22, k = Math.sqrt(1 - y * y) * .84; mesh(ico(.055, 0), M('#ffd98a'), Math.cos(a) * k, y, Math.sin(a) * k, g); } },
  };
  // ชื่อ, แบบการขยับ, เสียงเตือน, เสียงตอนชน [ความถี่เริ่ม, จบ, วินาที]
  const N = {
    buffalo: ['ควาย', 'walk', 'bell', [130, 85, .8]], deer: ['กวาง', 'walk', 'step', [520, 330, .3]], goat: ['แพะ', 'walk', 'bell', [430, 380, .6]], mist: ['ก้อนหมอก', 'float', 'air', [300, 180, .7]],
    songthaew: ['รถแดง', 'drive', 'engine', [440, 430, .4]], cabbageTruck: ['รถขนกะหล่ำ', 'drive', 'engine', [360, 350, .5]], horse: ['ม้า', 'walk', 'step', [900, 420, .7]], elephant: ['ช้างป่า', 'walk', 'thump', [320, 620, .9]],
    frog: ['กบอกหนามน่าน', 'hop', 'croak', [190, 110, .35]], porter: ['พี่ลูกหาบ', 'walk', 'step', [240, 190, .3]], sage: ['เซียนขี่เมฆ', 'float', 'air', [660, 990, .6]], star: ['ดาวตก', 'spin', 'air', [1400, 700, .5]],
    goral: ['กวางผา', 'walk', 'step', [780, 560, .25]], serow: ['เลียงผา', 'walk', 'step', [600, 420, .3]], butterfly: ['ผีเสื้อไกเซอร์', 'flap', 'air', [1200, 1500, .25]], trout: ['ปลาเทราต์', 'leap', 'splash', [500, 200, .2]],
    luggage: ['กองสัมภาระ'], pointRock: ['หินชี้ฟ้า'], geyser: ['น้ำพุร้อนโป่งเดือด'], kaepmu: ['กองแคบหมู'], berryCrate: ['ลังสตรอว์เบอร์รี'], bunker: ['บังเกอร์กระสอบทราย'], lionRock: ['หินหัวสิงห์'], palm: ['ต้นเต่าร้างยักษ์'], bags: ['กองกระเป๋า'], gear: ['รองเท้าพัง'], flowers: ['ดงดอกหงอนนาค'], limestone: ['หินปูนแหลม'], fangSpring: ['บ่อน้ำพุร้อนฝาง'], rhodo: ['ต้นกุหลาบพันปี'], summit: ['ป้ายยอดดอย'],
    cabbage: ['กะหล่ำยักษ์'], barrel: ['ถัง'], stone: ['ก้อนหิน'], salt: ['กระสอบเกลือ'], pack: ['เป้หล่น'], gourd: ['น้ำเต้าเซียน'], pinecone: ['ลูกสนยักษ์'], limeBall: ['หินปูน'], orange: ['ส้มฝางยักษ์'], berry: ['สตรอว์เบอร์รียักษ์'],
  };
  // รวมชิ้นส่วนทึบที่ขยับพร้อมกันเป็นชิ้นเดียว (สีอยู่ที่จุด) ให้มือถือวาดน้อยครั้งลง
  const one = new T.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: .85 });
  function bake(root) {
    root.updateMatrixWorld(true);
    const hosts = [root]; root.traverse(o => { if (o !== root && o.name) hosts.push(o); });
    for (const h of hosts) {
      if (h.isMesh) continue;
      const inv = h.matrixWorld.clone().invert(), list = [], pos = [], col = [], v = new T.Vector3();
      const walk = o => { for (const c of o.children) { if (c.name) continue; if (c.isMesh && !c.material.map && !c.material.transparent && !(c.material.emissive && c.material.emissive.getHex())) list.push(c); walk(c); } };
      walk(h); if (list.length < 2) continue;
      for (const m of list) {
        const e = m.geometry.index ? m.geometry.toNonIndexed() : m.geometry, p = e.attributes.position, x = inv.clone().multiply(m.matrixWorld), c = m.material.color;
        for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).applyMatrix4(x); pos.push(v.x, v.y, v.z); col.push(c.r, c.g, c.b); }
      }
      list.forEach(m => { if (!m.children.length) m.removeFromParent(); else m.visible = false; });
      const e = new T.BufferGeometry(); e.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); e.setAttribute('color', new T.Float32BufferAttribute(col, 3)); e.computeVertexNormals();
      h.add(mesh(e, one, 0, 0, 0));
    }
  }
  const tpl = {};
  function make(k) {
    if (!tpl[k]) { tpl[k] = G(); B[k](tpl[k]); bake(tpl[k]); }
    const g = tpl[k].clone(true), u = { legs: [], wings: [], wheels: [], puffs: [] };
    g.traverse(o => { if (o.name === 'leg') u.legs.push(o); else if (o.name === 'wing') u.wings.push(o); else if (o.name === 'wheel') u.wheels.push(o); else if (o.name === 'puff') { o.material = o.material.clone(); u.puffs.push(o); } else if (o.name === 'head') u.h = o; else if (o.name === 'spin' || o.name === 'fish') u.body = o; });
    g.userData = u; return g;
  }
  // ขยับตามแบบของแต่ละตัว t เวลา p เฟส
  function move(k, g, t, p) {
    const u = g.userData, m = N[k][1];
    u.legs.forEach((l, i) => l.rotation.z = Math.sin(t * 5 + (u.legs.length === 2 ? i : i % 3 ? 0 : 1) * Math.PI) * .42);
    if (u.h) u.h.rotation.z = Math.sin(t * 1.6 + p) * .1;
    u.wheels.forEach(w => w.rotation.z = -t * 5);
    u.wings.forEach(w => w.rotation.x = -w.userData.s * (.4 + Math.sin(t * 9) * .45));
    if (m === 'float') g.position.y += .22 + Math.sin(t * 1.8 + p) * .16;
    if (m === 'flap') g.position.y += .1 + Math.sin(t * 2.6 + p) * .3;
    if (m === 'spin') { u.body.rotation.z = t * 2.4; g.position.y += Math.sin(t * 2 + p) * .2; }
    if (m === 'hop') g.position.y += Math.abs(Math.sin(t * 3.2 + p)) * .75;
    if (m === 'leap') { const a = t * 2.6 + p; u.body.position.y = .55 + Math.abs(Math.sin(a)) * 1.2; u.body.rotation.z = Math.cos(a) * Math.sign(Math.sin(a)) * .7; }
    steam(g, t);
  }
  function steam(g, t) { for (const q of g.userData.puffs || []) { const f = (t * .32 + q.userData.i) % 1; q.position.set(Math.sin(q.userData.i * 9 + t) * .22 * f, .35 + f * 2.5, 0); q.scale.setScalar(.45 + f * 1.3); q.material.opacity = .5 * (1 - f); } }
  return { make, move, steam, N };
};
