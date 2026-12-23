/* ---------- 11bb. The cave the Hollow is in ----------
   Nobody built it. Two round rooms that water left: one where the rails come in, and five steps deeper a high one, where the pods stand in
   a ring. An old air shaft comes down through the roof of that one. All of it is one sum of distances (01c), so that the same few lines say what is
   drawn, where he can walk, and what a lamp can see. Places here are counted from the middle of the Hollow (HX, HZ); -z is where he looks when he comes home. ---------- */
/*<W*/
/* The middle of the high room and of the hall, how deep the first lies, where the steps begin, how wide each is and how far they reach to the sides; which way the shaft leans, a metre up. */
const NAVZ = -7, HALZ = 20.4, LOW = -.94, STEP0 = 14, STEPW = .62, STAIR = .61, SHAFT = { x: .36, z: -.34, px: 0, pz: -9.4, r: 2.15 };
/* Where the tunnels leave the hall: how far round from straight back. The last one is for later. */
const MOUTHS = [-.64, 0, .64, 1.28];
function homeY(x, z) { const d = Math.hypot(x, z - NAVZ) - STEP0; return d <= 0 || z < 3 ? LOW : d >= STEPW * 4 ? z > 6 ? .06 : LOW : Math.abs(Math.atan2(x, z - NAVZ)) < STAIR ? LOW + .2 * Math.ceil(d / STEPW) : LOW; }
/* On the steps his body goes up an even slope, while his feet find each of them. */
function homeRamp(x, z) { const d = Math.hypot(x, z - NAVZ) - STEP0; return d > -STEPW && d < STEPW * 5 && z > 3 && Math.abs(Math.atan2(x, z - NAVZ)) < STAIR ? clamp(LOW + .2 * (d / STEPW + .5), LOW, .06) : homeY(x, z); }
const roundD = (r, y, R, T, q) => { const a = r - R + q, b = y - T + q; return Math.hypot(Math.max(a, 0), Math.max(b, 0)) + Math.min(Math.max(a, b), 0) - q; }, sminD = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * .25; };
const nookD = (x, y, z, cx, cz, a, hx, hy, hz, q) => { const c = Math.cos(a), s = Math.sin(a), X = x - cx, Z = z - cz, u = Math.abs(X * c - Z * s) - hx + q, v = Math.abs(y - hy + 2) - hy + q, w = Math.abs(X * s + Z * c) - hz + q; return Math.hypot(Math.max(u, 0), Math.max(v, 0), Math.max(w, 0)) + Math.min(Math.max(u, v, w), 0) - q; };
const mouthD = (x, y, z, w, h, q) => { let m = 99; for (const a of MOUTHS) { const s = Math.sin(a), c = Math.cos(a), Z = z - HALZ, along = x * s + Z * c; if (along < 6) continue; const d = roundD(Math.abs(x * c - Z * s), y, w, h, q); m = Math.min(m, Math.max(d, 8 - along)); } return m; };
/* Benches stand in nooks turned to the middle of the hall: x, z, which way round. */
const NOOKS = [[-11.3, 11.7, .92], [11.3, 11.7, -.92]];
/* How far it is to the air, below nothing in it. Smooth: the rooms without what the weather did. */
function caveA(x, y, z) {
  const zn = z - NAVZ, rn = Math.hypot(x, zn); let a = roundD(rn, y, 18.5, 13.9 - rn * rn * .012, 8.5);
  a = sminD(a, roundD(Math.hypot(x, z - HALZ), y, 14.9, 10.4, 5.6), 2.4); a = sminD(a, roundD(Math.hypot(x, z + 25.6), y, 6.8, 11, 4.2), 1.6);
  if (y > 8) { const d = Math.hypot(x - SHAFT.px - SHAFT.x * y, z - SHAFT.pz - SHAFT.z * y) * .9 - SHAFT.r; a = sminD(a, Math.max(d, 10 - y), 1); }
  if (z > 8) { a = sminD(a, nookD(x, y, z, -13.9, 22.55, 0, 1.9, 3.6, 5.5, .9), .8); for (const [u, v, w] of NOOKS) a = sminD(a, nookD(x, y, z, u, v, w, 4.1, 3.9, 2.4, 1.1), 1.1); a = sminD(a, mouthD(x, y, z, 2.75, 5.5, 2.6), .7); }
  return a;
}
/* What must stay free, whatever the rock does: the ring of the pods, the air shaft, the reactor's end, the nooks, the rails. */
function caveF(x, y, z) {
  let a = roundD(Math.hypot(x, z - NAVZ), y, 17, 7.6, 2.6); if (y > 8) a = sminD(a, Math.max(Math.hypot(x - SHAFT.px - SHAFT.x * y, z - SHAFT.pz - SHAFT.z * y) * .92 - 1.95, 9.5 - y), .6); a = sminD(a, roundD(Math.hypot(x, z + 25.4), y, 5.6, 9.2, 2), .5);
  if (z > 6) { a = sminD(a, roundD(Math.hypot(x, z - HALZ), y, 13, 6.6, 2.2), .8); a = Math.min(a, nookD(x, y, z, -13.4, 22.55, 0, 1.75, 3.35, 4.95, .5)); for (const [u, v, w] of NOOKS) a = Math.min(a, nookD(x, y, z, u, v, w, 3.5, 3.5, 1.8, .6)); a = Math.min(a, mouthD(x, y, z, 2.45, 5.1, 2.4)); }
  return a;
}
/* Stones that hang from the roof: x, z, how long, how thick. */
const HANGS = (() => { const r = mulberry(4141), L = []; for (let i = 0; i < 60; i++) { const n = i < 34, a = r() * TAU, q = n ? 8 + r() * 7.5 : 5 + r() * 7, x = Math.sin(a) * q, z = (n ? NAVZ : HALZ) + Math.cos(a) * q, l = .7 + r() * r() * 2.6, t = .2 + l * .1 + r() * .16; if (Math.hypot(x - SHAFT.x * 12, z - SHAFT.pz - SHAFT.z * 12) < 4.2 || n && Math.cos(a) > .55 || !n && MOUTHS.some(m => Math.abs(angDiff(a, m)) < .3)) continue; L.push([x, z, l, t]); } return L; })();
/* The rock: beds that stand proud or were eaten back, blocks split along joints, lumps, and rubble at the foot. Below 0 it is stone. */
function caveD(x, y, z) {
  const a0 = caveA(x, y, z); let d;
  if (a0 > 3.6 || a0 < -3.6) d = -a0; else {
    const Y = y + 1.7 * (vn3(x * .055 + 9, 1, z * .055) - .5) + x * .05 + z * .03, v = Y * .92, i = Math.floor(v), f = v - i, led = lerp(h3(i, 7, 1), h3(i + 1, 7, 1), ss(.66, 1, f)) - .5, w = Y * 2.7, j = Math.floor(w), thin = lerp(h3(j, 3, 5), h3(j + 1, 3, 5), ss(.55, 1, w - j)) - .5, hi = ss(5.5, 9.5, y);
    /* blocks: each bed is split into its own, by flat joints, and each block sits a little further in or out */
    const bk = i * 7.3, bx = (x * .82 + z * .57) * .37 + bk, bz = (z * .82 - x * .57) * .37 - bk, X = Math.floor(bx), Z = Math.floor(bz), ux = bx - X, uz = bz - Z, bl = lerp(lerp(h3(X, i, Z), h3(X + 1, i, Z), ss(.8, 1, ux)), lerp(h3(X, i, Z + 1), h3(X + 1, i, Z + 1), ss(.8, 1, ux)), ss(.8, 1, uz)) - .5;
    const big = fb3(x * .13 + 3, y * .15, z * .13, 2) - .5, mid = vn3(x * .46, y * .5, z * .46) - .5, q = big * lerp(2.6, 3.4, hi) + led * lerp(1.15, .7, hi) + bl * lerp(.8, .5, hi) + thin * .24 + mid * .5 + (vn3(x * 1.5, y * 1.8, z * 1.5) - .5) * .2;
    d = -sminD(a0 + q + .1, caveF(x, y, z) + .16 * led + .1 * bl + .1 * thin + (mid - .5) * .16, .5);
    if (y > 4) for (const [hx, hz, l, t] of HANGS) { const X = x - hx, Z = z - hz, h2 = X * X + Z * Z; if (h2 > 1.9) continue; const top = -caveA(hx, y, hz); /* how far under the roof */ const u = clamp(1 - top / l), e = Math.sqrt(h2) - (t * u * (1 + .4 * (vn3(hx, y * 2.3, hz) - .5)) + .55 * u ** 6) + .2 * ss(l, l + .5, top); if (e < d) d = sminD(d, e, .4); }
  }
  /* the ground: under what is laid where he walks, stony toward the walls, earth in the light */
  if (y < 2.8) { const s = homeY(x, z), up = Math.hypot(x, z - NAVZ) - STEP0, foot = ss(-2.1, .2, a0), g = (up > 0 && up < STEPW * 4 && s > LOW ? LOW + up / STEPW * .2 - .14 : s - .03) + foot * foot * (.7 + .8 * vn3(x * .45, 2, z * .45)) + (foot > .02 ? foot * (vn3(x * 1.4, 5, z * 1.4) - .5) * .6 : 0) + (vn3(x * .8, 8, z * .8) - .5) * .03; d = Math.min(d, y - g); }
  return d;
}
/* What a worker does: the whole cave as triangles. Places, ways it faces, light and dark, where moss may grow. */
function caveMesh(c) {
  const F = { near: () => 1, at: caveD }, C = [], L = [], g = skin(F, [-21.2, -2, -34.4], [21.2, 21.5, 37], c, { lip: 1.5, each: (i, x, y, z, nx, ny, nz) => {
    let o = 0; for (const [h, w] of [[.35, .3], [.9, .35], [2.2, .35]]) o += w * clamp(caveD(x + nx * h, y + ny * h, z + nz * h) / h); const n = vn3(x * .23, y * .3, z * .23), run = ss(.5, .72, vn3(x * .9 + 7, y * .11, z * .9)), soot = ss(5, 11, y) * .34, v = (.4 + .75 * o) * (.86 + .3 * n) * (1 - soot) * (1 - .3 * run * (1 - Math.abs(ny))); C.push(clamp(v) * 255, clamp(v * (.985 - .03 * run)) * 255, clamp(v * (.95 - .06 * run)) * 255, 255);
    const b = Math.hypot(x - SHAFT.px, z - SHAFT.pz), q = Math.hypot(x - SHAFT.x * y, z - SHAFT.pz - SHAFT.z * y); L.push(y < 1 ? ss(6.4, 2.6, b) : y > 9 ? ss(4.4, 2.4, q) * .8 : 0); } });
  const n = g.P.length / 3, N = new Int16Array(n * 4); for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) N[i * 4 + k] = g.N[i * 3 + k] * 32767; return [g.P, N, new Uint8Array(C), new Float32Array(L), g.I];
}
/* The jobs a worker can be asked for that end in a shape. */
const SHAPES = { folk: folkMesh, cave: caveMesh };
/*W>*/
/* A shape that a worker makes: an empty one now, filled before the title is up. attr: name, numbers each, 0 to 1 or not; the last array says which corners belong together. */
function shapeOf(kind, a, b, weight, attr, then) {
  const g = new THREE.BufferGeometry(), put = l => { if (!l || !l.length) return; attr.forEach(([n, k, norm], i) => { if (n) g.setAttribute(n, new THREE.BufferAttribute(l[i], k, !!norm)); }); g.setIndex(new THREE.BufferAttribute(l[attr.length], 1)); then && then(g, l); g.computeBoundingSphere(); };
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(9), 3)); g.boundingSphere = new THREE.Sphere(new V3(), 1); HANDS.ask('m', [kind, a, b], 0, weight, put, () => SHAPES[kind](a, b)); return g;
}
/* The rock itself, and what of it stops him: rings of posts behind the face of the wall. */
function buildCave(q) {
  const c = { low: .42, auto: .32, medium: .32 }[settings.gfx] || (ROCKF.n > 1 ? .24 : .28), geo = shapeOf('cave', c, 0, 12, [['position', 3], ['normal', 4, 1], ['color', 4, 1], ['lf', 1]], g => { const rd = new Uint8Array(g.attributes.lf.count * 4); for (let i = 0; i < rd.length; i += 4) rd[i] = 1; g.setAttribute('rd', new THREE.BufferAttribute(rd, 4)); /* only what lies round the shaft can throw the daylight's shadow: a small list of its own */
    const P = g.attributes.position.array, I = g.index.array, K = []; for (let i = 0; i < I.length; i += 3) { const a = I[i] * 3, y = P[a + 1]; if (y > 6 && Math.hypot(P[a] - SHAFT.x * y, P[a + 2] - SHAFT.pz - SHAFT.z * y) < 6.6) K.push(I[i], I[i + 1], I[i + 2]); } rim.setAttribute('position', g.attributes.position); rim.setIndex(new THREE.BufferAttribute(new Uint32Array(K), 1)); rim.boundingSphere = new THREE.Sphere(new V3(SHAFT.x * 13, 13, SHAFT.pz + SHAFT.z * 13), 12); });
  const rock = new Mesh(geo, groundMat); rock.receiveShadow = true; q.g.add(rock); const rim = new THREE.BufferGeometry(); rim.setAttribute('position', new THREE.BufferAttribute(new Float32Array(9), 3)); rim.boundingSphere = new THREE.Sphere(new V3(), 1); const shade = new Mesh(rim, new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false, side: THREE.DoubleSide })); shade.castShadow = true; q.g.add(shade);
  const seen = [], ring = (cx, cz, y) => { for (let a = 0; a < TAU; a += .035) { const s = Math.sin(a), k = Math.cos(a); let r = 4, d = 0; for (; r < 24; r += Math.max(.05, d * .7)) { d = caveD(cx + s * r, y, cz + k * r); if (d < .06) break; } const x = cx + s * r, z = cz + k * r; if (r >= 24 || seen.some(([u, v]) => (u - x) ** 2 + (v - z) ** 2 < 1)) continue; seen.push([x, z]); addCol({ x: HX + cx + s * (r + 2.35), z: HZ + cz + k * (r + 2.35), r: 2.5, y: -2, h: 11 }); } };
  ring(0, NAVZ, LOW + 1.4); ring(0, HALZ, 1.5); return { rock, shade, seen };
}
