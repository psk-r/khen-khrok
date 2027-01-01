// node tools/sing-ride-test.js  ให้คนขับอัตโนมัติวิ่ง 1.5 กม. แรกของดอยสุเทพ ทั้งรถเดิมและรถแต่ง
const fs = require('fs'), path = require('path'), d = path.join(__dirname, '../public/sing-doi'); require(d + '/ride.js');
const { track, ride, pilot } = SingRide, m = JSON.parse(fs.readFileSync(d + '/suthep/map.json')), T = track(m.road, m.step), A = 8, B = A + 1500 / m.step; let bad = 0;
const ok = (n, v, t) => { if (!v) bad++; console.log(v ? 'ผ่าน' : 'ตก  ', n, t ?? ''); };
function run(opt, wet = 0, ctl = S => pilot(T, S), max = 300) { const c = ride(T, opt), S = c.S; c.wet = wet; c.place(A - .6, -2.2); let t = 0, top = 0, mo = 0, slow = 0; while (S.s < B && t < max) { c.step(1 / 60, ctl(S, t)); t += 1 / 60; top = Math.max(top, S.u * 3.6); mo = Math.max(mo, Math.abs(S.off)); if (S.u < 3 && t > 4) slow++; if (![S.x, S.z, S.u, S.v, S.w].every(Number.isFinite)) throw Error('NaN'); } return { t: +t.toFixed(1), top: Math.round(top), avg: Math.round(1500 / t * 3.6), off: +mo.toFixed(1), hits: S.hits, slow }; }
const M = { remap: 1, pipe: 1, wheel: 1, low: 1 }, a = run({}), b = run(M), w = run({}, 1); console.log('เดิม', a, '\nแต่ง', b, '\nเดิม ถนนเปียก', w);
for (const k of Object.keys(M)) { const r = run({ [k]: 1 }); console.log(k, r.t); ok(k + ' ไม่ทำให้ช้าลง', r.t <= a.t); }
ok('ถึงเส้น', a.t < 300 && b.t < 300 && w.t < 300); ok('รถแต่งเร็วกว่า', b.t < a.t); ok('เปียกช้ากว่า', w.t >= a.t); ok('อัตโนมัติไม่ชน', !a.hits && !b.hits);
{ const c = ride(T, {}); c.place(20, 0); let t = 0; while (c.S.u < 100 / 3.6 && t < 60) { c.step(1 / 60, { ...pilot(T, c.S, 9), brake: 0, gas: 1 }); t += 1 / 60; } console.log('0-100 ขึ้นเขา', t.toFixed(1), 's'); }
{ const r = run({}, 0, () => ({ gas: 1, steer: 1 }), 20); ok('หักสุดชนขอบแล้วไม่หลุดถนน', r.off < 5.3, r.off); }
{ const r = run(M, 1, (S, t) => ({ gas: 1, steer: Math.sin(t * 3), hand: t % 4 < 1 }), 60); ok('ส่ายและดึงเบรกมือ ไม่พังไม่หลุด', r.off < 5.3, JSON.stringify(r)); }
{ const c = ride(T, {}); c.place(60, 0); for (let i = 0; i < 300; i++) c.step(1 / 60, {}); ok('จอดบนเนินแล้วไม่ไหล', Math.abs(c.S.u) < .05 && Math.abs(c.S.s - 60) < .1); for (let i = 0; i < 180; i++) c.step(1 / 60, { brake: 1 }); ok('ถอยหลังได้', c.S.u < -2, c.S.u.toFixed(1)); }
process.exit(bad ? 1 : 0);
