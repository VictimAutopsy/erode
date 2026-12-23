/* ---------- Materials ---------- */
/* Every kind of metal is made from these three: painted plate, machined iron and weathered stone (04f). `metal` makes another of the same kind. */
const metal = (kind, color) => { const m = plainMat(); m.kind = kind; if (color !== undefined) m.color.set(color); if (kind === 'armor') { m.emissive.set(0xff5a14); m.emissiveMap = texArmor.glow; m.emissiveIntensity = 0; return worked(m, 'armor', 7, { alt: 8, at: .6, wide: .06, own: 1, wear: 1, gain: 1.32 }); } return worked(m, 'iron', 12, { alt: 8, at: .6, wide: .07, own: 1, wear: 1, gain: 1.15 }); };
const kin = m => metal(m.kind, m.color); // another of the same, with a colour and a glow of its own
const armorMat = metal('armor'), ironMat = metal('iron');
const tapeMat = new THREE.MeshStandardMaterial({ color: 0x8d9191, roughness: .45, metalness: .45 }), oldTape = new THREE.MeshStandardMaterial({ color: 0x4b463d, roughness: .78, metalness: .2 }); // on him it is new, on them it has been there for ninety years
const hot = (hex, k) => new THREE.MeshBasicMaterial({ color: new Color(hex).multiplyScalar(k) });
const INK = { iron: 0xa39c94, dark: 0x5c5650, rust: 0xa89a90, copper: 0xf0a070, brass: 0xe6c27c, armor: 0xcfccc2, plate: 0x8f8b84, scrap: 0xb59a86, steel: 0xd8d5cf, yellow: 0xe0b860 };

const rockMat = worked(plainMat(), 'rock', 3, { land: 1, k: .8 });
/* ---------- 5. Models ---------- */
function prep(g, color, uv = .6, faceted = true) { // everything ends up non-indexed with pos/normal/uv/colour so parts can merge
  if (g.index) g = g.toNonIndexed(); if (faceted) { g.deleteAttribute('normal'); g.computeVertexNormals(); }
  const p = g.attributes.position, n = g.attributes.normal, U = new Float32Array(p.count * 2), C = new Float32Array(p.count * 3), c = new Color(color ?? 0xffffff), tone = R(.86, 1.12), off = R(4);
  for (let i = 0; i < p.count; i += 3) {
    const ax = Math.abs(n.getX(i)), ay = Math.abs(n.getY(i)), az = Math.abs(n.getZ(i)), m = ax > ay && ax > az ? 0 : ay > az ? 1 : 2;
    for (let k = i; k < i + 3; k++) { const x = p.getX(k), y = p.getY(k), z = p.getZ(k); U[k * 2] = (m === 0 ? z : x) * uv + off; U[k * 2 + 1] = (m === 1 ? z : y) * uv + off * .7; C[k * 3] = c.r * tone; C[k * 3 + 1] = c.g * tone; C[k * 3 + 2] = c.b * tone; }
  }
  const o = new THREE.BufferGeometry(); o.setAttribute('position', p); o.setAttribute('normal', n); o.setAttribute('uv', new THREE.BufferAttribute(U, 2)); o.setAttribute('color', new THREE.BufferAttribute(C, 3)); return o;
}
/* A hewn block: chamfered, tapered, chipped. */
function hewn(w, h, d, { top = 1, bot = 1, topZ = top, botZ = bot, bev = .28, jag = .05, color, uv = .6 } = {}) {
  const g = new THREE.BoxGeometry(1, 1, 1, 3, 3, 3), p = g.attributes.position, s = Math.floor(R(9999)), v = new V3();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i); const e = [Math.abs(v.x) > .49, Math.abs(v.y) > .49, Math.abs(v.z) > .49], n = e[0] + e[1] + e[2], k = n === 3 ? 1 - bev : n === 2 ? 1 - bev * .52 : 1;
    const q = Math.round((v.x + 1) * 6) + Math.round((v.y + 1) * 6) * 40 + Math.round((v.z + 1) * 6) * 1600; if (e[0]) v.x *= k; if (e[1]) v.y *= k; if (e[2]) v.z *= k;
    v.x += (hash(q, s) - .5) * jag * 2; v.y += (hash(q, s + 1) - .5) * jag * 2; v.z += (hash(q, s + 2) - .5) * jag * 2;
    const t = clamp(v.y + .5); p.setXYZ(i, v.x * w * lerp(bot, top, t), v.y * h, v.z * d * lerp(botZ, topZ, t));
  }
  return prep(g, color, uv);
}
const flatBox = (w, h, d, c) => prep(new THREE.BoxGeometry(w, h, d), c, .7);
/* No edge in the world is sharp: a box of any size to speak of has its edges taken off, so that they catch the light and wear first. */
const CHAM = (() => { const F = [], q = (a, b, c, d, w) => F.push([a, b, c, w], [a, c, d, w]); for (let k = 0; k < 3; k++) for (const s of [1, -1]) { const u = (k + 1) % 3, v = (k + 2) % 3, P = (a, b) => { const o = [0, 0, 0, 0, 0, 0]; o[k] = s; o[u] = a; o[v] = b; o[3 + u] = 1; o[3 + v] = 1; return o; }; const r = [P(-1, -1), P(1, -1), P(1, 1), P(-1, 1)]; s > 0 ? q(...r, 0) : q(r[3], r[2], r[1], r[0], 0); }
  for (let k = 0; k < 3; k++) { const u = (k + 1) % 3, v = (k + 2) % 3; for (const a of [1, -1]) for (const b of [1, -1]) { const P = (e, t) => { const o = [0, 0, 0, 0, 0, 0]; o[k] = e; o[u] = a; o[v] = b; o[3 + k] = 1; o[3 + (t ? v : u)] = 1; return o; }; const r = [P(-1, 1), P(1, 1), P(1, 0), P(-1, 0)]; a * b > 0 ? q(r[0], r[3], r[2], r[1], 1) : q(...r, 1); } }
  for (const a of [1, -1]) for (const b of [1, -1]) for (const c of [1, -1]) { const P = t => { const o = [a, b, c, 1, 1, 1]; o[3 + t] = 0; return o; }; a * b * c > 0 ? F.push([P(0), P(1), P(2), 1]) : F.push([P(0), P(2), P(1), 1]); } return F; })();
