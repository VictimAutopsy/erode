/* ---------- 6. World: open map, streamed in chunks ----------
   groundY() is the single source of truth: meshes, movement, bullets and AI all read it.
   Landmarks and roads never move. Loot, patrols and weather change every run. */
const WR = 575, HX = 3000, HZ = 3000; // storm wall radius; the Hollow is built far off the map
const SITES = [
  { id: 'radio', n: 'Longwave Station', x: -340, z: 70, r: 30, part: 'ear', guards: 2 },
  { id: 'obs', n: 'Hale Observatory', x: -230, z: -300, r: 28, part: 'optic', guards: 2 },
  { id: 'garage', n: 'Halloran\'s Garage', x: -150, z: 240, r: 26, part: null, guards: 1 },
  { id: 'row', n: 'Cinder Row', x: 20, z: 150, r: 38, part: null, guards: 2 },
  { id: 'vault', n: 'Data Vault 12', x: 10, z: -120, r: 28, part: 'memory', guards: 3 },
  { id: 'foundry', n: 'Foundry No. 4', x: 270, z: -250, r: 50, part: 'arm', guards: 4 },
  { id: 'press', n: 'The Press Hall', x: 120, z: -370, r: 26, part: 'arm', guards: 3 },
  { id: 'yard', n: 'The Switchyard', x: 310, z: 170, r: 52, part: 'leg', guards: 3 },
  { id: 'depot', n: 'Kettle Depot', x: 170, z: 370, r: 30, part: 'leg', guards: 2 },
  { id: 't1', n: 'Relay Ansel', x: -110, z: -212, r: 12, tower: true, guards: 2 },
  { id: 't2', n: 'Relay Brandt', x: 160, z: 20, r: 12, tower: true, guards: 2 },
  { id: 't3', n: 'Relay Corvo', x: 20, z: 330, r: 12, tower: true, guards: 2 }
];
const DROPS = { ash: { n: 'Ash Canyon', x: -530, z: 30, start: 0, d: 'Mesas, a radio mast and a dead observatory. Ears, optics, tape.' }, rail: { n: 'Rail Graveyard', x: 482, z: 232, start: .5, d: 'Open yards and long sight lines. Legs and hydraulics.' }, foundry: { n: 'The Foundry', x: 395, z: -362, start: 1.1, d: 'The Choir still works here, so it wakes sooner. Arms and weapons.' } };
const siteBy = Object.fromEntries(SITES.map(s => [s.id, s])), nodeAt = k => siteBy[k] || DROPS[k];
const ROADS = [['ash', 'radio'], ['radio', 'garage'], ['radio', 'vault'], ['radio', 'obs'], ['obs', 't1'], ['t1', 'vault'], ['obs', 'press'], ['press', 'foundry'], ['foundry', 'foundry2'], ['vault', 'foundry'], ['vault', 'row'], ['row', 'garage'], ['row', 'yard'], ['vault', 't2'], ['t2', 'yard'], ['yard', 'rail'], ['yard', 'depot'], ['yard', 'foundry'], ['garage', 't3'], ['t3', 'depot'], ['row', 't3']].map(([a, b]) => { const A = nodeAt(a), B = b === 'foundry2' ? DROPS.foundry : nodeAt(b), dx = B.x - A.x, dz = B.z - A.z; return { x: A.x, z: A.z, dx, dz, q: 1 / (dx * dx + dz * dz) }; });
function roadD(x, z) { x += 7 * Math.sin(z * .031); z += 6 * Math.sin(x * .027); let b = 1e9; for (const r of ROADS) { const px = x - r.x, pz = z - r.z, t = clamp((px * r.dx + pz * r.dz) * r.q), ex = px - r.dx * t, ez = pz - r.dz * t, d = ex * ex + ez * ez; if (d < b) b = d; } return Math.sqrt(b); }
const flatlands = (x, z) => Math.max(ss(310, 170, Math.hypot(x - 300, z - 210)), ss(270, 160, Math.hypot(x - 230, z + 280)));
const relief = (x, z) => (fbm(x * .0055 + 50, z * .0055 + 50, 3) - .5) * 34 + (fbm(x * .045 + 7, z * .045, 3) - .5) * 2.8;
function openAt(x, z) { let c = ss(27, 12, roadD(x, z)); for (const s of SITES) { const d = Math.hypot(x - s.x, z - s.z); if (d < s.r + 32) c = Math.max(c, ss(s.r + 32, s.r + 10, d)); } return c; }
function mesa(x, z) { const th = .52 + .11 * flatlands(x, z), m = fbm(x * .0095 + 9, z * .0095 + 31, 4); return m < th ? 0 : ss(th, th + .05, m) * (1 - openAt(x, z)); }
for (const s of SITES) s.y = relief(s.x, s.z);
function groundY(x, z) {
  if (x > 1500) return 0; let h = relief(x, z); const m = mesa(x, z);
  if (m > 0) { const top = 15 + 30 * vn(x * .012, z * .012 + 3), s = m * 4, k = Math.floor(s) + ss(.2, .75, s % 1); h += top * k / 4 + (fbm(x * .22, z * .22, 2) - .5) * 2.6 * m; }
  for (const s of SITES) { const d = Math.hypot(x - s.x, z - s.z); if (d < s.r + 26) h = lerp(h, s.y, ss(s.r + 26, s.r + 2, d)); } return h;
}
const regionAt = (x, z) => Math.hypot(x - 230, z + 280) < 215 ? 'foundry' : Math.hypot(x - 260, z - 240) < 240 ? 'rail' : 'ash';

