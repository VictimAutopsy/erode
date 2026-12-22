/* ---------- 12. Input, run flow, main loop ---------- */
const keys = {}, el = canvas; let locked = false, lockTried = 0;
function poll() { setDevice('keys'); input.x = (keys.KeyD || keys.ArrowRight ? 1 : 0) - (keys.KeyA || keys.ArrowLeft ? 1 : 0); input.y = (keys.KeyW || keys.ArrowUp ? 1 : 0) - (keys.KeyS || keys.ArrowDown ? 1 : 0); const l = Math.hypot(input.x, input.y); if (l > 1) { input.x /= l; input.y /= l; } }
function gesture() { // browsers only allow sound after a click or key, not a controller button
  audio.start(); if (!G.started) { G.started = true; G.hintT = 9; } if (device === 'pad' && !gesture.told) { gesture.told = true; setTimeout(() => { if (audio.ctx && audio.ctx.state !== 'running') say('SOUND IS WAITING', 'Click the page or press any key once.', 4, 'var(--amber)'); }, 5200); }
}
addEventListener('keydown', e => {
  if (e.target.tagName === 'INPUT') return; gesture(); if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) { if (G.mode === 'play') e.preventDefault(); } if (e.repeat) return; keys[e.code] = true; poll();
  if (G.mode === 'rig') { const n = +e.key; if (n >= 1 && n <= 8) chooseRig(IDS[n - 1]); if (e.code === 'KeyR' || e.code === 'Escape') { closeRig(); lock(); } return; }
  if (e.code === 'KeyP' || e.code === 'Escape') return G.mode === 'pause' ? resume() : pause(); if (G.mode !== 'play') return; if (e.code === 'Space' || e.code === 'ShiftLeft') dash(); if (e.code === 'KeyF') melee(); if (e.code === 'KeyR' || e.code === 'KeyE') openRig();
});
addEventListener('keyup', e => { keys[e.code] = false; poll(); });
function lock() { if (device === 'pad' || !el.requestPointerLock) return; try { const p = el.requestPointerLock(); if (p && p.catch) p.catch(() => {}); } catch (e) { /* sandboxed: free mouse look still works */ } }
document.addEventListener('pointerlockchange', () => { const was = locked; locked = document.pointerLockElement === el; if (was && !locked && G.mode === 'play' && !padUnlock) pause(); padUnlock = false; });
el.addEventListener('contextmenu', e => e.preventDefault());
el.addEventListener('pointerdown', e => { gesture(); setDevice('keys'); if (G.mode !== 'play') return; if (!locked) lock(); if (e.button === 0) input.fire = true; if (e.button === 2) melee(); });
function turn(dx, dy, k) { if (G.mode !== 'play') return; cam.yaw -= dx * k * settings.sens; cam.pitch = clamp(cam.pitch + dy * k * settings.sens, -.5, .75); }
addEventListener('pointermove', e => { if (device === 'pad') { if (Math.hypot(e.movementX, e.movementY) < 4) return; setDevice('keys'); } hud.mx = e.clientX / innerWidth; if (G.started) turn(clamp(e.movementX, -160, 160), clamp(e.movementY, -160, 160), .0024); });
addEventListener('pointerup', e => { if (e.button === 0) input.fire = false; });
/* Controller (standard mapping): sticks walk and look, RT fires, RB/X strike, A/LB lurch, Y rigs, Start pauses. */
let device = 'keys'; const pad = { prev: [], x: 0, y: 0, lx: 0, ly: 0, rep: 0, seen: false, gp: null };
const HINT = { keys: '<b>WASD</b> walk, <b>mouse</b> aim, <b>left click</b> fire, <b>F</b> strike, <b>Space</b> lurch, <b>R</b> repair, <b>P</b> pause', pad: '<b>Left stick</b> walk, <b>right stick</b> aim, <b>RT</b> fire, <b>RB</b> strike, <b>A</b> lurch, <b>Y</b> repair, <b>Start</b> pause' };
function setDevice(d) { if (device === d) return; device = d; $('hint').innerHTML = HINT[d]; document.body.classList.toggle('pad', d === 'pad'); if (d === 'pad') { hud.mx = undefined; if (document.pointerLockElement) { padUnlock = true; document.exitPointerLock(); } } }
let padUnlock = false;
const zone = (x, y, d = .16) => { const l = Math.hypot(x, y); if (l < d) return [0, 0]; const k = Math.min(1, (l - d) / (.95 - d)) / l; return [x * k, y * k]; };
function rumble(strong, weak, ms) { if (device !== 'pad' || !pad.gp || settings.calm) return; const v = pad.gp.vibrationActuator; if (v && v.playEffect) v.playEffect('dual-rumble', { duration: ms, strongMagnitude: strong, weakMagnitude: weak }).catch(() => {}); }
function readPad(dt) {
  let list = []; try { list = navigator.getGamepads ? [...navigator.getGamepads()] : []; } catch (e) { return; } const g = list.find(p => p && p.connected && p.mapping === 'standard') || list.find(p => p && p.connected);
  if (!g) { if (pad.seen) { pad.seen = false; pad.gp = null; pad.x = pad.y = 0; if (device === 'pad') { input.fire = false; input.x = input.y = 0; pause(); } } return; } pad.gp = g; pad.seen = true;
  const down = i => !!g.buttons[i] && (g.buttons[i].pressed || g.buttons[i].value > .4), hit = i => down(i) && !pad.prev[i], [mx, my] = zone(g.axes[0] || 0, g.axes[1] || 0), [rx, ry] = zone(g.axes[2] || 0, g.axes[3] || 0);
  if (g.buttons.some((b, i) => down(i)) || mx || my || rx || ry) { setDevice('pad'); if (!G.started) gesture(); }
  if (device === 'pad') {
    if (g.buttons.some((b, i) => hit(i))) gesture();
    if (G.mode === 'play') {
      input.x = mx; input.y = -my; const c = v => v * Math.abs(v) ** .7, near = padFocus(); cam.yaw -= c(rx) * dt * 3.3 * settings.sens * near; cam.pitch = clamp(cam.pitch + c(ry) * dt * 2.1 * settings.sens * near, -.5, .75); input.fire = down(7);
      if (hit(5) || hit(2)) melee(); if (hit(0) || hit(4)) dash(); if (hit(3)) openRig(); else if (hit(9)) pause();
    } else padMenu(dt, hit, down, mx, my);
  } pad.prev = g.buttons.map((b, i) => down(i));
}
/* Sticks are coarser than a mouse: slow the view over a target and ease onto it while firing. */
function padTarget() { let best = null, s = .3; for (const e of stalkers) { if (e.dead) continue; const c = e.center(0), dx = c.x - camera.position.x, dz = c.z - camera.position.z, d = Math.hypot(dx, dz); if (d > 34) continue; const y = angDiff(cam.yaw, Math.atan2(-dx, -dz)); if (Math.abs(y) + d * .003 < s) { s = Math.abs(y) + d * .003; best = { y, p: Math.atan2(camera.position.y - c.y, d) - cam.pitch }; } } return best; }
const padFocus = () => { const t = padTarget(); return t && Math.hypot(t.y, t.p) < .13 ? .55 : 1; };
function assist(dt) { if (device !== 'pad' || !input.fire) return; const t = padTarget(); if (t) { cam.yaw += t.y * Math.min(1, dt * 3.2); cam.pitch += t.p * Math.min(1, dt * 3.2); } }
function padMenu(dt, hit, down, mx, my) { // D-pad or stick moves focus, A chooses, B backs out
  const panel = document.querySelector('.panel.on'); if (!panel) return; const items = [...panel.querySelectorAll('button:not(:disabled),input')]; if (!items.length) return; let cur = document.activeElement; if (!items.includes(cur)) { cur = items.find(e => e.classList.contains('go')) || items[0]; cur.focus(); }
  const dx = (down(15) || mx > .6 ? 1 : 0) - (down(14) || mx < -.6 ? 1 : 0), dy = (down(13) || my > .6 ? 1 : 0) - (down(12) || my < -.6 ? 1 : 0); pad.rep -= dt; if (!dx && !dy) pad.rep = 0;
  if ((dx || dy) && pad.rep <= 0) { pad.rep = .2; if (dx && cur.type === 'range') { cur.value = +cur.value + dx * (+cur.step || .1); cur.dispatchEvent(new Event('input')); } else { const a = cur.getBoundingClientRect(), ax = a.left + a.width / 2, ay = a.top + a.height / 2; let best = null, bs = 1e9; for (const e of items) { if (e === cur) continue; const b = e.getBoundingClientRect(), x = b.left + b.width / 2 - ax, y = b.top + b.height / 2 - ay, f = x * dx + y * dy, o = Math.abs(x * dy) + Math.abs(y * dx); if (f < 6 || (dx && o > 20)) continue; if (f + o * .6 < bs) { bs = f + o * .6; best = e; } } if (best) { best.focus(); best.scrollIntoView({ block: 'nearest' }); } } }
  if (hit(0)) cur.click(); else if (hit(1) || (hit(3) && G.mode === 'rig') || (hit(9) && G.mode === 'pause')) { if (G.mode === 'rig') closeRig(); else if (G.mode === 'pause') resume(); }
}
/* Without pointer lock, the mouse stops at the window edge, so the edge keeps turning. */
function edgeTurn(dt) { if (device === 'pad' || locked || !G.started || hud.mx === undefined) return; if (hud.mx > .94) cam.yaw -= dt * 1.7; else if (hud.mx < .06) cam.yaw += dt * 1.7; }

