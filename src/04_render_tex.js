/* ---------- Renderer ---------- */
const canvas = $('view'); let renderer;
try { renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' }); }
catch (e) { bootFail('This browser has WebGL turned off, and ERODE needs it to draw.'); throw e; }
renderer.toneMapping = THREE.NoToneMapping; renderer.outputColorSpace = THREE.LinearSRGBColorSpace; // the final pass grades and converts
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; renderer.info.autoReset = false;
const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(56, 1, .1, 700);
const FOG = new Color(0x6a5450); scene.fog = new THREE.FogExp2(FOG, .0125);
const cam = { yaw: 0, pitch: .13, x: 0, z: 0, shake: 0 };
await new Promise(r => setTimeout(r, 30)); // let the title paint

/* ---------- 4. Procedural textures ---------- */
const ANISO = Math.min(8, renderer.capabilities.getMaxAnisotropy());
function makeTex(size, fn, bump, glow) { // fn(u,v,out): out = [r,g,b,height,glow]
  const mk = () => { const c = document.createElement('canvas'); c.width = c.height = size; const x = c.getContext('2d'); return [c, x, x.createImageData(size, size)]; };
  const [c1, x1, a] = mk(), [c2, x2, n] = mk(), [c3, x3, g] = mk(), H = new Float32Array(size * size), o = [0, 0, 0, 0, 0];
  for (let y = 0, i = 0; y < size; y++) for (let x = 0; x < size; x++, i++) { fn(x / size, y / size, o); H[i] = o[3]; const k = i * 4; a.data[k] = o[0]; a.data[k + 1] = o[1]; a.data[k + 2] = o[2]; a.data[k + 3] = 255; g.data[k] = g.data[k + 1] = g.data[k + 2] = o[4] * 255; g.data[k + 3] = 255; }
  const m = size - 1; for (let y = 0, i = 0; y < size; y++) for (let x = 0; x < size; x++, i++) {
    const dx = (H[y * size + (x - 1 & m)] - H[y * size + (x + 1 & m)]) * bump, dy = (H[(y - 1 & m) * size + x] - H[(y + 1 & m) * size + x]) * bump, l = 1 / Math.hypot(dx, dy, 1), k = i * 4;
    n.data[k] = (dx * l * .5 + .5) * 255; n.data[k + 1] = (-dy * l * .5 + .5) * 255; n.data[k + 2] = (l * .5 + .5) * 255; n.data[k + 3] = 255;
  }
  const fin = (c, x, d, srgb) => { x.putImageData(d, 0, 0); const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = ANISO; if (srgb) t.colorSpace = THREE.SRGBColorSpace; return t; };
  return { map: fin(c1, x1, a, true), normalMap: fin(c2, x2, n), glow: glow ? fin(c3, x3, g) : null };
}
function cells(u, v, n) { // tiling Worley: [F1, F2-F1, id]
  const x = u * n, y = v * n, xi = Math.floor(x), yi = Math.floor(y); let a = 9, b = 9, id = 0;
  for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) { const cx = ((xi + i) % n + n) % n, cy = ((yi + j) % n + n) % n, h1 = hash(cx + 17, cy + n * 31), h2 = hash(cx + 91, cy + n * 57), d = Math.hypot(xi + i + h1 - x, yi + j + h2 - y); if (d < a) { b = a; a = d; id = h1; } else if (d < b) b = d; }
  return [a, b - a, id];
}
const mix3 = (o, c, t) => { o[0] = lerp(o[0], c[0], t); o[1] = lerp(o[1], c[1], t); o[2] = lerp(o[2], c[2], t); };
const TS = 512;
const texStone = makeTex(TS, (u, v, o) => {
  const w = .05 * (fbm(u * 6, v * 6, 3, 6) - .5), [, e, id] = cells(u + w, v + w, 4), f = fbm(u * 8, v * 8, 5, 8), g = vn(u * 90, v * 90, 90), crack = 1 - ss(.008, .042, e);
  const s = 92 + f * 86 + g * 18 + id * 20; o[0] = s * 1.0; o[1] = s * .975; o[2] = s * .9;
  mix3(o, [96, 104, 48], ss(.56, .72, fbm(u * 5 + 9, v * 5 + 3, 5, 5)) * (.45 + .4 * g)); mix3(o, [128, 74, 44], ss(.64, .76, fbm(u * 4 + 31, v * 4, 4, 4)) * .55);
  mix3(o, [34, 30, 27], crack * .62); o[3] = f * .9 + g * .1 + id * .2 - crack * .55; }, TS / 110);
