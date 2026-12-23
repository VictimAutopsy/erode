/* ---------- 11o. What the five far upgrades do ---------- */
const silky = () => has('silk') && P.still > .85 && !P.held;
/* Hidden from anything that hunts by sight: standing still in the silk (which also covers the hum of a standing body), or a few steps away inside a squall. Wardens, listeners and the thing in the lake do not use their eyes. */
const veiled = d => silky() && d > 2.2 || SQ.k > .55 && d > 8;
let lostSay = -99; function dropped(e, d, dt) { // a machine already on you loses you when it has not made you out for a moment: true once, with e.sx, e.sz set to somewhere past you
  e.fogT = d > 4 && veiled(d) ? (e.fogT || 0) + dt : 0; if (e.fogT < (silky() ? .3 : .7)) return false; e.fogT = 0; const l = Math.max(d, .1), ux = (P.x - e.x) / l, uz = (P.z - e.z) / l, f = mr(3, 9), s = (Math.random() < .5 ? -1 : 1) * mr(4.5, 9) * (l + f) / l; e.sx = P.x + ux * f - uz * s; e.sz = P.z + uz * f + ux * s;
  if (G.t > lostSay + 8) { lostSay = G.t; say('IT LOST YOU', '', 1.4, 'var(--amber)'); } return true;
}
const dishOn = () => has('dish'), HEARTN = 34;
function stepWorn(dt) {
  const idle = Math.hypot(input.x, input.y) < .12 && P.speed < .9 && !(P.meleeT > 0) && !input.fire && !P.rig && !(P.use > 0) && !P.zip && !P.ride && P.dash <= 0; P.still = idle ? (P.still || 0) + dt : 0;
  for (const t of golem.tools || []) if (t.tick) t.tick(dt); if (G.place !== 'world' || G.mode !== 'play') return;
  if (has('silk') && !S.sawSilk && silky() && stalkers.some(e => !e.dead && Math.hypot(e.x - P.x, e.z - P.z) < 34)) { S.sawSilk = true; say('THEY LOOK STRAIGHT PAST', 'For as long as you do not move.', 3.4, 'var(--bone)'); }
  if (has('heart') && !G.heartUsed && subs.integrity() < 9) {
    G.heartUsed = true; for (const id of IDS) subs.patch(id, Math.max(0, HEARTN - subs.eff(id))); P.inv = Math.max(P.inv, 3); P.core = coreMax(); if (P.held) { const e = P.held.e; P.held = null; anim.stop('held'); e.cd = 9; e.vx = -Math.sin(e.yaw) * 14; e.vz = -Math.cos(e.yaw) * 14; }
    audio.play('heartkick', { gain: 1, wet: .6 }); cam.shake = 1; post.u.flash.value = .8; rumble(1, 1, 600); spark(P.x, P.y + 2, P.z, 60, 7, 6); for (const e of stalkers) { const dx = e.x - P.x, dz = e.z - P.z, d = Math.hypot(dx, dz) || 1; if (!e.dead && d < 9) { e.vx = (e.vx || 0) + dx / d * 12; e.vz = (e.vz || 0) + dz / d * 12; } } say('THE SECOND HEART CATCHES', 'It will not hold for long, and it will not do that twice.', 4, '#ffb08a'); tell(['Up. Up. There.', 'Whoever put that in you had already lost somebody once. You can tell by the welds.']);
  }
}
