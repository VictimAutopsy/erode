/* ---------- 1. Loader + maths ---------- */
const $ = id => document.getElementById(id);
const stillAt = () => { performance.mark('still'); window.desktop?.beat?.(); }; /* still at it: the desktop program takes 45 seconds without a word for a start that failed, and goes back to the version before. Call it in everything that takes long while loading */
const bootFail = m => { $('bootmsg').textContent = m; stillAt(); };
/* As a desktop app the game keeps itself current. The program around it looks for a newer version while this waits, two or three seconds at the very most; if there is one, this page is replaced by it. */
const UP = { n: 0, shell: false, notes: [], back: 0 }; let upHold = null, upDraw = () => {};
{ const d = window.desktop; if (d && d.hold) { const v = d.version(), t = setTimeout(() => bootFail('Looking for a newer version…'), 500); UP.back = v.back; Object.assign(UP, v.waiting || {}); d.onUpdate(v => { if (v.got === undefined) { Object.assign(UP, v); upDraw(); } else { clearTimeout(t); bootFail(`A newer version is coming in, ${Math.round(v.got * 100)}%`); } }); upHold = d.hold().then(() => { clearTimeout(t); bootFail('Cold start…'); }); } }
let THREE;
for (const url of [...(window.desktop || window.bundled ? ['./three.module.min.js'] : []), 'https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.min.js', 'https://unpkg.com/three@0.170.0/build/three.module.min.js']) {
  try { THREE = await import(url); break; } catch (e) { /* next CDN */ }
}
if (upHold) await upHold;
if (!THREE) { bootFail('Three.js could not be downloaded. Check the connection and reload.'); throw new Error('three.js unavailable'); }

const { Vector3: V3, Color, Group, Mesh } = THREE;
/*<W*/
const clamp = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v;
const lerp = (a, b, t) => a + (b - a) * t;
const ss = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const damp = (a, b, k, dt) => lerp(a, b, 1 - Math.exp(-k * dt));
const angDiff = (a, b) => { let d = (b - a) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; return d; };
const TAU = Math.PI * 2;
function mulberry(a) { return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
let rnd = mulberry(1977);
const R = (a = 1, b) => b === undefined ? rnd() * a : a + rnd() * (b - a);
const mr = (a = 1, b) => b === undefined ? Math.random() * a : a + Math.random() * (b - a);
const pick = a => a[Math.floor(Math.random() * a.length)];
const hash = (x, y) => { let h = Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263); h = Math.imul(h ^ h >>> 13, 1274126177); return ((h ^ h >>> 16) >>> 0) / 4294967296; };
function vn(x, y, p = 0) { // value noise; p = tile period (0 = none)
  const xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi, u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy);
  const w = n => p ? ((n % p) + p) % p : n;
  const x0 = w(xi), x1 = w(xi + 1), y0 = w(yi), y1 = w(yi + 1);
  return lerp(lerp(hash(x0, y0), hash(x1, y0), u), lerp(hash(x0, y1), hash(x1, y1), u), v);
}
const fbm = (x, y, o = 4, p = 0) => { let s = 0, a = .5, n = 0; for (let i = 0; i < o; i++) { s += a * vn(x, y, p); n += a; x *= 2; y *= 2; p *= 2; a *= .5; } return s / n; };
/*W>*/

const store = {
  get(k, d) { try { return JSON.parse(localStorage.getItem('erode.' + k)) ?? d; } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem('erode.' + k, JSON.stringify(v)); } catch (e) { /* private mode */ } }
};
let risen = false; // everything is built: only then can he get up
/* Has this version just taken the place of an older one? Somebody who has played knows an older number (or none, from before it was kept). A download with an old game inside fetches the newest before anybody has played: then the program is at its second start already (run). */
const upFresh = VERSION > store.get('ver', 0) && (!!store.get('save', null) || !!window.desktop && !UP.back && +new URLSearchParams(location.search).get('run') > 1); if (upFresh) $('bootNew').textContent = `Updated to version ${VERSION}`;
/* ---------- Picture settings. Automatic trades sharpness for speed by itself; the others set where it may go. ---------- */
/* sh, ms: shadow lines and edge smoothing. wide: lines of the wide shadow map. sky: does a roof darken what is under it. ao, dust: contact shade and light in the air, in parts of the picture's size (0: none); aoS, aoT, dustN: how many looks they take.
   near, fine: how far, in squares of 64 m, small things are laid out and stone is cut as finely as it can be. ss: how many times finer than the screen it is drawn. The last three hold from the next start on:
   stone: how finely it is cut. tex, texW: how fine the ground and the walls are. soft: how many looks the edge of a shadow takes, so that it blurs with the distance to what throws it. */
const GFX = {
  auto: { n: 'Automatic', d: 'Finds out what this machine can draw in time.', top: 1, most: 9999, least: 1, sh: 2048, ms: 4, near: 1.95, dense: 1, wide: 2048, sky: 1, ao: 2, dust: 4, lamp: 1024 },
  low: { n: 'Low', d: 'For old laptops.', top: .7, most: 800, least: .85, sh: 1024, ms: 0, near: 1.35, dense: .5, wide: 1024, sky: 1, ao: 0, dust: 0 },
  medium: { n: 'Medium', d: 'Fewer lines and less grass.', top: .85, most: 1200, least: 1, sh: 2048, ms: 2, near: 1.7, dense: .75, wide: 1024, sky: 1, ao: 2, dust: 4, lamp: 512 },
  high: { n: 'High', d: 'All the lines this screen has, always.', top: 1, most: 9999, least: 1, fixed: true, sh: 4096, ms: 4, near: 1.95, dense: 1, wide: 2048, sky: 1, ao: 2, dust: 3, lamp: 1024 },
  ultra: { n: 'Ultra', d: 'For a strong graphics card in a big case.', top: 1, most: 9999, least: 1, fixed: true, sh: 4096, ms: 4, near: 2.7, fine: 2.1, dense: 1, wide: 4096, sky: 1, ao: 1, aoS: 3, aoT: 6, dust: 2, dustN: 28, lamp: 2048, stone: 2, tex: 2048, soft: 20 },
  max: { n: 'Can it run ERODE?', d: 'Nothing is spared. It probably cannot.', top: 1, most: 9999, least: 1, fixed: true, ss: 2, sh: 8192, ms: 8, near: 4.4, fine: 4.4, dense: 1, wide: 8192, sky: 1, ao: 1, aoS: 6, aoT: 12, dust: 1, dustN: 64, lamp: 4096, stone: 3, tex: 4096, texW: 2048, soft: 48 },
};
const settings = Object.assign({ sens: 1, vol: .8, calm: matchMedia('(prefers-reduced-motion: reduce)').matches }, store.get('settings', {})); settings.gfx ??= 'auto'; settings.fps ??= false; const gfx = () => GFX[settings.gfx] || GFX.auto;
/* A picture that is too much for the machine can bring it down while the game starts. Then the next start does without it. */
if (gfx().tex && store.get('trying', null) === settings.gfx) { settings.gfx = 'high'; store.set('settings', settings); } store.set('trying', gfx().tex ? settings.gfx : null); addEventListener('pagehide', () => store.set('trying', null));