/* Solids live in a 16 m grid, so nothing ever loops over the whole map. Circles {x,z,r}, boxes {x0,x1,z0,z1}; y..y+h tall. */
const GRID = 16, cells2 = new Map(), ck = (x, z) => (Math.floor(x / GRID) + 512) * 4096 + Math.floor(z / GRID) + 512;
function addCol(c) { const m = 3, x0 = c.r ? c.x - c.r : c.x0, x1 = c.r ? c.x + c.r : c.x1, z0 = c.r ? c.z - c.r : c.z0, z1 = c.r ? c.z + c.r : c.z1; c.cells = []; for (let i = Math.floor((x0 - m) / GRID); i <= Math.floor((x1 + m) / GRID); i++) for (let j = Math.floor((z0 - m) / GRID); j <= Math.floor((z1 + m) / GRID); j++) { const k = (i + 512) * 4096 + j + 512; let l = cells2.get(k); if (!l) cells2.set(k, l = []); l.push(c); c.cells.push(l); } return c; }
function dropCol(c) { for (const l of c.cells) { const i = l.indexOf(c); if (i >= 0) l.splice(i, 1); } }
function collide(o, r) {
  if (o.x < 1500) { const d = Math.hypot(o.x, o.z), m = WR + 14; if (d > m) { o.x *= m / d; o.z *= m / d; } } const l = cells2.get(ck(o.x, o.z)); if (!l) return;
  for (const k of l) { if (k.h < .5) continue; if (k.y > (o.y ?? 0) + 3) continue; if (k.r) { const dx = o.x - k.x, dz = o.z - k.z, m = k.r + r, d2 = dx * dx + dz * dz; if (d2 < m * m && d2 > 1e-6) { const d = Math.sqrt(d2); o.x = k.x + dx / d * m; o.z = k.z + dz / d * m; } } else if (o.x > k.x0 - r && o.x < k.x1 + r && o.z > k.z0 - r && o.z < k.z1 + r) { const a = o.x - k.x0 + r, b = k.x1 + r - o.x, c = o.z - k.z0 + r, d = k.z1 + r - o.z, n = Math.min(a, b, c, d); if (n === a) o.x = k.x0 - r; else if (n === b) o.x = k.x1 + r; else if (n === c) o.z = k.z0 - r; else o.z = k.z1 + r; } }
}
/* Walk with slopes: too steep to climb means slide along the foot of it. Going down is always allowed. */
function moveBody(o, dx, dz, r) {
  const n = Math.hypot(dx, dz); if (n > 1e-5) { const h = groundY(o.x, o.z), e = .8, steep = (a, b) => (groundY(o.x + a * e, o.z + b * e) - h) / e > 1.15;
    if (steep(dx / n, dz / n)) { const gx = groundY(o.x + .6, o.z) - h, gz = groundY(o.x, o.z + .6) - h, l = Math.hypot(gx, gz) || 1, k = Math.max(0, (dx * gx + dz * gz) / l); dx -= gx / l * k * 1.05; dz -= gz / l * k * 1.05; const q = Math.hypot(dx, dz); if (q < 1e-5 || steep(dx / q, dz / q)) dx = dz = 0; } o.x += dx; o.z += dz; } collide(o, r);
}
/* Distance along a ray to the first solid, and optionally to the ground. */
function castWorld(ox, oy, oz, dx, dy, dz, max, ground) {
  let best = max; const seen = new Set(); for (let t = 0; t <= max; t += 6) { const l = cells2.get(ck(ox + dx * t, oz + dz * t)); if (!l || seen.has(l)) continue; seen.add(l);
    for (const k of l) { if (seen.has(k)) continue; seen.add(k); if (k.r) { const px = k.x - ox, pz = k.z - oz, hl = Math.hypot(dx, dz) || 1e-6, b = (px * dx + pz * dz) / hl, m = px * px + pz * pz - b * b; if (b < 0 || m > k.r * k.r) continue; const q = (b - Math.sqrt(k.r * k.r - m)) / hl, y = oy + dy * q; if (q > 0 && q < best && y > k.y && y < k.y + k.h) best = q; }
      else { let a = 0, b = best; for (const [o, d, lo, hi] of [[ox, dx, k.x0, k.x1], [oy, dy, k.y, k.y + k.h], [oz, dz, k.z0, k.z1]]) { if (Math.abs(d) < 1e-7) { if (o < lo || o > hi) { a = 1e9; break; } } else { let p = (lo - o) / d, q = (hi - o) / d; if (p > q) [p, q] = [q, p]; a = Math.max(a, p); b = Math.min(b, q); } } if (a < b && a > 0) best = a; } } }
  if (ground) for (let t = 1.5, p = 0; t < best; p = t, t += 1.2 + t * .02) if (oy + dy * t < groundY(ox + dx * t, oz + dz * t)) { let a = p, b = t; for (let i = 0; i < 5; i++) { const m = (a + b) / 2; if (oy + dy * m < groundY(ox + dx * m, oz + dz * m)) b = m; else a = m; } return b; } return best;
}
function canSee(ax, ay, az, bx, by, bz) { const dx = bx - ax, dy = by - ay, dz = bz - az, l = Math.hypot(dx, dy, dz) || 1; return castWorld(ax, ay, az, dx / l, dy / l, dz / l, l - .5, true) >= l - .6; }

