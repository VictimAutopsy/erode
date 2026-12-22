/* ---------- Materials ---------- */
const armorMat = new THREE.MeshStandardMaterial({ map: texArmor.map, normalMap: texArmor.normalMap, roughness: .55, metalness: .42, vertexColors: true, emissive: 0xff5a14, emissiveMap: texArmor.glow, emissiveIntensity: 0 });
const ironMat = new THREE.MeshStandardMaterial({ map: texRust.map, normalMap: texRust.normalMap, roughness: .62, metalness: .5, vertexColors: true });
const tapeMat = new THREE.MeshStandardMaterial({ color: 0x8d9191, roughness: .45, metalness: .45 });
const hot = (hex, k) => new THREE.MeshBasicMaterial({ color: new Color(hex).multiplyScalar(k) });
const INK = { iron: 0xa39c94, dark: 0x5c5650, rust: 0xa89a90, copper: 0xf0a070, brass: 0xe6c27c, armor: 0xcfccc2, plate: 0x8f8b84, scrap: 0xb59a86, steel: 0xd8d5cf, yellow: 0xe0b860 };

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
const box = (w, h, d, c) => prep(new THREE.BoxGeometry(w, h, d), c, .7);
const cyl = (a, b, h, c, n = 10, open) => prep(new THREE.CylinderGeometry(a, b, h, n, 1, !!open), c, 1, n < 7);
const cone = (r, h, c, n = 5) => prep(new THREE.ConeGeometry(r, h, n), c, 1);
const ball = (r, c) => prep(new THREE.IcosahedronGeometry(r, 1), c, 1);
const torus = (r, t, c, arc = TAU, n = 14, m = 6) => prep(new THREE.TorusGeometry(r, t, m, n, arc), c, 1, false);
const tube = (pts, r, c, seg = 9) => prep(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => new V3(...p))), seg, r, 5), c, 1, false);
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _p = new V3(), _s = new V3(1, 1, 1);
function merge(list) { let n = 0; for (const g of list) n += g.attributes.position.count; const o = new THREE.BufferGeometry(); for (const [k, z] of [['position', 3], ['normal', 3], ['uv', 2], ['color', 3]]) { const a = new Float32Array(n * z); let i = 0; for (const g of list) { a.set(g.attributes[k].array, i); i += g.attributes[k].array.length; } o.setAttribute(k, new THREE.BufferAttribute(a, z)); } o.computeBoundingSphere(); return o; }
/* Collects parts and emits one merged mesh. */
class Kit {
  constructor() { this.l = []; }
  add(g, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) { g.applyMatrix4(_m.compose(_p.set(x, y, z), _q.setFromEuler(_e.set(rx, ry, rz)), _s)); this.l.push(g); return this; }
  geo() { return merge(this.l); }
  mesh(mat, parent) { const m = new Mesh(this.geo(), mat); m.castShadow = m.receiveShadow = true; if (parent) parent.add(m); return m; }
}
const bone = (name, parent, x, y, z) => { const g = new Group(); g.name = name; g.position.set(x, y, z); parent.add(g); return g; };
const X90 = Math.PI / 2;

