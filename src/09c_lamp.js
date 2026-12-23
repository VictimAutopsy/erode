/* ---------- 9c. His lamp, and what the hour says ----------
   The eye that draws the map can also simply shine. It points where the view looks, as far as his neck turns; it lights everything that has a surface (04d), hangs in the
   dust (08) and in the rain (07d), and what stands in it throws a shadow, except on the lowest setting. It flickers when the eye is hurt, and machines see it from far off. ---------- */
const LAMP = { on: false, k: 0, look: 0, wait: 0, n: 0, cam: new THREE.PerspectiveCamera(86, 1, .3, 58), at: new V3(), dir: new V3(0, 0, 1) }, _l1 = new V3(), _l2 = new V3(); LAMP.cam.layers.set(5);
function lampSwitch(on = !LAMP.on) { if (G.place !== 'world' || P.held) return; LAMP.on = on; S.lamp = 1; audio.play('lens', { gain: .3, rate: on ? 1.7 : 1.25 }); if (on && !S.sawLamp && !story.length && G.fight < .2) { S.sawLamp = 1; save(); tell(['The eye was made to draw plans. With nothing to draw, it only shines.', 'Someone used to read by it, on the long nights. You remember the page better than the face.']); } }
function stepLamp(dt) {
  const L = LAMP; if (RIDE.on) return; /* the big lamp on the cart is the same light: 11cd */ if (G.place !== 'world') { L.k = AIR.lp.w = AIR.ld.w = 0; return; } if (!LIVE.includes(G.mode)) return; // it stays as it was behind the pause screen
  const want = L.on && G.mode !== 'atlas' && !P.held ? 1 : 0; L.k = damp(L.k, want, want ? 10 : 18, dt); if (L.k < .004) { L.k = AIR.lp.w = AIR.ld.w = 0; return; }
  golem.eyes.optic.getWorldPosition(L.at); camera.getWorldDirection(_l1); _l2.copy(camera.position).addScaledVector(_l1, 26).sub(L.at).normalize(); L.look = clamp(angDiff(P.yaw, Math.atan2(_l2.x, _l2.z)), -1.3, 1.3); const a = P.yaw + L.look, h = Math.hypot(_l2.x, _l2.z); _l1.set(Math.sin(a) * h, _l2.y - .07, Math.cos(a) * h); L.dir.lerp(_l1, L.k < .1 ? 1 : 1 - Math.exp(-13 * dt)).normalize();
  const os = subs.sev('optic'), t = G.t, blink = os > .3 && !settings.calm && Math.sin(t * 23) * Math.sin(t * 7.3) > 1 - os ? .15 : 1, b = L.k * (1 - .68 * os) * blink; L.at.addScaledVector(L.dir, .14); AIR.lp.set(L.at.x, L.at.y, L.at.z, 9 * b); AIR.ld.set(L.dir.x, L.dir.y, L.dir.z, AIR.ld.w); golem.eyes.optic.material.color.multiplyScalar(1 + 1.6 * b);
}
/* What stands in its light, drawn from his eye before every second picture. Leaves are left out: here they would be squares. */
function lampShade() {
  const L = LAMP, n = L.k > .02 && !pace.lean ? gfx().lamp || 0 : 0; if (!n) { AIR.ld.w = 0; L.odd = 0; return; } if (lampRT.width !== n) { lampRT.setSize(n, n); L.odd = 0; } if ((L.odd = (L.odd || 0) ^ 1) === 0) return;
  if (--L.wait < 0 || L.n !== world.children.length + stalkers.length * 1e5) { L.wait = 40; L.n = world.children.length + stalkers.length * 1e5; const mark = o => { if (o.isMesh && o.castShadow && !o.customDepthMaterial) o.layers.enable(5); }; world.traverse(mark); for (const e of stalkers) e.rig && e.rig.root && e.rig.root.traverse(mark); }
  const c = L.cam; c.position.copy(L.at); c.lookAt(_l1.copy(L.at).add(L.dir)); c.updateMatrixWorld(); castMap(c, lampRT, 0, true); AIR.lm.copy(BIASM).multiply(c.projectionMatrix).multiply(c.matrixWorldInverse); AIR.ld.w = 1;
}
/* In the dark they see half as far, and a lamp from twice as far as that again. Sound carries further. */
const seenFar = () => LAMP.k > .3 ? lerp(1, 1.7, CLK.n) : lerp(1, .52, CLK.n), heardFar = () => 1 + .22 * CLK.n;
const lampKey = () => padPrompts() ? (has('thermal') ? 'Hold ' + btn('D-pad up') : btn('D-pad up')) : 'L', hourWords = () => `${isNight(G.t) ? 'Light' : 'Dark'} in ${Math.max(1, Math.round(lightLeft(G.t) / 60))} min`;
const HOUR = { dusk: -1, dark: -1, dawn: -1 }, NUMW = ['', 'a minute', 'two minutes', 'three minutes', 'four minutes', 'five minutes', 'six minutes', 'seven minutes', 'eight minutes', 'nine minutes', 'ten minutes'];
function hoursOff() { HOUR.dusk = HOUR.dark = HOUR.dawn = -1; LAMP.on = false; }
/* Is it dark where he stands? Behind walls all the way round, or under any roof by night. */
function shutIn() { if (G.indoor < .85) return false; if (CLK.n > .6) return true; let n = 0; for (let i = 0; i < 12; i++) { const a = i * TAU / 12; if (castWorld(P.x, P.y + 1.8, P.z, Math.sin(a), .03, Math.cos(a), 24, true) < 23.5) n++; } return n > 11; }
function stepHours(dt) {
  const t = G.t, left = lightLeft(t), night = isNight(t), n = t < DAY.left ? 0 : 1 + Math.floor((t - DAY.left) / (DAY.night + DAY.day)), H = HOUR; if (hud.callT > 0) return; // one thing at a time
  if (!S.lamp) { H.in = G.indoor > .85 && !LAMP.on ? (H.in || 0) + dt : 0; if (H.in > 4) H.in = 3; if (H.in === 3 && !P.held && G.fight < .2 && shutIn()) { S.lamp = 1; save(); return say('DARK IN HERE', `Your eye is a lamp: ${lampKey()}`, 5, '#ffe2a8'); } }
  if (!night && left < 602 && H.dusk !== n) { H.dusk = n; if (left > 50) say('THE SUN IS GOING DOWN', `Dark in ${NUMW[clamp(Math.round(left / 60), 1, 10)]}.`, 3.6, 'var(--amber)'); }
  if (night && CLK.n > .82 && H.dark !== n && (S.sawNight || !story.length)) { H.dark = n; say('NIGHT', 'They see less. They hear more.' + (S.lamp ? '' : ` Your eye is a lamp: ${lampKey()}`), S.lamp ? 3.6 : 5.5, '#bfd4ff'); if (!S.sawNight) { S.sawNight = 1; save(); tell(['The machines were made to work by daylight. At night they stand still more, and listen.', 'Nobody switched the stars back on. They were there the whole time.', 'The moon does not set any more. It has not since the song.']); } }
  if (!night && n && CLK.e > .8 && CLK.u < .5 && H.dawn !== n && (S.sawDawn || !story.length)) { H.dawn = n; say('MORNING', 'They can see you again.', 3.6, 'var(--amber)'); if (!S.sawDawn) { S.sawDawn = 1; save(); const k = S.sleepers; tell([k > 1 ? `${k} people below have not seen one of these in years. You look at it for them.` : 'Someone below has not seen one of these in years. You look at it for them.']); } }
}