/* ---- chunks ---- */
const world = new Group(); scene.add(world);
const texClone = (t, rx, ry) => { const o = {}; for (const k of ['map', 'normalMap']) { o[k] = t[k].clone(); o[k].repeat.set(rx, ry); o[k].needsUpdate = true; } return o; };
const groundMat = new THREE.MeshStandardMaterial({ ...texClone(texAsh, 1, 1), vertexColors: true, roughness: .97 });
const rockMat = new THREE.MeshStandardMaterial({ map: texStone.map, normalMap: texStone.normalMap, roughness: .95, vertexColors: true });
function boulderGeo(uv) { const g = new THREE.IcosahedronGeometry(1, 2), p = g.attributes.position, s = Math.floor(R(999)); for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), n = .74 + .5 * vn(x * 1.5 + s, y * 1.5 + z * 1.9 + s); const q = v => Math.round(v * n * 3.4) / 3.4 * .55 + v * n * .45; p.setXYZ(i, q(x), q(y), q(z)); } return prep(g, 0xffffff, uv); }
const pick2 = a => a[Math.floor(rnd() * a.length)];
rnd = mulberry(1977);
const bGeo = [boulderGeo(.55), boulderGeo(.6)], cGeo = boulderGeo(1.5);
const treeGeo = [0, 1].map(() => { const k = new Kit(), arm = (x, y, z, dx, dy, dz, r, n) => { const e = [x + dx, y + dy, z + dz]; k.add(tube([[x, y, z], [x + dx * .5 + R(-.2, .2), y + dy * .55, z + dz * .5 + R(-.2, .2)], e], r, 0x4a413b, 4)); if (n) for (let i = 0; i < 3; i++) arm(...e, R(-1, 1), R(.3, 1.2), R(-1, 1), r * .55, n - 1); }; arm(0, -.3, 0, R(-.4, .4), 2.8, R(-.4, .4), .16, 2); return k.geo(); });
const pylonGeo = (() => { const k = new Kit(), H = 19; for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) k.add(tube([[a * 1.8, -.5, b * 1.8], [a * .5, H * .7, b * .5], [a * .25, H, b * .25]], .13, INK.iron, 3)); for (let i = 0; i < 6; i++) { const y = 1.5 + i * 2.6, r = 1.75 - i * .24; for (const s of [-1, 1]) k.add(box(.09, .09, r * 2.9, INK.rust), s * r, y, 0, .6).add(box(r * 2.9, .09, .09, INK.rust), 0, y, s * r, 0, 0, .6); } for (const y of [13.5, 16.5]) k.add(box(9, .22, .3, INK.iron), 0, y, 0).add(cyl(.09, .13, .8, INK.dark, 6), -4.2, y - .5, 0).add(cyl(.09, .13, .8, INK.dark, 6), 4.2, y - .5, 0); return k.geo(); })();
const CH = 64, CN = 22, chunks = new Map(), rocked = new Set(); let chunkQ = [];
const cAsh = new Color(0xb3aca6), cRock = new Color(0x958a82), cDark = new Color(0x655c57), cRoad = new Color(0x57524f), cSoot = new Color(0x8b827d), cOchre = new Color(0xb39f88), cc1 = new Color();
function tint(x, y, z, slope, out) { const f = regionAt(x, z), st = .5 + .5 * Math.sin(y * 1.1 + vn(x * .07, z * .07) * 4); out.copy(f === 'ash' ? cAsh : f === 'rail' ? cOchre : cSoot).lerp(st > .5 ? cRock : cDark, ss(.45, 1.1, slope) * (.6 + .4 * st)); const rd = roadD(x, z); if (rd < 6) out.lerp(cRoad, ss(6, 3.6, rd) * (.55 + .4 * vn(x * .3, z * .3))); return out.multiplyScalar(.74 + .42 * fbm(x * .06, z * .06, 3)); }
function makeInst(geo, mat, list, parent, shadow) { if (!list.length) return; const m = new THREE.InstancedMesh(geo, mat, list.length), c = new Color(); list.forEach((a, i) => { m.setMatrixAt(i, _m.compose(_p.set(a[0], a[1], a[2]), _q.setFromEuler(_e.set(a[6], a[7], a[8])), new V3(a[3], a[4], a[5]))); m.setColorAt(i, c.set(a[9])); }); m.castShadow = shadow; m.receiveShadow = true; m.computeBoundingSphere(); parent.add(m); return m; }
function makeChunk(ci, cj) {
  const g = new Group(), n = CN + 1, w = CN + 3, s = CH / CN, X0 = ci * CH, Z0 = cj * CH, H = new Float32Array(w * w), P = new Float32Array(n * n * 3), N = new Float32Array(n * n * 3), U = new Float32Array(n * n * 2), C = new Float32Array(n * n * 3), I = [];
  for (let j = 0; j < w; j++) for (let i = 0; i < w; i++) H[j * w + i] = groundY(X0 + (i - 1) * s, Z0 + (j - 1) * s);
  for (let j = 0, k = 0; j < n; j++) for (let i = 0; i < n; i++, k++) { const x = X0 + i * s, z = Z0 + j * s, q = (j + 1) * w + i + 1, y = H[q], dx = (H[q - 1] - H[q + 1]) / (2 * s), dz = (H[q - w] - H[q + w]) / (2 * s), l = 1 / Math.hypot(dx, 1, dz); P[k * 3] = x; P[k * 3 + 1] = y; P[k * 3 + 2] = z; N[k * 3] = dx * l; N[k * 3 + 1] = l; N[k * 3 + 2] = dz * l; U[k * 2] = (x + y * .6) * .14; U[k * 2 + 1] = (z + y * .6) * .14; tint(x, y, z, Math.hypot(dx, dz), cc1); C[k * 3] = cc1.r; C[k * 3 + 1] = cc1.g; C[k * 3 + 2] = cc1.b; if (i < CN && j < CN) I.push(k, k + n, k + 1, k + 1, k + n, k + n + 1); }
  const b = new THREE.BufferGeometry(); for (const [k, a, z] of [['position', P, 3], ['normal', N, 3], ['uv', U, 2], ['color', C, 3]]) b.setAttribute(k, new THREE.BufferAttribute(a, z)); b.setIndex(I); const m = new Mesh(b, groundMat); m.receiveShadow = m.castShadow = true; g.add(m);
  const r = mulberry(ci * 7919 + cj * 104729 + 5), f = (a, b) => a + r() * (b - a), cliff = [], rock = [], peb = [], tree = [], key = ci + ',' + cj, first = !rocked.has(key); rocked.add(key);
  for (let i = 0; i < 60; i++) { const x = X0 + f(0, CH), z = Z0 + f(0, CH), e = mesa(x, z); if (e > .06 && e < .8) { if (cliff.length < 20) { const w = f(1.6, 4), h = w * f(1.5, 3); cliff.push([x, groundY(x, z) - h * .1, z, w, h, w * f(.7, 1.3), f(-.15, .15), f(0, 6), f(-.15, .15), [0x9c948d, 0x837a73, 0xaaa199][i % 3]]); } continue; }
    if (e > 0 || openAt(x, z) > .45 || Math.hypot(x, z) > WR + 8) continue; if (rock.length < 7) { const s = f(.35, 1.7), y = groundY(x, z); rock.push([x, y + s * .1, z, s * f(.9, 1.5), s * f(.7, 1.2), s, f(0, .4), f(0, 6), f(0, .4), 0x9b938b]); if (s > .6 && first) addCol({ x, z, r: s * 1.05, y: y - 2, h: 2 + s * .9 }); } else if (tree.length < 3 && i % 5 === 0) { const y = groundY(x, z), s = f(.8, 1.5); tree.push([x, y, z, s, s, s, 0, f(0, 6), f(-.1, .1), 0xffffff]); if (first) addCol({ x, z, r: .3, y, h: 3 }); } }
  for (let i = 0; i < 46; i++) { const x = X0 + f(0, CH), z = Z0 + f(0, CH), s = f(.05, .22); peb.push([x, groundY(x, z) + s * .3, z, s * 1.3, s, s, f(0, 6), f(0, 6), 0, 0xa39b94]); }
  makeInst(cGeo, rockMat, cliff, g, true); makeInst(bGeo[Math.abs(ci + cj) & 1], rockMat, rock, g, true); makeInst(treeGeo[ci & 1], rockMat, tree, g, true); g.peb = makeInst(bGeo[0], rockMat, peb, g, false); world.add(g); return g;
}
const VIEW = 4.4;
function stream(all) { // build what's near (one chunk a frame), drop what's far
  if (P.x > 1500) return; const px = P.x / CH - .5, pz = P.z / CH - .5, i0 = Math.round(px), j0 = Math.round(pz);
  if (all || stream.i !== i0 || stream.j !== j0) { stream.i = i0; stream.j = j0; chunkQ = []; for (let i = -5; i <= 5; i++) for (let j = -5; j <= 5; j++) { const d = Math.hypot(i0 + i - px, j0 + j - pz); if (d < VIEW && !chunks.has((i0 + i) + ',' + (j0 + j))) chunkQ.push([i0 + i, j0 + j, d]); } chunkQ.sort((a, b) => b[2] - a[2]); for (const [k, g] of chunks) { const [i, j] = k.split(',').map(Number), d = Math.hypot(i - px, j - pz); if (g.peb) g.peb.visible = d < 1.7; if (d > VIEW + 1.2) { world.remove(g); g.children[0].geometry.dispose(); g.children.forEach(c => c.isInstancedMesh && c.dispose()); chunks.delete(k); } } }
  for (let n = all ? 999 : 1; n-- && chunkQ.length;) { const [i, j] = chunkQ.pop(), k = i + ',' + j; if (!chunks.has(k)) chunks.set(k, makeChunk(i, j)); }
}
const farU = { value: new V3() };
function buildFar() { // coarse skyline beyond the streamed ring
  const n = 150, E = 760, P = [], C = [], U = [], I = []; for (let j = 0, k = 0; j <= n; j++) for (let i = 0; i <= n; i++, k++) { const x = -E + i / n * E * 2, z = -E + j / n * E * 2, y = groundY(x, z); P.push(x, y - .6, z); U.push(x * .05, z * .05 + y * .05); tint(x, y, z, .35 + mesa(x, z) * .4, cc1); C.push(cc1.r, cc1.g, cc1.b); if (i < n && j < n) I.push(k, k + n + 1, k + 1, k + 1, k + n + 1, k + n + 2); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setIndex(I); g.computeVertexNormals(); const m = groundMat.clone(); m.onBeforeCompile = s => { s.uniforms.eye = farU; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 wp;').replace('#include <begin_vertex>', '#include <begin_vertex>\nwp=position;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 wp;uniform vec3 eye;').replace('#include <clipping_planes_fragment>', `if(distance(wp.xz,eye.xz)<${(CH * (VIEW - 1.05)).toFixed(1)})discard;`); }; const o = new Mesh(g, m); o.frustumCulled = false; world.add(o);
}

/* ---- building kit ---- */
const roofs = [], doors = [], lamps = Array.from({ length: 4 }, () => { const l = new THREE.PointLight(0xffa040, 0, 26, 1.8); scene.add(l); return l; });
const glowA = hot(0xffa436, 4), glowR = hot(0xff3a20, 5), glowB = hot(0x6fd6ff, 2.4), glassMat = new THREE.MeshStandardMaterial({ color: 0x1b2326, roughness: .2, metalness: .6 });
class Site {
  constructor(s) { this.s = s; s.spots = []; this.g = new Group(); this.g.position.set(s.x, s.y, s.z); world.add(this.g); this.m = new Kit(); this.c = new Kit(); this.a = new Kit(); this.r = new Kit(); }
  solid(x, z, w, d, h, y = 0) { const { s } = this; return addCol({ x0: s.x + x - w / 2, x1: s.x + x + w / 2, z0: s.z + z - d / 2, z1: s.z + z + d / 2, y: s.y + y - .5, h: h - y + .5 }); }
  post(x, z, r, h) { return addCol({ x: this.s.x + x, z: this.s.z + z, r, y: this.s.y - .5, h: h + .5 }); }
  b(k, w, h, d, c, x, y, z, solid, ry = 0, rx = 0, rz = 0) { this[k].add(box(w, h, d, c), x, y, z, rx, ry, rz); if (solid) { const q = Math.abs(Math.sin(ry)) > .7; this.solid(x, z, q ? d : w, q ? w : d, y + h / 2); } return this; }
  spot(kind, x, z, o = {}) { this.s.spots.push({ kind, x: this.s.x + x, z: this.s.z + z, ...o }); return this; }
  /* A ruined room: walls in 2.5 m panels, door gaps, patchy roof. */
  shell(x, z, w, d, h, { doors = [], roof = .75, col = [0xb0a9a0, 0x9a928a], k = 'c', ruin = .25, fl = INK.dark } = {}) {
    this.b('m', w, .12, d, fl, x, .02, z); const side = (len, at, fixed, vert, name) => { const ds = doors.filter(q => q[0] === name), n = Math.max(1, Math.round(len / 2.5)), sw = len / n; for (let i = 0; i < n; i++) { const u = -len / 2 + sw * (i + .5), D = ds.find(q => Math.abs(q[1] - u) < q[2] / 2 + .01), hh = rnd() < ruin ? h * R(.45, .85) : h, X = vert ? fixed : at + u, Z = vert ? at + u : fixed; if (D) { if (h > 5.2) this.b(k, vert ? .5 : sw, h - 4.8, vert ? sw : .5, pick2(col), X, 4.8 + (h - 4.8) / 2, Z); } else { this.b(k, vert ? .5 : sw, hh, vert ? sw : .5, pick2(col), X, hh / 2, Z); this.solid(X, Z, vert ? .6 : sw, vert ? sw : .6, hh); } } };
    side(w, x, z - d / 2, false, 'n'); side(w, x, z + d / 2, false, 's'); side(d, z, x - w / 2, true, 'w'); side(d, z, x + w / 2, true, 'e');
    if (roof) { roofs.push({ x0: this.s.x + x - w / 2, x1: this.s.x + x + w / 2, z0: this.s.z + z - d / 2, z1: this.s.z + z + d / 2 }); for (let i = 0; i < w / 3; i++) for (let j = 0; j < d / 3; j++) if (rnd() < roof) this.b('m', 2.95, .14, 2.95, pick2([INK.rust, INK.iron, INK.dark]), x - w / 2 + 1.5 + i * 3, h + R(-.05, .1), z - d / 2 + 1.5 + j * 3, false, 0, R(-.03, .03), R(-.03, .03)); for (let i = 0; i <= w / 6; i++) this.b('m', .25, .4, d, INK.rust, x - w / 2 + i * 6, h - .3, z); } return this;
  }
  lattice(x, z, w, h, c = INK.iron) { for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) this.m.add(tube([[x + a * w, 0, z + b * w], [x + a * w * .5, h * .6, z + b * w * .5], [x + a * w * .22, h, z + b * w * .22]], .14, c, 4)); const n = Math.round(h / 2.8); for (let i = 0; i < n; i++) { const t = i / n, r = w * lerp(1, .24, Math.min(1, t * 1.25)), y = 1 + t * h * .95; for (const s of [-1, 1]) this.m.add(box(.1, .1, r * 2.7, INK.rust), x + s * r, y, z, s * .7).add(box(r * 2.7, .1, .1, INK.rust), x, y, z + s * r, 0, 0, s * .7); } this.post(x, z, w * 1.25, h); return this; }
  car(x, z, ry, c = INK.rust) { const p = (g, a, b, d) => { const v = new V3(a, b, d).applyAxisAngle(new V3(0, 1, 0), ry); this.m.add(g, x + v.x, v.y, z + v.z, 0, ry); }; p(slab(1.9, .7, 4.3, { color: c, bev: .1 }), 0, .62, 0); p(slab(1.65, .62, 2, { color: INK.dark, top: .82, topZ: .75, bev: .08 }), 0, 1.2, -.2); for (const s of [-1, 1]) for (const e of [-1, 1]) p(cyl(.36, .36, .24, INK.dark, 10).applyMatrix4(new THREE.Matrix4().makeRotationZ(X90)), s * .88, .34, e * 1.35); this.post(x, z, 1.5, 1.5); return this; }
  boxcar(x, z, ry, c, tipped) { const q = Math.abs(Math.sin(ry)) > .7; this.m.add(slab(3, 3, 11, { color: c, bev: .08, cut: .05 }), x, 2.6, z, 0, ry, tipped ? .1 : 0); for (let i = 0; i < 6; i++) { const o = -4.6 + i * 1.84; for (const s of [-1, 1]) this.m.add(box(.12, 2.8, .16, INK.iron), x + (q ? o : s * 1.54), 2.6, z + (q ? s * 1.54 : o), 0, ry); } this.m.add(slab(2.6, .5, 11.6, { color: INK.dark }), x, .9, z, 0, ry); for (const e of [-3.8, -2.6, 2.6, 3.8]) for (const s of [-1, 1]) this.m.add(cyl(.45, .45, .2, INK.iron, 12), x + (q ? e : s * 1.1), .5, z + (q ? s * 1.1 : e), q ? X90 : 0, 0, q ? 0 : X90); this.solid(x, z, q ? 11.4 : 3.1, q ? 3.1 : 11.4, 4.1); return this; }
  track(x, z, len, vert) { for (const s of [-1, 1]) this.m.add(box(vert ? .14 : len, .16, vert ? len : .14, INK.steel), x + (vert ? s * .8 : 0), .14, z + (vert ? 0 : s * .8)); for (let i = 0; i < len / 1.6; i++) { const o = -len / 2 + i * 1.6; this.m.add(box(vert ? 2.6 : .3, .1, vert ? .3 : 2.6, 0x5a4b42), x + (vert ? 0 : o), .06, z + (vert ? o : 0), 0, R(-.05, .05)); } return this; }
  /* Opens only once the danger stage reaches `lv`. */
  gate(x, z, w, vert, lv) { const m = new Mesh(prep(new THREE.BoxGeometry(vert ? .5 : w, 4.8, vert ? w : .5, 1, 1, 1), INK.iron, .5), ironMat); m.castShadow = true; m.position.set(x, 2.4, z); this.g.add(m); const l = new Mesh(new THREE.BoxGeometry(vert ? .56 : w * .6, .12, vert ? w * .6 : .56), glowR); l.position.y = .9; m.add(l); doors.push({ m, l, lv, x: this.s.x + x, z: this.s.z + z, open: 0, mk: () => this.solid(x, z, vert ? .7 : w, vert ? w : .7, 4.8), col: null }); return this; }
  done() { for (const [k, m] of [['m', ironMat], ['c', rockMat], ['a', glowA], ['r', glowR]]) if (this[k].l.length) { const o = this[k].mesh(m, this.g); if (k === 'a' || k === 'r') o.castShadow = false; } }
}
const pits = [], lavaU = { t: { value: 0 } };
/*FOUNDRY*/
const BUILD = {
  radio(q) {
    q.shell(-6, -8, 20, 14, 6.4, { doors: [['s', 0, 5], ['e', 0, 5]] }).lattice(16, -6, 2.6, 52); for (const y of [18, 34, 51]) q.r.add(ball(.35, 0xffffff), 16, y, -6);
    for (const [x, z, a] of [[2, 14, .5], [-15, 13, -.4]]) { const d = new Mesh(new THREE.SphereGeometry(4, 20, 8, 0, TAU, 0, 1), new THREE.MeshStandardMaterial({ map: texArmor.map, color: 0xc9c4bb, roughness: .6, metalness: .3, side: THREE.DoubleSide })); d.position.set(x, 4.2, z); d.rotation.set(-2.2, 0, a); d.castShadow = true; q.g.add(d); q.m.add(cyl(.35, .6, 4.4, INK.iron, 8), x, 2.1, z); q.post(x, z, .8, 5); }
    for (let i = 0; i < 4; i++) q.b('m', 1.4, 2.3, .8, INK.iron, -14 + i * 2.2, 1.15, -13.6, true).b('a', .5, .06, .04, 0xffffff, -14 + i * 2.2, 1.7, -13.18); q.b('m', 5, 1.1, 1.4, INK.plate, -3, .55, -9, true);
    q.spot('part', -13, -4).spot('part', 1, -13).spot('up', -3, -6.5, { up: 'decoy' }).spot('shard', -8, -11).spot('box', 2.5, -4).spot('box', -14.4, -10.5).spot('box', 13, 2).spot('box', -18, 6).spot('note', 0, -10);
  },
  obs(q) {
    const n = 18, r = 12; for (let i = 0; i < n; i++) { const a = i / n * TAU; if (i === 4 || i === 5 || i === 13) continue; q.c.add(box(4.3, 6, .6, pick2([0xb7b0a7, 0xa39b92])), Math.cos(a) * r, 3, Math.sin(a) * r, 0, -a + X90); for (const e of [-1.5, 0, 1.5]) q.post(Math.cos(a) * r - Math.sin(a) * e, Math.sin(a) * r + Math.cos(a) * e, .85, 6); }
    const dm = new Mesh(new THREE.SphereGeometry(12.6, 30, 12, .55, TAU - .75, 0, X90), new THREE.MeshStandardMaterial({ map: texArmor.map, normalMap: texArmor.normalMap, color: 0xb9b4ab, roughness: .55, metalness: .4, side: THREE.DoubleSide })); dm.position.y = 6; dm.castShadow = true; q.g.add(dm); q.c.add(torus(12.4, .4, 0x9a928a, TAU, 36, 5), 0, 6, 0, X90); q.b('m', 23, .12, 23, INK.dark, 0, .02, 0);
    q.m.add(cyl(1.1, 1.3, 9, INK.iron, 16), 1, 6.5, -1, 0, 0, -.8).add(cyl(1.35, 1.35, .8, INK.dark, 16), 4.2, 9.6, -1, 0, 0, -.8).add(cyl(1.2, 2, 3.4, INK.dark, 10), 0, 1.7, -1); q.post(0, -1, 2, 6); roofs.push({ x0: q.s.x - 10, x1: q.s.x + 10, z0: q.s.z - 10, z1: q.s.z + 10 });
    q.shell(19, 8, 8, 8, 4.8, { doors: [['w', 0, 4]], roof: .6 }); q.spot('part', 6, -6).spot('part', -6, -6).spot('up', -5, 5, { up: 'thermal' }).spot('box', 7, 5).spot('box', 21, 10).spot('box', 21, 5.5).spot('shard', 3, 7).spot('note', -8, 0).spot('box', -16, -10);
  },
  garage(q) {
    q.shell(-6, -8, 18, 12, 5.4, { doors: [['s', -4, 5], ['s', 5, 5]], roof: .85 }).car(-10, -8, .1).car(2, 8, 1.2, INK.iron).car(-14, 9, 2.4).car(14, -4, .4, INK.scrap); q.b('m', 12, .3, 7, INK.iron, 10, 5, 9); roofs.push({ x0: q.s.x + 4, x1: q.s.x + 16, z0: q.s.z + 5.5, z1: q.s.z + 12.5 }); for (const [x, z] of [[5, 6.5], [15, 6.5], [5, 11.5], [15, 11.5]]) q.b('m', .3, 5, .3, INK.rust, x, 2.5, z, true); for (const x of [8, 12]) q.b('m', .9, 1.8, .6, INK.scrap, x, .9, 9, true);
    q.m.add(cyl(.2, .25, 8, INK.iron, 8), 17, 4, 14).add(slab(4.6, 2.2, .3, { color: INK.scrap }), 17, 8, 14); q.post(17, 14, .4, 8); q.b('m', 5, 1, 1, INK.plate, -9, .5, -13, true); q.spot('box', 1, -12).spot('box', -13.5, -12).spot('box', 1.5, -5).spot('box', 12, 13).spot('note', -5, -11).spot('shard', -2, -11.5).spot('cell', -13, -5).spot('wpn', -9, -11.6, { up: 'riveter', p: .75 });
  },
  row(q) {
    [[-26, -12, 's'], [-9, -14, 's'], [9, -13, 's'], [26, -11, 's'], [-18, 15, 'n'], [2, 16, 'n'], [21, 15, 'n']].forEach(([x, z, d], i) => { const s = d === 's' ? 1 : -1; q.shell(x, z, 12, 10, 4.9, { doors: [[d, -1.5, 4.4]], roof: 0, ruin: .5, col: [0xa89f95, 0x8f857b, 0xb7a48f] }); for (const e of [-1, 1]) if (rnd() < .8) q.b('m', 12.6, .16, 6.2, pick2([INK.dark, INK.rust]), x, 6.2, z + e * 2.7, false, 0, e * .5); if (rnd() < .6) q.b('c', 1.1, 4, 1.1, 0x8a6a5c, x + 4, 7, z); roofs.push({ x0: q.s.x + x - 6, x1: q.s.x + x + 6, z0: q.s.z + z - 5, z1: q.s.z + z + 5 }); q.spot('box', x + 4, z + s * 1); if (i % 2) q.spot('box', x - 4, z - s * 3); if (i % 3 === 0) q.spot('note', x + 1.5, z - s * 3); });
    q.spot('shard', 2, 18).spot('cell', -26, -14.5).car(-12, 1, 1.4).car(8, -1, 1.75, INK.scrap).car(28, 2, .3, INK.iron); for (let i = 0; i < 5; i++) { q.m.add(cyl(.09, .13, 6.4, INK.dark, 6), -28 + i * 14, 3.2, -5, 0, 0, R(-.12, .12)); q.post(-28 + i * 14, -5, .2, 6); }
  },
  vault(q) {
    q.shell(0, -4, 24, 20, 6.6, { doors: [['s', 0, 5]], roof: 1, ruin: 0, col: [0x8b8883, 0x7d7a75] }); q.b('c', 26, 1.6, 22, 0x86827c, 0, 7.5, -4); for (const s of [-1, 1]) q.b('c', 2, 5, 6, 0x8b8883, s * 5, 2.5, 9, true); for (let r = 0; r < 3; r++) for (const s of [-1, 1]) { q.b('m', 6, 2.8, 1, INK.dark, s * 6.8, 1.4, -1.2 - r * 3, true); for (let i = 0; i < 6; i++) q.b('a', .3, .05, .03, 0xffffff, s * 6.8 - 2.4 + i * .95, .8 + (i * 7 % 5) * .4, -.68 - r * 3); }
    q.b('c', 8.5, 6, .6, 0x7d7a75, -7.6, 3, -10, true).b('c', 8.5, 6, .6, 0x7d7a75, 7.6, 3, -10, true).gate(0, -10, 6.8, false, 2); q.spot('part', 10, 1).spot('part', -10, 1).spot('shard', 0, -4).spot('shard', -9, -11.9).spot('box', 10, -8).spot('box', -10, -8).spot('wpn', 0, -12.2, { up: 'longbolt', p: 1 }).spot('cell', 8, -12.2).spot('cell', 5, -12.2).spot('box', 14, 10).spot('note', 3, 1.5);
  },
  press(q) {
    q.shell(0, -2, 34, 22, 8, { doors: [['s', -8, 5], ['s', 9, 5], ['w', 0, 5]], roof: .55, k: 'm', col: [INK.rust, INK.iron, INK.dark] }); for (const x of [-11, -3.5, 4]) { q.b('m', 3.2, 1.4, 3.2, INK.dark, x, .7, -4, true).b('m', 3, 1.2, 3, INK.iron, x, 4.6, -4); for (const s of [-1, 1]) q.b('m', .5, 6.4, .5, INK.steel, x + s * 1.7, 3.2, -4, true); q.b('a', 1.6, .1, 1.6, 0xffffff, x, 1.45, -4); }
    q.b('m', .5, 7, 9, INK.iron, 9.5, 3.5, -8.4, true).b('m', 1.4, 7, .5, INK.iron, 10, 3.5, -3.8, true).b('m', 1.4, 7, .5, INK.iron, 16.3, 3.5, -3.8, true).gate(13.1, -3.8, 5.2, false, 3); q.spot('up', 13.2, -9.5, { up: 'cannon' }).spot('cell', 15, -7).spot('cell', 11, -7).spot('part', -15, -11).spot('part', 7, 3).spot('box', -15, 6).spot('box', 7, -11).spot('box', 21, 6).spot('note', -7, -10).spot('shard', 0, -11);
  },
  yard(q) {
    for (let i = 0; i < 5; i++) q.track(-24 + i * 11, 0, 92, true); [[-24, -26, 0, INK.rust], [-24, -13, 0, INK.scrap], [-13, 6, 0, INK.iron], [-13, 19, 0, INK.rust, 1], [-2, -22, 0, INK.scrap], [-2, 24, 0, INK.iron], [9, -4, 0, INK.rust], [9, 9, 0, INK.dark], [9, 32, 0, INK.scrap], [20, -30, 0, INK.iron, 1], [20, 16, 0, INK.rust]].forEach(a => q.boxcar(...a));
    q.m.add(slab(3.2, 2.8, 14, { color: INK.dark, bev: .1 }), -2, 2.6, -2).add(cyl(1.35, 1.35, 9, INK.iron, 16), -2, 3.2, 1.6, X90).add(cyl(.5, .7, 1.4, INK.dark, 10), -2, 5, 5).add(slab(3.4, 1.6, 4, { color: INK.rust }), -2, 4.6, -6.5); for (let i = 0; i < 5; i++) for (const s of [-1, 1]) q.m.add(cyl(.8, .8, .22, INK.rust, 16), -2 + s * 1.3, .8, -4 + i * 2, 0, 0, X90); q.solid(-2, -.5, 3.4, 15, 5);
    for (const x of [-32, 31]) { q.b('m', 1, 13, 1, INK.iron, x, 6.5, -8, true); } q.b('m', 64, 1.1, 1.3, INK.rust, -.5, 13, -8).b('m', 2.4, 1.6, 2, INK.scrap, 6, 12, -8).b('m', .1, 6, .1, INK.dark, 6, 8.4, -8);
    q.shell(37, 22, 9, 12, 5.2, { doors: [['w', 0, 5]], roof: .8 }); q.spot('part', -18.5, -20).spot('part', 3.6, 12).spot('part', 37, 26).spot('box', -7.5, 20).spot('box', 14.5, -12).spot('box', 39, 18).spot('box', -30, 14).spot('note', 36, 19).spot('shard', 25.5, -26).spot('cell', -7.5, -14).spot('box', 3.6, -28).spot('up', 14.5, 24, { up: 'soles' });
  },
  depot(q) {
    q.shell(0, -4, 30, 18, 8, { doors: [['s', -8, 5], ['s', 8, 5], ['e', 0, 5]], roof: .5, k: 'm', col: [INK.rust, INK.scrap, INK.iron] }).track(-8, 6, 34, true).track(8, 6, 34, true).boxcar(-8, -5, 0, INK.iron).car(17, 12, .8); q.m.add(cyl(2.6, 2.8, 5, INK.rust, 16), -18, 8.5, 10).add(cone(3, 1.6, INK.dark, 16), -18, 11.8, 10); for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) q.b('m', .3, 6.4, .3, INK.iron, -18 + a * 1.8, 3.2, 10 + b * 1.8, true);
    q.spot('part', 0, -10).spot('part', 12, -8).spot('box', -13, -11).spot('box', 13, 2).spot('box', -18, 10).spot('cell', 4, -11).spot('note', 0, -2).spot('shard', -3, -11).spot('box', 20, 5);
  },
  tower(q) {
    q.lattice(0, 0, 2.4, 27).b('c', 7, .8, 7, 0x8b8883, 0, .2, 0); q.m.add(cyl(1.6, 1.2, 1.2, INK.dark, 12), 0, 26.5, 0); q.s.nodes = []; [[0, 5.2, 2.5], [2.2, 8.6, 0], [-1.9, 11.6, 0]].forEach(([x, y, z]) => { const m = new Mesh(new THREE.IcosahedronGeometry(.6, 1), hot(0xff3a20, 4)); m.position.set(x, y, z); q.g.add(m); q.s.nodes.push({ m, x: q.s.x + x, y: q.s.y + y, z: q.s.z + z, hp: 60 }); }); q.spot('box', 6, 4).spot('box', -6, -4);
  }
};
const wreckSpots = [], mesaSpots = [];
function buildWorld() {
  rnd = mulberry(2047); buildFar(); for (const s of SITES) { const q = new Site(s); if (s.id === 'foundry') buildFoundry(q); else BUILD[s.tower ? 'tower' : s.id](q); q.done(); }
  { // pylons and wrecks between the landmarks
    const py = [], wr = new Site({ x: 0, y: 0, z: 0, n: '' }); for (const [a, b] of [['radio', 'vault'], ['vault', 'foundry'], ['row', 'yard'], ['radio', 'garage'], ['yard', 'foundry']]) { const A = nodeAt(a), B = nodeAt(b), l = Math.hypot(B.x - A.x, B.z - A.z), ux = (B.x - A.x) / l, uz = (B.z - A.z) / l; let prev = null; for (let t = 62; t < l - 60; t += 44) { const x = A.x + ux * t - uz * 9, z = A.z + uz * t + ux * 9, y = groundY(x, z), ry = Math.atan2(ux, uz), fall = rnd() < .16; py.push([x, y, z, 1, 1, 1, fall ? 1.3 : R(-.04, .04), ry, 0, 0xffffff]); if (!fall) { addCol({ x, z, r: 1.9, y, h: 14 }); if (prev) for (const s of [-1, 1]) { const o = 4.2 * s, p = [prev[0] + uz * o, prev[1] + 13, prev[2] - ux * o], e = [x + uz * o, y + 13, z - ux * o]; wr.m.add(tube([p, [(p[0] + e[0]) / 2, (p[1] + e[1]) / 2 - 3.4, (p[2] + e[2]) / 2], e], .045, 0x2a2624, 8)); } prev = [x, y, z]; } else prev = null; } } makeInst(pylonGeo, ironMat, py, world, true);
    for (let i = 0, n = 0; i < 900 && n < 44; i++) { const a = R(TAU), d = Math.sqrt(rnd()) * 520, x = Math.cos(a) * d, z = Math.sin(a) * d; if (mesa(x, z) > 0 || SITES.some(s => Math.hypot(x - s.x, z - s.z) < s.r + 14) || wreckSpots.some(w => Math.hypot(w.x - x, w.z - z) < 45)) continue; n++; const y = groundY(x, z), ry = R(TAU); for (const k of ['m']) { const at = wr[k].l.length; n % 4 === 0 ? wr.m.add(slab(2.8, 2.7, 6.5, { color: pick2([INK.rust, INK.scrap, INK.iron]), bev: .06, cut: .04 }), x, y + 1.2, z, R(-.1, .1), ry, R(-.12, .12)) : wr.car(x, z, ry, pick2([INK.rust, INK.scrap, INK.iron])); if (n % 4) for (let j = at; j < wr.m.l.length; j++) wr.m.l[j].translate(0, y, 0); else addCol({ x, z, r: 2.6, y, h: 2.6 }); } wreckSpots.push({ kind: 'box', x: x + Math.cos(ry) * 2.9, z: z - Math.sin(ry) * 2.9, wild: true }); } wr.done();
    for (let i = 0; i < 6000 && mesaSpots.length < 8; i++) { const a = R(TAU), d = Math.sqrt(rnd()) * 500, x = Math.cos(a) * d, z = Math.sin(a) * d; if (mesa(x, z) < .999) continue; const y = groundY(x, z); if (Math.abs(groundY(x + 3, z) - y) + Math.abs(groundY(x, z + 3) - y) > 1.6 || mesaSpots.some(m => Math.hypot(m.x - x, m.z - z) < 90)) continue; mesaSpots.push({ kind: 'cache', x, z }); }
  }
  const sg = new THREE.CylinderGeometry(WR + 10, WR + 10, 260, 90, 1, true), sm = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { t: lavaU.t, c: { value: FOG } }, vertexShader: 'varying vec2 u;varying vec3 w;void main(){u=uv;w=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'uniform float t;uniform vec3 c;varying vec2 u;varying vec3 w;float h(vec2 a){return fract(sin(dot(a,vec2(12.98,78.23)))*43758.5);}float n(vec2 a){vec2 i=floor(a),f=fract(a);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}void main(){float a=atan(w.z,w.x)*38.;vec2 p=vec2(a+t*.35,w.y*.035-t*.12);float k=n(p)*.5+n(p*2.3+t*.1)*.3+n(p*5.1)*.2;float d=smoothstep(1.,.25,u.y+k*.4);gl_FragColor=vec4(c*(.45+k*.75),d*(.6+.4*k));}' }), st = new Mesh(sg, sm); st.position.y = 70; st.frustumCulled = false; world.add(st);
}