function gunKit() { // barrel along -Y so it continues the forearm
  const k = new Kit(); k.add(hewn(.17, .62, .24, { bev: .15, jag: .02, color: INK.iron }), 0, -.1, 0).add(cyl(.05, .05, .95, INK.steel, 8), 0, -.72, .05).add(cyl(.036, .036, .8, INK.rust, 8), 0, -.66, -.06).add(cyl(.075, .075, .2, INK.dark, 8), 0, -1.16, .05);
  k.add(cyl(.15, .15, .17, INK.rust, 12), .13, -.22, -.03, 0, 0, X90).add(box(.09, .36, .13, INK.dark), 0, .26, -.02, .3).add(box(.12, .1, .22, INK.rust), 0, .44, -.06, .3).add(box(.05, .3, .08, INK.steel), 0, -.12, .19);
  for (let i = 0; i < 4; i++) k.add(torus(.075, .014, INK.steel), 0, -.5 - i * .13, .05, X90); return k;
}
/* A bevelled armour slab with cut corners: crisp hard-surface edges, optional taper. */
function slab(w, h, d, { top = 1, bot = 1, topZ = 1, botZ = 1, cut = .16, bev = .035, color = INK.armor } = {}) {
  const b = Math.min(bev, w * .2, h * .2, d * .2), x = w / 2 - b, y = h / 2 - b, c = Math.min(x, y) * cut * 2, s = new THREE.Shape(); s.moveTo(-x + c, -y); s.lineTo(x - c, -y); s.lineTo(x, -y + c); s.lineTo(x, y - c); s.lineTo(x - c, y); s.lineTo(-x + c, y); s.lineTo(-x, y - c); s.lineTo(-x, -y + c); s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth: d - 2 * b, bevelEnabled: true, bevelSegments: 1, bevelSize: b, bevelThickness: b, steps: 1, curveSegments: 1 }), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const Y = p.getY(i), t = clamp(Y / h + .5); p.setXYZ(i, p.getX(i) * lerp(bot, top, t), Y, (p.getZ(i) - (d - 2 * b) / 2) * lerp(botZ, topZ, t)); } return prep(g, color, .6);
}
/* BRUTE. All metal: slab armour over hydraulics. Faces +Z, its left is +X.
   Group names are the sockets a GLB must provide. */
