/* ---------- 9. Player ---------- */
const golem = buildGolem(); scene.add(golem.root);
const P = { x: 0, z: 0, y: 0, vx: 0, vz: 0, yaw: Math.PI, phase: 0, aim: 0, aimHold: 0, fireT: 0, meleeT: 0, swing: 0, dash: 0, dashCd: 0, inv: 0, core: 100, kick: 0, sway: { x: 0, y: 0 }, bag: { tape: 0, coil: 0, sensor: 0 }, rig: null, speed: 0, dry: 0, drag: 0, ext: 0, crashed: 0, dvx: 0, dvz: 0 };
const input = { x: 0, y: 0, fire: false, look: { x: 0, y: 0 } };
const G = { t: 0, mode: 'play', kills: 0, hits: 0, shots: 0, patches: 0, seed: 1, slow: 1, stop: 0, lull: 0, started: false };
const tmp = new V3(), tmp2 = new V3(), aimDir = new V3();
const sL = () => subs.sev('leg_l'), sR = () => subs.sev('leg_r');
const coreMax = () => 45 + .55 * subs.integrity();

function applyDamageLook(shed) { // 3D model follows the subsystem state
  for (const p of golem.plates) { const on = subs.eff(p.id) >= p.thr; if (p.m.visible && !on && shed) { p.m.getWorldPosition(tmp); if (!p.m.geometry.boundingSphere) p.m.geometry.computeBoundingSphere(); tmp.copy(p.m.geometry.boundingSphere.center).applyMatrix4(p.m.matrixWorld); for (let i = 0; i < 4; i++) chunk(tmp.x, tmp.y, tmp.z, mr(.1, .26), mr(-3, 3), mr(2, 5), mr(-3, 3), p.m.material === ironMat ? 0x7a6a60 : 0x9d9a94); spark(tmp.x, tmp.y, tmp.z, 26, 4, 5); } p.m.visible = on; }
  for (const id of IDS) { for (const t of golem.tapes[id]) t.visible = subs.s[id].patch > 0; }
}
function hurtPlayer(kind, fx, fz, dmg) {
  if (P.inv > 0 || G.mode !== 'play') return false; const dx = fx - P.x, dz = fz - P.z, l = Math.hypot(dx, dz) || 1, side = (dx * Math.cos(P.yaw) - dz * Math.sin(P.yaw)) / l > 0 ? 'l' : 'r', front = (dx * Math.sin(P.yaw) + dz * Math.cos(P.yaw)) / l > -.1;
  const id = subs.route(kind, side, front); P.inv = 1.15; G.hits++; P.vx -= dx / l * 9; P.vz -= dz / l * 9; cam.shake = 1; post.u.flash.value = 1; G.stop = .07; P.core = Math.max(8, P.core - 14); spark(P.x, P.y + (kind === 'legs' ? .7 : kind === 'arms' ? 1.8 : 2.7), P.z, 40, 5, 5); dust(P.x, P.y, P.z, 4);
  if (P.rig) { P.rig = null; closeRig(); say('REPAIR INTERRUPTED', '', 1.2); } if (id) subs.hit(id, dmg); else say('NOTHING LEFT TO BREAK', 'Keep walking.', 2); audio.hurt(id); rumble(1, .7, 260); return true;
}
subs.on((type, id, d) => {
  applyDamageLook(type === 'hit'); audio.erode();
  if (type === 'hit') { const n = SYS[id].name, w = { worn: 'DAMAGED', crit: 'CRITICAL', dead: id.startsWith('leg') ? 'SEVERED' : 'OFFLINE', ok: 'GRAZED' }[d.after]; say(n + ' ' + w, SYS[id].fx, 2, d.after === 'worn' || d.after === 'ok' ? 'var(--amber)' : 'var(--crit)'); if (id === 'memory') forget(.42); }
  if (type === 'peel') say(SYS[id].name + ': TAPE GAVE OUT', '', 1.8, 'var(--amber)'); if (type !== 'reset') drawCracks();
});