const texRust = makeTex(TS, (u, v, o) => {
  const f = fbm(u * 6, v * 6, 5, 6), g = vn(u * 110, v * 110, 110), r = ss(.38, .62, fbm(u * 5 + 7, v * 5 + 2, 5, 5)), st = vn(u * 60, v * 4, 60) ;
  const s = 112 + f * 60 + g * 18 + st * 16; o[0] = s; o[1] = s * .95; o[2] = s * .9; mix3(o, [132 + g * 26, 90 + f * 24, 64], r * .72); mix3(o, [58, 40, 32], ss(.62, .75, f) * .7);
  o[3] = f * .5 + r * (.2 + g * .35);
}, TS / 170);
const texArmor = makeTex(TS, (u, v, o) => { // painted steel: chipped, scratched, streaked, seamed
  const f = fbm(u * 5, v * 5, 5, 5), g = vn(u * 120, v * 120, 120), px = u * 2 % 1, py = (v * 2 + (u < .5 ? .5 : 0)) % 1, e = Math.min(px, 1 - px, py, 1 - py), seam = 1 - ss(.004, .014, e);
  const cn = fbm(u * 16 + 3, v * 16, 5, 16) + (1 - ss(0, .09, e)) * .13, chip = ss(.63, .68, cn), core = ss(.7, .76, cn), run = vn(u * 48, v * 3, 48) * ss(.45, .7, fbm(u * 3, v * 3 + 8, 3, 3)), scr = ss(.9, .97, vn(u * 9 + v * 3, v * 150 - u * 30, 0)) * ss(.5, .6, vn(u * 7, v * 7, 7)), riv = 1 - ss(.012, .02, Math.hypot((px * 6 % 1 - .5) / 6, Math.min(py, 1 - py) - .045));
  const s = 128 + f * 44 + g * 9; o[0] = s; o[1] = s * .985; o[2] = s * .94; mix3(o, [112, 82, 62], run * .5); mix3(o, [176, 172, 164], scr * .55); mix3(o, [112, 86, 70], chip * .7); mix3(o, [78, 66, 58], core * .7); mix3(o, [36, 32, 30], seam * .85);
  o[3] = .6 + f * .12 - chip * .16 - seam * .5 + riv * .35 - scr * .1 + g * .03; o[4] = clamp(seam * .8 + (1 - ss(.0, .022, Math.abs(fbm(u * 4 + 6, v * 4, 4, 4) - .5))));
}, TS / 150, true);
const texAsh = makeTex(TS, (u, v, o) => {
  const f = fbm(u * 5, v * 5, 5, 5), g = vn(u * 120, v * 120, 120), [a, , id] = cells(u, v, 22), peb = id > .8 ? 1 - ss(.1, .3, a) : 0, rip = .5 + .5 * Math.sin((v * 14 + fbm(u * 4, v * 4, 3, 4) * 3) * TAU);
  const s = 118 + f * 56 + g * 24 + peb * 26 * id; o[0] = s; o[1] = s * .93; o[2] = s * .87; o[3] = f * .8 + peb * .22 + g * .09 + rip * .05;
}, TS / 120);
const texPlate = makeTex(TS, (u, v, o) => {
  const px = u * 3 % 1, py = v * 3 % 1, seam = Math.max(1 - ss(.0, .018, Math.min(px, 1 - px)), 1 - ss(.0, .018, Math.min(py, 1 - py))), f = fbm(u * 7, v * 7, 5, 7), r = ss(.42, .64, fbm(u * 4, v * 4 + 5, 5, 4)), g = vn(u * 130, v * 130, 130);
  const s = 88 + f * 50 + g * 16; o[0] = s; o[1] = s * .94; o[2] = s * .88; mix3(o, [112, 86, 68], r * .6); mix3(o, [28, 22, 19], seam * .8); o[3] = f * .4 + g * .08 - seam * .7;
}, TS / 170);