function buildGolem() {
  const root = new Group(), B = {}, mats = {}, plates = [], tapes = {}, eyes = {};
  for (const id of IDS) { mats[id] = armorMat.clone(); tapes[id] = []; } const body = mats.core = armorMat.clone();
  const plate = (id, parent, thr, build) => { const k = new Kit(); build(k); const m = k.mesh(mats[id], parent); plates.push({ id, thr, m }); return m; };
  const wrap = (id, parent, r, h, y, z = 0) => { const k = new Kit(); for (let i = 0; i < 3; i++) k.add(cyl(r * R(.98, 1.05), r * R(.98, 1.05), h * .42, 0xffffff, 8, true), 0, y + (i - 1) * h * .33, z, R(-.12, .12), .39, R(-.12, .12)); const m = k.mesh(tapeMat, parent); m.visible = false; tapes[id].push(m); };
  const bolts = (k, pts, z, r = .026) => { for (const [x, y] of pts) k.add(cyl(r, r, .03, INK.steel, 6), x, y, z, X90); return k; };
  const ram = (k, x, y0, y1, z, r = .05) => { const h = y1 - y0; k.add(cyl(r, r, h * .55, INK.iron, 10), x, y0 + h * .28, z).add(cyl(r * .55, r * .55, h, INK.steel, 8), x, y0 + h / 2, z); };
  tapeMat.side = THREE.DoubleSide;
  B.hips = bone('Hips', root, 0, 1.52, 0);
  { const k = new Kit().add(slab(.84, .34, .56, { bot: .7 }), 0, -.04, 0).add(slab(.36, .46, .14, { bot: .55, color: INK.plate }), 0, -.16, .3).add(slab(.4, .42, .14, { bot: .6, color: INK.plate }), 0, -.14, -.3); for (const s of [-1, 1]) k.add(slab(.12, .42, .5, { color: INK.plate, bot: .8 }), s * .5, -.08, 0, 0, 0, s * .12); bolts(k, [[-.1, .0], [.1, .0]], .375); k.mesh(body, B.hips); }
  // Torso: narrow hydraulic waist under a huge armoured barrel
  B.torso = bone('Torso', B.hips, 0, .12, 0);
  const T = new Kit(); T.add(cyl(.25, .29, .5, INK.dark, 14), 0, .18, 0); for (let i = 0; i < 4; i++) T.add(torus(.275, .03, INK.iron), 0, .05 + i * .1, 0, X90);
  for (const s of [-1, 1]) { ram(T, s * .36, -.02, .5, .1, .065); ram(T, s * .36, -.02, .5, -.14, .055); T.add(tube([[s * .2, 0, .22], [s * .33, .16, .27], [s * .24, .42, .26]], .026, INK.dark)).add(tube([[s * .12, 0, .26], [s * .2, .2, .31], [s * .1, .42, .28]], .02, INK.copper)); }
  T.add(cyl(.3, .36, .2, INK.dark, 12), 0, 1.16, .12, .25).add(torus(.33, .045, INK.iron), 0, 1.2, .12, X90 + .25);
  // Power pack: grille, twin stacks, coolant lines
  T.add(slab(.62, .5, .2, { color: INK.iron }), .02, .78, -.55); for (let i = 0; i < 6; i++) T.add(box(.24, .03, .04, INK.dark), .2, .62 + i * .06, -.66); for (const x of [.1, .3]) T.add(cyl(.06, .06, .5, INK.rust, 10), x, 1.18, -.52).add(cyl(.075, .075, .1, INK.dark, 10), x, 1.44, -.52); T.add(tube([[-.2, .55, -.6], [-.36, .4, -.52], [-.3, .16, -.3]], .035, INK.dark)).add(tube([[.26, .55, -.6], [.4, .4, -.5], [.3, .16, -.28]], .035, INK.dark)).mesh(ironMat, B.torso);
  const C = new Kit(); C.add(slab(1.42, .78, .86, { bot: .68, botZ: .8, cut: .2, bev: .06 }), 0, .8, 0);
  for (const s of [-1, 1]) { C.add(slab(.6, .44, .16, { bot: .84 }), s * .34, .95, .44, -.12, s * .14).add(slab(.4, .2, .14, { color: INK.plate, bot: .8 }), s * .25, .61, .38, .1, s * .1).add(slab(.36, .16, .6, { color: INK.plate }), s * .46, 1.2, -.04, 0, 0, -s * .16); bolts(C, [[s * .12, 1.08], [s * .52, 1.08], [s * .16, .82], [s * .48, .82]], .54); }
  C.add(slab(.2, .5, .12, { color: INK.plate, bot: .6 }), 0, .84, .5); for (let i = 0; i < 4; i++) C.add(box(.13, .025, .03, INK.dark), 0, .74 + i * .06, .57); C.add(slab(.42, .2, .16, { color: INK.plate, bot: .8 }), 0, .4, .27).add(slab(.34, .18, .15, { bot: .8 }), 0, .2, .27).mesh(body, B.torso);
  plate('memory', B.torso, 60, k => bolts(k.add(slab(.46, .42, .1)), [[-.17, .15], [.17, .15], [-.17, -.15], [.17, -.15]], -.06)).position.set(-.36, .98, -.68);
  plate('memory', B.torso, 25, k => k.add(slab(.4, .22, .1, { color: INK.plate }), -.36, .6, -.6));
  eyes.mem = new Mesh(new THREE.BoxGeometry(.32, .28, .05), hot(0xff7a20, .9)); eyes.mem.position.set(-.36, .98, -.63); B.torso.add(eyes.mem);
  { const k = new Kit().add(box(.6, .09, .02, 0xffffff), -.36, 1.03, -.76, 0, 0, .5).add(box(.6, .09, .02, 0xffffff), -.36, .94, -.765, 0, 0, -.42), m = k.mesh(tapeMat, B.torso); m.visible = false; tapes.memory.push(m); }
  // Head: small armoured helm sunk between the shoulders
  B.head = bone('Head_Optic', B.torso, 0, 1.2, .2);
  new Kit().add(slab(.4, .3, .46, { top: .78, topZ: .86, cut: .24 }), 0, .27, 0).add(slab(.44, .09, .2, { color: INK.plate }), 0, .33, .17, .16).add(slab(.36, .15, .24, { bot: .72, color: INK.plate }), 0, .07, .13).add(slab(.09, .07, .4, { color: INK.plate, cut: .1 }), 0, .43, -.03).add(slab(.13, .16, .1), .15, .2, .2, 0, .3).add(slab(.13, .16, .1), -.15, .2, .2, 0, -.3).mesh(mats.optic, B.head);
  { const k = new Kit().add(cyl(.14, .17, .22, INK.dark, 10), 0, 0, -.03).add(torus(.09, .026, INK.iron), 0, .22, .265).add(cyl(.088, .088, .12, INK.dark, 14), 0, .22, .2, X90); for (let i = -1; i < 2; i++) k.add(box(.04, .08, .02, INK.dark), i * .075, .06, .255); for (const s of [-1, 1]) k.add(tube([[s * .12, .08, -.18], [s * .2, -.02, -.24], [s * .16, -.14, -.22]], .024, INK.dark)); k.mesh(ironMat, B.head); }
  eyes.optic = new Mesh(new THREE.SphereGeometry(.07, 14, 10), hot(0xffa63a, 5)); eyes.optic.position.set(0, .22, .245); B.head.add(eyes.optic);
  for (const [id, s] of [['ear_l', 1], ['ear_r', -1]]) {
    const k = new Kit().add(cyl(.115, .13, .08, INK.iron, 14), s * .23, .22, -.04, 0, 0, X90).add(cyl(.07, .07, .11, INK.dark, 12), s * .245, .22, -.04, 0, 0, X90).add(cyl(.012, .016, .3, INK.steel, 5), s * .25, .42, -.1, -.2); plates.push({ id, thr: 34, m: k.mesh(ironMat, B.head) });
    eyes[id] = new Mesh(new THREE.SphereGeometry(.035, 8, 6), hot(0x6fd6ff, 2)); eyes[id].position.set(s * .3, .22, -.04); B.head.add(eyes[id]);
    const t = new Kit().add(box(.02, .07, .32, 0xffffff), s * .29, .22, -.04, .6).add(box(.02, .07, .32, 0xffffff), s * .295, .22, -.04, -.6).mesh(tapeMat, B.head); t.visible = false; tapes[id].push(t);
  }
  { const t = new Kit().add(box(.48, .06, .02, 0xffffff), 0, .36, .285, -.1, 0, .16).add(box(.02, .06, .42, 0xffffff), .21, .36, .03).add(box(.02, .06, .42, 0xffffff), -.21, .34, .03).mesh(tapeMat, B.head); t.visible = false; tapes.optic.push(t); }
  // Arms: ball joints, layered pauldrons, forearms heavier than the thighs
  for (const [k, s] of [['l', 1], ['r', -1]]) {
    const id = 'arm_' + k, U = k.toUpperCase(), sh = B['sh_' + k] = bone('Shoulder_' + U, B.torso, s * .9, .98, 0), fa = B['fa_' + k] = bone('Arm_' + U, sh, s * .06, -.62, 0);
    { const q = new Kit().add(ball(.24, INK.dark)).add(cyl(.2, .2, .36, INK.iron, 14), -s * .04, 0, 0, 0, 0, X90).add(cyl(.11, .12, .6, INK.dark, 10), s * .05, -.3, 0); ram(q, s * .19, -.58, -.1, .1, .04); ram(q, s * .02, -.58, -.1, -.16, .045); q.add(tube([[-s * .06, -.1, .14], [-s * .12, -.34, .18], [-s * .03, -.6, .14]], .024, INK.copper)).mesh(ironMat, sh); }
    plate(id, sh, 50, q => { // pauldron: three stacked slabs; the left one is riveted scrap with spikes
      const a = k === 'l'; q.add(slab(.62, .26, .78, { top: .74, topZ: .8, color: a ? INK.scrap : INK.armor, bev: .05 }), s * .1, .2, 0, 0, 0, -s * .24).add(slab(.2, .3, .72, { color: a ? INK.iron : INK.plate }), s * .33, .02, 0, 0, 0, -s * .12).add(slab(.16, .24, .62, { color: a ? INK.scrap : INK.armor }), s * .37, -.17, 0, 0, 0, s * .06); for (const z of [-.24, 0, .24]) q.add(cyl(.03, .03, .04, INK.steel, 6), s * .45, .04, z, 0, 0, X90); if (a) { q.add(slab(.08, .34, .6, { color: INK.iron }), -.16, .38, 0, 0, 0, .2); for (const [x, z] of [[.12, .2], [.2, -.05], [.1, -.26]]) q.add(cone(.04, .24, INK.rust, 5), x, .42, z, 0, 0, -.25); }
    });
    plate(id, sh, 66, q => bolts(q.add(slab(.34, .34, .42, { bot: .9, color: INK.plate }), s * .06, -.38, 0), [[s * .06, -.3], [s * .06, -.46]], .22));
    { const F = new Kit().add(cyl(.17, .17, .4, INK.iron, 14), 0, 0, 0, 0, 0, X90).add(cyl(.09, .09, .46, INK.steel, 10), 0, 0, 0, 0, 0, X90).add(cyl(.12, .13, .66, INK.dark, 10), 0, -.32, 0); ram(F, s * .14, -.62, -.08, .1, .045); ram(F, -s * .12, -.62, -.08, -.12, .045); F.add(tube([[.08, -.05, -.12], [.18, -.3, -.18], [.08, -.62, -.12]], .024, INK.copper)).add(torus(.17, .05, INK.iron), 0, -.66, 0, X90).mesh(ironMat, fa); }
    plate(id, fa, 34, q => { q.add(slab(.5, .54, .54, { top: .8, topZ: .84, cut: .18, bev: .05 }), 0, -.36, 0).add(slab(.1, .4, .34, { color: INK.plate }), s * .26, -.36, 0).add(slab(.3, .16, .12, { color: INK.plate }), 0, -.2, -.26); bolts(q, [[-.14, -.2], [.14, -.2], [-.16, -.52], [.16, -.52]], .27); for (let i = 0; i < 3; i++) q.add(box(.02, .22, .045, INK.dark), s * .315, -.36, -.09 + i * .09); });
    { const h = new Kit().add(slab(.3, .24, .4, { color: INK.plate }), 0, -.8, 0); for (let i = 0; i < 4; i++) h.add(slab(.13, .17, .09, { cut: .1, bev: .015 }), s * .02, -.97, -.15 + i * .1).add(slab(.11, .14, .085, { cut: .1, bev: .015, color: INK.iron }), -s * .05, -1.09, -.15 + i * .1, 0, 0, -s * .5); h.add(slab(.12, .22, .11, { cut: .1, bev: .015 }), -s * .1, -.9, .23, -.35).mesh(mats[id], fa); }
    wrap(id, fa, .33, .32, -.36); wrap(id, sh, .26, .2, -.4);
  }
  // Legs: short, wide, boots like anvils
  for (const [k, s] of [['l', 1], ['r', -1]]) {
    const id = 'leg_' + k, U = k.toUpperCase(), th = B['th_' + k] = bone('Leg_' + U, B.hips, s * .36, -.14, 0), sn = B['sn_' + k] = bone('Shin_' + U, th, 0, -.64, 0), ft = B['ft_' + k] = bone('Foot_' + U, sn, 0, -.6, 0);
    { const q = new Kit().add(ball(.2, INK.dark)).add(cyl(.12, .12, .62, INK.dark, 10), 0, -.32, 0); ram(q, s * .15, -.6, -.06, -.16, .05); ram(q, -s * .12, -.6, -.06, -.16, .045); q.add(cyl(.18, .18, .42, INK.iron, 16), 0, -.64, 0, 0, 0, X90).add(cyl(.1, .1, .5, INK.steel, 10), 0, -.64, 0, 0, 0, X90).add(tube([[s * .1, -.1, .14], [s * .2, -.36, .18], [s * .1, -.6, .16]], .024, INK.copper)).mesh(ironMat, th); }
    plate(id, th, 66, q => bolts(q.add(slab(.5, .5, .54, { bot: .84, cut: .18, bev: .05 }), s * .02, -.27, .02).add(slab(.1, .38, .36, { color: INK.plate }), s * .27, -.27, 0), [[-.14, -.14], [.16, -.14], [0, -.42]], .29));
    { const q = new Kit().add(cyl(.11, .11, .56, INK.dark, 10), 0, -.3, 0); ram(q, .1, -.56, -.06, -.17, .05); ram(q, -.1, -.56, -.06, -.17, .05); q.add(tube([[.08, -.08, .1], [.16, -.32, .13], [.07, -.56, .1]], .022, INK.copper)).add(cyl(.14, .14, .4, INK.iron, 12), 0, -.6, 0, 0, 0, X90).mesh(ironMat, sn); }
    plate(id, sn, 34, q => { q.add(slab(.5, .52, .5, { top: .82, bot: 1.04, cut: .16, bev: .05 }), 0, -.34, .02).add(slab(.24, .42, .1, { color: INK.plate, bot: .8 }), 0, -.33, .29); for (let i = 0; i < 3; i++) q.add(box(.13, .022, .03, INK.dark), 0, -.26 - i * .055, .345); });
    plate(id, sn, 50, q => bolts(q.add(slab(.34, .3, .16, { color: INK.plate, top: .8 }), 0, .03, .22), [[0, .03]], .31, .05));
    { const f = new Kit().add(slab(.48, .2, .5, { top: .82, topZ: .8 }), 0, -.09, 0); for (const i of [-1, 1]) f.add(slab(.23, .16, .28, { topZ: .75, color: INK.plate }), i * .125, -.11, .34); f.add(slab(.34, .14, .16, { color: INK.iron }), 0, -.12, -.3); plates.push({ id, thr: .5, m: f.mesh(mats[id], ft) }); }
    wrap(id, th, .325, .26, -.3); wrap(id, sn, .33, .26, -.36);
  }
  // Rifle: one in the hand, one slung across the back
  const gg = gunKit().geo(), gun = new Mesh(gg, ironMat), sling = new Mesh(gg, ironMat); gun.castShadow = sling.castShadow = true; gun.scale.setScalar(1.55); sling.scale.setScalar(1.25);
  gun.position.set(-.06, -.84, .4); B.fa_r.add(gun); const muzzle = new Group(); muzzle.position.set(0, -1.3, .05); gun.add(muzzle);
  sling.position.set(.12, 1.06, -.86); sling.rotation.set(0, X90, .62, 'ZYX'); B.torso.add(sling);
  root.traverse(o => { if (o.isMesh) o.frustumCulled = false; });
  return { root, B, mats, plates, tapes, eyes, gun, sling, muzzle };
}