const show = (id, on) => $(id).classList.toggle('on', on);
const freeMouse = () => { if (document.pointerLockElement) document.exitPointerLock(); input.fire = false; };
function pause() { if (G.mode !== 'play') return; G.mode = 'pause'; show('pause', true); $('resume').focus(); freeMouse(); audio.mute(true); }
function resume() { if (G.mode !== 'pause') return; G.mode = 'play'; show('pause', false); audio.start(); audio.mute(false); lock(); last = performance.now(); }
const bestItem = id => P.bag[SYS[id].want] ? SYS[id].want : Object.keys(P.bag).find(k => P.bag[k] > 0), rigTime = () => 1.5 + 2.1 * subs.sev('arm_l') + 1.3 * subs.sev('arm_r');
function openRig() {
  if (P.rig || G.mode !== 'play') return; if (!bagN()) return say('NO SALVAGE', 'Break a stalker for parts.', 1.4, 'var(--bone)'); G.mode = 'rig'; freeMouse(); $('rigsub').textContent = `Choose one part. Taping takes ${rigTime().toFixed(1)} s, and a hit interrupts it. Matching salvage holds better.`; $('slots').textContent = '';
  IDS.forEach((id, i) => { const b = document.createElement('button'), e = subs.eff(id), it = bestItem(id), match = it === SYS[id].want; b.disabled = e >= 97; b.innerHTML = `<span class="n">${i + 1}</span><span></span><span>${ICON[it]}</span><small></small><span class="meter"><i style="width:${e}%;background:${{ ok: 'var(--holo)', worn: 'var(--amber)', crit: 'var(--crit)', dead: 'var(--crit)' }[subs.state(id)]}"></i></span>`; b.querySelector('svg').style.cssText = 'width:18px;height:18px;display:block'; b.children[1].textContent = scr(SYS[id].name, .45); b.children[3].textContent = scr(`${SYS[id].fx}. ${Math.round(e)}%, tape adds ${match ? 55 : 35}`, .45); b.onclick = () => chooseRig(id); $('slots').append(b); }); show('rig', true); if (device === 'pad') { const w = [...$('slots').children].filter(b => !b.disabled); if (w[0]) w[0].focus(); }
}
function closeRig() { show('rig', false); if (G.mode === 'rig') { G.mode = 'play'; last = performance.now(); } }
function chooseRig(id) { if (G.mode !== 'rig' || subs.eff(id) >= 97) return; const item = bestItem(id); if (!item) return; P.rig = { id, item, amt: item === SYS[id].want ? 55 : 35, t: 0, tick: 0, dur: rigTime() }; closeRig(); lock(); }
$('rigx').onclick = () => { closeRig(); lock(); }; $('resume').onclick = resume; $('restart').onclick = () => { show('pause', false); audio.mute(false); newRun(); lock(); }; $('again').onclick = () => { show('report', false); audio.start(); newRun(); lock(); };
for (const [id, k] of [['sSens', 'sens'], ['sVol', 'vol']]) { $(id).value = settings[k]; $(id).oninput = e => { settings[k] = +e.target.value; store.set('settings', settings); }; } $('sCalm').checked = settings.calm; $('sCalm').onchange = e => { settings.calm = e.target.checked; store.set('settings', settings); };
document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); }); addEventListener('blur', () => { for (const k in keys) keys[k] = false; poll(); input.fire = false; });
addEventListener('resize', () => { resize(); buildCracks(); });

