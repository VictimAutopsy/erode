/* ---------- 10. Scrap-stalkers ---------- */
const stalkers = [], freeRigs = [];
class Stalker {
  constructor(x, z, alpha) {
    const r = this.rig = freeRigs.pop() || buildStalker(); r.root.visible = true; if (!r.root.parent) scene.add(r.root); this.x = this.hx = x; this.z = this.hz = z; this.y = groundY(x, z); this.sc = alpha ? 1.45 : mr(.96, 1.1); r.root.scale.setScalar(this.sc); this.alpha = alpha; this.hp = alpha ? 380 : 140; this.yaw = mr(TAU); this.state = 'prowl'; this.t = mr(1, 3); this.cd = mr(.2, 1.1); this.orbit = Math.random() < .5 ? 1 : -1; this.phase = mr(6); this.vx = this.vz = 0; this.poise = 0; this.lift = 0; this.crouch = 0; this.rear = 0; this.claw = 0; this.flare = 0; this.kind = 'arms'; this.c = new V3();
  }
  center(h) { return this.c.set(this.x + Math.sin(this.yaw) * (h ? 1.32 : .1) * this.sc, this.y + this.lift + (h ? 1.55 : 1.15) * this.sc, this.z + Math.cos(this.yaw) * (h ? 1.32 : .1) * this.sc); }
  damage(n, dx, dz, x, y, z, head, heavy) {
    if (this.dead) return; this.hp -= n; this.poise += n; this.flare = Math.max(this.flare, .6); spark(x, y, z, head ? 22 : 11, 3.6, 4, { x: -dx, z: -dz }); audio.clang(x, z, heavy); hud.hit = .12; if (this.state === 'prowl') this.wake(); this.vx += dx * (heavy ? 9 : 1.2) / this.sc; this.vz += dz * (heavy ? 9 : 1.2) / this.sc;
    if (this.hp <= 0) return this.die(dx, dz); if (this.poise > (this.alpha ? 130 : 66) && this.state !== 'lunge') { this.poise = 0; this.go('stagger', .75); }
  }
  wake() { this.go('stalk', 0); for (const e of stalkers) if (e.state === 'prowl' && Math.hypot(e.x - this.x, e.z - this.z) < 16) e.go('stalk', 0); }
  go(s, t) { this.state = s; this.t = this.t0 = t; }
  die(dx, dz) {
    this.dead = true; G.kills++; const y = this.y + 1.1; for (let i = 0; i < (this.alpha ? 20 : 12); i++) chunk(this.x + mr(-.5, .5), y + mr(-.4, .4), this.z + mr(-.7, .7), mr(.1, .34) * this.sc, dx * 4 + mr(-4, 4), mr(2, 7), dz * 4 + mr(-4, 4), pick([0x8a5a40, 0x5f5049, 0xa58344, 0x777069])); spark(this.x, y, this.z, 70, 6, 7); for (let i = 0; i < 6; i++) puff(this.x + mr(-.4, .4), y, this.z + mr(-.4, .4), .04); dust(this.x, this.y, this.z, 7, .8, 2.2); audio.wreck(this.x, this.z); cam.shake = Math.max(cam.shake, .4); this.rig.root.visible = false; freeRigs.push(this.rig);
    const n = this.alpha ? 3 : 1; for (let i = 0; i < n; i++) dropSalvage(this.x + mr(-.8, .8), this.z + mr(-.8, .8));
  }
  update(dt) {
    const dx = P.x - this.x, dz = P.z - this.z, d = Math.hypot(dx, dz) || 1, ux = dx / d, uz = dz / d, face = Math.atan2(dx, dz); this.poise = Math.max(0, this.poise - dt * 22); this.t -= dt; let tx = 0, tz = 0, turn = 6, acc = 6, cr = 0, rear = 0, claw = 0, fl = 0;
    if (this.state === 'prowl') { if (d < 23) { this.wake(); } else { if (this.t < 0) { this.t = mr(2, 4); this.wx = this.hx + mr(-5, 5); this.wz = this.hz + mr(-5, 5); } if (this.wx !== undefined) { const a = this.wx - this.x, b = this.wz - this.z, m = Math.hypot(a, b); if (m > .6) { tx = a / m * 1.5; tz = b / m * 1.5; this.yaw += angDiff(this.yaw, Math.atan2(a, b)) * dt * 2; } } } }
    else if (this.state === 'stalk') {
      const ring = this.alpha ? 8.5 : 7.2, sp = this.alpha ? 5.8 : 7, rad = clamp((d - ring) * .9, -1, 1); tx = ux * rad * sp - uz * this.orbit * 3.6 * (1 - Math.abs(rad) * .35); tz = uz * rad * sp + ux * this.orbit * 3.6 * (1 - Math.abs(rad) * .35); this.cd -= dt; if (Math.random() < dt * .22) this.orbit *= -1; this.yaw += angDiff(this.yaw, face) * Math.min(1, dt * turn);
      if (this.cd < 0 && d < 12.5 && stalkers.filter(e => !e.dead && (e.state === 'tell' || e.state === 'lunge')).length < (G.kills > 2 ? 2 : 1)) { this.kind = pick(this.alpha ? ['legs', 'arms', 'head', 'head'] : ['legs', 'legs', 'arms', 'arms', 'head']); this.go('tell', this.alpha ? .95 : .74); audio.cue(this.x, this.z, this.kind); dust(this.x, this.y, this.z, 3, .4); }
    } else if (this.state === 'tell') { // telegraph: low = legs, raised claw = arms, reared up = head
      this.yaw += angDiff(this.yaw, face) * Math.min(1, dt * 9); const k = 1 - this.t / this.t0; fl = .3 + k * 1.4; if (this.kind === 'legs') cr = k; else if (this.kind === 'arms') { claw = k; cr = k * .35; } else rear = k; tx = -ux * .9; tz = -uz * .9;
      if (this.t < 0) { this.lx = ux; this.lz = uz; this.hit = false; this.go('lunge', .46); audio.lunge(this.x, this.z); dust(this.x, this.y, this.z, 6, .7, 2); }
    } else if (this.state === 'lunge') { const v = this.alpha ? 19 : 17; tx = this.lx * v; tz = this.lz * v; acc = 26; fl = 1.6; cr = this.kind === 'legs' ? .8 : .1; claw = this.kind === 'arms' ? 1 - this.t : 0; rear = this.kind === 'head' ? .45 : 0; if (!this.hit && d < 1.75 * Math.max(1, this.sc * .85)) { this.hit = true; hurtPlayer(this.kind, this.x, this.z, this.alpha ? 42 : 30); } if (this.t < 0) this.go('recover', this.alpha ? .9 : 1.15); }
    else if (this.state === 'recover') { cr = .45; if (this.t < 0) { this.cd = mr(1.2, 2.6) * (1.9 - .9 * subs.integrity() / 100); this.go('stalk', 0); } }
    else if (this.state === 'stagger') { cr = .8; fl = .1; if (this.t < 0) { this.cd = mr(.8, 1.6); this.go('stalk', 0); } }
    for (const e of stalkers) if (e !== this && !e.dead) { const a = this.x - e.x, b = this.z - e.z, m = Math.hypot(a, b); if (m < 2.6 && m > .01) { tx += a / m * 3 * (2.6 - m); tz += b / m * 3 * (2.6 - m); } }
    this.vx = damp(this.vx, tx, acc, dt); this.vz = damp(this.vz, tz, acc, dt); this.x += this.vx * dt; this.z += this.vz * dt; collide(this, .8); if (this.state !== 'lunge') { const m = 1.9; if (d < m) { this.x = P.x - ux * m; this.z = P.z - uz * m; } } this.y = damp(this.y, groundY(this.x, this.z), 12, dt); this.lift = this.state === 'lunge' ? Math.sin(clamp(this.t / this.t0) * Math.PI) * (this.kind === 'head' ? 1.1 : this.kind === 'arms' ? .5 : .12) : damp(this.lift, 0, 12, dt);
    this.crouch = damp(this.crouch, cr, 12, dt); this.rear = damp(this.rear, rear, 10, dt); this.claw = damp(this.claw, claw, 12, dt); this.flare = damp(this.flare, fl, 10, dt); this.pose(dt, Math.hypot(this.vx, this.vz));
    if (this.hp < 60 && Math.random() < dt * 8) puff(this.x, this.y + 1.7, this.z, .04); if (Math.hypot(this.vx, this.vz) > 4 && Math.random() < dt * 12) dust(this.x, this.y, this.z, 1, .45);
  }
  pose(dt, v) {
    const { root, B, visorMat } = this.rig, w = clamp(v / 4), t = G.t; this.phase += dt * (1.5 + v * 1.7); const lun = this.state === 'lunge' ? 1 : 0, sh = this.state === 'tell' ? .02 : this.state === 'stagger' ? .06 : 0; root.position.set(this.x + mr(-sh, sh), this.y + this.lift, this.z + mr(-sh, sh)); root.rotation.y = this.yaw;
    B.body.position.y = 1.12 - .38 * this.crouch + .3 * this.rear + .04 * Math.sin(this.phase * 2) * w; B.body.rotation.set(-.75 * this.rear + .14 * this.crouch - lun * .1, 0, Math.sin(this.phase) * .05 * w - this.claw * .22); B.head.rotation.set(.62 * this.rear - .1 * this.crouch + .1 + Math.sin(t * 1.3 + this.phase) * .04, Math.sin(t * .9 + this.orbit) * .16 * (this.state === 'prowl' ? 2 : .4), this.claw * .3); B.jaw.rotation.x = .16 + .5 * Math.min(1, this.flare) + .05 * Math.sin(t * 7);
    B.legs.forEach((L, i) => { const ph = this.phase + (i === 0 || i === 3 ? 0 : Math.PI), s = Math.sin(ph), up = Math.max(0, Math.cos(ph)), c = this.crouch; if (L.f) { L.u.rotation.set(-.42 - s * .5 * w - .35 * c - lun * .75 - this.rear * .5, 0, L.s * (.26 + .28 * c)); L.l.rotation.set(.62 + up * -.75 * w - .3 * c * 0 + c * .2 - lun * .3 - this.rear * .9, 0, -L.s * .16); if (L.s < 0) { L.u.rotation.x -= this.claw * 1.5; L.l.rotation.x -= this.claw * .7; } } else { L.u.rotation.set(-.55 - s * .5 * w - .4 * c + lun * 1.1 + this.rear * .5, 0, L.s * (.14 + .18 * c)); L.l.rotation.set(.85 + up * .5 * w + .75 * c - lun * .5, 0, -L.s * .08); } });
    const f = 2.6 + this.flare * 9, hot = this.kind === 'head' && this.state === 'tell' ? .55 : .3; visorMat.color.setRGB(f, f * (.24 + hot * .25 * this.flare), f * .05);
  }
}
/* Salvage */
const drops = [], ITEMS = { tape: { name: 'duct tape', c: 0xd8dcdd }, coil: { name: 'coil', c: 0xff9a4a }, sensor: { name: 'sensor', c: 0x74dcff } };
const itemGeo = { tape: new THREE.TorusGeometry(.2, .09, 8, 18), coil: new THREE.TorusKnotGeometry(.15, .045, 50, 6, 5, 2), sensor: new THREE.OctahedronGeometry(.23, 0) };
const haloMat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec2 u;void main(){gl_FragColor=vec4(vec3(1.,.62,.22)*pow(1.-u.y,2.5)*.2,1.);}' }), haloGeo = new THREE.CylinderGeometry(.3, .42, 3.6, 12, 1, true);
function dropSalvage(x, z, type) { // lean toward what the player needs most
  const o = { x, z }; collide(o, .5); if (!type) { const worst = IDS.reduce((a, b) => subs.eff(a) < subs.eff(b) ? a : b); type = Math.random() < .45 && subs.integrity() < 99 ? SYS[worst].want : pick(['tape', 'tape', 'coil', 'sensor']); }
  const g = new Group(), m = new Mesh(itemGeo[type], hot(ITEMS[type].c, 1.5)), h = new Mesh(haloGeo, haloMat); h.position.y = 1.5; g.add(m, h); g.position.set(o.x, groundY(o.x, o.z), o.z); scene.add(g); drops.push({ ...o, g, m, type, t: mr(6) });
}
function updateDrops(dt) { for (let i = drops.length - 1; i >= 0; i--) { const d = drops[i], dx = P.x - d.x, dz = P.z - d.z, l = Math.hypot(dx, dz); d.t += dt; if (l < 4.5) { d.x += dx / l * dt * 7; d.z += dz / l * dt * 7; } d.g.position.set(d.x, groundY(d.x, d.z), d.z); d.m.position.y = .85 + Math.sin(d.t * 2.4) * .12; d.m.rotation.set(.5, d.t * 1.6, 0); if (l < 1.3) { scene.remove(d.g); d.m.material.dispose(); drops.splice(i, 1); P.bag[d.type]++; audio.get(); say('+1 ' + ITEMS[d.type].name.toUpperCase(), '', 1.1, 'var(--amber)'); } } }