function box(w, h, d, c) {
  const m = Math.min(w, h, d); if (m < .055) return flatBox(w, h, d, c); const e = Math.min(.03, m * .1), P = new Float32Array(CHAM.length * 9), W = new Float32Array(CHAM.length * 3), H = [w / 2, h / 2, d / 2]; let i = 0;
  for (const f of CHAM) for (let k = 0; k < 3; k++) { const o = f[k]; W[i / 3] = f[3]; for (let a = 0; a < 3; a++) P[i++] = o[a] * (H[a] - (o[3 + a] ? e : 0)); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); const o = prep(g, c, .7); o.setAttribute('wear', new THREE.BufferAttribute(W, 1)); return o;
}
const cyl = (a, b, h, c, n = 10, open) => prep(new THREE.CylinderGeometry(a, b, h, n, 1, !!open), c, 1, n < 7);
const cone = (r, h, c, n = 5) => prep(new THREE.ConeGeometry(r, h, n), c, 1);
const ball = (r, c) => prep(new THREE.IcosahedronGeometry(r, 1), c, 1);
const torus = (r, t, c, arc = TAU, n = 14, m = 6) => prep(new THREE.TorusGeometry(r, t, m, n, arc), c, 1, false);
const tube = (pts, r, c, seg = 9) => prep(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => new V3(...p))), seg, r, 5), c, 1, false);
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _p = new V3(), _s = new V3(1, 1, 1);
function merge(list) { let n = 0; for (const g of list) n += g.attributes.position.count; const o = new THREE.BufferGeometry(); for (const [k, z] of [['position', 3], ['normal', 3], ['uv', 2], ['color', 3]]) { const a = new Float32Array(n * z); let i = 0; for (const g of list) { a.set(g.attributes[k].array, i); i += g.attributes[k].array.length; } o.setAttribute(k, new THREE.BufferAttribute(a, z)); } if (list.some(g => g.attributes.wear)) { const a = new Float32Array(n); let i = 0; for (const g of list) { if (g.attributes.wear) a.set(g.attributes.wear.array, i); i += g.attributes.position.count; } o.setAttribute('wear', new THREE.BufferAttribute(a, 1)); } o.computeBoundingSphere(); return o; }
/* Collects parts and emits one merged mesh. */
class Kit {
  constructor() { this.l = []; }
  add(g, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, ord = "XYZ") { g.applyMatrix4(_m.compose(_p.set(x, y, z), _q.setFromEuler(_e.set(rx, ry, rz, ord)), _s)); this.l.push(g); return this; }
  geo() { return merge(this.l); }
  mesh(mat, parent) { const m = new Mesh(this.geo(), mat); m.castShadow = m.receiveShadow = true; if (parent) parent.add(m); return m; }
}
const bone = (name, parent, x, y, z) => { const g = new Group(); g.name = name; g.position.set(x, y, z); parent.add(g); return g; };
const X90 = Math.PI / 2;