const mmss = s => Math.floor(s / 60) + ':' + String(Math.floor(s % 60)).padStart(2, '0');
function extract() {
  G.mode = 'report'; freeMouse(); const base = IDS.map(id => subs.s[id].base), it = Math.round(base.reduce((a, b) => a + b) / 8), lost = IDS.filter(id => subs.s[id].base <= 0).length;
  const title = it > 88 ? 'Barely scuffed' : it > 68 ? 'Weathered' : it > 45 ? 'Held together by tape' : it > 22 ? 'A battered shell' : 'Mostly rubble, still walking', hist = store.get('runs', []); const bestBefore = hist.reduce((a, r) => Math.max(a, r.it), -1); $('rtitle').textContent = title;
  $('rsub').textContent = `Chassis Integrity Report: ${it}% of the original machine reached the spire${lost ? `, without ${lost} of its 8 systems` : ''}.${bestBefore >= 0 && it > bestBefore ? ' Your most complete shell yet.' : ''}`;
  $('rgrid').innerHTML = IDS.map((id, i) => { const b = Math.round(base[i]), s = b <= 0 ? 'Lost' : b + '%'; return `<span>${SYS[id].name}</span><span class="m"><i style="width:${b}%;background:${b < 36 ? 'var(--crit)' : b < 80 ? 'var(--amber)' : 'var(--holo)'}"></i></span><span>${s}</span>`; }).join('');
  $('rstats').innerHTML = [[mmss(G.t), 'time'], [G.kills, 'stalkers broken'], [G.hits, 'hits taken'], [G.patches, 'tape jobs']].map(([a, b]) => `<div><b>${a}</b>${b}</div>`).join(''); $('rhist').innerHTML = hist.length ? hist.slice(0, 5).map(r => `<li><span>${+r.it}% intact</span><span>${mmss(+r.t)}, ${+r.k} broken</span></li>`).join('') : '<li>None yet. This is the first.</li>';
  store.set('runs', [{ it, t: Math.round(G.t), k: G.kills, h: G.hits, sys: Object.fromEntries(IDS.map((id, i) => [id, Math.round(base[i])])), at: Date.now() }, ...hist].slice(0, 20)); show('report', true); $('again').focus(); audio.fixed();
}
function newRun() {
  G.seed = Math.random() * 1e9 | 0; rnd = mulberry(G.seed); for (const e of stalkers) { e.rig.root.visible = false; if (!e.dead) freeRigs.push(e.rig); } stalkers.length = 0; for (const d of drops) scene.remove(d.g); drops.length = 0; hud.seen = []; hud.key.clear(); trail.pts.length = 0; debris.l.forEach(d => d.s = 0);
  Object.assign(P, { x: pathX(0), z: 0, vx: 0, vz: 0, yaw: Math.PI, phase: 0, aim: 0, aimHold: 0, inv: 1, core: 100, rig: null, ext: 0, dash: 0, dragging: false, bag: { tape: 0, coil: 0, sensor: 0 } }); P.y = groundY(P.x, 0); const look = pathX(-26) - P.x; cam.yaw = Math.atan2(-look, 26); P.yaw = cam.yaw + Math.PI; cam.pitch = .13; camDist = 7; Object.assign(G, { t: 0, mode: 'play', kills: 0, hits: 0, shots: 0, patches: 0, lull: 0 }); buildRocks(); planRun(); subs.reset(); drawCracks(); last = performance.now();
  say('WALK TO THE SPIRE', 'You cannot die. You can only lose parts.', 4.5, 'var(--amber)');
}
$('hint').innerHTML = HINT.keys;

