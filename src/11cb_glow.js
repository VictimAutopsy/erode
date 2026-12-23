/* ---------- 11cb. Light in the Hollow ----------
   Daylight falls down the old air shaft onto the floor by pod 41, and nowhere else: that is the sun of three.js, kept inside the shaft.
   Everything that glows (forty pods, lanterns, bulbs, signs) and what the rock throws back is summed on a grid of places a metre apart
   whenever a lamp changes, and every material reads it (airVol in 04d). So forty lamps cost what one does, and corners stay dark. ---------- */
const GLOW = { on: false, stale: true, air: null, tex: null, more: [], beam: null }, HLIGHT = new V3(SHAFT.x, 1, SHAFT.z).normalize(), GN = [32, 10, 64], G0 = [-19, -1.2, -31], GD = [38 / 32, 1.42, 66 / 64];
/* A small lamp: where, its colour, how bright, how far it reaches, which way it shines (none: all round), how wide, how big it is. */
function glowLamp(x, y, z, c, i, r = 8, d = null, w = .4, s = .5) { const k = new Color(c); GLOW.more.push({ x, y, z, r: k.r * i, g: k.g * i, b: k.b * i, far: r, d, w, s }); GLOW.stale = true; }
function glowSum() {
  const [NX, NY, NZ] = GN, n = NX * NY * NZ, at = (i, j, k) => (j * NZ + k) * NX + i, X = i => G0[0] + (i + .5) * GD[0], Y = j => G0[1] + (j + .5) * GD[1], Z = k => G0[2] + (k + .5) * GD[2];
  if (!GLOW.air) { const a = GLOW.air = new Float32Array(n); for (let j = 0; j < NY; j++) for (let k = 0; k < NZ; k++) for (let i = 0; i < NX; i++) a[at(i, j, k)] = caveA(X(i), Y(j), Z(k)); }
  const air = GLOW.air, D = new Float32Array(n * 12), B = new Float32Array(n * 3), rock = (x, y, z) => { const i = clamp(Math.floor((x - G0[0]) / GD[0]), 0, NX - 1), j = clamp(Math.floor((y - G0[1]) / GD[1]), 0, NY - 1), k = clamp(Math.floor((z - G0[2]) / GD[2]), 0, NZ - 1); return air[at(i, j, k)] > .9; };
  const deck = (x0, y0, z0, x1, y1, z1) => { if ((y0 - 2.63) * (y1 - 2.63) >= 0) return 1; const t = (2.63 - y0) / (y1 - y0), x = lerp(x0, x1, t), z = lerp(z0, z1, t) - NAVZ, r = Math.hypot(x, z); return r > 13.4 && r < 17.2 && z / r < .79 && z / r > -.91 ? .1 : 1; };
  const put = (L, real) => { const [i0, i1] = [0, 1].map(s => clamp(Math.floor((L.x + (s ? L.far : -L.far) - G0[0]) / GD[0]), 0, NX - 1)), [j0, j1] = [0, 1].map(s => clamp(Math.floor((L.y + (s ? L.far : -L.far) - G0[1]) / GD[1]), 0, NY - 1)), [k0, k1] = [0, 1].map(s => clamp(Math.floor((L.z + (s ? L.far : -L.far) - G0[2]) / GD[2]), 0, NZ - 1));
    for (let j = j0; j <= j1; j++) for (let k = k0; k <= k1; k++) for (let i = i0; i <= i1; i++) { const c = at(i, j, k); if (air[c] > 2) continue; const x = X(i), y = Y(j), z = Z(k), dx = L.x - x, dy = L.y - y, dz = L.z - z, d2 = dx * dx + dy * dy + dz * dz, f = 1 - d2 * d2 / L.far ** 4; if (f <= 0) continue; const d = Math.sqrt(d2) + 1e-3; let e = f * f / (d2 + L.s * L.s) * .25; if (L.d) { const q = (-(dx * L.d[0] + dy * L.d[1] + dz * L.d[2]) / d + L.w) / (1 + L.w); if (q <= 0) continue; e *= q; }
      if (d > 2.2 && (rock(x + dx * .3, y + dy * .3, z + dz * .3) || rock(x + dx * .55, y + dy * .55, z + dz * .55) || rock(x + dx * .8, y + dy * .8, z + dz * .8))) continue; e *= deck(x, y, z, L.x, L.y, L.z); if (real) { B[c * 3] += e * L.r; B[c * 3 + 1] += e * L.g; B[c * 3 + 2] += e * L.b; continue; }
      const o = c * 12, v = d / (d + L.s * .6) / d; [L.r, L.g, L.b].forEach((l, q) => { const m = l * e; D[o + q * 4] += m; D[o + q * 4 + 1] += m * dx * v; D[o + q * 4 + 2] += m * dy * v; D[o + q * 4 + 3] += m * dz * v; }); } };
  for (const p of PODS) { const c = HOME.lamp[p.i], s = Math.sin(p.a), k = Math.cos(p.a), i = p.i === 40 ? 9 : 5.2; put(p.i === 40 ? { x: 0, y: p.y + 1.5, z: p.z, r: c.r * i, g: c.g * i, b: c.b * i, far: 9, d: [0, 0, 1], w: .7, s: 1 } : { x: p.x - s * .75, y: p.y + 1.45, z: p.z - k * .75, r: c.r * i, g: c.g * i, b: c.b * i, far: 13, d: [-s, 0, -k], w: .3, s: .9 }); }
  for (const l of GLOW.more) put(l);
  /* what the lamps of three.js and the daylight on the floor leave to the rock: only what is thrown back */
  for (let i = 0; i < 4; i++) { const l = lamps[i], q = l.intensity; if (G.place === 'hollow' && q > 0) put({ x: l.position.x - HX, y: l.position.y, z: l.position.z - HZ, r: l.color.r * q, g: l.color.g * q, b: l.color.b * q, far: l.distance * .8, s: 1.2 }, true); }
  put({ x: .1, y: LOW + .2, z: -9, r: 26, g: 30, b: 31, far: 16, d: [0, 1, 0], w: .25, s: 2 });
  /* thrown back once: evened out over the air there is, and coloured by the rock */
  const V = new Float32Array(n * 4), T = new Float32Array(n * 4); for (let c = 0; c < n; c++) if (air[c] < .7) { V[c * 4] = B[c * 3] + D[c * 12]; V[c * 4 + 1] = B[c * 3 + 1] + D[c * 12 + 4]; V[c * 4 + 2] = B[c * 3 + 2] + D[c * 12 + 8]; V[c * 4 + 3] = 1; }
  const N = [NX, NZ, NY], step = [1, NX, NX * NZ], run = (a, b, ax, R) => { const s = step[ax], m = N[ax], o1 = step[(ax + 1) % 3], m1 = N[(ax + 1) % 3], o2 = step[(ax + 2) % 3], m2 = N[(ax + 2) % 3]; for (let u = 0; u < m1; u++) for (let v = 0; v < m2; v++) { const o = u * o1 + v * o2; for (let q = 0; q < 4; q++) { let t = 0; for (let i = -R; i < m; i++) { if (i + R < m) t += a[(o + (i + R) * s) * 4 + q]; if (i - R - 1 >= 0) t -= a[(o + (i - R - 1) * s) * 4 + q]; if (i >= 0) b[(o + i * s) * 4 + q] = t; } } } };
  let a = V, b = T; for (let i = 0; i < 2; i++) for (const [ax, R] of [[0, 3], [1, 3], [2, 2]]) { run(a, b, ax, R); [a, b] = [b, a]; }
  const out = GLOW.data || (GLOW.data = new Float32Array(256 * 256 * 4)), tint = [.62, .52, .44]; for (let j = 0; j < NY; j++) for (let k = 0; k < NZ; k++) for (let i = 0; i < NX; i++) { const c = at(i, j, k), w = a[c * 4 + 3]; for (let q = 0; q < 3; q++) { const t = q * 10 + j, o = ((Math.floor(t / 8) * 64 + k) * 256 + t % 8 * 32 + i) * 4, s = c * 12 + q * 4, back = w > 1e-3 ? a[c * 4 + q] / w * tint[q] : 0; out[o] = D[s] + back + .004; out[o + 1] = D[s + 1]; out[o + 2] = D[s + 2]; out[o + 3] = D[s + 3]; } }
}
const glowMat = new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: { s: { value: null } }, vertexShader: 'void main(){gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: 'uniform highp sampler2D s;void main(){gl_FragColor=texelFetch(s,ivec2(gl_FragCoord.xy),0);}' });
/* Before a picture at home: is the grid there, and still true? */
function homeLight() {
  if (GLOW.stale) { glowSum(); GLOW.stale = GLOW.on = false; if (!GLOW.tex) { GLOW.tex = new THREE.DataTexture(GLOW.data, 256, 256, THREE.RGBAFormat, THREE.FloatType); glowMat.uniforms.s.value = GLOW.tex; } GLOW.tex.needsUpdate = true; }
  if (!GLOW.on) { softQ(glowMat, topRT[2]); renderer.setRenderTarget(null); GLOW.on = true; } AIR.sd.w = -1; if (GLOW.beam) GLOW.beam.visible = !gfx().dust || !!pace.lean;
}
/* The sun at home is what falls down the shaft. Its shadows are only of what stands there. */
function homeSun() {
  if (sun.shadow.camera.right !== 5.5) ldShadow(5.5, .02); sun.color.setRGB(.86, .95, 1); sun.intensity = 17; sun.target.position.set(HX + SHAFT.px + SHAFT.x * LOW, LOW, HZ + SHAFT.pz + SHAFT.z * LOW); sun.position.copy(sun.target.position).addScaledVector(HLIGHT, 60); scene.environment = ENV.cave.texture; scene.environmentIntensity = .9;
  fill.color.setRGB(.8, .86, 1); fill.intensity = .25; hemi.color.setRGB(.8, .86, .95); hemi.groundColor.setRGB(.5, .4, .3); hemi.intensity = .2; fill.target.position.set(P.x, P.y, P.z); fill.position.set(P.x - 5, P.y + 7, P.z + 6);
}
/* What metal sees down here: dark rock, two rings of lit glass, the fire at the end, a disc of sky. */
function caveEnv() {
  const sc = new THREE.Scene(), bas = (r, g, b, o) => new THREE.MeshBasicMaterial({ color: new Color(r, g, b), fog: false, side: THREE.DoubleSide, ...o }), put = (g, m, x, y, z, ry = 0, rx = 0) => { const o = new Mesh(g, m); o.position.set(x, y, z); o.rotation.set(rx, ry, 0, 'YXZ'); sc.add(o); };
  { const g = new THREE.SphereGeometry(30, 24, 12), c = [], p = g.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i) / 30; c.push(.05 + .05 * Math.max(0, -y), .045 + .038 * Math.max(0, -y), .042 + .03 * Math.max(0, -y)); } g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); put(g, bas(1, 1, 1, { vertexColors: true }), 0, 0, 0); }
  const w = new THREE.PlaneGeometry(1.5, 2.3); for (const p of PODS) if (p.i < 40) put(w, bas(.5, 1.25, 1.4), p.x, p.y + 1, p.z - NAVZ, p.a); put(new THREE.PlaneGeometry(1.8, 5), bas(4, 1.9, .6), 0, 1.5, -16); put(new THREE.CircleGeometry(2.4, 20), bas(7, 7.8, 8.2), 4.4, 13, -5, 0, X90); put(new THREE.CircleGeometry(3, 20), bas(1.1, 1.2, 1.25), 0, -2, -2.4, 0, X90);
  ENV.cave = ENV.pm.fromScene(sc, .03, .1, 60); sc.traverse(o => { if (o.isMesh) { o.geometry.dispose(); o.material.dispose(); } });
}
/* For the settings that leave out the dust in the air: the shaft of light as a thing of its own. */
function buildBeam(q) {
  const h = 15, g = new THREE.CylinderGeometry(1.7, 2.5, h, 28, 1, true), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i) + h / 2 + LOW; p.setXYZ(i, p.getX(i) + SHAFT.px + SHAFT.x * y, y, p.getZ(i) + SHAFT.pz + SHAFT.z * y); }
  const m = GLOW.beam = new Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, uniforms: { t: podU.t }, vertexShader: 'varying vec3 n,w;varying vec2 q;void main(){q=uv;n=normalize(mat3(modelMatrix)*normal);vec4 p=modelMatrix*vec4(position,1.);w=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}', fragmentShader: `varying vec3 n,w;varying vec2 q;uniform float t;${NOISE}void main(){float f=abs(dot(normalize(vec3(n.x,0.,n.z)),normalize(vec3(cameraPosition.x-w.x,0.,cameraPosition.z-w.z))));gl_FragColor=vec4(vec3(.5,.62,.68)*f*f*f*.14*(.6+.6*ns(vec2(q.x*9.+t*.03,q.y*3.-t*.05)))*smoothstep(0.,.12,q.y)*smoothstep(1.,.8,q.y),1.);}` })); m.visible = false; m.renderOrder = 5; q.g.add(m);
  const s = new Mesh(new THREE.CircleGeometry(3.4, 24), new THREE.MeshBasicMaterial({ color: new Color(3.4, 3.9, 4.2), fog: false })); s.position.set(SHAFT.px + SHAFT.x * 21, 21, SHAFT.pz + SHAFT.z * 21); s.rotation.x = X90; q.g.add(s); /* the sky, as much of it as there is */
}
