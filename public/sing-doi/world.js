/* โลกของด่าน: ภูมิประเทศ ถนน ต้นไม้ อาคาร ฟ้า จากข้อมูลจริง
   แกน x = ตะวันออก, z = ใต้, y = เมตรเหนือระดับน้ำทะเล  ข้อมูลสร้างจาก tools/sing-road/
   dem.bin ความสูง Copernicus GLO-30, sat.jpg ภาพ Sentinel-2, map.json แนวถนน/อาคารจาก OpenStreetMap ผ่าน Overture */
window.SingWorld = async (T, R, dir, { hdr = false, upto = 0 } = {}) => { // upto = สร้างถนนถึงจุดนี้พอ (ช่วงทดลองขับ)
  // hdr = วาดลง render target ก่อน แล้วค่อยแปลงสีทีหลัง
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t, sm = (a, b, v) => { v = clamp((v - a) / (b - a), 0, 1); return v * v * (3 - 2 * v); };
  const rng = a => () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const img = u => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = u; });
  const [map, demB, satI] = await Promise.all([fetch(dir + '/map.json').then(r => r.json()), fetch(dir + '/dem.bin').then(r => r.arrayBuffer()), img(dir + '/sat.jpg')]);
  const dem = new Uint16Array(demB), { nx, ny, cell, x0, z0, road, step } = map, WX = (nx - 1) * cell, WZ = (ny - 1) * cell;
  // r159 ใส่หมอกหลังแปลงสี ทำให้สีหมอกเพี้ยนจากขอบฟ้า ย้ายมาก่อน และแปลงสีหมอกจาก sRGB กลับเป็น linear
  if (T.ShaderChunk.fog_fragment) { T.ShaderChunk.opaque_fragment += '\n' + T.ShaderChunk.fog_fragment.replace('fogColor', hdr ? 'fogColor' : 'pow(fogColor, vec3(2.2))'); T.ShaderChunk.fog_fragment = ''; }
  const scene = new T.Scene(), V = (x, y, z) => new T.Vector3(x, y, z);
  const canvas = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); return c; };
  const tex = (c, o = {}) => { const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = 8; return Object.assign(t, o); };

  /* ---------- ความสูงพื้น ---------- */
  const D = (i, j) => dem[clamp(j, 0, ny - 1) * nx + clamp(i, 0, nx - 1)] / 10;
  function raw(x, z) { const u = (x - x0) / cell, v = (z - z0) / cell, i = Math.floor(u), j = Math.floor(v), f = u - i, g = v - j; return lerp(lerp(D(i, j), D(i + 1, j), f), lerp(D(i, j + 1), D(i + 1, j + 1), f), g); }
  // ความกว้างและเลนจริงตามช่วง: แถวของ road = x, z, สูง, กว้างเลน, เลนขึ้นที่สอง, เลนลงที่สอง (0..1)
  const SH = .6, row = s => { s = clamp(s, 0, road.length - 1.001); const i = Math.floor(s), f = s - i; return [3, 4, 5].map(k => lerp(road[i][k], road[i + 1][k], f)); }, half = s => { const [w, u, d] = row(s); return SH + w * (2 + u + d) / 2; }, camber = (s, off) => Math.max(0, Math.min(.045, .07 * (1 - Math.abs(off) / half(s))));
  const N = road.length, HC = 40, hash = new Map(), key = (i, j) => i * 4096 + j;
  road.forEach((p, i) => { const k = key(Math.floor(p[0] / HC), Math.floor(p[2 - 1] / HC)); hash.has(k) ? hash.get(k).push(i) : hash.set(k, [i]); });
  function near(x, z) { // จุดบนถนนที่ใกล้ที่สุดในระยะราว 40 ม.
    const a = Math.floor(x / HC), b = Math.floor(z / HC); let best = 1e9, bi = -1;
    for (let i = a - 1; i <= a + 1; i++) for (let j = b - 1; j <= b + 1; j++) for (const q of hash.get(key(i, j)) || []) { const p = road[q], d = (p[0] - x) ** 2 + (p[1] - z) ** 2; if (d < best) best = d, bi = q; }
    if (bi < 0) return null; let o = null;
    for (const i of [bi - 1, bi]) { if (i < 0 || i >= N - 1) continue; const A = road[i], B = road[i + 1], dx = B[0] - A[0], dz = B[1] - A[1], t = clamp(((x - A[0]) * dx + (z - A[1]) * dz) / (dx * dx + dz * dz), 0, 1), d = Math.hypot(A[0] + dx * t - x, A[1] + dz * t - z); if (!o || d < o.d) o = { d, y: lerp(A[2], B[2], t), s: i + t }; }
    return o;
  }
  function ground(x, z, o) { const h = raw(x, z); o = o === undefined ? near(x, z) : o; if (!o) return h; const n = (Math.sin(x * .21) * Math.cos(z * .17) + Math.sin(x * .07 + z * .11)) * .6 * sm(9, 22, o.d); return lerp(o.y - .22, h + n, sm(half(o.s) + 1.6, half(o.s) + 29.4, o.d)); }
  const at = s => { s = clamp(s, 0, N - 1.001); const i = Math.floor(s), f = s - i, A = road[i], B = road[i + 1], a = road[Math.max(0, i - 1)], b = road[Math.min(N - 1, i + 2)], tx = lerp(B[0] - a[0], b[0] - A[0], f), tz = lerp(B[1] - a[1], b[1] - A[1], f), l = Math.hypot(tx, tz); const cr = k => .5 * (2 * A[k] + (B[k] - a[k]) * f + (2 * a[k] - 5 * A[k] + 4 * B[k] - b[k]) * f * f + (3 * A[k] - a[k] - 3 * B[k] + b[k]) * f ** 3); return { p: V(cr(0), cr(2), cr(1)), t: V(tx / l, 0, tz / l), r: V(-tz / l, 0, tx / l) }; }; // r = ขวามือ
  const curve = i => { const a = at(i - 1.5).t, b = at(i + 1.5).t; return (a.x * b.z - a.z * b.x) / (3 * step); }; // + = เลี้ยวขวา

  /* ---------- วัสดุ ---------- */
  const satC = canvas(1024, Math.round(1024 * WZ / WX), (x, w, h) => x.drawImage(satI, 0, 0, w, h)), satD = satC.getContext('2d').getImageData(0, 0, satC.width, satC.height).data;
  const satAt = (x, z) => { const i = (clamp(Math.floor((z - z0) / WZ * satC.height), 0, satC.height - 1) * satC.width + clamp(Math.floor((x - x0) / WX * satC.width), 0, satC.width - 1)) * 4; return [satD[i], satD[i + 1], satD[i + 2]]; };
  const wild = (x, z) => { const [r, g, b] = satAt(x, z); return g >= b - 2 && r + g + b < 230; };
  const satT = new T.Texture(satI); satT.colorSpace = T.SRGBColorSpace; satT.anisotropy = 8; satT.needsUpdate = true;
  const noise = canvas(512, 512, (x, w, h) => { const q = rng(4); x.fillStyle = '#808080'; x.fillRect(0, 0, w, h); for (let i = 0; i < 9000; i++) { const s = 1 + q() * 7, v = 60 + q() * 150 | 0; x.globalAlpha = .28; x.fillStyle = `rgb(${v},${v},${v})`; x.save(); x.translate(q() * w, q() * h); x.rotate(q() * 6.3); x.fillRect(-s, -s * .3, s * 2, s * .6); x.restore(); } });
  const noiseT = tex(noise); noiseT.colorSpace = T.NoColorSpace;
  const U = { wet: { value: 0 } };
  const groundM = new T.MeshStandardMaterial({ map: satT, roughness: 1, vertexColors: true });
  groundM.onBeforeCompile = s => {
    s.uniforms.nz = { value: noiseT };
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 wp;').replace('#include <begin_vertex>', '#include <begin_vertex>\nwp=position;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 wp;uniform sampler2D nz;').replace('#include <map_fragment>', `
      vec3 sc=pow(texture2D(map,vMapUv).rgb,vec3(.86))*1.75;float n1=texture2D(nz,wp.xz*.16).r,n2=texture2D(nz,wp.xz*.021).r,n3=texture2D(nz,(wp.xz+wp.yy)*.7).r;
      float far=smoothstep(60.,420.,distance(cameraPosition,wp));
      vec3 grass=mix(vec3(.045,.075,.018),vec3(.15,.165,.05),n1*.65+n2*.5),soil=mix(vec3(.17,.075,.035),vec3(.36,.19,.10),n1*.6+n3*.4),rock=mix(vec3(.13,.12,.105),vec3(.34,.32,.29),n3*.7+n1*.3);
      vec3 loc=mix(grass,soil,clamp(vColor.g*(.55+n2*1.1)+smoothstep(.56,.7,n2)*.35,0.,1.));loc=mix(loc,rock,vColor.r*smoothstep(.35,.6,n2));
      vec3 c=mix(loc*(.7+.6*n3),sc*(.72+.56*n1),far*(1.-vColor.g*.7));diffuseColor.rgb*=c;`).replace('#include <color_fragment>', '');
  };

  /* ---------- ภูมิประเทศ: ไกล = ทั้งแผนที่ตามตาราง 30 ม. ใกล้ = ตารางละเอียดรอบกล้อง ---------- */
  const farM = groundM.clone(), rect = { value: new T.Vector4(0, 0, 0, 0) };
  farM.onBeforeCompile = s => { groundM.onBeforeCompile(s); s.uniforms.rc = rect; s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec4 rc;').replace('#include <clipping_planes_fragment>', 'if(wp.x>rc.x&&wp.x<rc.z&&wp.z>rc.y&&wp.z<rc.w)discard;'); };
  function grid(X0, Z0, nX, nZ, c, hgt, skirt) {
    const pos = new Float32Array(nX * nZ * 3), uv = new Float32Array(nX * nZ * 2), col = new Float32Array(nX * nZ * 3), ix = new Uint32Array((nX - 1) * (nZ - 1) * 6); let k = 0;
    for (let j = 0; j < nZ; j++) for (let i = 0; i < nX; i++) { const q = j * nX + i, x = X0 + i * c, z = Z0 + j * c, r = hgt(x, z, i, j); pos.set([x, r[0] - (skirt && (i === 0 || j === 0 || i === nX - 1 || j === nZ - 1) ? skirt : 0), z], q * 3); uv.set([(x - x0) / WX, 1 - (z - z0) / WZ], q * 2); col.set([r[1], r[2], 0], q * 3); }
    for (let j = 0; j < nZ - 1; j++) for (let i = 0; i < nX - 1; i++) { const a = j * nX + i; ix.set([a, a + nX, a + 1, a + 1, a + nX, a + nX + 1], k); k += 6; }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(pos, 3)); g.setAttribute('uv', new T.BufferAttribute(uv, 2)); g.setAttribute('color', new T.BufferAttribute(col, 3)); g.setIndex(new T.BufferAttribute(ix, 1)); g.computeVertexNormals(); return g;
  }
  const FS = upto ? 2 : 1, far = new T.Mesh(grid(x0, z0, Math.ceil(nx / FS), Math.ceil(ny / FS), cell * FS, (x, z, i, j) => [D(i * FS, j * FS) - (upto ? 3 : 0), 0, 0]), farM); if (upto) far.layers.set(1); scene.add(far);
  const plain = new T.Mesh(new T.RingGeometry(3000, 60000, 64, 1).rotateX(-Math.PI / 2), new T.MeshStandardMaterial({ color: '#4c5a3c', roughness: 1 })); plain.position.set(x0 + WX / 2, 285, z0 + WZ / 2); scene.add(plain);

  /* ---------- ถนน: ลาดยาง เส้นขอบขาว เส้นประแบ่งเลน เส้นทึบเหลืองคู่แบ่งขาขึ้นขาลง ---------- */
  const roadC = canvas(1536, 2048, (x, w, h) => { // 4 เลนเต็ม 13.6 ม. ยาว 24 ม. ช่วงที่เลนหายไปคือบีบคอลัมน์นั้นเหลือศูนย์
    const q = rng(9), px = w / 13.6; x.fillStyle = '#6e6c68'; x.fillRect(0, 0, w, h);
    for (const c of [0, 1, 2, 3].flatMap(i => [1.35 + i * 3.1, 2.95 + i * 3.1])) for (const o of [0, h, -h]) { const g = x.createLinearGradient((c - .55) * px, 0, (c + .55) * px, 0); g.addColorStop(0, '#2c2c2d00'); g.addColorStop(.5, '#3a3a3b66'); g.addColorStop(1, '#2c2c2d00'); x.fillStyle = g; x.fillRect((c - .55) * px, 0, 1.1 * px, h); }
    for (let i = 0; i < 130000; i++) { const v = 70 + q() * 90 | 0; x.fillStyle = `rgba(${v},${v},${v - 3},.55)`; x.fillRect(q() * w, q() * h, 1 + q() * 1.6, 1 + q() * 2); }
    for (let i = 0; i < 4; i++) { const a = q() * w * .8, b = 100 + q() * (h - 500), c = 90 + q() * 190, d = 120 + q() * 260; x.fillStyle = '#4a4a4a70'; x.fillRect(a, b, c, d); x.strokeStyle = '#1f1f1f90'; x.lineWidth = 3; x.strokeRect(a, b, c, d); }
    x.strokeStyle = '#1a1a1bb0'; x.lineWidth = 2; for (let i = 0; i < 9; i++) { let a = q() * w, b = 150 + q() * (h - 700); x.beginPath(); x.moveTo(a, b); for (let j = 0; j < 14; j++) x.lineTo(a += (q() - .5) * 44, b += q() * 38); x.stroke(); }
    const line = (c, W2, col) => { x.fillStyle = col; x.fillRect(c * px - W2 * px / 2, 0, W2 * px, h); }; line(.5, .13, '#dcdcd6'); line(13.1, .13, '#dcdcd6'); line(6.88, .11, '#e0a91c'); line(7.12, .11, '#e0a91c'); x.fillStyle = '#dcdcd6'; for (const c of [3.78, 9.98]) for (const y of [0, h / 2]) x.fillRect((c - .06) * px, y + h * .05, .12 * px, h / 8);
    for (let i = 0; i < 7800; i++) { const c = [.5, 13.1, 6.88, 7.12, 3.78, 9.98][i % 6]; x.fillStyle = '#6e6c68'; x.fillRect((c + (q() - .5) * .14) * px, q() * h, 1 + q() * 4, 1 + q() * 7); }
  });
  const roadM = new T.MeshStandardMaterial({ map: tex(roadC), roughness: .88, bumpMap: noiseT, bumpScale: .6 });
  const concrete = new T.MeshStandardMaterial({ color: '#8f8b82', roughness: .95, map: tex(noise) }), steel = new T.MeshStandardMaterial({ color: '#aeb4b8', metalness: .55, roughness: .45, side: T.DoubleSide });
  concrete.color.multiplyScalar(2.7);
  let bed = scene, START = 0, END = N - 1;
  function strip(prof, mat, ok = () => 1, a = START, b = END, sub = 4) { // prof: s => [[ระยะจากกลางถนน (+ขวา), สูงจากผิวถนน, u]...]
    const pos = [], uv = [], ix = []; let base = -1;
    for (let k = a * sub; k <= b * sub; k++) { const s = k / sub; if (!ok(s)) { base = -1; continue; } const q = at(s), c = pos.length / 3, cv = curve(s), far = cv ? .8 / Math.abs(cv) : 1e9, pr = prof(s), n = pr.length; for (let [o, y, u] of pr) { if (o * cv > 0 && Math.abs(o) > far) o = Math.sign(o) * far; pos.push(q.p.x + q.r.x * o, q.p.y + y, q.p.z + q.r.z * o); uv.push(u, s * step / 24); } if (base >= 0) for (let i = 0; i < n - 1; i++) ix.push(base + i, base + i + 1, c + i, base + i + 1, c + i + 1, c + i); base = c; }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setIndex(new T.BufferAttribute(new Uint32Array(ix), 1)); g.computeVertexNormals(); const m = new T.Mesh(g, mat); m.receiveShadow = true; bed.add(m); return m;
  }
  // ข้างไหนเป็นเหว (ต้องมีราวกัน) ข้างไหนเป็นไหล่เขา (มีรางน้ำ)
  const drop = [-1, 1].map(s => Float32Array.from(road, (p, i) => { const q = at(i); return p[2] - Math.min(raw(q.p.x + q.r.x * s * 26, q.p.z + q.r.z * s * 26), 1e4); }));
  const smooth = a => a.map((_, i) => { let t = 0; for (let k = -6; k <= 6; k++) t += a[clamp(i + k, 0, N - 1)]; return t / 13; }); drop[0] = smooth(drop[0]); drop[1] = smooth(drop[1]);
  const inst = (g, m, list, f) => { const o = new T.InstancedMesh(g, m, Math.max(1, list.length)), d = new T.Object3D(); list.forEach((a, i) => { d.position.set(0, 0, 0); d.rotation.set(0, 0, 0); d.scale.setScalar(1); f(d, a, i, o); d.updateMatrix(); o.setMatrixAt(i, d.matrix); }); o.count = list.length; o.frustumCulled = false; o.castShadow = o.receiveShadow = true; return o; };
  const dirtM = new T.MeshStandardMaterial({ color: '#7b6a55', roughness: 1, map: tex(noise) }), chevT = tex(canvas(128, 160, (x, w, h) => { x.fillStyle = '#f5b800'; x.fillRect(0, 0, w, h); x.strokeStyle = '#111'; x.lineWidth = 38; x.beginPath(); x.moveTo(28, -6); x.lineTo(92, h / 2); x.lineTo(28, h + 6); x.stroke(); x.lineWidth = 7; x.strokeRect(0, 0, w, h); }));
  const hairT = [0, 1].map(r => tex(canvas(256, 256, (x, w) => { x.translate(w / 2, w / 2); if (!r) x.scale(-1, 1); x.save(); x.rotate(Math.PI / 4); x.fillStyle = '#111'; x.fillRect(-88, -88, 176, 176); x.fillStyle = '#f5b800'; x.fillRect(-82, -82, 164, 164); x.restore(); x.strokeStyle = x.fillStyle = '#111'; x.lineWidth = 17; x.beginPath(); x.moveTo(-26, 62); x.lineTo(-26, -16); x.arc(2, -16, 28, Math.PI, 0); x.lineTo(30, 14); x.stroke(); x.beginPath(); x.moveTo(6, 10); x.lineTo(54, 10); x.lineTo(30, 46); x.fill(); })));
  const slowT = tex(canvas(384, 243, (x, w, h) => { x.fillStyle = '#f2f2ee'; x.fillRect(0, 0, w, h); x.fillStyle = '#14479c'; x.fillRect(8, 8, w - 16, h - 16); x.fillStyle = '#fff'; x.textAlign = 'center'; x.font = '600 78px Mitr'; x.fillText('รถช้า', w / 2, 108); x.fillText('ชิดซ้าย', w / 2, 200); }));
  // ผิวทาง ราว ราง ป้าย ของช่วง a..b อยู่ในกลุ่มเดียว ถอดทิ้งแล้วปูช่วงใหม่ได้
  function lay(a, b) { const old = bed; bed = new T.Group(); scene.add(bed); if (old !== scene) { scene.remove(old); old.traverse(o => o.geometry?.dispose()); } START = a; END = b;
  strip(s => { const [w, u, d] = row(s), h = half(s); let o = -h; const p = [[o, 0, 0]], g = (k, v) => { o += k; p.push([o, camber(s, o), v / 13.6]); }; g(SH, SH); g(w, SH + 3.1); g(w * u, SH + 6.2); g(w, SH + 9.3); g(w * d, SH + 12.4); g(SH, 13.6); return p; }, roadM);
  const posts = [];
  [-1, 1].forEach((sd, k) => {
    const cliff = s => s > 12 && s < N - 12 && drop[k][Math.round(s)] > 2.6, e = .75, by = L => s => { const h = half(s), o = L.map(([a, y, u = 0]) => [(h + a) * sd, y, u]); return sd < 0 ? o.reverse() : o; };
    strip(by([[e, .42], [e - .05, .5], [e + .03, .58], [e - .05, .66], [e, .74]]), steel, cliff).castShadow = true; strip(by([[0, -.005, 0], [1.5, -.1, .2], [2.3, -.5, .3]]), dirtM, cliff);
    strip(by([[0, 0, 0], [.5, -.02, .05], [.75, -.35, .08], [1.15, -.35, .12], [1.4, .06, .15], [1.6, .05, .18], [1.7, -.4, .2]]), concrete, s => !cliff(s));
    for (let i = Math.max(12, START); i < Math.min(END, N - 12); i++) if (cliff(i)) for (const f of [0, .5]) { const q = at(i + f), w = (half(i + f) + e + .1) * sd; posts.push([q.p.x + q.r.x * w, q.p.y, q.p.z + q.r.z * w, Math.atan2(q.t.x, q.t.z)]); }
  });
  bed.add(inst(new T.BoxGeometry(.11, 1.1, .16), steel, posts, (d, a) => { d.position.set(a[0], a[1] + .2, a[2]); d.rotation.y = a[3]; }));
  // ป้ายโค้งดำเหลือง ฝั่งนอกโค้ง
  const chev = chevT, chevs = [[], []];
  for (let i = Math.max(20, START + START % 2); i < Math.min(END, N - 20); i += 2) { const c = curve(i); if (Math.abs(c) > 1 / 42) { const q = at(i), s = -Math.sign(c), e = s * (half(i) + 1.15); chevs[c > 0 ? 0 : 1].push([q.p.x + q.r.x * e, q.p.y, q.p.z + q.r.z * e, Math.atan2(-q.t.x, -q.t.z)]); } }
  chevs.forEach((l, k) => { const t = chev.clone(); if (k) { t.repeat.x = -1; t.offset.x = 1; } t.needsUpdate = true; bed.add(inst(new T.PlaneGeometry(.62, .78), new T.MeshStandardMaterial({ map: t, roughness: .5, side: T.DoubleSide, emissive: '#fff', emissiveMap: t, emissiveIntensity: .12 }), l, (d, a) => { d.position.set(a[0], a[1] + 1.35, a[2]); d.rotation.y = a[3]; })); bed.add(inst(new T.CylinderGeometry(.035, .035, 1.5, 6), steel, l, (d, a) => d.position.set(a[0] , a[1] + .5, a[2]))); });
  // หลักกิโลเมตร
  for (let k = Math.max(1, Math.ceil(START * step / 1000)); k * 1000 < END * step; k++) { const q = at(k * 1000 / step), sd = drop[0][Math.round(k * 1000 / step)] > 2.6 ? 1 : -1, t = tex(canvas(128, 192, (x, w, h) => { x.fillStyle = '#eeeae0'; x.fillRect(0, 0, w, h); x.fillStyle = '#111'; x.textAlign = 'center'; x.font = '600 34px Mitr'; x.fillText('ดอยสุเทพ', 64, 70); x.font = '600 74px Mitr'; x.fillText(Math.round(N * step / 1000 - k), 64, 150); })); const m = new T.Mesh(new T.BoxGeometry(.55, .85, .28), [0, 0, 0, 0, 1, 1].map(f => new T.MeshStandardMaterial(f ? { map: t } : { color: '#dcd8cc' }))); m.position.copy(q.p).addScaledVector(q.r, sd * (half(k * 1000 / step) + 2.1)).y += .3; m.rotation.y = Math.atan2(-q.t.x, -q.t.z); m.castShadow = true; bed.add(m); }

  // ป้ายเตือนโค้งหักศอกก่อนถึงโค้งจริงราว 55 ม. และป้ายรถช้าชิดซ้ายในช่วงขาขึ้น 2 เลน (จุดตั้งป้ายเราวางเอง)
  const signs = []; let last = -99; const face = (s, t, w, h) => { const q = at(s), o = half(s) + 1.25, m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshStandardMaterial({ map: t, roughness: .5, alphaTest: .5, side: T.DoubleSide, emissive: '#fff', emissiveMap: t, emissiveIntensity: .14 })); m.position.copy(q.p).addScaledVector(q.r, -o).y += 2.05; m.rotation.y = Math.atan2(-q.t.x, -q.t.z); m.castShadow = true; bed.add(m); signs.push([q.p.x - q.r.x * o + q.t.x * .04, q.p.y, q.p.z - q.r.z * o + q.t.z * .04]); };
  for (let i = Math.max(12, START); i < Math.min(END, N - 8); i++) { const a = at(i - 2.5).t, c = at(i + 2.5).t, g = Math.atan2(a.x * c.z - a.z * c.x, a.x * c.x + a.z * c.z); if (Math.abs(g) < 1.2) continue; if (i - last > 7 && i - 9 > START) face(i - 9, hairT[g > 0 ? 1 : 0], 1.15, 1.15); last = i; }
  for (let s = Math.ceil(START / 110) * 110 + 32; s < END - 4; s += 110) if (row(s)[1] > .9 && row(s)[2] < .1) face(s, slowT, 1.5, .95);
  bed.add(inst(new T.CylinderGeometry(.04, .04, 2.9, 6), steel, signs, (d, a) => d.position.set(a[0], a[1] + 1.1, a[2])));
  return bed; }

  /* ---------- ต้นไม้ ---------- */
  const leafC = (hue, seed, blob = 1) => canvas(512, 512, (x, w, h) => { const q = rng(seed), tw = Array.from({ length: 15 }, (_, i) => { const a = i / 15 * 6.283 + q() * .5, l = 70 + q() * 130; return [Math.cos(a) * l, Math.sin(a) * l, 26 + q() * 26]; });
    for (let i = 0; i < 2600 * blob; i++) { const k = tw[q() * 15 | 0], e = Math.sqrt(q()), b0 = q() * 6.283, v = [k[0] * e + Math.cos(b0) * k[2] * q() * (.5 + e), k[1] * e + Math.sin(b0) * k[2] * q() * (.5 + e)], a = Math.atan2(v[1], v[0]), r = Math.min(240, Math.hypot(...v)), L = 13 + 22 * (i / 2600 / blob) + q() * 11; x.save(); x.translate(w / 2 + Math.cos(a) * r, h / 2 + Math.sin(a) * r); x.rotate(q() * 6.3); x.fillStyle = `hsl(${hue + (q() - .5) * 26},${20 + q() * 22}%,${L}%)`; const s = 6 + q() * 9; x.beginPath(); x.ellipse(0, 0, s, s * .42, 0, 0, 7); x.fill(); x.restore(); } });
  const bare = canvas(512, 1024, (x, w, h) => { // ต้นเต็มต้นสำหรับระยะไกล
    const q = rng(3); x.fillStyle = '#4a3d30'; x.fillRect(w / 2 - 11, h * .42, 22, h * .58); const L = [leafC(95, 5), leafC(88, 6)];
    for (let i = 0; i < 26; i++) { const a = q() * 6.283, r = Math.sqrt(q()), s = 150 + q() * 90, cy = h * .31 + Math.sin(a) * r * 200; x.filter = `brightness(${(1.25 - cy / h * 1.1).toFixed(2)})`; x.drawImage(L[i % 2], w / 2 + Math.cos(a) * r * 150 - s / 2, cy - s / 2, s, s); } x.filter = 'none'; });
  const leafM = (c, o = {}) => { const m = new T.MeshStandardMaterial({ map: tex(c), alphaTest: .42, side: T.DoubleSide, roughness: .85, ...o }); m.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\nnormal=normalize(vNormal);').replace('#include <opaque_fragment>', 'outgoingLight*=1.12;\n#include <opaque_fragment>'); }; return m; };
  function crown(n, seed, rx, ry, cy, size) { // ใบเป็นแผ่น ๆ รอบทรงพุ่ม แต่ใช้ normal ของทรงกลมให้แสงดูนุ่ม
    const q = rng(seed), P = [], Nn = [], U2 = [], ix = []; for (let i = 0; i < n; i++) { const u = q() * 2 - .8, a = q() * 6.283, r = Math.sqrt(Math.max(0, 1 - Math.min(1, u) ** 2)), c = V(Math.cos(a) * r * rx * (.5 + q() * .5), cy + Math.min(1, u) * ry * (.6 + q() * .4), Math.sin(a) * r * rx * (.5 + q() * .5)), e = new T.Euler(q() * 3, q() * 6, q() * 3), s = size * (.75 + q() * .5), b = P.length / 3;
      for (const [x, y] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const v = V(x * s / 2, y * s / 2, 0).applyEuler(e).add(c), nn = v.clone().sub(V(0, cy - ry * .35, 0)).normalize(); P.push(v.x, v.y, v.z); Nn.push(nn.x, nn.y, nn.z); U2.push((x + 1) / 2, (y + 1) / 2); } ix.push(b, b + 1, b + 2, b, b + 2, b + 3); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(Nn, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(U2, 2)); g.setIndex(ix); return g; }
  function cross(w, h, n = 2, up = .55) { const P = [], Nn = [], U2 = [], ix = []; for (let i = 0; i < n; i++) { const a = i / n * Math.PI, c = Math.cos(a), s = Math.sin(a), b = P.length / 3; for (const [x, y] of [[-1, 0], [1, 0], [1, 1], [-1, 1]]) { P.push(c * x * w / 2, y * h, s * x * w / 2); const nn = V(c * x * .7, up + y * .5, s * x * .7).normalize(); Nn.push(nn.x, nn.y, nn.z); U2.push((x + 1) / 2, y); } ix.push(b, b + 1, b + 2, b, b + 2, b + 3); } const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(Nn, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(U2, 2)); g.setIndex(ix); return g; }
  const grassC = canvas(256, 256, (x, w, h) => { const q = rng(12); for (let i = 0; i < 190; i++) { const a = w * (.08 + q() * .84), b = a + (q() - .5) * 90, t = h * (.05 + q() * .6); x.strokeStyle = `hsl(${62 + q() * 34},${30 + q() * 24}%,${18 + q() * 26}%)`; x.lineWidth = 2 + q() * 3; x.beginPath(); x.moveTo(a, h); x.quadraticCurveTo(a, (h + t) / 2, b, t); x.stroke(); } });
  const trunkG = new T.CylinderGeometry(.16, .34, 1, 7).translate(0, .5, 0), trunkM = new T.MeshStandardMaterial({ color: '#9a8873', roughness: 1, map: tex(noise) });
  const KIND = [[leafC(92, 31), crown(74, 1, 3.7, 3.4, 9.2, 3.1), 9], [leafC(84, 32), crown(88, 2, 4.6, 3.8, 11.6, 3.4), 11], [leafC(64, 33), crown(56, 3, 2.8, 3.3, 7.2, 2.6), 7]].map(([c, g, h]) => ({ m: leafM(c), g, h }));
  const bushM = leafM(leafC(90, 41)), bushG = crown(16, 7, 1.1, .8, .7, 1.5), farTM = leafM(bare, { alphaTest: .35 }), farTG = cross(9, 15, 2), grassM = leafM(grassC), grassG = cross(1.5, .8, 3, 1);
  const nearBld = new Map(); for (const b of map.bld) { const k = key(Math.floor(b[0] / 40), Math.floor(b[1] / 40)); nearBld.has(k) ? nearBld.get(k).push(b) : nearBld.set(k, [b]); }
  const clear = (x, z, r) => { for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (const b of nearBld.get(key(Math.floor(x / 40) + i, Math.floor(z / 40) + j)) || []) if (Math.hypot(b[0] - x, b[1] - z) < Math.max(b[2], b[3]) * .6 + r) return false; if (Math.hypot(x - map.mark[0], z - map.mark[1]) < 48) return false;
    for (const v of views) { const dx = x - v.p.x, dz = z - v.p.z, d = Math.hypot(dx, dz), f = dx * v.o.x + dz * v.o.z; if (d < 26 && f > 0 || d < 420 && f > d * .45 && raw(x, z) + 17 > v.p.y - 1 - f * .05) return false; } return true; };

  const views = (map.views || []).map(i => { const q = at(i), s = drop[1][i] > drop[0][i] ? 1 : -1; return { p: q.p, o: q.r.clone().multiplyScalar(s) }; }); // จุดชมวิว: เปิดช่องต้นไม้ฝั่งเหว

  let local = null;
  function focus(cx, cz, { size = 1200, c = 4, tree = 190, high = false } = {}) { // สร้างรายละเอียดรอบจุดนี้ (ในเกมจริงจะทยอยสร้างเป็นช่อง)
    if (local) scene.remove(local); local = new T.Group(); scene.add(local); const n = Math.round(size / c) + 1, X0 = Math.round(cx / cell) * cell - size / 2, Z0 = Math.round(cz / cell) * cell - size / 2;
    const g = new T.Mesh(grid(X0, Z0, n, n, c, (x, z) => { const o = near(x, z), h = ground(x, z, o), cut = o ? Math.max(0, 1 - o.d / 24) : 0, steep = o ? sm(.25, .9, Math.abs(raw(x, z) - o.y) / Math.max(6, o.d)) : 0; return [h, steep * sm(0, .5, cut), clamp(cut * 1.1 * (.35 + steep), 0, 1)]; }, 25), groundM);
    g.receiveShadow = true; local.add(g); rect.value.set(X0 + c, Z0 + c, X0 + size - c, Z0 + size - c);
    const T1 = [[], [], []], TF = [], BU = [], GR = [], q = rng(77), S = 6.2;
    for (let x = X0; x < X0 + size; x += S) for (let z = Z0; z < Z0 + size; z += S) { const a = x + q() * S, b = z + q() * S, r1 = q(), r2 = q(), r3 = q(), d = Math.hypot(a - cx, b - cz); if (!wild(a, b) && r1 > .22) continue; const o = near(a, b); if (o && o.d < half(o.s) + 3.8 + r2 * 2) continue; if (!clear(a, b, 3)) continue; const e = [a, ground(a, b, o) - .2, b, r2 * 6.28, .75 + r3 * .75]; if (d < tree && !high) T1[(r1 * 97 | 0) % 3].push(e); else TF.push(e); }
    if (!high) for (let x = cx - 110; x < cx + 110; x += 1.7) for (let z = cz - 110; z < cz + 110; z += 1.7) { const a = x + q() * 1.7, b = z + q() * 1.7, r = q(), o = near(a, b); if (!o || o.d < half(o.s) + 2.3 || o.d > 40 || !clear(a, b, 0)) continue; const e = [a, ground(a, b, o) - .08, b, r * 6.28, .7 + q() * .8]; if (r < .1) BU.push(e); else if (r < .75) GR.push(e); }
    const col = new T.Color(), put = (d, a, i, o) => { d.position.set(a[0], a[1], a[2]); d.rotation.y = a[3]; d.scale.set(a[4], a[4] * (.9 + (a[3] % 1) * .25), a[4]); const v = a[3] * 7 % 1; o.setColorAt(i, col.setHSL(.13 + v * .17, .22, .5 + v * .38)); };
    KIND.forEach((k, i) => { local.add(inst(k.g, k.m, T1[i], put)); local.add(inst(trunkG, trunkM, T1[i], (d, a) => { d.position.set(a[0], a[1], a[2]); d.rotation.y = a[3]; d.scale.set(a[4], a[4] * k.h, a[4]); })); });
    const ft = inst(farTG, farTM, TF, put); ft.castShadow = false; local.add(ft); local.add(inst(bushG, bushM, BU, put)); const gs = inst(grassG, grassM, GR, put); gs.castShadow = false; local.add(gs);
  }

  /* ช่วงที่ขับได้ a..b (ลำดับจุดบนถนน): พื้นละเอียดทั้งช่วง ต้นไม้แบ่งเป็นช่อง 60 ม. คืนค่า update(ตำแหน่ง) ไว้สลับต้นละเอียดกับแผ่นภาพ
     layer 1 = เห็นเฉพาะกล้องหลัก  layer 2 = เห็นเฉพาะในภาพสะท้อนถนนเปียก (ต้นไม้ใช้แผ่นภาพแทน) */
  async function section(a, b, tick = () => {}) {
    if (local) { scene.remove(local); local.traverse(o => { if (o.isInstancedMesh) o.dispose(); else o.geometry?.dispose(); }); } local = new T.Group(); scene.add(local); const pad = 260, c = 5, P = road.slice(Math.max(0, a - 12), Math.min(N, b + 20)), lo = k => Math.floor((Math.min(...P.map(p => p[k])) - pad) / cell) * cell, hi = k => Math.ceil((Math.max(...P.map(p => p[k])) + pad) / cell) * cell, X0 = lo(0), X1 = hi(0), Z0 = lo(1), Z1 = hi(1);
    const TS = 210, rest = () => new Promise(r => setTimeout(r, 0)), tiles = Math.ceil((X1 - X0) / TS) * Math.ceil((Z1 - Z0) / TS); let done = 0; const q = rng(77);
    const cellH = (x, z) => { const o = near(x, z), h = ground(x, z, o), cut = o ? Math.max(0, 1 - o.d / 24) : 0, steep = o ? sm(.25, .9, Math.abs(raw(x, z) - o.y) / Math.max(6, o.d)) : 0; return [h, steep * sm(0, .5, cut), clamp(cut * 1.1 * (.35 + steep), 0, 1)]; };
    const col = new T.Color(), put = (d, e, i, o) => { d.position.set(e[0], e[1], e[2]); d.rotation.y = e[3]; d.scale.set(e[4], e[4] * (.9 + (e[3] % 1) * .25), e[4]); const v = e[3] * 7 % 1; o.setColorAt(i, col.setHSL(.13 + v * .17, .22, .5 + v * .38)); };
    const keep = (m, cast) => { m.castShadow = cast; m.frustumCulled = true; m.computeBoundingSphere(); m.matrixAutoUpdate = false; local.add(m); return m; }, near60 = new Map(), G = 60, slot = (x, z) => { const k = Math.floor(x / G) + ',' + Math.floor(z / G); if (!near60.has(k)) near60.set(k, { x: (Math.floor(x / G) + .5) * G, z: (Math.floor(z / G) + .5) * G, t: [[], [], []], b: [], g: [] }); return near60.get(k); };
    for (let x = X0; x < X1; x += TS) for (let z = Z0; z < Z1; z += TS) {
      const w = Math.min(TS, X1 - x), d = Math.min(TS, Z1 - z), g = new T.Mesh(grid(x, z, Math.round(w / c) + 1, Math.round(d / c) + 1, c, cellH, 12), groundM); g.receiveShadow = true; g.matrixAutoUpdate = false; local.add(g); const TF = [], S = 6.2;
      for (let i = x; i < x + w; i += S) for (let j = z; j < z + d; j += S) { const A = i + q() * S, B = j + q() * S, r1 = q(), r2 = q(), r3 = q(); if (!wild(A, B) && r1 > .22) continue; const o = near(A, B); if (o && o.d < half(o.s) + 3.8 + r2 * 2 || !clear(A, B, 3)) continue; const e = [A, ground(A, B, o) - .2, B, r2 * 6.28, .75 + r3 * .75]; o && o.d < 34 ? slot(A, B).t[(r1 * 97 | 0) % 3].push(e) : TF.push(e); }
      if (TF.length) keep(inst(farTG, farTM, TF, put), false); tick(++done / tiles * .8); await rest();
    }
    for (let s = Math.max(0, a - 10); s < Math.min(N - 1, b + 16); s += .16) { const Q = at(s); for (const k of [-1, 1]) for (let n = 0; n < 4; n++) { const o = half(s) + 2.4 + q() * q() * 15, A = Q.p.x + Q.r.x * k * o, B = Q.p.z + Q.r.z * k * o, h = near(A, B); if (!h || h.d < half(h.s) + 2.3 || !clear(A, B, 0)) continue; const e = [A, ground(A, B, h) - .08, B, q() * 6.28, .7 + q() * .8]; (n === 0 && q() < .5 ? slot(A, B).b : slot(A, B).g).push(e); } }
    const L = []; for (const k of near60.values()) { const hi = new T.Group(), lowT = new T.Group(), gr = new T.Group(); local.add(hi, lowT, gr);
      const into = (g, m, cast, lay) => { m.castShadow = cast; m.frustumCulled = true; m.computeBoundingSphere(); m.matrixAutoUpdate = false; if (lay) m.layers.set(lay); g.add(m); };
      KIND.forEach((f, i) => { if (!k.t[i].length) return; into(hi, inst(f.g, f.m, k.t[i], put), true, 1); into(hi, inst(trunkG, trunkM, k.t[i], (d, e) => { d.position.set(e[0], e[1], e[2]); d.rotation.y = e[3]; d.scale.set(e[4], e[4] * f.h, e[4]); }), true, 1); });
      const all = k.t.flat(); if (all.length) into(lowT, inst(farTG, farTM, all, put), false, 2); if (k.b.length) into(gr, inst(bushG, bushM, k.b, put), false, 1); if (k.g.length) into(gr, inst(grassG, grassM, k.g, put), false, 1); L.push({ ...k, hi, lowT, gr }); }
    rect.value.set(X0 + c, Z0 + c, X1 - c, Z1 - c); tick(.9);
    return { update(p, R1 = 130, R2 = 85) { for (const k of L) { const d = Math.hypot(k.x - p.x, k.z - p.z), h = k.hi.visible ? d < R1 + 8 : d < R1 - 8; k.hi.visible = h; for (const m of k.lowT.children) h ? m.layers.disable(1) : m.layers.enable(1); k.gr.visible = d < R2; } }, shadow(on) { for (const k of L) for (const m of k.hi.children) m.castShadow = on; } };
  }

  /* ---------- อาคารจริงจากแผนที่ (รูปทรงประมาณ) ---------- */
  { const wallM = new T.MeshStandardMaterial({ roughness: .9, map: tex(canvas(256, 256, (x, w, h) => { x.fillStyle = '#fff'; x.fillRect(0, 0, w, h); for (const a of [40, 150]) { x.fillStyle = '#39424a'; x.fillRect(a, 80, 66, 96); x.strokeStyle = '#ddd'; x.lineWidth = 7; x.strokeRect(a, 80, 66, 96); } x.fillStyle = '#0002'; x.fillRect(0, 226, w, 30); })) }), roofM = new T.MeshStandardMaterial({ roughness: .8 }), q = rng(6), L = map.bld.map(b => [...b, raw(b[0], b[1]), q(), q()]).filter(b => { const o = near(b[0], b[1]); return (!o || o.d > Math.max(b[2], b[3]) / 2 + half(o.s) + 1.6) && Math.hypot(b[0] - map.mark[0], b[1] - map.mark[1]) > 45; }).map(b => (b[6] = ground(b[0], b[1]), b));
    const roof = new T.BufferGeometry(), v = [[-.56, 0, -.56], [.56, 0, -.56], [.56, 0, .56], [-.56, 0, .56], [-.5, 1, 0], [.5, 1, 0]], f = [3, 2, 5, 3, 5, 4, 1, 0, 4, 1, 4, 5, 0, 3, 4, 2, 1, 5]; roof.setAttribute('position', new T.Float32BufferAttribute(f.flatMap(i => v[i]), 3)); roof.computeVertexNormals(); const col = new T.Color();
    scene.add(inst(new T.BoxGeometry(1, 1, 1).translate(0, .5, 0), wallM, L, (d, b, i, o) => { d.position.set(b[0], b[6] - 2.5, b[1]); d.rotation.y = b[4]; d.scale.set(b[2], b[5] + 2.5, b[3]); o.setColorAt(i, col.set(['#d9d2c3', '#c9c4bb', '#cdbb9a', '#bfc7c4', '#a98a6a'][b[7] * 5 | 0])); }));
    scene.add(inst(roof, roofM, L, (d, b, i, o) => { d.position.set(b[0], b[6] + b[5], b[1]); d.rotation.y = b[4]; d.scale.set(b[2], Math.min(b[2], b[3]) * .28 + .3, b[3]); o.setColorAt(i, col.set(['#7c3a26', '#8d4a30', '#5d6468', '#6b2f22', '#87857f'][b[8] * 5 | 0])); })); }

  /* ---------- พระธาตุดอยสุเทพ (ย่อรายละเอียด) และซุ้มเส้นชัย ---------- */
  const gold = new T.MeshStandardMaterial({ color: '#e0a02a', metalness: .85, roughness: .28, emissive: '#6b3d00', emissiveIntensity: .25 }), roofR = new T.MeshStandardMaterial({ color: '#9a3b1d', roughness: .6 }), white = new T.MeshStandardMaterial({ color: '#e9e3d5', roughness: .8 });
  const add = (p, g, m, x = 0, y = 0, z = 0) => { const o = new T.Mesh(g, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; p.add(o); return o; };
  const wat = new T.Group(); { const [mx, mz] = map.mark; wat.position.set(mx, raw(mx, mz) + 1.5, mz); wat.rotation.y = .1; scene.add(wat); add(wat, new T.BoxGeometry(54, 24, 54), white, 0, -12, 0); add(wat, new T.BoxGeometry(56, .5, 56), concrete, 0, .1, 0);
    let y = .3; for (const [r, h] of [[6.4, 1.1], [5.7, 1], [5, 1], [4.4, .9]]) { add(wat, new T.BoxGeometry(r * 2, h, r * 2), gold, 0, y + h / 2, 0); y += h; } const pr = [[3.9, 0], [3.9, .5], [3.4, .7], [3.4, 1.3], [3, 1.5], [3, 2.2], [2.6, 2.4], [2.6, 3.2], [2.15, 3.5], [2.3, 4.2], [2.1, 5.4], [1.6, 6.3], [1.5, 6.6], [1.05, 6.8], [1.05, 7.3], [.8, 7.5], [.62, 9], [.4, 11], [.18, 13.4], [.05, 15.5], [0, 16]].map(([a, b]) => new T.Vector2(a, b)); const ch = add(wat, new T.LatheGeometry(pr, 12), gold, 0, y, 0); ch.rotation.y = .26;
    for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + Math.PI / 4, o = add(wat, new T.CylinderGeometry(.06, .06, 6, 6), gold, Math.cos(a) * 9, 3, Math.sin(a) * 9); for (let k = 0; k < 4; k++) add(o, new T.ConeGeometry(1.15 - k * .25, .4, 14), gold, 0, 2 + k * .6, 0); }
    const gable = (w, d, h, e) => { const s = new T.Shape([[-w / 2, 0], [-w * .27, h * .34], [0, h], [w * .27, h * .34], [w / 2, 0], [w / 2 - .5, -.15], [0, h * .86], [-w / 2 + .5, -.15]].map(p => new T.Vector2(...p))); const g = new T.ExtrudeGeometry(s, { depth: d, bevelEnabled: false }); g.translate(0, 0, -d / 2); return g; };
    for (let i = 0; i < 4; i++) { const g = new T.Group(); g.rotation.y = i * Math.PI / 2; wat.add(g); add(g, new T.BoxGeometry(9, 4.2, 7), white, 0, 2.4, -19); [[13, 8, 6, 4.4], [11.4, 10.5, 5.4, 5.3]].forEach(([w, d, h, y]) => { add(g, gable(w, d, h), roofR, 0, y, -19); add(g, gable(w * 1.02, .3, h * 1.02), gold, 0, y + .05, -19 + d / 2); add(g, gable(w * 1.02, .3, h * 1.02), gold, 0, y + .05, -19 - d / 2); }); for (const s of [-1, 1]) { add(g, new T.BoxGeometry(14, .25, 4.4), roofR, s * 13, 4, -21).rotation.x = .25; add(g, new T.BoxGeometry(14, 3.6, .3), white, s * 13, 2, -23); } } }
  function gantry(s, big, small, color, to = scene) { const q = at(s), H = half(s), g = new T.Group(); g.position.copy(q.p); g.rotation.y = Math.atan2(-q.t.x, -q.t.z); to.add(g); for (const x of [-H - 1.5, H + 1.5]) { for (const [a, b] of [[-.3, -.3], [.3, -.3], [.3, .3], [-.3, .3]]) add(g, new T.BoxGeometry(.07, 7.6, .07), steel, x + a, 3.4, b); for (let y = 0; y < 7; y += .7) { const o = add(g, new T.BoxGeometry(.9, .05, .05), steel, x, y, .3); o.rotation.z = (y / .7 % 2 ? 1 : -1) * .8; } add(g, new T.BoxGeometry(1.2, .6, 1.2), concrete, x, 0, 0); }
    const t = tex(canvas(2048, 300, (x, w, h) => { x.fillStyle = color; x.fillRect(0, 0, w, h); for (const a of [0, w - 260]) for (let i = 0; i < 6; i++) for (let j = 0; j < 7; j++) { x.fillStyle = (i + j) % 2 ? '#111' : '#f5f2e8'; x.fillRect(a + i * 43.4, j * 43, 44, 44); } x.fillStyle = '#fff6e2'; x.textAlign = 'center'; x.font = '400 150px Chonburi'; x.fillText(big, w / 2, 165); x.font = '500 62px Mitr'; x.fillText(small, w / 2, 262); })); const b = add(g, new T.BoxGeometry(H * 2 + 3.8, 1.9, .4), [0, 0, 0, 0, 1, 1].map(k => new T.MeshStandardMaterial(k ? { map: t, roughness: .6, emissive: '#fff', emissiveMap: t, emissiveIntensity: .15 } : { color })), 0, 6.3, 0);
    const ck = tex(canvas(512, 64, (x) => { for (let i = 0; i < 16; i++) for (let j = 0; j < 2; j++) { x.fillStyle = (i + j) % 2 ? '#151515' : '#eee'; x.fillRect(i * 32, j * 32, 32, 32); } })); const l = new T.Mesh(new T.PlaneGeometry(H * 2 - .2, 1.1).rotateX(-Math.PI / 2), new T.MeshStandardMaterial({ map: ck, roughness: .8, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 })); l.position.y = .09; l.receiveShadow = true; g.add(l); return b; }
  await Promise.all(['400 40px Chonburi', '500 40px Mitr', '600 40px Mitr'].map(f => document.fonts.load(f, 'กAa1')));
  if (!upto) lay(0, N - 1); if (!upto) gantry(8, 'ตีนดอยสุเทพ', `อนุสาวรีย์ครูบาศรีวิชัย  ${Math.round(road[8][2])} ม.`, '#1c2550'); gantry(N - 9, 'เส้นชัย', `พระธาตุดอยสุเทพ  ${Math.round(road[N - 1][2]).toLocaleString()} ม.`, '#b81f22');

  /* ---------- ไฟเมืองเชียงใหม่ตอนกลางคืน: จุดสว่างของภาพดาวเทียม ---------- */
  const cityM = new T.PointsMaterial({ size: 2.6, sizeAttenuation: false, vertexColors: true, transparent: true, opacity: 0, depthWrite: false, blending: T.AdditiveBlending, fog: false }); { const q = rng(15), p = [], c = []; for (let i = 0; i < 60000; i++) { const x = x0 + q() * WX, z = z0 + q() * WZ, [r, g, b] = satAt(x, z), h = raw(x, z); if (r + g + b < 330 || h > 420 && q() > .2) continue; p.push(x, h + 5 + q() * 6, z); const w = q(), k = .25 + q() * .75; c.push(k, k * (w < .7 ? .62 : .9), k * (w < .7 ? .25 : .85)); } const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('color', new T.Float32BufferAttribute(c, 3)); const o = new T.Points(g, cityM); o.frustumCulled = false; scene.add(o); }

  /* ---------- ฟ้า แสง หมอก ตามเวลาและอากาศ ---------- */
  const su = { sd: { value: V(0, 1, 0) }, top: { value: new T.Color() }, hor: { value: new T.Color() }, glow: { value: new T.Color() }, cl: { value: 0 }, clc: { value: new T.Color() }, day: { value: 1 } };
  const sky = new T.Mesh(new T.SphereGeometry(40000, 48, 32), new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, fog: false, uniforms: su, vertexShader: 'varying vec3 p;void main(){p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: `varying vec3 p;uniform vec3 sd,top,hor,glow,clc;uniform float cl,day;
    float h2(vec2 i){return fract(sin(dot(i,vec2(127.1,311.7)))*43758.5453);}float ns(vec2 e){vec2 i=floor(e),f=fract(e);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+1.),f.x),f.y);}float fb(vec2 e){float a=.5,s=0.;for(int i=0;i<6;i++){s+=a*ns(e);e=e*2.03+17.;a*=.5;}return s;}
    void main(){vec3 d=normalize(p);float h=max(d.y,0.);vec3 c=mix(hor,top,1.-pow(1.-h,3.2));float m=max(dot(d,sd),0.);c+=glow*(pow(m,6.)*.22+pow(m,60.)*.5+smoothstep(.99985,.99993,m)*30.);
    if(d.y>.005){vec2 e=d.xz/(d.y+.1)*1.5;float n=fb(e+fb(e*.6)*.8),t=mix(.62,.28,cl),a=smoothstep(t,t+.22,n)*smoothstep(.0,.14,d.y),l=smoothstep(t,t+.5,n-.06);c=mix(c,mix(clc*1.25,clc*.62,l)+glow*pow(m,10.)*.5,a*mix(.75,.97,cl));}
    if(day<.3){vec3 q=floor(d*260.);float s=fract(sin(dot(q,vec3(12.98,78.23,37.71)))*43758.5);c+=vec3(smoothstep(.9972,1.,s))*(1.-day/.3)*(1.-cl)*smoothstep(.02,.3,d.y)*.8;}
    c=mix(hor,c,smoothstep(0.,.09,d.y));gl_FragColor=vec4(c,1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}` })); sky.frustumCulled = false; sky.renderOrder = -1; scene.add(sky);
  const sun = new T.DirectionalLight('#fff', 3), hemi = new T.HemisphereLight('#fff', '#4b4a38', 1); sun.castShadow = true; sun.shadow.mapSize.set(4096, 4096); sun.shadow.bias = -.0004; sun.shadow.normalBias = .12; Object.assign(sun.shadow.camera, { left: -85, right: 85, top: 85, bottom: -85, near: 10, far: 700 }); scene.add(sun, sun.target, hemi); scene.fog = new T.FogExp2('#fff', .0002);
  const KEY = [[-12, '#060b1c', '#16213a', '#000000', '#8fa6e8'], [-5, '#0d1a3c', '#6a4550', '#7a2c12', '#8c7fb0'], [1, '#23406f', '#e08a55', '#ff7a30', '#ff9450'], [9, '#2b62a4', '#e9c39a', '#ffb469', '#ffc98c'], [25, '#1c5aa8', '#b9d0df', '#ffe2b8', '#fff0d8'], [55, '#14509e', '#a9c8de', '#fff3dd', '#fff8ec']].map(r => r.map((c, i) => i ? new T.Color(c) : c));
  const pm = new T.PMREMGenerator(R), es = new T.Scene(), esM = new T.Mesh(sky.geometry, sky.material); es.add(esM);
  function setSky(ms, w) {
    const K = window.KrokSky, S = K.sunAt(ms, ...map.pos), M = K.moonAt(ms, ...map.pos), h = S.alt, dir = o => { const a = o.az * Math.PI / 180, e = o.alt * Math.PI / 180; return V(Math.sin(a) * Math.cos(e), Math.sin(e), -Math.cos(a) * Math.cos(e)); };
    let i = 0; while (i < KEY.length - 2 && h > KEY[i + 1][0]) i++; const f = clamp((h - KEY[i][0]) / (KEY[i + 1][0] - KEY[i][0]), 0, 1), mix = k => KEY[i][k].clone().lerp(KEY[i + 1][k], f), day = sm(-7, 8, h), gloom = clamp(Math.max(sm(.5, .95, w.cloud), w.rain / 3), 0, 1), grey = new T.Color('#8f9aa2').multiplyScalar(lerp(.03, .8, day));
    su.sd.value.copy(dir(S)); su.top.value.copy(mix(1)).lerp(grey.clone().multiplyScalar(.6), gloom * .9); su.hor.value.copy(mix(2)).lerp(grey, Math.max(gloom * .9, w.fog * .9)); su.glow.value.copy(mix(3)).multiplyScalar(1 - gloom * .95); su.cl.value = w.cloud; su.clc.value.copy(mix(2)).lerp(new T.Color('#fff').multiplyScalar(lerp(.05, 1, day)), .55).lerp(grey, gloom * .8); su.day.value = day;
    scene.fog.color.copy(su.hor.value); scene.fog.density = lerp(.00013, .016, Math.pow(w.fog, 1.6)) + w.rain * .0006; plain.material.color.set('#4c5a3c');
    const bySun = h > -2; sun.userData.d = bySun ? dir({ ...S, alt: Math.max(h, 3) }) : dir({ az: M.az, alt: Math.max(M.alt, 25) }); sun.color.copy(bySun ? mix(4) : new T.Color('#9db6ff')); sun.intensity = bySun ? lerp(.2, 4.4, sm(-2, 14, h)) * (1 - gloom * .9) * (1 - w.fog * .6) : .35 + 1.1 * M.lit * sm(0, 15, M.alt) * (1 - gloom * .8);
    hemi.color.copy(su.top.value).lerp(su.hor.value, .55).lerp(new T.Color('#fff'), .25 * day).lerp(new T.Color('#5f78b8'), .55 * (1 - day)); hemi.intensity = lerp(.9, 2.3, day); U.wet.value = w.rain > .2 ? 1 : 0; roadM.roughness = w.rain > .2 ? .28 : .88; roadM.color.setScalar(w.rain > .2 ? .6 : 1); roadM.envMapIntensity = w.rain > .2 ? 1.2 : .4; cityM.opacity = (1 - sm(-4, 3, h)) * (1 - w.fog * .9); wat.night = day < .2;
    gold.emissiveIntensity = lerp(1.6, .25, day); esM.material = sky.material; scene.environment = pm.fromScene(es, 0, 1, 50000).texture; return { S, M, day };
  }
  const route = new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(road.filter((_, i) => i % 4 === 0).map(p => V(p[0], Math.max(p[2], raw(p[0], p[1])) + 9, p[1]))), 2400, 9, 8), new T.MeshBasicMaterial({ color: '#ffc21a', fog: false, toneMapped: false })); route.visible = false; scene.add(route);
  const light = p => { const d = sun.userData.d; sun.target.position.copy(p); sun.position.copy(p).addScaledVector(d, 320); };
  const wl = new T.PointLight('#ffb84d', 0, 90, 1.4); wl.position.set(wat.position.x, wat.position.y + 14, wat.position.z + 14); scene.add(wl); wat.light = wl;
  return { lay, half, camber, section, gantry, sun, su, roadM, noiseT, steel, canvas, tex, inst, rng, local: () => local, route, rect, scene, map, at, raw, ground, near, focus, setSky, light, sky, wat, N, step, drop, curve, V };
};
