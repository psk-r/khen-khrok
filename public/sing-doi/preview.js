/* ฉากตัวอย่างสำหรับ render ภาพนิ่ง: window.shot(ชื่อ) */
(async () => {
  const T = THREE, R = new T.WebGLRenderer({ canvas: document.getElementById('c'), antialias: true, preserveDrawingBuffer: true, logarithmicDepthBuffer: false });
  R.shadowMap.enabled = true; R.shadowMap.type = T.PCFSoftShadowMap; R.toneMapping = T.ACESFilmicToneMapping; R.toneMappingExposure = 1; R.setPixelRatio(window.devicePixelRatio);
  const W = await SingWorld(T, R, 'suthep'), C = SingCar(T), cam = new T.PerspectiveCamera(60, 1, .3, 50000), { V } = W;
  const cars = [C.hatch('#f4c20d', '7'), C.songthaew(), C.hatch('#1458c8', '3'), C.hatch('#e8e9ea', '12')]; cars.forEach(c => W.scene.add(c));
  const beams = [-.55, .55].map(() => { const l = new T.SpotLight('#ffe9c4', 0, 190, .7, 1, 1); W.scene.add(l, l.target); return l; }), fill = new T.PointLight('#ffe2b5', 0, 26, 1.6); W.scene.add(fill);
  const place = (c, s, off, yaw = 0) => { const q = W.at(s), q2 = W.at(s + .7); c.position.copy(q.p).addScaledVector(q.r, off); c.position.y += .07 * (1 - Math.abs(off) / W.HALF); const f = q.t.clone(); f.y = (q2.p.y - q.p.y) / (W.step * .7); c.rotation.set(0, 0, 0); c.lookAt(c.position.clone().sub(f)); c.rotateY(yaw); c.visible = true; return c; };
  const day = (h, d = '2027-01-01') => Date.parse(`${d}T${h}:00+07:00`), CLR = { cloud: .3, fog: 0, rain: 0 };
  function shot({ s, ms, w = CLR, list = [], cam: cf, fov = 60, exp = 1, high, size, tree }) {
    cars.forEach(c => c.visible = false); const q = W.at(s), day = W.setSky(ms, w).day; list.forEach(a => place(cars[a[0]], a[1], a[2], a[3]));
    cam.fov = fov; cam.aspect = innerWidth / innerHeight; R.setSize(innerWidth, innerHeight, false); cam.updateProjectionMatrix(); cf(cam, q, W);
    W.route.visible = !!high; if (high) { W.rect.value.set(0, 0, 0, 0); } else W.focus(q.p.x, q.p.z, { size, tree }); if (W.local()) W.local().visible = !high; W.light(q.p.clone().lerp(cam.position, high ? 0 : .4)); R.toneMappingExposure = exp; W.sky.position.copy(cam.position);
    const on = day < .45 || w.fog > .5; beams.forEach((l, i) => { const c = cars[list[0]?.[0] ?? 0]; l.intensity = on && list.length ? 150 : 0; l.position.copy(c.localToWorld(V(i ? .6 : -.6, .68, -2.2))); l.target.position.copy(c.localToWorld(V(i ? .9 : -.9, -1.9, -24))); l.target.updateMatrixWorld(); });
    fill.intensity = on && list.length ? 26 : 0; if (list.length) fill.position.copy(cars[list[0][0]].localToWorld(V(0, 2.2, 5))); C.lights.red.emissiveIntensity = on ? 1.7 : .9; C.lights.white.emissiveIntensity = on ? 8 : .8; W.wat.light.intensity = day < .3 ? 900 : 0; R.render(W.scene, cam); return { ...R.info.render, y: q.p.y };
  }
  window.W = W; window.shot = shot; window.day = day; window.cam = cam; window.ready = true;
})().catch(e => { window.err = String(e.stack || e); });