/* STALKER. Geometry is built once and shared; faces +Z. */
const stalkerGeo = (() => {
  rnd = mulberry(404); const G = {}; const b = new Kit();
  for (let i = 0; i < 9; i++) b.add(hewn(.15, .15, .17, { color: INK.rust, jag: .03 }), 0, .16 + Math.sin(i / 8 * Math.PI) * .1, -.75 + i * .19);
  for (let i = 0; i < 6; i++) { const r = .37 - Math.abs(i - 3.4) * .035; b.add(torus(r, .026, i % 2 ? INK.rust : INK.iron, Math.PI * 1.7, 14, 5), 0, -.1, -.1 + i * .155, 0, 0, -X90 + Math.PI * .15 + Math.PI); }
  b.add(hewn(.5, .24, .5, { color: INK.iron, jag: .03 }), 0, .06, .72, .2).add(hewn(.42, .28, .42, { color: INK.rust, jag: .03 }), 0, .02, -.72).add(hewn(.3, .4, .06, { color: INK.steel, jag: .03 }), .3, .02, .38, 0, X90, .2).add(hewn(.28, .34, .06, { color: INK.rust, jag: .03 }), -.31, 0, .12, 0, X90, -.15);
  for (const s of [-1, 1]) { b.add(cyl(.13, .13, .6, INK.brass, 12), s * .16, .42, .02, X90).add(ball(.13, INK.brass), s * .16, .42, .32).add(torus(.135, .02, INK.dark), s * .16, .42, .16).add(tube([[s * .18, .42, -.26], [s * .24, .5, -.42], [s * .26, .82, -.44], [s * .3, .94, -.56]], .05, INK.brass)); }
  b.add(hewn(.32, .16, .3, { color: INK.dark, jag: .02, bev: .1 }), 0, .53, .02).add(torus(.12, .035, INK.brass, TAU, 8, 4), .34, .36, -.12, 0, X90).add(cyl(.05, .05, .08, INK.steel, 8), .34, .36, -.12, 0, 0, X90);
  for (let i = 0; i < 12; i++) b.add(cone(.028, R(.35, .75), INK.rust, 4), R(-.28, .28), R(.36, .5), R(-.7, .75), R(-.75, .1), 0, R(-.6, .6));
  for (let i = 0; i < 5; i++) { const s = i % 2 ? 1 : -1; b.add(tube([[s * .15, .12, .8 - i * .2], [s * R(.35, .5), R(-.1, .2), .5 - i * .2], [s * .15, -.2, .2 - i * .18]], .02, i % 3 ? INK.dark : INK.copper)); }
  b.add(cyl(.12, .15, .4, INK.dark, 8), 0, .16, .98, 1.1); G.body = b.geo();
  const h = new Kit(); h.add(hewn(.36, .27, .38, { color: INK.iron, jag: .035, top: .82 }), 0, .1, .1).add(hewn(.23, .17, .4, { color: INK.rust, jag: .03, top: .7 }), 0, .04, .4, .12).add(hewn(.12, .07, .1, { color: INK.dark }), 0, .1, .58).add(hewn(.3, .06, .3, { color: INK.steel, jag: .02 }), 0, .24, .12, .15);
  for (const s of [-1, 1]) { h.add(cone(.085, .32, INK.iron, 4), s * .15, .34, -.03, -.3, .5, -s * .25).add(hewn(.08, .16, .24, { color: INK.rust, jag: .03 }), s * .19, .02, .1); for (let i = 0; i < 5; i++) h.add(cone(.018, i === 0 ? .13 : .075, INK.steel, 4), s * (.055 + i * .008), -.06, .55 - i * .075, Math.PI); }
  G.head = h.geo();
  const j = new Kit().add(hewn(.18, .07, .42, { color: INK.rust, jag: .02 }), 0, 0, .22); for (const s of [-1, 1]) for (let i = 0; i < 5; i++) j.add(cone(.017, i === 0 ? .12 : .07, INK.steel, 4), s * .06, .06, .4 - i * .075); G.jaw = j.geo();
  G.visor = merge([box(.35, .05, .06), box(.05, .05, .2).translate(.165, 0, -.08), box(.05, .05, .2).translate(-.165, 0, -.08)]);
  const limb = (len, r, front) => { const k = new Kit().add(ball(r * 1.55, INK.dark)).add(hewn(r * 1.9, len * .82, r * 2.1, { color: INK.rust, jag: .035, top: 1.2, bot: .8 }), 0, -len * .5, 0).add(cyl(.024, .024, len * .85, INK.steel, 5), r * 1.15, -len * .5, r).add(tube([[-r, 0, r], [-r * 1.9, -len * .5, r * 1.4], [-r * .7, -len, r * .6]], .017, INK.copper)); if (front) k.add(hewn(.26, .24, .26, { color: INK.iron, jag: .04 }), 0, .06, 0).add(cone(.03, .2, INK.rust, 4), .06, .25, 0); return k; };
  G.upF = limb(.72, .09, true).geo(); G.upB = limb(.66, .1, false).geo();
  const low = (len, claws) => { const k = limb(len, .068, false); for (let i = 0; i < 4; i++) { const a = (i - 1.5) * .36; k.add(hewn(.06, .07, .22, { color: INK.iron, jag: .02 }), Math.sin(a) * .13, -len, Math.cos(a) * .13, .15, a).add(cone(.032, .22 * claws, INK.steel, 4), Math.sin(a) * .29, -len - .02, Math.cos(a) * .29, X90 + .35, 0, -a); } return k; };
  G.loF = low(.74, 1.15).geo(); G.loB = low(.7, .8).geo();
  G.tapeF = new Kit().add(cyl(.115, .11, .2, 0xffffff, 8, true), 0, -.4, 0, 0, 0, .1).geo(); rnd = mulberry(1977); return G;
})();
function buildStalker() {
  const root = new Group(), B = {}, visorMat = hot(0xff6a1c, 4), G = stalkerGeo, M = (g, p, m = ironMat) => { const o = new Mesh(g, m); o.castShadow = true; p.add(o); return o; };
  B.body = bone('Torso', root, 0, 1.18, 0); M(G.body, B.body); B.head = bone('Head_Optic', B.body, 0, .3, 1.12); M(G.head, B.head); B.jaw = bone('Jaw', B.head, 0, -.09, .12); M(G.jaw, B.jaw);
  const v = M(G.visor, B.head, visorMat); v.position.set(0, .13, .285); v.castShadow = false; B.legs = [];
  for (const [f, s] of [[1, 1], [1, -1], [0, 1], [0, -1]]) { const u = bone((f ? 'Shoulder_' : 'Leg_') + (s > 0 ? 'L' : 'R'), B.body, s * (f ? .4 : .32), f ? .02 : -.02, f ? .68 : -.72); M(f ? G.upF : G.upB, u); const l = bone((f ? 'Arm_' : 'Shin_') + (s > 0 ? 'L' : 'R'), u, 0, f ? -.72 : -.66, 0); M(f ? G.loF : G.loB, l); if (f === (s > 0 ? 1 : 0)) M(G.tapeF, l, tapeMat); B.legs.push({ u, l, f, s }); }
  return { root, B, visorMat };
}