function aimRay() { // camera ray with arm sway applied
  const s = subs.sev('arm_r') * .8 + subs.sev('arm_l') * .3, t = G.t; P.sway.x = s * (.034 * Math.sin(t * 1.9) + .016 * Math.sin(t * 4.7 + 1)) + P.kick * mr(-.004, .004); P.sway.y = s * (.024 * Math.sin(t * 2.6 + 2) + .012 * Math.sin(t * 6.1)) + P.kick * .012;
  const y = cam.yaw - P.sway.x, p = cam.pitch - P.sway.y; return aimDir.set(-Math.sin(y) * Math.cos(p), -Math.sin(p), -Math.cos(y) * Math.cos(p));
}
function rayHit(o, d, max) { // nearest stalker or tall solid
  let best = max, hit = null, head = false; for (const e of stalkers) { if (e.dead) continue; for (const h of [1, 0]) { const c = e.center(h), r = (h ? .42 : .95) * e.sc, ox = c.x - o.x, oy = c.y - o.y, oz = c.z - o.z, b = ox * d.x + oy * d.y + oz * d.z; if (b < 0) continue; const m = ox * ox + oy * oy + oz * oz - b * b; if (m > r * r) continue; const t = b - Math.sqrt(r * r - m); if (t < best + (h ? .9 : 0) && t > 0) { best = t; hit = e; head = !!h; } } }
  for (const k of colliders) { if (!k.tall) continue; const ox = k.x - o.x, oz = k.z - o.z, l = Math.hypot(d.x, d.z), b = (ox * d.x + oz * d.z) / l; if (b < 0) continue; const m = ox * ox + oz * oz - b * b; if (m > k.r * k.r) continue; const t = (b - Math.sqrt(k.r * k.r - m)) / l; if (t > 0 && t < best && o.y + d.y * t < 3) { best = t; hit = null; } }
  if (d.y < 0) { const t = (o.y - floorNear) / -d.y; if (t < best) { best = t; hit = null; } } return { t: best, e: hit, head };
}
function fire() {
  const sv = subs.sev('arm_r'); if (P.core < 4) { P.fireT = .9; P.dry = .9; audio.dry(); if (hud.callT <= 0) say('CORE EMPTY', '', .9, 'var(--amber)'); return; } P.fireT = .125 + .24 * sv + .05 * subs.sev('arm_l'); P.core -= 3; P.kick = 1; G.shots++;
  const d = aimRay(), o = camera.position; let far = rayHit(o, d, 90); tmp.copy(o).addScaledVector(d, Math.max(far.t, 4)); golem.muzzle.getWorldPosition(tmp2); const dir = tmp.clone().sub(tmp2), L = dir.length(); dir.divideScalar(L);
  let h = far.e && !far.head ? far : rayHit(tmp2, dir, L + 1.5); if (far.e) h = { t: L, e: far.e, head: far.head };
  const ex = tmp2.x + dir.x * h.t, ey = tmp2.y + dir.y * h.t, ez = tmp2.z + dir.z * h.t; sparks.spawn(lerp(tmp2.x, ex, .4), lerp(tmp2.y, ey, .4), lerp(tmp2.z, ez, .4), dir.x * 120, dir.y * 120, dir.z * 120, 6, 3, 1, Math.min(.07, h.t / 160), .022, .07);
  for (let i = 0; i < 7; i++) sparks.spawn(tmp2.x, tmp2.y, tmp2.z, dir.x * mr(3, 13) + mr(-2, 2), dir.y * 8 + mr(-1, 2), dir.z * mr(3, 13) + mr(-2, 2), 7, 3, .7, .04, mr(.018, .05), mr(.05, .2), 0, 6); flash.intensity = 60; flash.position.copy(tmp2); audio.shot(); rumble(0, .28, 45);
  if (h.e) h.e.damage((h.head ? 22 : 12) * (h.t > 14 ? .6 : 1), dir.x, dir.z, ex, ey, ez, h.head); else { spark(ex, ey, ez, 7, 2.4, 3); dust(ex, ey, ez, 1, .3, .5); }
}
function melee() {
  if (P.meleeT > 0 || P.rig) return; const s = Math.max(subs.sev('arm_l'), subs.sev('arm_r') * .6); P.meleeT = .62 + .7 * s; P.swing = 1; P.core = Math.max(0, P.core - 7); audio.swing(); P.aimHold = Math.max(P.aimHold, .5);
  const fx = -Math.sin(cam.yaw), fz = -Math.cos(cam.yaw); P.vx += fx * 5; P.vz += fz * 5; setTimeout(() => { if (G.mode !== 'play') return; for (const e of stalkers) { if (e.dead) continue; const dx = e.x - P.x, dz = e.z - P.z, d = Math.hypot(dx, dz) || 1; if (d < 3.3 * Math.max(1, e.sc) && (dx * fx + dz * fz) / d > .1) { e.damage(48, dx / d, dz / d, e.x, e.y + 1.2, e.z, false, true); cam.shake = Math.max(cam.shake, .5); G.stop = .05; rumble(.7, .4, 120); } } }, 150 + 160 * s);
}
function dash() { if (P.dashCd > 0 || P.core < 14) { if (P.dashCd <= 0) audio.dry(); return; } const m = Math.hypot(input.x, input.y), a = Math.atan2(m ? input.x : 0, m ? input.y : -1), c = Math.cos(cam.yaw), s = Math.sin(cam.yaw), ix = Math.sin(a), iy = Math.cos(a); P.dvx = c * ix - s * iy; P.dvz = -s * ix - c * iy; if (!m) { P.dvx = Math.sin(cam.yaw); P.dvz = Math.cos(cam.yaw); } P.dash = .26; P.inv = Math.max(P.inv, .34); P.dashCd = .75 + .5 * Math.max(sL(), sR()); P.core -= 13; audio.swing(); dust(P.x, P.y, P.z, 6, .6, 2); }

