/* ---------- Renderer ---------- */
const canvas = $('view'); let renderer;
try { renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' }); }
catch (e) { bootFail('This browser has WebGL turned off, and ERODE needs it to draw.'); throw e; }
renderer.toneMapping = THREE.NoToneMapping; renderer.outputColorSpace = THREE.LinearSRGBColorSpace; // the final pass grades and converts
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; renderer.info.autoReset = false;
const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(62, 1, .12, 1500);
const FOG = new Color(0x6a5450); scene.fog = new THREE.FogExp2(FOG, .0125);
const cam = { yaw: 0, pitch: .13, x: 0, z: 0, shake: 0 };
await new Promise(r => setTimeout(r, 30)); // let the title paint

/* ---------- 4. Procedural textures ---------- */
const ANISO = Math.min(8, renderer.capabilities.getMaxAnisotropy());
let texN = 0; function makeTex(size, fn, bump, glow, orm, own) { // the pictures arrive later, see HANDS
  if (own) return HANDS.ask('t', texN++, fn.toString().length, 2, own, () => texPixels(size, fn, bump, glow, orm));
  const mk = srgb => { const c = document.createElement('canvas'); c.width = c.height = size; const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = ANISO; if (srgb) t.colorSpace = THREE.SRGBColorSpace; return t; }, out = { map: mk(true), normalMap: mk(), glow: glow ? mk() : null, orm: orm ? mk() : null };
  HANDS.ask('t', texN++, fn.toString().length, size > 600 ? 9 : 2, l => [out.map, out.normalMap, out.glow, out.orm].forEach((t, i) => { if (t) { t.image.getContext('2d').putImageData(new ImageData(l[i], size, size), 0, 0); t.needsUpdate = true; } }), () => texPixels(size, fn, bump, glow, orm)); return out;
}
/*<W*/
function texPixels(size, fn, bump, glow, orm) { // fn(u,v,out): out = [r,g,b,height,glow,roughness,metalness]; gives [colour, normal, glow, rough/metal]
  const px = () => new Uint8ClampedArray(size * size * 4), a = px(), n = px(), g = glow ? px() : null, r = orm ? px() : null, H = new Float32Array(size * size), o = [0, 0, 0, 0, 0, .6, .5];
  for (let y = 0, i = 0; y < size; y++) for (let x = 0; x < size; x++, i++) { fn(x / size, y / size, o); H[i] = o[3]; const k = i * 4; a[k] = o[0]; a[k + 1] = o[1]; a[k + 2] = o[2]; a[k + 3] = 255; if (g) { g[k] = g[k + 1] = g[k + 2] = o[4] * 255; g[k + 3] = 255; } if (r) { r[k] = 255; r[k + 1] = clamp(o[5]) * 255; r[k + 2] = clamp(o[6]) * 255; r[k + 3] = 255; } }
  const m = size - 1; for (let y = 0, i = 0; y < size; y++) for (let x = 0; x < size; x++, i++) {
    const dx = (H[y * size + (x - 1 & m)] - H[y * size + (x + 1 & m)]) * bump, dy = (H[(y - 1 & m) * size + x] - H[(y + 1 & m) * size + x]) * bump, l = 1 / Math.hypot(dx, dy, 1), k = i * 4;
    n[k] = (dx * l * .5 + .5) * 255; n[k + 1] = (-dy * l * .5 + .5) * 255; n[k + 2] = (l * .5 + .5) * 255; n[k + 3] = 255;
  }
  return [a, n, g, r];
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
const texRust = makeTex(TS, (u, v, o) => { // machined iron going to rust, oily in the hollows
  const f = fbm(u * 6, v * 6, 5, 6), g = vn(u * 110, v * 110, 110), r = ss(.4, .64, fbm(u * 5 + 7, v * 5 + 2, 5, 5)), st = vn(u * 70, v * 4, 70), pit = ss(.72, .86, fbm(u * 24, v * 24, 3, 24)), oil = ss(.6, .74, fbm(u * 3 + 20, v * 3, 4, 3));
  const s = 108 + f * 58 + g * 14 + st * 18; o[0] = s; o[1] = s * .955; o[2] = s * .905; mix3(o, [124 + g * 26, 82 + f * 24, 58], r * .74); mix3(o, [176, 104, 60], r * ss(.6, .8, g) * .3); mix3(o, [52, 38, 32], Math.max(ss(.62, .75, f) * .6, pit * .6)); mix3(o, [40, 34, 31], oil * .6);
  o[3] = f * .4 + r * (.16 + g * .32) - pit * .25; o[5] = .42 + r * .45 + f * .14 - oil * .28 - st * .08; o[6] = .78 - r * .62 - oil * .1;
}, TS / 300, false, true);
const texArmor = makeTex(1024, (u, v, o) => { // painted steel: chipped to primer and bare metal, scratched, rain-streaked, dusty
  const f = fbm(u * 5, v * 5, 5, 5), g = vn(u * 180, v * 180, 180), cn = fbm(u * 13 + 3, v * 13, 5, 13), chip = ss(.655, .685, cn), core = ss(.715, .75, cn), rim = ss(.625, .655, cn) - chip, run = vn(u * 56, v * 3, 56) * ss(.45, .7, fbm(u * 3, v * 3 + 8, 3, 3));
  const sa = v * 170 - u * 24, scr = ss(.93, .985, vn(u * 7 + v * 3, sa, 0)) * ss(.5, .62, vn(u * 6, v * 6, 6)), sb = ss(.95, .99, vn(u * 160 + v * 40, v * 5 - u * 3, 0)) * ss(.52, .64, vn(u * 5 + 9, v * 5, 5)), dent = ss(.62, .8, fbm(u * 9 + 40, v * 9, 3, 9)), sc = Math.max(scr, sb);
  const s = 126 + f * 46 + g * 8; o[0] = s; o[1] = s * .985; o[2] = s * .935; mix3(o, [104, 74, 54], run * .55); mix3(o, [196, 190, 176], rim * .35); mix3(o, [168, 163, 154], sc * .6); mix3(o, [104, 80, 66], chip * .85); mix3(o, [150, 146, 140], core * .8 * g); mix3(o, [70, 52, 42], core * (1 - g) * .8);
  o[3] = .6 + f * .1 - chip * .1 - core * .05 - sc * .07 + g * .02 - dent * .12; o[4] = clamp(1 - ss(.0, .02, Math.abs(fbm(u * 4 + 6, v * 4, 4, 4) - .5)) + core * .5); o[5] = .56 + f * .22 + run * .15 - sc * .2 - core * g * .3 + (chip - core) * .15; o[6] = .28 + sc * .5 + core * g * .6 - chip * .1;
}, 1024 / 150, true, true);
const texAsh = makeTex(TS, (u, v, o) => {
  const f = fbm(u * 5, v * 5, 5, 5), g = vn(u * 120, v * 120, 120), [a, , id] = cells(u, v, 22), peb = id > .8 ? 1 - ss(.1, .3, a) : 0, rip = .5 + .5 * Math.sin((v * 14 + fbm(u * 4, v * 4, 3, 4) * 3) * TAU);
  const s = 118 + f * 56 + g * 24 + peb * 26 * id; o[0] = s; o[1] = s * .93; o[2] = s * .87; o[3] = f * .8 + peb * .22 + g * .09 + rip * .05;
}, TS / 120);
const texPlate = makeTex(TS, (u, v, o) => {
  const px = u * 3 % 1, py = v * 3 % 1, seam = Math.max(1 - ss(.0, .018, Math.min(px, 1 - px)), 1 - ss(.0, .018, Math.min(py, 1 - py))), f = fbm(u * 7, v * 7, 5, 7), r = ss(.42, .64, fbm(u * 4, v * 4 + 5, 5, 4)), g = vn(u * 130, v * 130, 130);
  const s = 88 + f * 50 + g * 16; o[0] = s; o[1] = s * .94; o[2] = s * .88; mix3(o, [112, 86, 68], r * .6); mix3(o, [28, 22, 19], seam * .8); o[3] = f * .4 + g * .08 - seam * .7;
}, TS / 170);
makeTex(TS, (u, v, o) => { // grit: sand, chips and pinholes, for what is right in front of the lens
  const f = fbm(u * 14, v * 14, 4, 14), g = vn(u * 150, v * 150, 150), [a, , id] = cells(u + .012 * vn(u * 40, v * 40, 40), v, 30), [b, , ie] = cells(u, v + .01 * vn(u * 60, v * 60, 60), 61), s = id > .6 ? 1 - ss(.16, .34, a / (.5 + id * .6)) : 0, t = ie > .55 ? 1 - ss(.16, .36, b) : 0, pit = ss(.74, .86, vn(u * 46 + 9, v * 46, 46));
  const k = Math.max(s, t * .6); o[3] = f * .5 + g * .16 + s * .34 + t * .2 - pit * .3; o[0] = o[1] = o[2] = 128 + (f - .5) * 120 + (g - .5) * 74 + k * (id - .62) * 150 + s * 18 - pit * 52;
}, TS / 62, false, false, l => gritIn(l));
/*W>*/
/* Up close a texture runs out of picture. Everything that is not metal then takes its grain from one finer sheet, six times as dense; further off it averages away to nothing. Red is shade, green and blue the slope. */
const GRIT = new THREE.DataTexture(new Uint8Array(TS * TS * 4).fill(128), TS, TS); GRIT.wrapS = GRIT.wrapT = THREE.RepeatWrapping; GRIT.magFilter = THREE.LinearFilter; GRIT.minFilter = THREE.LinearMipmapLinearFilter; GRIT.generateMipmaps = true; GRIT.anisotropy = Math.min(4, ANISO); GRIT.needsUpdate = true; GRIT.clone = () => GRIT; // one sheet for every material
function gritIn([c, n]) { const d = GRIT.image.data; let m = 0; for (let i = 0; i < c.length; i += 4) m += c[i]; m = 128 - m / (c.length / 4); for (let i = 0; i < c.length; i += 4) { d[i] = c[i] + m; d[i + 1] = n[i]; d[i + 2] = n[i + 1]; } GRIT.needsUpdate = true; }
{ const C = THREE.ShaderChunk, sw = (k, a, b) => { if (!C[k].includes(a)) throw new Error('chunk ' + k); C[k] = C[k].replace(a, b); }; THREE.ShaderLib.physical.uniforms.grit = { value: GRIT };
  C.map_pars_fragment += '\n#if defined( USE_MAP ) && defined( STANDARD )\n\tuniform sampler2D grit;\n#endif'; C.map_fragment += '\n#if defined( USE_MAP ) && defined( STANDARD )\n\tvec3 gritS = vec3( .5 );\n\tif ( metalness < .3 ) { gritS = texture2D( grit, vMapUv * 6.3 ).rgb; diffuseColor.rgb *= 1. + ( gritS.r - .5 ) * .9; }\n#endif';
  sw('normal_fragment_maps', 'mapN.xy *= normalScale;', 'mapN.xy *= normalScale;\n#if defined( USE_MAP ) && defined( STANDARD )\n\tmapN.xy += ( gritS.gb * 2. - 1. ) * .7;\n#endif'); }
/* Stencilled markings: worn paint on a curved decal. */
function decal(txt, w, h, bend, color = '#e8dcc0', size = 190) {
  const c = document.createElement('canvas'); c.width = 256; c.height = Math.round(256 * h / w); const x = c.getContext('2d'); x.fillStyle = color; x.font = `700 ${size}px "Barlow C","Arial Narrow",sans-serif`; x.textAlign = 'center'; x.textBaseline = 'middle'; if (txt === '//') { for (let i = -2; i < 9; i++) { x.beginPath(); x.moveTo(i * 60, c.height); x.lineTo(i * 60 + 30, c.height); x.lineTo(i * 60 + 30 + c.height, 0); x.lineTo(i * 60 + c.height, 0); x.fill(); } } else { x.fillText(txt, 128, c.height / 2 + size * .05); x.globalCompositeOperation = 'destination-out'; x.fillRect(0, c.height * .47, 256, 5); }
  const d = x.getImageData(0, 0, c.width, c.height); for (let j = 0, i = 0; j < c.height; j++) for (let k = 0; k < c.width; k++, i += 4) { const n = fbm(k * .035 + 5, j * .035, 4), g = hash(k, j); d.data[i + 3] *= .82 * (1 - ss(.52, .6, n)) * (.75 + .25 * g); } x.putImageData(d, 0, 0); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = ANISO;
  const g = new THREE.PlaneGeometry(w, h, 10, 4), p = g.attributes.position; if (bend) for (let i = 0; i < p.count; i++) { const a = p.getX(i) / bend; p.setX(i, Math.sin(a) * bend); p.setZ(i, Math.cos(a) * bend - bend); } g.computeVertexNormals(); return new THREE.Mesh(g, new THREE.MeshStandardMaterial({ map: t, transparent: true, depthWrite: false, roughness: .8, metalness: .1, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }));
}
