/* ---------- 9b. Taking aim. ----------
   Hold to look down the gun. The aim settles while you hold it, and a settled shot into something soft hits hardest.
   Bracing locks the joints: no sway, faster settling, but it drinks the core. Damaged arms settle slowly, and a
   damaged optic cannot reach as far or pick out weak spots. */
const SIGHT = { // fov and distance while aiming; hip and aimed error in radians; growth per shot; climb per shot
  rifle: { fov: 40, d: 3.5, hip: .016, aim: .0016, grow: .0055, climb: .0042, keep: .55 },
  riveter: { fov: 47, d: 3.8, hip: .012, aim: .003, grow: .012, climb: .02, keep: 0 },
  arc: { fov: 42, d: 3.6, hip: .02, aim: .002, grow: .014, climb: .008, keep: 0 },
  longbolt: { fov: 25, d: 3.1, hip: .045, aim: 0, grow: .03, climb: .03, keep: 0 }
};
settings.aimSens ??= .8; settings.aimToggle ??= false; settings.aimHelp ??= true;
Object.assign(P, { ads: 0, steady: 0, bloom: 0, side: 1, sideK: 1, brace: false, braceT: false, climb: 0, snap: 0 }); input.aim = false;
const sightOf = () => SIGHT[anim.gun && anim.gun.gid] || SIGHT.rifle, canAim = () => G.place === 'world' && G.mode === 'play' && !P.rig && !P.held && !P.zip && !P.tear && P.meleeT < .15 && anim.crawl < .4;
cam.fov = 62; // the look speed reads it before the camera first moves
const lookK = () => lerp(1, settings.aimSens * Math.tan(cam.fov * Math.PI / 360) / Math.tan(31 * Math.PI / 180), P.ads);
const aimErr = () => { const g = sightOf(); return lerp(g.hip * (1 + .9 * clamp(P.speed / 6)), g.aim, P.ads * P.steady) + P.bloom; };
function aimDown(on) { // the aim button, for a mouse or a trigger
  if (!settings.aimToggle) { if (on && !input.aim) aimStart(); input.aim = on; return; }
  if (on) { input.aim = !input.aim; if (input.aim) aimStart(); }
}
function aimStart() {
  if (!canAim()) return; P.snap = .24; P.steady = 0; audio.play('servo', { gain: .16, rate: 1.35, pan: .1 }); audio.play('latch', { gain: .07, rate: 1.7, pan: .1 });
  if (!S.sawAim && !story.length) { S.sawAim = true; tell(['They built these arms to hold a wall still while people decided which way it should fall.', 'Holding still is the one thing I was always good at.']); say('LET IT SETTLE', padPrompts() ? 'A settled shot into a weak spot hits hardest. Click the left stick to lock your joints.' : 'A settled shot into a weak spot hits hardest. Shift locks your joints.', 5, 'var(--amber)'); }
}
function swapSide() { P.side = -P.side; audio.play('servo', { gain: .08, rate: 1.6 }); }
function stepAim(dt) {
  const on = input.aim && canAim(), arm = subs.sev('arm_r') * .75 + subs.sev('arm_l') * .25; if (on) P.aimHold = Math.max(P.aimHold, .3); P.ads = damp(P.ads, on ? 1 : 0, on ? 13 : 10, dt); if (P.ads < .002) P.ads = 0; P.sideK = damp(P.sideK, P.side, 9, dt); P.snap = Math.max(0, P.snap - dt);
  const want = on && P.ads > .5 && P.core > (P.brace ? 1 : 8) && (P.braceT || input.run && device !== 'pad'); if (want !== P.brace) { P.brace = want; audio.play('latch', { gain: want ? .22 : .1, rate: want ? .8 : 1.3 }); if (want) { rumble(.25, 0, 60); dust(P.x, P.y, P.z, 2, .4, .6); } } if (P.brace) P.core = Math.max(0, P.core - dt * (12 + (P.fireT > 0 && !P.dry ? 3 : 19))); if (!on || P.core < 1) P.braceT = false;
  const was = P.steady, rate = on && P.ads > .6 ? (P.brace ? 3.6 : 1.7) * (1 - .6 * arm) : -5, goal = on ? 1 - .7 * clamp(P.speed / 2) : 0; P.steady = P.steady > goal ? Math.max(goal, P.steady - 5 * dt) : Math.min(goal, P.steady + Math.max(0, rate) * dt); if (P.steady === 1 && was < 1) { audio.play('ping', { gain: .05, rate: 2.2, wet: .1 }); rumble(0, .25, 25); }
  P.bloom = damp(P.bloom, 0, P.fireT > 0 ? 1.6 : 7, dt); if (P.climb > 0 && P.fireT <= 0) { const k = P.climb * (1 - Math.exp(-7 * dt)); P.climb -= k; cam.pitch = Math.min(.75, cam.pitch + k); }
}
/* What a shot does to the aim. Returns whether it was a settled one. */
function aimShot(id) { const g = SIGHT[id], calm = P.brace ? .35 : 1, k = g.climb * calm * lerp(.6, 1, P.ads) * (1 + subs.sev('arm_r')), true1 = P.ads > .7 && P.steady >= .98; cam.pitch = Math.max(-.5, cam.pitch - k); cam.yaw += mr(-.35, .35) * k; P.climb = Math.min(.12, P.climb + k * .8); P.bloom = Math.min(.05, P.bloom + g.grow * calm * lerp(1, .5, P.ads)); if (true1) P.steady = g.keep; else P.steady = Math.min(P.steady, Math.max(P.steady - .12, 0)); return true1; }