function updatePlayer(dt) {
  const l = sL(), r = sR(), c = Math.cos(cam.yaw), s = Math.sin(cam.yaw); let im = Math.min(1, Math.hypot(input.x, input.y)); for (const k of ['fireT', 'meleeT', 'dashCd', 'inv', 'aimHold', 'dash', 'dry']) P[k] = Math.max(0, P[k] - dt);
  P.kick = damp(P.kick, 0, 14, dt); P.swing = Math.max(0, P.swing - dt * 2.6 / (1 + subs.sev('arm_l') * .8)); P.core = Math.min(coreMax(), P.core + dt * ((P.fireT > 0 || P.dash > 0) && !P.dry ? 3 : 19));
  // Direction with steering pull toward the bad leg, pulsing with the gait
  let mx = c * input.x - s * input.y, mz = -s * input.x - c * input.y; const pull = (l - r) * .42 * (.6 + .4 * Math.sin(P.phase)); { const a = Math.cos(pull), b = Math.sin(pull), x = mx * a + mz * b; mz = -mx * b + mz * a; mx = x; }
  const stanceL = Math.cos(P.phase) < 0; // left foot is planted while the right swings
  const bad = stanceL ? l : r, limp = 1 - .32 * bad, max = 6.4 * Math.max(.5, 1 - .34 * l - .34 * r) * (P.aim > .5 ? .74 : 1) * (P.rig ? .42 : 1) * limp;
  if (P.dash > 0) { const k = 17 * (1 - .4 * Math.max(l, r)); P.vx = P.dvx * k; P.vz = P.dvz * k; } else { P.vx = damp(P.vx, mx * max, 8, dt); P.vz = damp(P.vz, mz * max, 8, dt); }
  P.x += P.vx * dt; P.z += P.vz * dt; collide(P, .9); P.y = damp(P.y, Math.max(groundY(P.x, P.z), foundryAt(P.z) > .9 ? .06 : -9), 14, dt); floorNear = P.y; P.speed = Math.hypot(P.vx, P.vz);
  // Aim or stow the rifle
  const firing = input.fire && !P.rig && P.meleeT < .25; if (firing) P.aimHold = 1.6; P.aim = damp(P.aim, P.aimHold > 0 && !P.rig ? 1 : 0, 12, dt); const want = P.aimHold > 0 || firing ? cam.yaw + Math.PI : im > .1 ? Math.atan2(mx, mz) : P.yaw; P.yaw += angDiff(P.yaw, want) * (1 - Math.exp(-(P.aimHold > 0 ? 16 : 8) * dt));
  if (firing && P.fireT <= 0 && P.aim > .7) fire();
  // Gait: a bad leg gets a short stance and a slow, dragging swing
  const fwd = P.vx * Math.sin(P.yaw) + P.vz * Math.cos(P.yaw) < -.5 ? -1 : 1, before = Math.sin(P.phase), sw = Math.cos(P.phase) > 0 ? l : r, st = Math.cos(P.phase) > 0 ? r : l; P.phase += fwd * dt * P.speed * 1.42 * (1 + .7 * st) * (1 - .42 * sw); const after = Math.sin(P.phase), c0 = Math.cos(P.phase);
  if (P.speed > .8 && P.lastC !== undefined && Math.sign(P.lastC) !== Math.sign(c0)) { const left = c0 < 0; audio.step(left, left ? l : r); dust(P.x + Math.cos(P.yaw) * (left ? .3 : -.3), P.y, P.z - Math.sin(P.yaw) * (left ? .3 : -.3), 1, .35, .5); cam.shake = Math.max(cam.shake, .07 + .1 * (left ? l : r)); } P.lastC = c0;
  animateGolem(dt, before, after, c0, l, r);
  if (P.rig) { P.rig.t += dt; if (P.rig.tick < P.rig.t) { P.rig.tick += .42; audio.tape(); } if (P.rig.t >= P.rig.dur) { const { id, amt, item } = P.rig; P.rig = null; P.bag[item]--; G.patches++; if (item === 'coil') P.core = coreMax(); subs.patch(id, amt); audio.fixed(); say(SYS[id].name + ' TAPED', 'It will hold for about 45 seconds.', 2, 'var(--bone)'); } }
}
function animateGolem(dt, _, sn, cs, l, r) {
  const B = golem.B, w = clamp(P.speed / 4.5), A = .62 * w, t = G.t, a = P.aim, br = Math.sin(t * 1.7) * .012; golem.root.position.set(P.x, P.y, P.z); golem.root.rotation.y = P.yaw;
  const goneL = subs.eff('leg_l') <= 0 ? 1 : 0, goneR = subs.eff('leg_r') <= 0 ? 1 : 0;
  B.th_l.rotation.x = -sn * A * (1 - .55 * l) + .22 * l * w + .05; B.sn_l.rotation.x = Math.max(0, cs) * 1.05 * w * (1 - .8 * l) + .06 + .12 * l; B.ft_l.rotation.x = -.1 + .3 * l * w; B.th_l.rotation.z = .05 + .1 * l;
  B.th_r.rotation.x = sn * A * (1 - .55 * r) + .22 * r * w + .05; B.sn_r.rotation.x = Math.max(0, -cs) * 1.05 * w * (1 - .8 * r) + .06 + .12 * r; B.ft_r.rotation.x = -.1 + .3 * r * w; B.th_r.rotation.z = -.05 - .1 * r;
  const lean = Math.max(0, -cs) * l - Math.max(0, cs) * r; // dip onto the failing leg
  B.hips.position.y = 1.52 - .05 * w * Math.abs(sn) - .13 * Math.abs(lean) * w - .1 * Math.max(l, r) - .12 * Math.max(goneL, goneR) + br; B.hips.rotation.z = -lean * .2 * w - (l - r) * .07; B.hips.rotation.y = -sn * .12 * w * (1 - a);
  B.torso.rotation.set(.13 - .05 * a + .08 * w * (1 - a) + .16 * Math.max(l, r) * (1 - a) + (P.dash > 0 ? .4 : 0), sn * .16 * w * (1 - a) - a * .12, lean * .1 + (l - r) * .03); B.head.rotation.set(-.12 - .08 * w * (1 - a) + a * cam.pitch * .5 + br, a * .12 + subs.sev('optic') * .1 * Math.sin(t * 3.1), (subs.sev('ear_l') - subs.sev('ear_r')) * .22);
  const al = subs.sev('arm_l'), ar = subs.sev('arm_r'), sw = Math.sin(clamp(P.swing) * Math.PI), rg = P.rig ? 1 : 0;
  const sx = P.sway.x * 2, sy = P.sway.y; // right arm raises the rifle; elbow keeps the barrel on the aim line
  B.sh_r.rotation.set(lerp(-sn * .5 * w * (1 - .7 * ar) - .02, -.38, a) - rg * .9 - sy, lerp(0, 0, a), lerp(-.2 + .08 * ar, -.2, a)); B.fa_r.rotation.set(lerp(-.32 - .15 * w, -(X90 - .3) + cam.pitch - P.kick * .1 - (.1 * w * (1 - a) + 0), a) - rg * .9, a * sx, a * .2);
  B.sh_l.rotation.set(lerp(sn * .5 * w * (1 - .7 * al) - .02, -.62 + cam.pitch * .5, a) - rg * .8, a * -.45, lerp(.2 - .08 * al, -.1, a)); B.fa_l.rotation.set(lerp(-.32 - .15 * w, -.95, a) - rg * 1.1 + (rg ? Math.sin(t * 16) * .16 : 0), 0, lerp(0, -.62, a) - rg * .5);
  if (sw > 0) { B.sh_l.rotation.x = lerp(B.sh_l.rotation.x, -2.5 + (1 - P.swing) * 2.6, sw); B.sh_l.rotation.z = lerp(B.sh_l.rotation.z, -.35, sw); B.fa_l.rotation.x = lerp(B.fa_l.rotation.x, -.2, sw); B.torso.rotation.y -= sw * .5; }
  golem.gun.visible = a > .35; golem.sling.visible = !golem.gun.visible;
  for (const id of IDS) golem.mats[id].emissiveIntensity = Math.max(0, subs.sev(id) - .15) * (2 + .9 * Math.sin(t * 5 + id.length * 2)) * 1.5; golem.mats.core.emissiveIntensity = Math.max(0, .55 - subs.integrity() / 100) * 4;
  const os = subs.sev('optic'), blink = os > .3 && Math.sin(t * 23) * Math.sin(t * 7.3) > 1 - os ? .15 : 1; golem.eyes.optic.material.color.setRGB(5, 2.1, .4).multiplyScalar((1 - .8 * os) * blink); for (const e of ['ear_l', 'ear_r']) { const q = subs.eff(e) / 100; golem.eyes[e].material.color.setRGB(.5 + 2 * (1 - q), 1.7 * q + .1, 2 * q).multiplyScalar(q < .05 ? .1 : 1); }
  golem.eyes.mem.material.color.setRGB(3, 1, .2).multiplyScalar(.25 + subs.sev('memory') * (.6 + .6 * Math.sin(t * 13) * Math.sin(t * 5)));
  // Dragging leg: sparks, furrow, scrape. Left drags continuously; right scrapes only on its swing.
  golem.root.updateMatrixWorld(true); P.drag = 0;
  for (const [k, sev, on] of [['l', l, true], ['r', r, cs < 0]]) { if (sev < .3 || !on || P.speed < .7) { if (k === 'l' && P.dragging) { trail.add(P.lx, P.ly, P.lz, true); P.dragging = false; } continue; } (subs.eff('leg_' + k) <= 0 ? B['sn_' + k] : B['ft_' + k]).localToWorld(tmp.set(0, subs.eff('leg_' + k) <= 0 ? -.6 : -.16, -.1)); const y = P.y + .08; P.drag = Math.max(P.drag, sev); const n = dt * (30 + 170 * sev) * clamp(P.speed / 3); for (let i = 0; i < n || Math.random() < n - i; i++) { if (i > 12) break; const q = mr(.7, 1.7); sparks.spawn(tmp.x, y, tmp.z, -P.vx * mr(.2, .7) + mr(-1.6, 1.6), mr(.5, 3.6), -P.vz * mr(.2, .7) + mr(-1.6, 1.6), 5.4 * q, 1.9 * q, .34 * q, .06, mr(.006, .014), mr(.3, .95), 0, 11); } if (Math.random() < dt * 9) dust(tmp.x, y, tmp.z, 1, .3, .4); if (k === 'l') { if (!P.dragging) trail.add(tmp.x, y - .04, tmp.z, true); trail.add(tmp.x, y - .04, tmp.z); P.dragging = true; P.lx = tmp.x; P.ly = y; P.lz = tmp.z; } }
  // Smoke and arcing at broken joints
  for (const [id, b, y] of [['arm_l', 'sh_l', .1], ['arm_r', 'sh_r', .1], ['memory', 'torso', 1], ['optic', 'head', .4]]) { const v = subs.sev(id); if (v > .3 && Math.random() < dt * 9 * v) { B[b].localToWorld(tmp.set(0, y, id === 'memory' ? -.4 : 0)); puff(tmp.x, tmp.y, tmp.z, .035); } if (v > .5 && Math.random() < dt * 1.7 * v) { B[b].localToWorld(tmp.set(0, y, 0)); spark(tmp.x, tmp.y, tmp.z, 12, 2, 3); } }
}
const flash = new THREE.PointLight(0xffb060, 0, 14, 1.8); scene.add(flash);
let camDist = 6.4;
function updateCamera(dt, rdt) {
  const p = cam.pitch, fx = -Math.sin(cam.yaw), fz = -Math.cos(cam.yaw), rx = Math.cos(cam.yaw), rz = -Math.sin(cam.yaw), off = 1.75, ox = P.x + rx * off, oz = P.z + rz * off, oy = P.y + 2.85; let d = lerp(7.3, 5.7, P.aim);
  for (const k of colliders) { if (!k.tall) continue; const dx = k.x - ox, dz = k.z - oz, b = -(dx * fx + dz * fz); if (b < 0 || b > d + k.r) continue; const m = dx * dx + dz * dz - b * b, R2 = (k.r + .3) ** 2; if (m < R2) d = Math.max(1.8, Math.min(d, b - Math.sqrt(R2 - m))); }
  camDist = d < camDist ? damp(camDist, d, 18, rdt) : damp(camDist, d, 4, rdt); const h = Math.cos(p) * camDist; let x = ox - fx * h, z = oz - fz * h; const zc = clamp(z, -284, 12.5), cx = pathX(zc), w = halfW(zc) + .2; x = clamp(x, cx - w, cx + w); z = Math.min(z, 13.5); const y = Math.max(oy + Math.sin(p) * camDist, groundY(x, z) + .7);
  cam.shake = Math.max(0, cam.shake - rdt * 2.4); const k = cam.shake * cam.shake * (settings.calm ? .1 : .32), t = G.t * 40; camera.position.set(x + Math.sin(t * 1.1) * k, y + Math.sin(t * 1.7) * k, z + Math.cos(t * 1.3) * k); camera.rotation.set(-p, cam.yaw, (settings.calm ? 0 : (sL() - sR()) * .012 * Math.sin(P.phase) * clamp(P.speed / 3)), 'YXZ'); cam.x = camera.position.x; cam.z = camera.position.z; camera.updateMatrixWorld();
  sun.target.position.set(P.x + fx * 9, P.y, P.z + fz * 9); { const q = 52 / sun.shadow.mapSize.x * 4; sun.target.position.x = Math.round(sun.target.position.x / q) * q; sun.target.position.z = Math.round(sun.target.position.z / q) * q; } sun.position.copy(sun.target.position).addScaledVector(LIGHT, 60); fill.position.set(P.x - fx * 10 - rx * 5, P.y + 7, P.z - fz * 10 - rz * 5); fill.target.position.set(P.x, P.y, P.z); sky.position.copy(camera.position);
}
