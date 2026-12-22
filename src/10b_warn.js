/* ---------- 10b. Warnings. Every machine that is about to hurt you says so the same three ways: the part that will
   strike heats up, a star of light snaps off it when it is time to move, and anything that lands on the ground is drawn there first. */
const ringG0 = new THREE.RingGeometry(.94, 1, 56).rotateX(-Math.PI / 2), discG0 = new THREE.RingGeometry(.02, 1, 40, 6).rotateX(-Math.PI / 2);
const drape = (m, x, y, z, R) => { const p = m.geometry.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, groundY(x + p.getX(i) * R, z + p.getZ(i) * R) - y); p.needsUpdate = true; m.scale.set(R, 1, R); };
const WARN_LEAD = .2, glintG = new THREE.PlaneGeometry(2, 2), glints = Array.from({ length: 8 }, () => {
  const m = new Mesh(glintG, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending, uniforms: { s: { value: 1 }, k: { value: 0 }, star: { value: 0 }, c: { value: new Color() } },
    vertexShader: 'uniform float s;varying vec2 u;void main(){u=position.xy;vec4 p=modelViewMatrix*vec4(0.,0.,0.,1.);p.z+=.35;p.xy+=position.xy*s;gl_Position=projectionMatrix*p;}',
    fragmentShader: 'uniform float k,star;uniform vec3 c;varying vec2 u;void main(){float r=dot(u,u),h=exp(-r*9.)*(1.-smoothstep(.7,1.,r)),x=exp(-abs(u.x)*30.)*exp(-u.y*u.y*5.)+exp(-abs(u.y)*30.)*exp(-u.x*u.x*5.);x*=1.-smoothstep(.6,1.,r);gl_FragColor=vec4(c*k*mix(h*.55,h*.22+x*1.5+exp(-r*110.)*2.,star),1.);}' }));
  m.visible = false; m.renderOrder = 6; m.frustumCulled = false; scene.add(m); return { m, t: 9, d: 1, o: null, w: null, size: 1, star: 0 };
});
/* o: the part of the machine that carries the light. w: who it belongs to, so the light dies with them. */
function glint(o, w, size = 1.5, d = .26, star = 1, col = 0xff9a3c) {
  const g = glints.find(q => q.t >= q.d) || glints.reduce((a, b) => a.t / a.d > b.t / b.d ? a : b); Object.assign(g, { t: 0, d, o, w, size, star }); const u = g.m.material.uniforms; u.c.value.set(col); u.star.value = star; g.m.visible = true; if (star) audio.play('glint', { x: w.x, z: w.z, reach: 42, gain: .42, vary: .02 });
}
/* A ring where something will land, filling as the time runs out. */
const warnRings = Array.from({ length: 5 }, () => { const mk2 = (g, o, c) => { const m = new Mesh(g.clone(), new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: o, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending })); m.visible = false; m.renderOrder = 3; scene.add(m); return m; }; return { r: mk2(ringG0, .8, new Color(1.5, .42, .08)), f: mk2(discG0, .16, new Color(.55, .1, .02)), t: 9, T: 1, R: 1, w: null }; });
function warnRing(x, z, R, T, w) { const q = warnRings.find(a => a.t >= a.T) || warnRings[0], y = groundY(x, z) + .22; Object.assign(q, { t: 0, T, R, w }); q.r.position.set(x, y, z); q.f.position.set(x, y - .04, z); drape(q.r, x, y - .22, z, R); drape(q.f, x, y - .22, z, R); q.r.visible = q.f.visible = true; return q; }
/* A line of light along a gun that has found you. */
const sightLine = new Mesh(new THREE.CylinderGeometry(1, 1, 1, 6, 1, true).rotateX(Math.PI / 2).translate(0, 0, .5), new THREE.MeshBasicMaterial({ color: new Color(6, .5, .2), transparent: true, opacity: .5, depthWrite: false, blending: THREE.AdditiveBlending })); sightLine.visible = false; sightLine.frustumCulled = false; scene.add(sightLine);
let sightOn = 0; function drawSightLine(a, x, y, z, k) { sightLine.position.copy(a); sightLine.lookAt(x, y, z); const l = Math.hypot(x - a.x, y - a.y, z - a.z), w = lerp(.018, .05, k); sightLine.scale.set(w, w, l); sightLine.material.opacity = .25 + .6 * k * (Math.random() < .3 ? .6 : 1); sightLine.visible = true; sightOn = 2; }
function stepWarn(dt) {
  for (const g of glints) { if (g.t >= g.d) continue; g.t += dt; const u = g.m.material.uniforms; if (g.t >= g.d || g.w.dead) { g.t = g.d; g.m.visible = false; continue; } const k = g.t / g.d; g.o.updateWorldMatrix(true, false); g.m.position.setFromMatrixPosition(g.o.matrixWorld); u.s.value = g.size * (g.star ? .55 + .6 * Math.sin(Math.min(1, k * 1.5) * Math.PI / 2) : .35 + .5 * k); u.k.value = g.star ? (settings.calm ? 1.4 : 3) * (1 - k * k) : 2.6 * k * k; }
  for (const q of warnRings) { if (q.t >= q.T) continue; q.t += dt; if (q.t >= q.T || q.w && q.w.dead) { q.t = q.T; q.r.visible = q.f.visible = false; continue; } const k = q.t / q.T; q.f.geometry.setDrawRange(0, Math.max(1, Math.round(6 * k)) * 240); q.f.material.opacity = .2 + .5 * k; q.r.material.opacity = .55 + .35 * Math.sin(G.t * (10 + 22 * k)); }
  if (sightOn > 0 && --sightOn === 0) sightLine.visible = false;
}
function warnClear() { for (const g of glints) { g.t = g.d; g.m.visible = false; } for (const q of warnRings) { q.t = q.T; q.r.visible = q.f.visible = false; } sightOn = 0; sightLine.visible = false; }