/* What the sight is resting on, and the weak spots of whatever is nearest to it. */
const sight = { t: 0, e: null, head: false, dist: 0, block: null, mark: null, spots: [] }, _gv = new V3(), _gd = new V3();
function stepSight(dt) {
  const on = G.place === 'world' && G.mode === 'play'; if (!on || P.aim < .3) { sight.e = sight.mark = sight.block = null; sight.dist = 0; return; } if ((sight.t -= dt) > 0) return; sight.t = .05;
  const o = camera.position, d = aimRay().clone(), h = rayHit(o, d, 120); sight.e = h.e || (h.node ? h.node : null); sight.head = h.head || !!h.node; sight.dist = Math.hypot(o.x + d.x * h.t - P.x, o.z + d.z * h.t - P.z);
  sight.block = null; if (P.aim > .8 && !h.e) { anim.gun.muzzle.getWorldPosition(_gv); _gd.copy(o).addScaledVector(d, Math.max(4, h.t)).sub(_gv); const L = _gd.length(); _gd.divideScalar(L); const w = castWorld(_gv.x, _gv.y, _gv.z, _gd.x, _gd.y, _gd.z, L, true); if (w < L - 1.6 && w < 14) sight.block = [_gv.x + _gd.x * w, _gv.y + _gd.y * w, _gv.z + _gd.z * w]; }
  let best = null, bs = .2; if (P.ads > .7 && subs.sev('optic') < .6) for (const e of stalkers) { if (e.dead || !e.hits) continue; const c = e.center(0), x = c.x - o.x, y = c.y - o.y, z = c.z - o.z, l = Math.hypot(x, y, z); if (l > 85) continue; const a = Math.acos(clamp((x * d.x + y * d.y + z * d.z) / l, -1, 1)) - 1.6 / l; if (a < bs) { bs = a; best = e; } } sight.mark = best;
}
const weakOf = e => e && !e.dead && e.hits ? e.hits().filter(h => h[4]) : [];
const spotEls = Array.from({ length: 4 }, () => { const e = document.createElement('div'); e.className = 'spot'; $('threats').append(e); return e; });
function drawSight() {
  const c = $('cross'), g = anim.gun ? anim.gun.gid : 'rifle', H = innerHeight / 2, px = a => Math.tan(a) / Math.tan(camera.fov * Math.PI / 360) * H, gun = GUN[g], cone = gun && gun.spread ? gun.spread * lerp(1, .62, P.ads * P.steady) * 1.15 : 0, gap = clamp(px(aimErr() + cone) / uiY, 3, 170);
  c.setAttribute('class', (hud.hit > 0 ? hud.true > 0 ? 'hit true ' : 'hit ' : '') + (sight.e ? sight.head ? 'soft ' : 'on ' : '') + (P.steady >= .98 ? 'set' : '')); const t = $('cTicks').children; [[0, -1], [0, 1], [-1, 0], [1, 0]].forEach(([x, y], i) => t[i].setAttribute('transform', `translate(${x * gap},${y * gap})`)); const r = $('cRing'), show = P.ads > .05; r.style.opacity = show ? .9 * P.ads : cone ? .4 : 0; r.setAttribute('r', gap + 5); const L = TAU * (gap + 5); r.style.strokeDasharray = show ? `${L * P.steady} ${L}` : 'none'; hud.true = Math.max(0, (hud.true || 0) - .016);
  $('cDist').setAttribute('y', gap + 34); $('cDist').textContent = P.ads > .6 && sight.dist > 3 && sight.dist < 118 ? scr(Math.round(sight.dist) + ' m') : ''; $('sight').style.opacity = P.ads * (g === 'longbolt' ? .95 : .55);
  const put2 = (e, x, y, z, s, cls) => { _gv.set(x, y, z).project(camera); if (_gv.z > 1 || Math.abs(_gv.x) > 1 || Math.abs(_gv.y) > 1) { e.style.opacity = 0; return; } e.className = cls; e.style.opacity = 1; e.style.width = e.style.height = s + 'px'; e.style.transform = `translate(${_gv.x * innerWidth / 2 - s / 2}px,${-_gv.y * H - s / 2}px)`; };
  const w = P.ads > .6 ? weakOf(sight.mark) : []; for (let i = 0; i < 3; i++) { const h = w[i], e = spotEls[i]; if (!h) { e.style.opacity = 0; continue; } const d = Math.hypot(h[0] - camera.position.x, h[1] - camera.position.y, h[2] - camera.position.z); put2(e, h[0], h[1], h[2], clamp(2 * px(h[3] / d), 18 * uiY, 120 * uiY), 'spot'); }
  if (sight.block) put2(spotEls[3], ...sight.block, 20 * uiY, 'spot no'); else spotEls[3].style.opacity = 0;
}