/* A bevelled armour slab with cut corners. */
function slab(w, h, d, { top = 1, bot = 1, topZ = 1, botZ = 1, cut = .16, bev = .035, color = INK.armor, seg = 9, groove = 0, bulge = 0 } = {}) {
  const b = Math.min(bev, w * .2, h * .2, d * .3), c = Math.min(w, h) * cut, g = shell(oct(w, h, c), { d, bev: b, color: null, seg, groove, bulge, raw: true }), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const Y = p.getY(i), t = clamp(Y / h + .5); p.setXYZ(i, p.getX(i) * lerp(bot, top, t), Y, p.getZ(i) * lerp(botZ, topZ, t)); } return crease(g, color, .6);
}
/* ---- hard-surface toolkit ----
   Everything carries a per-strip shade: worn bright edges, dark panel lines. bakeAO() adds the contact shadows. */
const oct = (w, h, c, top = 1) => { const x = w / 2, y = h / 2, t = x * top; return [[-x + c, -y], [x - c, -y], [x, -y + c], [t, y - c], [t - c, y], [-t + c, y], [-t, y - c], [-x, -y + c]]; };
/* Finish: non-indexed, smooth across soft angles and hard across sharp ones, box-mapped UVs, tinted. */
function crease(g, color, uv = .6, ang = .62) {
  if (g.index) g = g.toNonIndexed(); const p = g.attributes.position, n = p.count, F = new Float32Array(n), N = new Float32Array(n * 3), map = new Map(), a = new V3(), b = new V3(), c = new V3(), fn = [];
  for (let i = 0; i < n; i += 3) { a.fromBufferAttribute(p, i); b.fromBufferAttribute(p, i + 1); c.fromBufferAttribute(p, i + 2); b.sub(a); c.sub(a); const f = new V3().crossVectors(b, c), l = f.length(); if (l > 1e-12) f.divideScalar(l); fn.push(f); f.w = l; for (let k = i; k < i + 3; k++) { const q = Math.round(p.getX(k) * 2e3) + ',' + Math.round(p.getY(k) * 2e3) + ',' + Math.round(p.getZ(k) * 2e3); let m = map.get(q); if (!m) map.set(q, m = []); m.push(f); F[k] = i / 3; N[k * 3] = 0; (g.keys || (g.keys = []))[k] = m; } }
  const cs = Math.cos(ang); for (let k = 0; k < n; k++) { const f = fn[F[k]]; let x = 0, y = 0, z = 0; for (const q of g.keys[k]) if (q.dot(f) > cs) { x += q.x * q.w; y += q.y * q.w; z += q.z * q.w; } const l = Math.hypot(x, y, z) || 1; N[k * 3] = x / l; N[k * 3 + 1] = y / l; N[k * 3 + 2] = z / l; } g.keys = null;
  const U = new Float32Array(n * 2), C = new Float32Array(n * 3), col = new Color(color ?? 0xffffff), tone = R(.88, 1.1), off = R(4), sh = g.attributes.shade;
  for (let i = 0; i < n; i += 3) { const f = fn[i / 3], ax = Math.abs(f.x), ay = Math.abs(f.y), az = Math.abs(f.z), m = ax > ay && ax > az ? 0 : ay > az ? 1 : 2; for (let k = i; k < i + 3; k++) { const x = p.getX(k), y = p.getY(k), z = p.getZ(k), s = tone * (sh ? sh.getX(k) : 1), w = s > 1.2 * tone ? .35 : 0; U[k * 2] = (m === 0 ? z : x) * uv + off; U[k * 2 + 1] = (m === 1 ? z : y) * uv + off * .7; C[k * 3] = lerp(col.r, .72, w) * s; C[k * 3 + 1] = lerp(col.g, .68, w) * s; C[k * 3 + 2] = lerp(col.b, .62, w) * s; } }
  const o = new THREE.BufferGeometry(); o.setAttribute('position', p); o.setAttribute('normal', new THREE.BufferAttribute(N, 3)); o.setAttribute('uv', new THREE.BufferAttribute(U, 2)); o.setAttribute('color', new THREE.BufferAttribute(C, 3)); if (g.attributes.wear) o.setAttribute('wear', g.attributes.wear); return o;
}
const strips = (rings, shades, closeA, closeB) => { // rings: arrays of [x,y,z] with equal length. A bright strip is a bevel: its paint goes first, and that of the plate next to it; a dark one is a groove full of dirt
  const P = [], S = [], W = [], n = rings[0].length, m = rings.length - 1, at = i => shades[i] ?? 1, tri = (a, b, c, s, x, y, z) => { P.push(...a, ...b, ...c); S.push(s, s, s); W.push(x, y, z); }, ed = i => (i > 0 && at(i - 1) > 1.2) || (i < m && at(i) > 1.2) ? .72 : (i > 0 && at(i - 1) < .6) || (i < m && at(i) < .6) ? -.35 : 0;
  for (let i = 0; i < m; i++) { const a = rings[i], b = rings[i + 1], s = at(i), x = s > 1.2 ? 1 : s < .6 ? -1 : ed(i), y = s > 1.2 ? 1 : s < .6 ? -1 : ed(i + 1); for (let j = 0; j < n; j++) { const k = (j + 1) % n; tri(a[j], a[k], b[k], s, x, x, y); tri(a[j], b[k], b[j], s, x, y, y); } }
  const cap = (r, flip, s, w) => { const c = [0, 0, 0]; for (const p of r) for (let i = 0; i < 3; i++) c[i] += p[i] / n; for (let j = 0; j < n; j++) { const k = (j + 1) % n; flip ? tri(r[k], r[j], c, s, w, w, 0) : tri(r[j], r[k], c, s, w, w, 0); } }; if (closeA) cap(rings[0], true, closeA, ed(0)); if (closeB) cap(rings[m], false, closeB, ed(m));
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('shade', new THREE.Float32BufferAttribute(S, 1)); g.setAttribute('wear', new THREE.Float32BufferAttribute(W, 1)); return g;
};
/* Armour plate from any convex outline: bevelled rim, optional engraved panel line, optional bend and bulge. Faces +Z. */
function shell(pts, { d = .1, bev = .025, groove = 0, gw = .022, gd = .014, bend = 0, bendX = 0, bulge = 0, seg = .14, color = INK.armor, uv = .6, raw, fn } = {}) {
  const O = []; pts.forEach((a, i) => { const b = pts[(i + 1) % pts.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]), m = Math.max(1, Math.ceil(l / seg)); for (let k = 0; k < m; k++) O.push([lerp(a[0], b[0], k / m), lerp(a[1], b[1], k / m)]); }); const n = O.length, M = O.map((p, i) => { const a = O[(i + n - 1) % n], b = O[(i + 1) % n]; let x1 = p[1] - a[1], y1 = a[0] - p[0], x2 = b[1] - p[1], y2 = p[0] - b[0]; const l1 = Math.hypot(x1, y1), l2 = Math.hypot(x2, y2); x1 /= l1; y1 /= l1; x2 /= l2; y2 /= l2; const mx = x1 + x2, my = y1 + y2, k = 2 / Math.max(.6, mx * mx + my * my); return [-mx * k, -my * k]; });
  let cx = 0, cy = 0; for (const p of O) { cx += p[0] / n; cy += p[1] / n; } const at = (q, z) => O.map((p, i) => [p[0] + M[i][0] * q, p[1] + M[i][1] * q, z]), f = d / 2, L = [at(bev * .6, -f), at(0, -f + bev * .6), at(0, f - bev), at(bev, f)], S = [.8, .92, 1.32]; let q = bev;
  if (groove) { q = groove + gw; L.push(at(groove, f), at(groove + gw * .3, f - gd), at(groove + gw * .7, f - gd), at(q, f)); S.push(1, .5, .38, .5); } const last = L[L.length - 1]; for (const k of [.62, .28]) { L.push(last.map(p => [lerp(cx, p[0], k), lerp(cy, p[1], k), f + bulge * (1 - k * k)])); S.push(1.02); }
  const g = strips(L, S, .6, 1.02); const p = g.attributes.position; if (bend || bendX || fn) for (let i = 0; i < p.count; i++) { let x = p.getX(i), y = p.getY(i), z = p.getZ(i); if (bend) { const a = x / bend; x = Math.sin(a) * (bend + z); z = Math.cos(a) * (bend + z) - bend; } if (bendX) { const a = y / bendX; y = Math.sin(a) * (bendX + z); z = Math.cos(a) * (bendX + z) - bendX; } if (fn) [x, y, z] = fn(x, y, z); p.setXYZ(i, x, y, z); }
  return raw ? g : crease(g, color, uv);
}
/* Body lofted through chamfered sections, bottom to top: {y, w: half width, f: front, b: back, c: corner, x, z, s: shade}. */
function loft(sec, { color = INK.armor, uv = .6, smooth = 0, bev = .03, cap = true, ang } = {}) {
  const v = sec.map(s => ({ x: 0, z: 0, c: .3, s: 1, ...s, b: s.b ?? s.f })); let L = v; if (smooth) { L = []; const cr = (a, b, c, d, t) => .5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t); for (let i = 0; i < v.length - 1; i++) { const A = v[Math.max(0, i - 1)], B = v[i], C = v[i + 1], D = v[Math.min(v.length - 1, i + 2)]; for (let k = 0; k < smooth; k++) { const t = k / smooth, o = { s: B.s }; for (const q of ['y', 'w', 'f', 'b', 'c', 'x', 'z']) o[q] = q === 'y' ? lerp(B.y, C.y, t) : cr(A[q], B[q], C[q], D[q], t); L.push(o); } } L.push(v[v.length - 1]); }
  if (cap && bev) { const e = (s, q) => ({ ...s, w: s.w - bev, f: s.f - bev, b: s.b - bev, y: s.y + q, s: 1.28 }); const a = L[0], z = L[L.length - 1]; L = [e(a, 0), { ...a, y: a.y + bev }, ...L.slice(1, -1), { ...z, y: z.y - bev, s: 1.28 }, e(z, 0)]; }
  const ring = s => { const { w, f, b, x, z, y } = s, c = s.c, q = w * c, m = f * c, n = b * c, P = [[w, -b + n], [w, 0], [w, f - m], [w - q * .3, f - m * .3], [w - q, f], [0, f], [-w + q, f], [-w + q * .3, f - m * .3], [-w, f - m], [-w, 0], [-w, -b + n], [-w + q * .3, -b + n * .3], [-w + q, -b], [0, -b], [w - q, -b], [w - q * .3, -b + n * .3]]; return P.map(p => [x + p[0], y, z + p[1]]).reverse(); };
  return crease(strips(L.map(ring), L.map(s => s.s), cap && .75, cap && 1), color, uv, ang);
}
/* Turned part. prof: [[radius, y], ...] bottom to top. */
function lathe(prof, n = 18, color = INK.iron, uv = 1) { const L = prof.map(([r, y]) => Array.from({ length: n }, (_, i) => { const a = -i / n * TAU; return [Math.cos(a) * r, y, Math.sin(a) * r]; })), S = prof.slice(1).map((p, i) => { const dr = Math.abs(p[0] - prof[i][0]), dy = Math.abs(p[1] - prof[i][1]); return dr + dy < .026 ? 1.3 : dr > dy * 2 ? .92 : 1; }); return crease(strips(L, S, prof[0][0] > .001 ? .8 : 0, prof[prof.length - 1][0] > .001 ? 1 : 0), color, uv, .7); }
/* Joint disc: stepped rim, dished face, hub bolt. Axis +Y, centred. */
const disc = (r, h, color = INK.iron, n = 20) => lathe([[r * .8, -h / 2], [r * .97, -h / 2 + .01], [r, -h / 2 + .025], [r, h / 2 - .025], [r * .96, h / 2 - .008], [r * .84, h / 2], [r * .78, h / 2 - .022], [r * .5, h / 2 - .022], [r * .46, h / 2 + .004], [r * .3, h / 2 + .012], [r * .24, h / 2 - .008], [.001, h / 2 - .008]], n, color);
const piston = (r, h, k = .55) => merge([lathe([[r * .8, 0], [r, .012], [r, h * k - .03], [r * 1.18, h * k - .028], [r * 1.18, h * k], [r * .6, h * k + .002]], 12, INK.iron), cylS(r * .52, h * (1 - k) + .02, INK.steel, 10).translate(0, h * (k + (1 - k) / 2), 0)]);
const cylS = (r, h, c, n = 12) => crease(new THREE.CylinderGeometry(r, r, h, n), c, 1, .7);
const bolt = (r = .024, h = .022, c = INK.steel) => crease(new THREE.CylinderGeometry(r * .86, r, h, 6), c, 1, .3);
const helix = (r, h, turns, t, c = INK.steel) => tube(Array.from({ length: turns * 8 + 1 }, (_, i) => [Math.cos(i / 8 * TAU) * r, i / (turns * 8) * h, Math.sin(i / 8 * TAU) * r]), t, c, turns * 12);
const gear = (r, n, w, c = INK.brass) => { const p = []; for (let i = 0; i < n; i++) for (const [a, q] of [[0, .84], [.18, 1], [.42, 1], [.6, .84]]) { const t = (i + a) / n * TAU; p.push([Math.cos(t) * r * q, Math.sin(t) * r * q]); } return shell(p, { d: w, bev: .008, color: c, seg: 9, groove: r * .22, gw: r * .4, gd: w * .3 }); };
const hose = (pts, r, c = INK.dark, seg = 12) => { const g = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => new V3(...p))), seg, r, 7); return prep(g, c, 1, false); };
/* Contact shadows and grime: mark the voxels a model fills, then look outward from every vertex. */
function bakeAO(root, cell = .055, strength = .8) {
  root.updateMatrixWorld(true); const inv = new THREE.Matrix4().copy(root.matrixWorld).invert(), list = [], occ = new Set(), key = (x, y, z) => (Math.floor(x / cell) + 512) * 1048576 + (Math.floor(y / cell) + 512) * 1024 + Math.floor(z / cell) + 512, a = new V3(), b = new V3(), c = new V3(), m = new THREE.Matrix4();
  root.traverse(o => { if (o.isMesh && o.geometry.attributes.color && !o.geometry.baked && !o.isInstancedMesh) { list.push(o); o.geometry.baked = true; } });
  for (const o of list) { m.multiplyMatrices(inv, o.matrixWorld); const p = o.geometry.attributes.position; for (let i = 0; i < p.count; i += 3) { a.fromBufferAttribute(p, i).applyMatrix4(m); b.fromBufferAttribute(p, i + 1).applyMatrix4(m); c.fromBufferAttribute(p, i + 2).applyMatrix4(m); const n = Math.min(24, Math.ceil(Math.max(a.distanceTo(b), b.distanceTo(c), a.distanceTo(c)) / (cell * .8))); for (let u = 0; u <= n; u++) for (let v = 0; v <= n - u; v++) { const p1 = n ? u / n : 0, p2 = n ? v / n : 0, p0 = 1 - p1 - p2; occ.add(key(a.x * p0 + b.x * p1 + c.x * p2, a.y * p0 + b.y * p1 + c.y * p2, a.z * p0 + b.z * p1 + c.z * p2)); } } }
  const dirs = Array.from({ length: 16 }, (_, i) => { const y = 1 - (i + .5) / 16 * 2, r = Math.sqrt(1 - y * y), t = i * 2.39996; return [Math.cos(t) * r, y, Math.sin(t) * r]; }), nm = new THREE.Matrix3(), memo = new Map();
  for (const o of list) { m.multiplyMatrices(inv, o.matrixWorld); nm.getNormalMatrix(m); const { position: p, normal: N, color: C } = o.geometry.attributes; for (let i = 0; i < p.count; i++) { a.fromBufferAttribute(p, i).applyMatrix4(m); b.fromBufferAttribute(N, i).applyMatrix3(nm).normalize(); const id = Math.round(a.x * 60) + '|' + Math.round(a.y * 60) + '|' + Math.round(a.z * 60) + '|' + Math.round(b.x * 3) + Math.round(b.y * 3) + Math.round(b.z * 3); let k = memo.get(id); if (k === undefined) { let s = 0, w = 0; for (const d of dirs) { const q = d[0] * b.x + d[1] * b.y + d[2] * b.z; if (q < .12) continue; w += q; for (let t = 1.75; t < 7; t += 1.1) if (occ.has(key(a.x + (d[0] * t + b.x * .5) * cell, a.y + (d[1] * t + b.y * .5) * cell, a.z + (d[2] * t + b.z * .5) * cell))) { s += q * (1.15 - t / 8); break; } } k = 1 - strength * Math.min(1, s / w * 1.15); memo.set(id, k); } C.setXYZ(i, C.getX(i) * k, C.getY(i) * k * .985, C.getZ(i) * k * .96); } }
  return root;
}
