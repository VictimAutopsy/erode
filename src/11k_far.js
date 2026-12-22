/* ---------- 11k. What the far places do ---------- */
const FARG = { cull: 0 };
/* The moon. While it rings, everything that listens is listening to the wrong side of the valley. */
const moon = { t: 0, w: -1, x: 0, z: 0, n: 0, k: 0, age: 0, warn: false }, moonRings = [];
const moonDeaf = () => moon.t > 0;
for (let i = 0; i < 6; i++) { const m = new Mesh(new THREE.TorusGeometry(1, .035, 6, 60), new THREE.MeshBasicMaterial({ color: new Color(.5, 1.6, 2.2), transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, fog: false })); m.visible = false; m.frustumCulled = false; m.quaternion.setFromUnitVectors(new V3(0, 0, 1), MOON); scene.add(m); moonRings.push(m); }
function arrayThings() {
  for (const A of ARR.arms) { A.k = A.v = 0; A.on = false; const { cr } = A, ux = Math.sin(A.a), uz = Math.cos(A.a); A.t = addThing({ kind: 'crank', act: 'search', x: ARR.s.x + cr.x - ux * 2.6, z: ARR.s.z + cr.z - uz * 2.6, g: new Group(), label: 'Crank this avenue round', dur: 3.2, use() { A.on = true; A.t.done = true; audio.play('dishturn', { x: ARR.s.x + cr.x, z: ARR.s.z + cr.z, reach: 170, gain: 1, wet: .6 }); audio.play('latch', { gain: .6 }); made(52); const n = ARR.arms.filter(a => a.on).length; say(n < 3 ? 'THE AVENUE TURNS' : 'THEY ALL FACE THE MOON', n < 3 ? `${3 - n} still ${n < 2 ? 'face' : 'faces'} the Minster.` : 'Now give them something to say. The plate is under the big one.', 3, 'var(--amber)'); } }); }
  addThing({ kind: 'plate', act: 'knock', x: ARR.s.x, z: ARR.s.z, g: new Group(), reach: 4.4, get label() { return ARR.arms.every(a => a.on) ? 'Shout at the moon' : 'Knock on the plate'; }, dur: .9, use(o) {
    ARR.shot = 1; if (!ARR.arms.every(a => a.on)) { audio.play('anvil', { gain: .6, wet: .7 }); made(40); const n = ARR.arms.filter(a => !a.on).length; return say('NOBODY IS LISTENING THAT WAY', `${n} ${n > 1 ? 'avenues' : 'avenue'} still to crank round to the moon.`, 3); } if (moon.w > 0 || moon.t > 0) return; moon.w = 2.56; anim.play('slam'); audio.play('moonshot', { gain: 1, wet: .9 }); cam.shake = 1.1; rumble(1, 1, 500); dust(P.x, P.y, P.z, 24, 1.6, 7); say('SHOOT FOR THE MOON', '', 2, '#bfeaff'); } });
  moon.t = 0; moon.w = -1; ARR.shot = 0;
}
function stepMoon(dt) {
  if (moon.w > 0) { moon.w -= dt; if (moon.w <= 1.28 && !moon.lit) { moon.lit = true; moon.age = 0; } if (moon.w <= 0) { moon.lit = false; moon.t = 120; moon.n = 0; moon.warn = false; moon.x = -ARR.s.x * .85; moon.z = -ARR.s.z * .85; audio.play('moonback', { gain: .9, wet: 1 }); cam.shake = .5; say('IT COMES BACK FROM THE MOON', 'For two minutes, every machine in the valley hears you somewhere else.', 5, '#bfeaff'); if (!S.sawMoon) { S.sawMoon = true; tell(['Two and a half seconds. I counted.', 'It came back sounding like somebody else. I suppose that is how all of this began.']); } G.din = 0; } }
  const up = moon.t > 0 || moon.w > 0 && moon.w <= 1.28; moon.age += dt; moon.k = damp(moon.k, up ? 1 : 0, up ? 3 : .8, dt); skyMat.uniforms.mk.value.set(moon.k, moon.age);
  moonRings.forEach((m, i) => { const t = moon.w > 0 ? (2.56 - moon.w) * 1.1 - i * .13 : -1, on = t > 0 && t < 1.3; m.visible = on; if (on) { const d = 12 + t * t * 620, b = ARR.big; m.position.set(ARR.s.x, ARR.s.y + b.h, ARR.s.z).addScaledVector(MOON, d); m.scale.setScalar(7 + d * .075); m.material.opacity = (1 - t / 1.3) * .8; } });
  if (moon.t <= 0) return; moon.t -= dt; if (moon.t < 25 && !moon.warn) { moon.warn = true; say('THE MOON IS FADING', 'Twenty-five seconds until they hear you again.', 3, '#bfeaff'); }
  if ((moon.n -= dt) < 0) { moon.n = .7; for (const e of stalkers) { if (e.dead || e instanceof Warden || e.state === 'sleep' || Math.hypot(e.x - P.x, e.z - P.z) < 5) continue; e.losT = 60; e.los = false; if (e instanceof Stalker) { if (e.state !== 'stagger') { e.sx = moon.x + mr(-30, 30); e.sz = moon.z + mr(-30, 30); if (e.state !== 'seek') e.go('seek', 13); else e.t = Math.max(e.t, 6); } } else if (e instanceof Listener) { if (e.state === 'tell') { e.state = 'prowl'; e.cd = 8; } e.wx = moon.x; e.wz = moon.z; } } }
  if (moon.t <= 0) { moon.t = 0; say('THE MOON GOES QUIET', 'They are turning round.', 3); G.huntT = Math.min(G.huntT, 14); for (const A of ARR.arms) A.on = false; audio.play('dishturn', { x: ARR.s.x, z: ARR.s.z, reach: 260, gain: .8, wet: .8 }); }
}
function stepArray(dt, d) {
  const busy = near && near.kind === 'crank' && P.use > 0; for (const A of ARR.arms) { const c = busy && near === A.t, was = A.k, cr = A.cr; if (c) { A.k = Math.max(A.k, P.use * .3); if ((cr.n = (cr.n || 0) - dt) < 0) { cr.n = .5; audio.play('crank', { gain: .5 }); noise(P.x, P.z, 30); } } else if (A.on) A.k = Math.min(1, A.k + dt * .11); else if (A.k > 0) { A.k = Math.max(0, A.k - dt * .035); if (A.k === 0) A.t.done = false; else if (A.k > .3) A.t.done = true; else if (!A.on) A.t.done = false; } A.v = Math.abs(A.k - was) / Math.max(dt, .001); const sp = c ? 3.4 : A.on && A.k < 1 ? 1.1 : A.v > 0 ? -.5 : 0; cr.g.rotation.z += sp * dt; cr.sh.forEach((m, i) => m.rotation.z += sp * 2.2 * dt * (i ? 1 : -1)); if (A.on && A.k > .3 && A.k < 1 && Math.random() < dt * 5) { const q = pick(A.d); dust(ARR.s.x + q.x, ARR.s.y + q.y + 4.5, ARR.s.z + q.z, 1, .5, 1); } }
  poseArray(); ARR.shot = Math.max(0, ARR.shot - dt * 1.4); ARR.plate.position.y = lgy0 + .92 - .3 * Math.sin(ARR.shot * 18) * ARR.shot * ARR.shot; if (d < 90) { if ((ARR.t -= dt) < 0) { ARR.t = mr(6, 15); const q = pick(ARR.d); audio.play(Math.random() < .5 ? 'hiss' : 'lcreak', { x: ARR.s.x + q.x, z: ARR.s.z + q.z, reach: 60, gain: .3 }); } if (!G.toldArr && d < 70) { G.toldArr = true; say('THEY ALL FACE THE SAME WAY', 'Three hand cranks, one to an avenue. Somebody has chalked a moon on each.', 4.5, '#bfeaff'); } }
}
const lgy0 = groundY(ARR.s.x, ARR.s.z) - ARR.s.y;
farStep.push({ s: ARR.s, f: stepArray });
function farThings() { arrayThings(); G.toldArr = false; }
function stepFar(dt) {
  stepMoon(dt); FARG.cull -= dt; for (const e of farStep) { const d = Math.hypot(P.x - e.s.x, P.z - e.s.z); if (FARG.cull < 0 && e.s.grp) e.s.grp.visible = d < 520; if (d < e.s.r + 150) e.f(dt, d); } if (FARG.cull < 0) FARG.cull = .5;
}
/* Kept with the trip. */
const farSave = () => ({ arr: ARR.arms.map(a => a.on ? 1 : 0), moon: Math.round(moon.t) });
function farLoad(o) { if (!o) return; ARR.arms.forEach((A, i) => { if (o.arr[i]) { A.on = true; A.k = 1; A.t.done = true; } }); if (o.moon > 0) { moon.t = o.moon; moon.x = -ARR.s.x * .85; moon.z = -ARR.s.z * .85; moon.age = 5; } }
