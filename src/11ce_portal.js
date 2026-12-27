/* ---------- 11ce. Where the lines come out ----------
   Three mouths in the valley, one at each place he can start from: a wall of cut stone with an arch, a few metres of concrete behind it, rock heaped round it, and the last of the
   track down to a buffer stop. PORT (06b) holds the path and its heights, and the ground is levelled for it there. The cart stands at the mouth he came out of, and takes him home. ---------- */
const PCOL = new Color();
/* One of the lines' own parts (11cc), as often as l says: metres along the track, how far aside and up, how it is turned, its colour. */
function portRow(T, g, k, l) {
  const src = RAIL.pool[k], m = new THREE.InstancedMesh(src.geometry, src.material, l.length); l.forEach(([s, x = 0, y = 0, ry = 0, v = 1], i) => { const o = railAt(T, s, _ka); _kd.compose(_p.set(o.x, o.y, o.z), _q.setFromEuler(_e.set(-Math.atan(o.c), o.a, 0, 'YXZ')), _s); _ke.compose(_p.set(x, y, 0), _q.setFromEuler(_e.set(0, ry, 0)), _s); m.setMatrixAt(i, _kd.multiply(_ke)); if (k === 'tie') m.setColorAt(i, PCOL.setRGB(v, v * .97, v * .9)); }); m.castShadow = m.receiveShadow = true; m.computeBoundingSphere(); g.add(m); return m;
}
/* The barrel: the shape of the arch, drawn along the track, darker the further in. */
function portBarrel(T, s0, s1) {
  const W = 2.42, H = 4.92, r = 2.2, prof = [[W, -.7], [W, .9], [W, H - r]], P = [], C = []; for (let i = 1; i <= 7; i++) { const a = i / 7 * X90; prof.push([W - r + Math.cos(a) * r, H - r + Math.sin(a) * r]); } const all = [...prof, ...prof.slice().reverse().map(([x, y]) => [-x, y])], n = Math.ceil((s1 - s0) / .9), o = {}, at = j => { const s = lerp(s0, s1, j / n), q = railAt(T, s, o), ca = Math.cos(q.a), sa = Math.sin(q.a), v = lerp(.05, .95, ss(s0, s1 + .5, s) ** 1.5); return all.map(([x, y]) => [q.x + x * ca, q.y - RAILY + y, q.z - x * sa, v * (y < 1 ? .6 : 1)]); };
  let A = at(0); for (let j = 1; j <= n; j++) { const B = at(j); for (let i = 0; i < all.length - 1; i++) for (const p of [A[i], B[i + 1], A[i + 1], A[i], B[i], B[i + 1]]) { P.push(p[0], p[1], p[2]); C.push(p[3]); } A = B; }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); const e = prep(g, 0xa9a194, .3), c = e.attributes.color; for (let i = 0; i < c.count; i++) c.setXYZ(i, c.getX(i) * C[i], c.getY(i) * C[i], c.getZ(i) * C[i]); return e;
}
/* The wall round the arch, in courses, with a coping, and two wings that come down on either side. Towards him is -z. */
function portFront(q) {
  const tone = () => pick2([0x9f9587, 0x938a7d, 0x857d71, 0xa99f90, 0x8d8272]), stone = (x0, x1, y0, y1, z, d) => { const w = x1 - x0; if (w > .12) q.w.add(slab(w - .025, y1 - y0 - .025, d + R(-.03, .05), { bev: .035, color: tone() }), (x0 + x1) / 2, (y0 + y1) / 2, z + d / 2 - R(0, .05)); };
  const course = [0, .62, 1.2, 1.84, 2.4, 3.02, 3.6, 4.2, 4.78, 5.4, 6]; for (let i = 0; i < course.length - 1; i++) { const y0 = course[i], y1 = course[i + 1], h = y0 - 2.7, x0 = h > 2.6 ? 0 : h > 0 ? .2 + Math.sqrt(2.6 * 2.6 - h * h) : 2.8; for (const s of [-1, 1]) for (let x = x0; x < 5.3;) { let e = Math.min(5.5, x + R(.7, 1.5)); if (5.5 - e < .45) e = 5.5; s > 0 ? stone(x, e, y0 - .02, y1, .12, .7) : stone(-e, -x, y0 - .02, y1, .12, .7); x = e; } }
  for (let x = -5.7; x < 5.6;) { const e = Math.min(5.7, x + R(1, 1.7)), gone = rnd() < .12; if (!gone) q.w.add(slab(e - x - .03, .34, 1.15, { bev: .05, color: tone() }), (x + e) / 2, 6.17, .42, 0, 0, R(-.008, .008)); x = e; }
  { const sh = new THREE.Shape(); sh.moveTo(-5.4, -1.2); sh.lineTo(-2.7, -1.2); sh.lineTo(-2.7, 2.7); for (let i = 0; i <= 10; i++) { const a = Math.PI - i / 10 * Math.PI; sh.lineTo(Math.cos(a) * 2.7, 2.7 + Math.sin(a) * 2.45); } sh.lineTo(2.7, -1.2); sh.lineTo(5.4, -1.2); sh.lineTo(5.4, 6); sh.lineTo(-5.4, 6); q.w.add(prep(new THREE.ExtrudeGeometry(sh, { depth: .5, bevelEnabled: false }), 0x4c463f), 0, 0, .3); }
  for (const s of [-1, 1]) { const a = s * .62, dx = Math.sin(a), dz = -Math.cos(a); for (let i = 0; i < 5; i++) { const u = .55 + i * 1.12, h = 5.1 - i * 1.02, x = s * 5.35 + dx * u, z = .35 + dz * u; for (let y = -.5; y < h - .1; y += .78) { const e = Math.min(h, y + .78); q.w.add(slab(.72, e - y - .02, 1.1, { bev: .045, color: tone() }), x, (y + e) / 2, z, 0, -a + R(-.015, .015)); } q.w.add(slab(.95, .22, 1.24, { bev: .05, color: tone() }), x, h + .1, z, 0, -a, 0); } }
}
/* A stop of old rails and timber where the track ends. */
function portStop(q) {
  const c = INK, wood = 0x8f7a62; for (const s of [-1, 1]) q.m.add(strut([s * .75, .0, -1.1], [s * .75, 1.02, .02], .055, c.rust, 6)).add(strut([s * .75, -.3, .1], [s * .75, 1.2, .1], .065, c.rust, 6)).add(disc(.17, .16, c.iron, 14), s * .75, .94, .38, X90); q.o.add(box(2.35, .36, .26, wood), 0, .94, .2).add(box(2.2, .16, .22, 0x76644f), 0, .3, .05); for (const x of [-.95, -.35, .35, .95]) q.m.add(slab(.2, .3, .03, { bev: .006, color: x * x > .5 ? 0x8e3527 : 0xd6cdb6 }), x, .94, .345);
}
function buildPorts() {
  const r0 = rnd; LINES.forEach((L, i) => { if (!L.k) return; const Q = PORT[L.k], T = Q.T, M = railAt(T, Q.sm, {}), y0 = M.y - RAILY; rnd = mulberry(7100 + i * 37); Q.i = i;
    const q = new Site({ x: M.x, y: y0, z: M.z, n: '' }), a = M.a + Math.PI, W = (x, z) => [M.x + x * Math.cos(a) + z * Math.sin(a), M.z - x * Math.sin(a) + z * Math.cos(a)];
    placed(q, 0, 0, 0, a, () => { archStones(q, .1); plateLamp(q, 5.44, -.74); const s = lineSign(L); s.position.set(0, 5.44, -.765); s.rotation.y = Math.PI; q.g.add(s); s.updateMatrix(); portFront(q);
      q.m.add(slab(.34, 1.5, .3, { cut: .12, bev: .025, color: INK.plate }), 2.02, .6, -1.24).add(disc(.2, .42, INK.iron, 16), 2.02, 1.15, -1.24, X90).add(slab(.5, .08, .46, { bev: .015, color: INK.dark }), 2.02, .04, -1.24).add(slab(.16, 1.3, .16, { cut: .1, bev: .015, color: INK.iron }), -2.02, .5, -1.24); });
    { const [x, z] = W(2.02, -1.24); Q.boom = boomAt(q.g, x - M.x, 1.15, z - M.z, a); }
    { const E = railAt(T, T.len + 3.35, {}); placed(q, E.x - M.x, E.y - y0, E.z - M.z, E.a, () => portStop(q)); addCol({ x: E.x, z: E.z, r: 1.15, y: E.y - 1, h: 2.2 }); }
    { const g = portBarrel(T, .7, Q.sm + .1); g.translate(-M.x, -y0, -M.z); q.w.add(g, 0, 0, 0); }
    /* the dark at its end: only seen from the valley, for it is behind him when he comes out */
    { const o = railAt(T, 1.2, {}), m = new Mesh(new THREE.PlaneGeometry(5, 5.8), new THREE.MeshBasicMaterial({ color: 0x050403, fog: false })); m.position.set(o.x - M.x, o.y - y0 + 2.2, o.z - M.z); m.rotation.y = o.a; q.g.add(m); Q.dark = m; }
    q.done(); Q.g = q.g;
    { const l = [], b = [], c = []; for (let s = .4; s < T.len + 2.7; s += .75) { l.push([s, R(-.05, .05), -.235 + R(-.012, .01), R(-.03, .03), R(.62, 1.05)]); b.push([s]); } for (let s = 1.6; s < Q.sm - .6; s += 2.3) c.push([s]); for (const [k, v] of [['tie', l], ['bar', b], ['arch', c]]) farOff(portRow(T, q.g, k, v), M.x, M.z, 170); for (const o of q.g.children.slice(-3)) o.position.set(-M.x, -y0, -M.z); }
    /* the rock it goes into: columns on both sides, the tall ones next to it, boulders over the top and round the foot */
    const col = [[], [], [], []], lump = [[], []], add = (l, geo, x, y, z, w, h, d, tilt, r) => { tint(x, y + h * .3, z, 2.2, cc1); const o = [x, y, z, w, h, d, R(-tilt, tilt), R(TAU), R(-tilt, tilt), cc1.clone().multiplyScalar(R(.82, 1.1))]; l.push(o); if (r) addStone(geo, o, r); }, side = (s, x) => { const o = railAt(T, s, _ka); return [o.x + x * Math.cos(o.a), o.z - x * Math.sin(o.a)]; };
    for (const e of [-1, 1]) { for (let s = Q.sm - 1.6, j = 0; s > -2.5; j++) { const w = R(1.7, 2.3), h = w * R(2.5, 3.3), [x, z] = side(s, e * (2.75 + w * .92)), wi = h / w > 2.9 ? 2 + (j & 1) : 1; add(col[wi], colGeo[wi], x, y0 + R(6.6, 8.2) - h * .7, z, w, h, w * R(.85, 1.1), .06, w * .72); s -= w * 1.25; }
      for (let s = Q.sm - 2.6, j = 0; s > -3; j++) { const w = R(1.6, 2.6), h = w * R(1.3, 2.4), [x, z] = side(s, e * (7.2 + R(-.4, 1.4))), wi = h / w > 2.1 ? 1 : 0; add(col[wi], colGeo[wi], x, groundY(x, z) + R(2.4, 5) - h * .7, z, w, h, w * R(.85, 1.15), .09, w * .72); s -= w * 1.35; }
      for (let j = 0; j < 9; j++) { const w = R(.4, 1.5), [x, z] = side(R(-4, Q.sm - .5), e * (9.3 + R(0, 3.4))); add(lump[1], cGeo[1], x, groundY(x, z) + w * .1, z, w * R(1, 1.4), w * R(.7, 1), w * R(.8, 1.2), .3, w * .85); } }
    for (let s = Q.sm - 1.9; s > -3; s -= 2) for (const e of [-1, 1]) { const [x, z] = side(s, e * 1.5 + R(-.3, .3)); add(lump[1], cGeo[1], x, y0 + 6.5 + R(-.1, .3) + ss(Q.sm - 2, 3, s) * .5, z, R(2, 2.5), R(1.25, 1.5), R(1.9, 2.4), .12, 0); }
    for (let j = 0; j < 4; j++) { const w = R(2, 2.8), h = w * R(1.9, 2.6), [x, z] = side(R(-3.2, -1.6), (j - 1.5) * 2.5); add(col[1], colGeo[1], x, y0 + R(7, 8.4) - h * .7, z, w, h, w, .08, w * .72); }
    const far = (geo, l, lo, mid) => { const m = makeInst(geo, groundMat, l, world, true); if (m) farOff(m, M.x, M.z, 'stone', lo, mid); }; col.forEach((l, j) => far(colGeo[j], l, colFar[j], colMid[j])); far(cGeo[1], lump[1], cFar[1]);
    { const p = []; for (let j = 0; j < 130; j++) { const s = R(Q.sm - 4, T.len + 3), t = R(.03, .12), [x, z] = side(s, R(-1.9, 1.9)); p.push([x, groundY(x, z) + t * .3, z, t * 1.4, t, t, R(TAU), R(TAU), 0, 0x9d958c]); } const m = makeInst(pebGeo, groundMat, p, world, false); m && farOff(m, M.x, M.z, 'small'); }
    /* the walls are solid, and nobody walks into the dark: round things in rows, for all of it is turned */
    for (const e of [-1, 1]) { for (const [x, z, r] of [[3.35, .5, .72], [4.4, .5, .72], [5.4, .4, .72], [5.95, -.45, .6], [6.6, -1.35, .55], [7.25, -2.3, .5], [7.9, -3.2, .5], [8.5, -4, .45]]) { const [X, Z] = W(e * x, z); addCol({ x: X, z: Z, r, y: y0 - 1, h: Math.abs(x) < 5.8 ? 7.4 : 1 + 5.4 - (x - 5.6) * 1.5 }); } { const [X, Z] = W(e * 2.02, -1.24); addCol({ x: X, z: Z, r: .3, y: y0 - .5, h: 1.9 }); } }
    for (const x of [-1.8, -.6, .6, 1.8]) { const [X, Z] = W(x, .9); addCol({ x: X, z: Z, r: .8, y: y0 - 1, h: 6 }).hc = .01; }
    [Q.lx, Q.lz] = W(0, -1.7); Q.ly = y0 + 5.7; Q.nx = Math.sin(a); Q.nz = Math.cos(a);
  }); rnd = r0;
}
/* The cart, s metres along the track of that place. */
function portPlace(k, s) { const q = PORT[k]; cartPlace(q.i, s, q.T, 0, 0, 0); }
/* Where he gets off, and which way he and the view look. */
function portStep(k) { const d = DROPS[k], y = Math.atan2(d.x, d.z); return [d.x, groundY(d.x, d.z), d.z, y + Math.PI, y]; }
/* It waits where the track ends. */
function cartOut(k) { const q = PORT[k], c = CART.rig; if (!q || !c) return; c.root.visible = true; c.body.position.y = 0; c.body.rotation.set(0, 0, 0); CART.v = 0; portPlace(k, q.T.len); cartCols(); for (const n in PORT) if (PORT[n].boom) PORT[n].boom.k = n === k ? 1 : 0; }
/* Inside the white at the end of the tunnel: he is out there now, and still on his way. */
function portOut(k) { rideEnd(); goOut(k, true); const q = PORT[k]; rideStart('out', { i: q.i, k, T: q.T, ox: 0, oy: 0, oz: 0, s: 6.4, v: 9, v0: 9, want: 1, lamp: 1 }); RIDE.ck = 1; portPlace(k, RIDE.s); }
/* Every frame in the valley. */
function stepPort(dt) {
  for (const k in PORT) { const q = PORT[k], b = q.boom; if (!b) continue; const near = Math.hypot(q.lx - P.x, q.lz - P.z) < 260; if (!near) continue; b.k = damp(b.k, k === G.region ? 1 : 0, 2.6, dt); b.arm.rotation.z = -b.k * 1.32; if (k === G.region) b.m.color.setRGB(3.6, 1.9, .5); else b.m.color.setRGB(3.2, .3, .1); }
  const q = PORT[G.region], l = lamps[3]; if (!q) return; const d = Math.hypot(q.lx - P.x, q.lz - P.z); if (d < 80) { l.position.set(q.lx, q.ly, q.lz); l.color.set(0xffc58a); l.distance = 15; l.intensity = 9 * ss(80, 60, d); } else if (d < 100) l.intensity = 0;
}
/* On his way home the view stays behind and watches him go. */
function watchCam() {
  const R = RIDE, T = R.T, o = railAt(T, T.len, _ka), d = DROPS[R.k], fx = Math.sin(o.a), fz = Math.cos(o.a), e = Math.sign((d.x - o.x) * fz - (d.z - o.z) * fx) || 1, x = o.x + fx * 5.5 + fz * 1.6 * e, z = o.z + fz * 5.5 - fx * 1.6 * e, y = Math.max(o.y, groundY(x, z)) + 2.2, c = CART.rig.root.position, tx = lerp(c.x, o.x, .25), tz = lerp(c.z, o.z, .25);
  return { x, y, z, yaw: Math.atan2(x - tx, z - tz), pitch: Math.atan2(y - c.y - 1.7, Math.hypot(x - tx, z - tz)), roll: 0, fov: 58 };
}
/* What "Ride home" does. */
function rideHome() { const k = G.region, q = PORT[k]; if (!q || RIDE.on || G.mode !== 'play' || P.hauled) return; rideStart('hop', { home: true, i: q.i, k, T: q.T, ox: 0, oy: 0, oz: 0, s: q.T.len, want: 1 }); camKeep(1.3); audio.play('servo', { gain: .3, rate: .8 }); noise(P.x, P.z, 26); }
function cartThing() { const q = PORT[G.region]; if (!q) return; const o = railAt(q.T, q.T.len - 2.2, _ka), d = DROPS[G.region], e = Math.sign((d.x - o.x) * Math.cos(o.a) - (d.z - o.z) * Math.sin(o.a)) || 1; addThing({ kind: 'cart', x: o.x + Math.cos(o.a) * 1.2 * e, z: o.z - Math.sin(o.a) * 1.2 * e, g: new Group(), label: 'Ride home', dur: 1.6, reach: 1.9, use: rideHome }); }