let last = performance.now(), ema = 16, slowT = 0;
function step(rdt) { // one simulation step
  const dt = rdt * (G.stop > 0 ? .08 : 1); G.stop = Math.max(0, G.stop - rdt); G.t += dt; subs.update(dt); edgeTurn(rdt); assist(rdt); updatePlayer(dt); for (const e of stalkers) if (!e.dead) e.update(dt); updatePacks(dt); updateDrops(dt); sparks.step(dt, true); smoke.step(dt); stepDebris(dt); trail.step(dt);
  for (const p of pits) { if (Math.abs(p.z - P.z) > 50) continue; p.lt.intensity = 80 + 16 * Math.sin(G.t * 7 + p.x) + 10 * Math.sin(G.t * 17); if (Math.random() < dt * 14) spark(p.x + mr(-.4, .4) * p.w, .5, p.z + mr(-.4, .4) * p.l, 1, .7, 7); if (Math.random() < dt * 5) smoke.spawn(p.x + mr(-3, 3), .8, p.z + mr(-4, 4), mr(-.2, .2), 1.4, 0, .3, .15, .09, .22, 1, 3.4, .7); }
  flash.intensity = damp(flash.intensity, 0, 30, dt); const sd = Math.hypot(P.x - SPIRE.x, P.z - SPIRE.z); if (sd < SPIRE.r) { P.ext += dt / 2.6; if (Math.random() < dt * 30) spark(P.x + mr(-1, 1), P.y + .2, P.z + mr(-1, 1), 1, .4, 9); if (P.ext >= 1) extract(); } else P.ext = Math.max(0, P.ext - dt); spire.orb.rotation.y = G.t; spire.ring.scale.setScalar(1 + .03 * Math.sin(G.t * 3)); audio.frame(P.speed, P.drag * clamp(P.speed / 3), foundryAt(P.z), SPIRE.x, SPIRE.z);
}
function frame(now) {
  requestAnimationFrame(frame); const raw = now - last; last = now; const rdt = clamp(raw / 1000, 0, .05); readPad(rdt); const live = G.mode === 'play' || G.mode === 'rig'; if (live) step(G.mode === 'rig' ? rdt * .04 : rdt); updateCamera(rdt, rdt); lavaU.t.value = skyMat.uniforms.t.value = G.t;
  const u = post.u, os = subs.sev('optic'), t = now / 1000, f = settings.calm ? .15 : 1; u.t.value = t % 100; u.optic.value = damp(u.optic.value, os, 6, rdt); u.flash.value = Math.max(0, u.flash.value - rdt * 3) * (settings.calm ? .4 : 1); u.fl.value = os > .15 ? f * os * clamp(Math.sin(t * 5.3) * Math.sin(t * 2.1) * Math.sin(t * 9.7) * 2 - .3) : 0; $('hud').style.opacity = 1 - u.fl.value * .35;
  hud.hit = Math.max(0, hud.hit - rdt); $('cross').setAttribute('class', hud.hit > 0 ? 'hit' : ''); const d = P.aim > .1 || subs.sev('arm_r') + subs.sev('arm_l') > 0 ? aimRay() : null; if (d) { tmp.copy(camera.position).addScaledVector(d, 30).project(camera); $('cross').style.transform = `translate(${tmp.x * innerWidth / 2}px,${-tmp.y * innerHeight / 2}px)`; } else $('cross').style.transform = ''; drawArcs();
  if (hud.callT > 0) { hud.callT -= rdt; $('call').style.opacity = clamp(Math.min(hud.callT * 2.5, (hud.callD - hud.callT) * 9)); } const pr = P.rig ? P.rig.t / P.rig.dur : P.ext > 0 && G.mode === 'play' ? P.ext : 0; $('ring').style.display = pr ? 'block' : 'none'; if (pr) $('ring').lastElementChild.style.strokeDashoffset = 264 * (1 - pr); if (G.started && G.hintT > 0 && live) { G.hintT -= rdt; if (G.hintT <= 0) $('hint').style.opacity = 0; }
  hud.tick -= rdt; if (hud.tick <= 0) { hud.tick = .1; if (G.mode !== 'report') drawHud(); } post.render();
  // Hold the frame rate by trading resolution
  if (raw < 200) ema = lerp(ema, raw, .05); slowT += rdt; if (slowT > 1.5 && !G.hold) { slowT = 0; const q = ema > 21 ? Math.max(.45, scaleQ * .86) : ema < 13.5 && scaleQ < 1 ? Math.min(1, scaleQ * 1.08) : scaleQ; if (q !== scaleQ) { scaleQ = q; resize(); } if (ema > 30 && scaleQ < .5 && sun.shadow.mapSize.x > 1024) { sun.shadow.mapSize.setScalar(1024); sun.shadow.map?.dispose(); sun.shadow.map = null; } }
}
resize(); buildCracks(); newRun(); renderer.compile(scene, camera); requestAnimationFrame(frame); setTimeout(() => { $('boot').style.opacity = 0; setTimeout(() => $('boot').remove(), 700); }, 250);
window.ERODE = { pad, readPad, subs, camera, updateCamera, audio, P, G, cam, stalkers, input, drops, hud, golem, step, openRig, chooseRig, hurtPlayer, renderer, SPIRE }; // for the console
