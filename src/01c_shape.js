/* ---------- 1c. Shapes out of distances ----------
   Things that grow instead of being built (sleepers, the cave) are written down as sums of distances: how far a spot is from the nearest skin.
   This turns such a sum into triangles, close where it matters. Background workers do it (01b). ---------- */
/*<W*/
/* A place and a way to face: nine numbers and three. turnF(f, x, y, z, rx, ry, rz): a new one at x, y, z of f, turned about y, then x, then z. */
const F0 = [1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0];
function turnF(f, x, y, z, rx = 0, ry = 0, rz = 0) {
  const a = Math.cos(rx), b = Math.sin(rx), c = Math.cos(ry), d = Math.sin(ry), e = Math.cos(rz), g = Math.sin(rz), m = [c * e + d * b * g, d * b * e - c * g, d * a, a * g, a * e, -b, c * b * g - d * e, c * b * e + d * g, c * a], o = new Array(12);
  for (let i = 0; i < 3; i++) { for (let j = 0; j < 3; j++) o[i * 3 + j] = f[i * 3] * m[j] + f[i * 3 + 1] * m[3 + j] + f[i * 3 + 2] * m[6 + j]; o[9 + i] = f[i * 3] * x + f[i * 3 + 1] * y + f[i * 3 + 2] * z + f[9 + i]; } return o;
}
const toF = (f, p) => [f[0] * p[0] + f[1] * p[1] + f[2] * p[2] + f[9], f[3] * p[0] + f[4] * p[1] + f[5] * p[2] + f[10], f[6] * p[0] + f[7] * p[1] + f[8] * p[2] + f[11]], outF = (f, x, y, z) => { x -= f[9]; y -= f[10]; z -= f[11]; return [f[0] * x + f[3] * y + f[6] * z, f[1] * x + f[4] * y + f[7] * z, f[2] * x + f[5] * y + f[8] * z]; };
/* The pieces. Each belongs to a group g (what it is made of) and to a bone b, melts into what came before within k metres; o: it is taken away instead. */
const pieceP = (t, g, cx, cy, cz, R, o) => ({ t, g, o: o.o || 0, k: o.k ?? .02, cx, cy, cz, R, x: 0, y: 0, z: 0, dx: 0, dy: 0, dz: 0, i: 0, r: 0, s: 0, m: 0, mn: 0, f: F0, fn: null, b: o.b || 0, h: o.h || 0 }); // all of one build, or the browser's compiler gives up on them
const limbP = (g, a, b, r, s, o = {}) => { const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l2 = d[0] * d[0] + d[1] * d[1] + d[2] * d[2], q = pieceP(0, g, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2, Math.sqrt(l2) / 2 + Math.max(r, s) + Math.max(0, o.m || 0), o); q.x = a[0]; q.y = a[1]; q.z = a[2]; q.dx = d[0]; q.dy = d[1]; q.dz = d[2]; q.i = 1 / Math.max(l2, 1e-9); q.r = r; q.s = s - r; q.m = o.m || 0; return q; }; // from a to b, r thick there and s here, m more in the middle
const eggP = (g, f, r, o = {}) => { const q = pieceP(1, g, f[9], f[10], f[11], Math.max(...r), o); q.f = f; q.x = 1 / r[0]; q.y = 1 / r[1]; q.z = 1 / r[2]; q.mn = Math.min(...r); return q; };
const boxP = (g, f, h, r, o = {}) => { const q = pieceP(2, g, f[9], f[10], f[11], Math.hypot(...h), o); q.f = f; q.x = h[0] - r; q.y = h[1] - r; q.z = h[2] - r; q.r = r; return q; };
const ownP = (g, f, R, fn, o = {}) => { const q = pieceP(3, g, f[9], f[10], f[11], R, o); q.f = f; q.fn = fn; return q; }; // fn(x, y, z) in the piece's own place
const foldP = (g, c, ax, R, amp, len, seed = 0) => { const q = pieceP(4, g, c[0], c[1], c[2], R, { k: 0 }), l = Math.hypot(...ax) || 1; q.dx = ax[0] / l; q.dy = ax[1] / l; q.dz = ax[2] / l; q.r = amp; q.s = 6.2832 / len; q.m = seed; q.i = 1 / (R * R); return q; }; // cloth gathered round a spot: folds across ax, len apart. It only alters what is there already
/* a sheet between two lines (of two or three points) that fills out to a thickness, r0 where they start and r1 where they end, like a skirt over two legs. w: how deep it waves at the hem, n: how often; from, past: where it begins and how far it goes on; it ends flat */
function webP(g, A, B, r0, r1, o = {}) {
  const N = A.length - 1, all = [...A, ...B], c = [0, 1, 2].map(i => all.reduce((s, p) => s + p[i], 0) / all.length), S = v => v.map((e, i) => e - c[i]), sg = [], w = o.w || 0, n = o.n || 8, past = o.past || 1, from = o.from || 0, sh = o.seed || 0, by = w ? .72 : .9;
  for (let i = 0; i < N; i++) { const a0 = S(A[i]), a1 = S(A[i + 1]), b0 = S(B[i]), b1 = S(B[i + 1]), m0 = a0.map((e, j) => (e + b0[j]) / 2), d = a1.map((e, j) => (e + b1[j]) / 2 - m0[j]), l = Math.hypot(...d), sd = a0.map((e, j) => e - b0[j]), sl = Math.hypot(...sd) || 1, fr = [d[1] * sd[2] - d[2] * sd[1], d[2] * sd[0] - d[0] * sd[2], d[0] * sd[1] - d[1] * sd[0]], fl = Math.hypot(...fr) || 1; sg.push({ a0, a1, b0, b1, m0, d, l, i: 1 / (l * l), sd: sd.map(e => e / sl), fr: fr.map(e => e / fl), lo: i ? 0 : from, hi: i === N - 1 ? past : 1, at: i, last: i === N - 1 }); }
  { let L = 0, k = 0; for (const q of sg) L += q.l; for (const q of sg) { q.sd = sg[0].sd; q.fr = sg[0].fr; q.t0 = k / L; k += q.l; q.t1 = q.l / L; } } /* one way round for all, or the waves would jump */ const use = sg.filter(q => from < q.at + 1 || q.last); for (const q of use) if (q.at) q.lo = clamp(from - q.at); let R = 0; for (const p of all) R = Math.max(R, Math.hypot(...S(p))); return ownP(g, [1, 0, 0, 0, 1, 0, 0, 0, 1, ...c], R * past + Math.max(r0, r1) + w, (x, y, z) => { let best = 9; for (const q of use) {
    const { a0, a1, b0, b1, m0, d } = q; let v = ((x - m0[0]) * d[0] + (y - m0[1]) * d[1] + (z - m0[2]) * d[2]) * q.i; const end = q.last ? (v - past) * q.l : (v - 1) * q.l - .025; v = v < q.lo ? q.lo : v > q.hi ? q.hi : v; const ax = a0[0] + (a1[0] - a0[0]) * v, ay = a0[1] + (a1[1] - a0[1]) * v, az = a0[2] + (a1[2] - a0[2]) * v, bx = b0[0] + (b1[0] - b0[0]) * v - ax, by1 = b0[1] + (b1[1] - b0[1]) * v - ay, bz = b0[2] + (b1[2] - b0[2]) * v - az; let h = ((x - ax) * bx + (y - ay) * by1 + (z - az) * bz) / (bx * bx + by1 * by1 + bz * bz + 1e-9); h = h < 0 ? 0 : h > 1 ? 1 : h;
    const X = x - ax - bx * h, Y = y - ay - by1 * h, Z = z - az - bz * h, t = q.t0 + v * q.t1; let r = r0 + (r1 - r0) * t; if (w) { const u = x - ax - bx * .5, f = y - ay - by1 * .5, e = z - az - bz * .5, an = Math.atan2(u * q.sd[0] + f * q.sd[1] + e * q.sd[2], u * q.fr[0] + f * q.fr[1] + e * q.fr[2]); r += w * t * t * (Math.sin(an * n + sh + t * 1.3) * .7 + Math.sin(an * (n * 2 - 3) + sh * 2.7 - t * 2) * .3); } const D = Math.max((Math.sqrt(X * X + Y * Y + Z * Z) - r) * by, end); if (D < best) best = D; } return best; }, o);
}
const ringP = (g, f, a, b, h, r, o = {}) => ownP(g, f, Math.max(a, b) + h + r, (x, y, z) => { const u = (Math.hypot(x / a, z / b) - 1) * (a + b) / 2, v = Math.max(0, Math.abs(y) - h); return Math.hypot(u, v) - r; }, o); // a band round something: a and b wide, 2h high, r thick
function pieceD(q, x, y, z) {
  if (q.t === 0) { x -= q.x; y -= q.y; z -= q.z; let h = (x * q.dx + y * q.dy + z * q.dz) * q.i; h = h < 0 ? 0 : h > 1 ? 1 : h; x -= q.dx * h; y -= q.dy * h; z -= q.dz * h; return Math.sqrt(x * x + y * y + z * z) - q.r - q.s * h - q.m * 4 * h * (1 - h); }
  const f = q.f; x -= f[9]; y -= f[10]; z -= f[11]; const u = f[0] * x + f[3] * y + f[6] * z, v = f[1] * x + f[4] * y + f[7] * z, w = f[2] * x + f[5] * y + f[8] * z;
  if (q.t === 1) { const a = u * q.x, b = v * q.y, c = w * q.z, k = Math.sqrt(a * a + b * b + c * c), A = a * q.x, B = b * q.y, C = c * q.z, n = Math.sqrt(A * A + B * B + C * C); return n < 1e-6 ? -q.mn : k * (k - 1) / n; }
  if (q.t === 2) { const a = Math.abs(u) - q.x, b = Math.abs(v) - q.y, c = Math.abs(w) - q.z, A = a > 0 ? a : 0, B = b > 0 ? b : 0, C = c > 0 ? c : 0; return Math.sqrt(A * A + B * B + C * C) + Math.min(0, Math.max(a, b, c)) - q.r; }
  return q.fn(u, v, w);
}
/* All of them together. near() leaves out what cannot matter within r of a spot; at() is the distance there, with that of each group in D. */
class Sum {
  constructor(list, groups, bump) { this.all = list; this.n = groups; this.D = new Float64Array(groups); this.act = list; this.bump = bump; }
  near(x, y, z, r) { const a = this.act = []; for (const q of this.all) { const X = x - q.cx, Y = y - q.cy, Z = z - q.cz, m = q.R + r + q.k; if (X * X + Y * Y + Z * Z < m * m) a.push(q); } return a.length; }
  gap(x, y, z, fn) { let m = 9, n = 9; for (const q of this.act) if (!q.o && q.t !== 4) { const d = pieceD(q, x, y, z); if (d < m) m = d; if (d < n && fn(q)) n = d; } return n - m; } // how much further away the pieces that fn picks are than the nearest of all
  at(x, y, z) { const D = this.D.fill(9); for (const q of this.act) {
    if (q.t === 4) { const X = x - q.cx, Y = y - q.cy, Z = z - q.cz, l = (X * X + Y * Y + Z * Z) * q.i; if (l < 1 && D[q.g] < .06) { const v = Math.sin((X * q.dx + Y * q.dy + Z * q.dz) * q.s + 2.4 * Math.sin(X * 19 + Y * 13 + q.m) + 2.1 * Math.sin(Z * 23 - Y * 17 + q.m * 1.7)), e = .55 + .45 * Math.sin(X * 31 - Z * 27 + Y * 24 + q.m * 3.1); D[q.g] += q.r * (1 - l) * e * (v < 0 ? v : v * .5); } continue; }
    let d = pieceD(q, x, y, z); const e = D[q.g], k = q.k; if (q.o) { d = -d; const h = k - Math.abs(e - d); D[q.g] = (e > d ? e : d) + (h > 0 ? h * h * .25 / k : 0); } else { const h = k - Math.abs(e - d); D[q.g] = (e < d ? e : d) - (h > 0 ? h * h * .25 / k : 0); } } if (this.bump) this.bump(D, x, y, z); let m = 9; for (let i = 0; i < this.n; i++) if (D[i] < m) m = D[i]; return m; }
}
/* lo, hi: the box it lies in; c: how fine. keep(x, y, z): which part of it is wanted. each(i, x, y, z, nx, ny, nz): called for every corner while the pieces near it are at hand. */
function skin(F, lo, hi, c, { keep, each, h = .4, lip = 1.35 } = {}) {
  const B = 8, nx = Math.ceil((hi[0] - lo[0]) / c) + 2, ny = Math.ceil((hi[1] - lo[1]) / c) + 2, nz = Math.ceil((hi[2] - lo[2]) / c) + 2, sx = nx, sxy = nx * ny, V = new Float32Array(sxy * nz), id = new Int32Array(sxy * nz).fill(-1), P = [], N = [], I = [], rad = c * (B + 2) * .5 * Math.sqrt(3), H = c * h, blocks = [];
  for (let k = 0; k < nz; k += B) for (let j = 0; j < ny; j += B) for (let i = 0; i < nx; i += B) {
    const x = lo[0] + (i + B / 2) * c, y = lo[1] + (j + B / 2) * c, z = lo[2] + (k + B / 2) * c, i1 = Math.min(nx, i + B), j1 = Math.min(ny, j + B), k1 = Math.min(nz, k + B); let d = 9; if (F.near(x, y, z, rad * 2.2)) d = F.at(x, y, z);
    if (Math.abs(d) > rad * lip) { for (let q = k; q < k1; q++) for (let r = j; r < j1; r++) V.fill(d > 0 ? 9 : -9, q * sxy + r * sx + i, q * sxy + r * sx + i1); continue; }
    F.near(x, y, z, rad); blocks.push(i, j, k); for (let q = k; q < k1; q++) for (let r = j; r < j1; r++) for (let s = i, o = q * sxy + r * sx + i; s < i1; s++, o++) V[o] = F.at(lo[0] + s * c, lo[1] + r * c, lo[2] + q * c);
  }
  const E = [0, 1, 0, 2, 1, 3, 2, 3, 4, 5, 4, 6, 5, 7, 6, 7, 0, 4, 1, 5, 2, 6, 3, 7], off = [0, 1, sx, sx + 1, sxy, sxy + 1, sxy + sx, sxy + sx + 1];
  for (let b = 0; b < blocks.length; b += 3) { const bi = blocks[b], bj = blocks[b + 1], bk = blocks[b + 2]; F.near(lo[0] + (bi + B / 2) * c, lo[1] + (bj + B / 2) * c, lo[2] + (bk + B / 2) * c, rad);
    for (let k = bk; k < Math.min(nz - 1, bk + B); k++) for (let j = bj; j < Math.min(ny - 1, bj + B); j++) for (let i = bi, o = k * sxy + j * sx + bi; i < Math.min(nx - 1, bi + B); i++, o++) {
      let m = 0; for (let e = 0; e < 8; e++) if (V[o + off[e]] < 0) m |= 1 << e; if (m === 0 || m === 255) continue; let x = 0, y = 0, z = 0, n = 0;
      for (let e = 0; e < 24; e += 2) { const p = E[e], q = E[e + 1]; if ((m >> p & 1) === (m >> q & 1)) continue; const v = V[o + off[p]], w = V[o + off[q]], t = v / (v - w); x += (p & 1) + ((q & 1) - (p & 1)) * t; y += (p >> 1 & 1) + ((q >> 1 & 1) - (p >> 1 & 1)) * t; z += (p >> 2) + ((q >> 2) - (p >> 2)) * t; n++; }
      x = lo[0] + (i + x / n) * c; y = lo[1] + (j + y / n) * c; z = lo[2] + (k + z / n) * c; if (keep && !keep(x, y, z)) continue; let gx = 0, gy = 0, gz = 0;
      for (let s = 0; s < 2; s++) { const a = F.at(x + H, y - H, z - H), b1 = F.at(x - H, y - H, z + H), d = F.at(x - H, y + H, z - H), e = F.at(x + H, y + H, z + H); gx = a - b1 - d + e; gy = -a - b1 + d + e; gz = -a + b1 - d + e; const l = Math.hypot(gx, gy, gz) || 1; gx /= l; gy /= l; gz /= l; if (s) break; const v = clamp((a + b1 + d + e) / 4, -c * .7, c * .7); x -= gx * v; y -= gy * v; z -= gz * v; }
      const at = id[o] = P.length / 3; P.push(x, y, z); N.push(gx, gy, gz); if (each) each(at, x, y, z, gx, gy, gz, F);
    } }
  for (let b = 0; b < blocks.length; b += 3) for (let k = blocks[b + 2]; k < Math.min(nz - 1, blocks[b + 2] + B); k++) for (let j = blocks[b + 1]; j < Math.min(ny - 1, blocks[b + 1] + B); j++) for (let i = blocks[b], o = k * sxy + j * sx + i; i < Math.min(nx - 1, blocks[b] + B); i++, o++) {
    const s = V[o] < 0; for (const [d, u, v, ok] of [[1, sx, sxy, j && k], [sx, sxy, 1, k && i], [sxy, 1, sx, i && j]]) { if (!ok || s === V[o + d] < 0) continue; const p = id[o], q = id[o - u], r = id[o - u - v], t = id[o - v]; if (p < 0 || q < 0 || r < 0 || t < 0) continue;
      const near = (a, b1) => { a *= 3; b1 *= 3; return N[a] * N[b1] + N[a + 1] * N[b1 + 1] + N[a + 2] * N[b1 + 2]; }; if (near(p, r) >= near(q, t)) s ? I.push(p, q, r, p, r, t) : I.push(p, r, q, p, t, r); else s ? I.push(q, r, t, q, t, p) : I.push(q, t, r, q, p, t); } }
  return { P: new Float32Array(P), N: new Float32Array(N), I: P.length / 3 < 65536 ? new Uint16Array(I) : new Uint32Array(I) };
}
/*W>*/
