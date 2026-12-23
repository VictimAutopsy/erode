/* ---------- 12b. Controllers. Every pad is read into one standard shape first: 17 buttons, 4 stick axes. ----------
   0 A, 1 B, 2 X, 3 Y, 4 LB, 5 RB, 6 LT, 7 RT, 8 View, 9 Menu, 10 L3, 11 R3, 12-15 D-pad up/down/left/right, 16 home.
   Sources: a pad the browser knows (standard), a raw pad (guessed, or taught by the player), or keys and clicks that
   a layout like Steam's sends in place of a pad (taught by the player). */
let device = 'keys'; const pad = { prev: [], x: 0, y: 0, rep: 0, bT: -1, yT: -1, seen: false, gp: null, id: '', kind: '', blocked: false, at: -1e9, trig: {} };
const vp = { on: false, key: {}, st: {} }; // a pad made of key presses
settings.pads ||= {}; settings.keypad ||= null; settings.prompts ||= 'auto';
const useKeypad = m => { settings.keypad = m; vp.key = m || {}; vp.st = {}; vp.on = !!m && Object.keys(m).length > 0; }; useKeypad(settings.keypad);
const isLinux = /linux|steamos/i.test(navigator.userAgent) && !/android/i.test(navigator.userAgent), onDeck = () => /28de|steam deck|valve/i.test(pad.id) || /valve|steam/i.test(navigator.userAgent) || isLinux && Math.max(screen.width, screen.height) === 1280 && Math.min(screen.width, screen.height) === 800;

/* What to call the buttons. */
const padStyle = () => /054c|playstation|dualsense|dualshock/i.test(pad.id) ? 'ps' : onDeck() ? 'deck' : 'xbox', padPrompts = () => settings.prompts === 'auto' ? device === 'pad' : settings.prompts === 'pad';
const NAMES = { xbox: {}, deck: { RT: 'R2', LT: 'L2', RB: 'R1', LB: 'L1', Start: '☰' }, ps: { RT: 'R2', LT: 'L2', RB: 'R1', LB: 'L1', Start: 'Options', View: 'Create', A: '✕', B: '○', X: '□', Y: '△' } };
const btn = n => NAMES[padStyle()][n] || n, lab = s => s.replace(/\b(RT|LT|RB|LB|Start|View)\b/g, m => btn(m)).replace(/<b>([ABXY])<\/b>/g, (_, m) => `<b>${btn(m)}</b>`).replace(/\bRB or X\b/, () => `${btn('RB')} or ${btn('X')}`).replace(/Hold X\b/, () => 'Hold ' + btn('X'));

const press = b => !b ? 0 : typeof b === 'number' ? b : Math.max(b.value || 0, b.pressed ? 1 : 0);
/* A trigger read as an axis rests at -1, but browsers say 0 until it first moves. */
function trigger(g, i) { const v = g.axes[i]; if (v === undefined) return 0; const k = g.index + ':' + i; if (v < -.5) pad.trig[k] = true; return pad.trig[k] ? (v + 1) / 2 : v > .5 ? v : 0; }
function hat(b, x, y) { b[12] = Math.max(b[12], y < -.5 ? 1 : 0); b[13] = Math.max(b[13], y > .5 && y <= 1.01 ? 1 : 0); b[14] = Math.max(b[14], x < -.5 ? 1 : 0); b[15] = Math.max(b[15], x > .5 && x <= 1.01 ? 1 : 0); }
const readSrc = (g, s) => { if (!s) return 0; if (s.b !== undefined) return press(g.buttons[s.b]); const v = g.axes[s.a]; if (v === undefined) return 0; if (s.r < -.5) return trigger(g, s.a); return clamp((v - s.r) * s.s / Math.max(.3, 1 - s.r * s.s)); };
function normPad(g) {
  const B = Array(17).fill(0), n = g.buttons.length, m = settings.pads[g.id], ax = i => g.axes[i] || 0;
  if (m) { for (let i = 0; i < 17; i++) B[i] = readSrc(g, m[i]); const st = (p, q) => m[p] ? readSrc(g, m[p]) - readSrc(g, m[q] || { a: m[p].a, s: -m[p].s, r: m[p].r }) : 0; return { kind: 'taught', buttons: B, axes: [st('lx+', 'lx-'), st('ly+', 'ly-'), st('rx+', 'rx-'), st('ry+', 'ry-')] }; }
  if (g.mapping === 'standard') { for (let i = 0; i < 17; i++) B[i] = press(g.buttons[i]); return { kind: 'standard', buttons: B, axes: [ax(0), ax(1), ax(2), ax(3)] }; }
  // Raw Linux order: A B X Y LB RB View Menu Home L3 R3, triggers and D-pad among the axes
  if (g.axes.length >= 6 && n < 16) { [0, 1, 2, 3, 4, 5, 8, 9, 16, 10, 11, 12, 13, 14, 15].forEach((t, i) => { if (i < n) B[t] = press(g.buttons[i]); }); B[6] = trigger(g, 2); B[7] = trigger(g, 5); if (g.axes.length >= 8) hat(B, ax(6), ax(7)); return { kind: 'guess', buttons: B, axes: [ax(0), ax(1), ax(3), ax(4)] }; }
  for (let i = 0; i < 17; i++) B[i] = press(g.buttons[i]); const four = g.axes.length >= 4; if (g.axes.length >= 6 && n >= 16) hat(B, ax(g.axes.length - 2), ax(g.axes.length - 1)); return { kind: 'guess', buttons: B, axes: [ax(0), ax(1), four ? ax(2) : 0, four ? ax(3) : 0] };
}
const live = q => q.buttons.some(v => v > .4) || q.axes.some(v => Math.abs(v) > .35);
function padList() { let l = []; pad.blocked = false; try { l = navigator.getGamepads ? [...navigator.getGamepads()].filter(p => p && p.connected && p.buttons.length > 3) : []; } catch (e) { pad.blocked = true; } return l; }
/* Several can be listed at once (the Deck shows a real and a virtual one): follow the one being used. */
function pickPad() { const l = padList().map(g => ({ g, q: normPad(g) })), rank = { taught: 3, standard: 2, guess: 1 }; l.sort((a, b) => (live(b.q) - live(a.q)) * 4 + rank[b.q.kind] - rank[a.q.kind]); if (!l.length) return null; const cur = l.find(o => o.g.index === pad.idx); if (cur && !(live(l[0].q) && !live(cur.q))) return cur; pad.idx = l[0].g.index; pad.prev = l[0].q.buttons.map(v => v > .4); return l[0]; }
function keyPad() { const s = vp.st, v = k => s[k] ? 1 : 0, B = []; for (let i = 0; i < 17; i++) B.push(v(i)); return { g: null, q: { kind: 'keys', buttons: B, axes: [v('lx+') - v('lx-'), v('ly+') - v('ly-'), v('rx+') - v('rx-'), v('ry+') - v('ry-')] } }; }

const HINT = { keys: { hollow: '<b>WASD</b> walk, <b>mouse</b> look, <b>E</b> use what you stand by, <b>I</b> what you take along', world: '<b>Right click</b> aim, <b>left click</b> fire, <b>F</b> strike, <b>Shift</b> run, <b>C</b> tread softly, <b>Space</b> lurch, <b>R</b> repair, <b>B</b> beacon home, <b>I</b> load, <b>Tab</b> map' }, pad: { hollow: '<b>Left stick</b> walk, <b>right stick</b> look, <b>X</b> use what you stand by, <b>B</b> what you take along', world: '<b>LT</b> aim, <b>RT</b> fire, <b>RB</b> strike, <b>L3</b> run, <b>R3</b> tread softly, <b>A</b> lurch, <b>Y</b> repair, <b>D-pad down</b> beacon home, <b>B</b> load, <b>View</b> map' } };
const hintHTML = () => G.hintUp ? `Version ${UP.n} is ready. You can start it from the pause screen.` : padPrompts() ? lab(HINT.pad[G.place]) : HINT.keys[G.place];
function hint(t = 12) { G.hintUp = false; $('hint').innerHTML = hintHTML(); $('hint').style.opacity = 1; G.hintT = t; }
let padUnlock = false;
function relabel() { $('sGfx').textContent = gfx().n; $('sRes').textContent = settings.res ? resName(resNow()) : `Automatic (${resName(lines || fullH())})`; $('sTog').textContent = settings.aimToggle ? 'Press once' : 'Hold'; $('sPrompts').textContent = { auto: 'Match what I am using', pad: 'Always controller', keys: 'Always keyboard' }[settings.prompts]; $('tPadY').textContent = padPrompts() ? `(${btn('Y')})` : ''; if (G.hintT > 0) $('hint').innerHTML = hintHTML(); upDraw(); if (G.mode === 'atlas') mapHead(); document.body.classList.toggle('pad', padPrompts()); for (const b of document.querySelectorAll('#keys b:nth-of-type(even)')) { b.dataset.t ||= b.textContent; b.textContent = lab(b.dataset.t.length === 1 ? `<b>${b.dataset.t}</b>` : b.dataset.t).replace(/<\/?b>/g, ''); } }
function setDevice(d) { if (device === d) return; device = d; relabel(); if (d === 'pad') { hud.mx = undefined; if (document.pointerLockElement && !vp.on) { padUnlock = true; document.exitPointerLock(); } } }
const zone = (x, y, d = .16) => { const l = Math.hypot(x, y); if (l < d) return [0, 0]; const k = Math.min(1, (l - d) / (.95 - d)) / l; return [x * k, y * k]; };
function rumble(strong, weak, ms) { if (device !== 'pad' || !pad.gp || settings.calm) return; const v = pad.gp.vibrationActuator; if (v && v.playEffect) { const p = v.playEffect('dual-rumble', { duration: ms, strongMagnitude: strong, weakMagnitude: weak }); if (p && p.catch) p.catch(() => {}); } }
function readPad(dt) {
  if (G.mode === 'padset') return stepPadset(dt);
  let o = pickPad(); if (vp.on) { const k = keyPad(); if (!o || live(k.q) || !live(o.q) && pad.kind === 'keys') o = k; }
  if (!o) { if (pad.seen) { pad.seen = false; pad.gp = null; if (device === 'pad') { input.fire = input.aim = false; input.x = input.y = 0; pause(); } } return; }
  const { g, q } = o; if (g && g.id !== pad.id) { pad.id = g.id; relabel(); } if (pad.kind !== q.kind) { pad.kind = q.kind; pad.prev = q.buttons.map(v => v > .4); } pad.gp = g; pad.seen = true;
  const down = i => q.buttons[i] > (i === 6 || i === 7 ? .3 : .4), hit = i => down(i) && !pad.prev[i], any = q.buttons.some((b, i) => hit(i)), [mx, my] = zone(q.axes[0], q.axes[1]), [rx, ry] = zone(q.axes[2], q.axes[3]);
  if (q.buttons.some((b, i) => down(i)) || mx || my || rx || ry) { pad.at = performance.now(); setDevice('pad'); if (!G.started && any) gesture(); }
  if (device === 'pad') {
    if (any) gesture();
    if (G.mode === 'title') { if (hit(3)) openPadset(); else if (hit(2) && upReady()) upUse(); else if (any) begin(); }
    else if (G.mode === 'play') {
      input.x = mx; input.y = -my; const c = v => v * Math.abs(v) ** .7, slow = padFocus(); const lk = settings.sens * slow * lookK(); cam.yaw -= c(rx) * dt * 3.3 * lk; cam.pitch = clamp(cam.pitch + c(ry) * dt * 2.1 * lk, -.5, .75); if (settings.aimToggle ? hit(6) : down(6) !== input.aim) aimDown(settings.aimToggle || down(6)); input.fire = down(7);
      if (hit(5)) act('strike'); if (hit(2)) { if (!struggle()) { if (near) input.use = true; else act('strike'); } } if (!down(2)) input.use = false; if (hit(0)) act('dash'); if (hit(11)) { if (P.ads > .5) swapSide(); else { P.quiet = !P.quiet; quietSay(); } } if (hit(10)) { if (input.aim) P.braceT = !P.braceT; else { input.run = !P.sprint; P.sprint = false; } } if (!mx && !my) input.run = false; 
      /* B: a tap shows what you carry, holding it drops something in a hurry. Y: a tap patches, holding it changes weapon when there is a second one. */
      if (hit(1)) { if (G.place === 'world') pad.bT = 0; else act('load'); } if (pad.bT >= 0) { if (!down(1)) { pad.bT = -1; act('load'); } else if ((pad.bT += dt) > .38) { pad.bT = -1; act('drop'); } }
      if (hit(3)) { if (spares().length) pad.yT = 0; else act('rig'); } if (pad.yT >= 0) { if (!down(3)) { pad.yT = -1; act('rig'); } else if ((pad.yT += dt) > .3) { pad.yT = -1; act('swap'); } }
      if (G.mode === 'play') for (const [b, a] of [[4, 'grapple'], [8, 'map'], [12, 'thermal'], [13, 'beacon'], [14, 'decoy'], [15, 'cannon']]) if (hit(b)) { act(a); if (G.mode !== 'play') break; } if (hit(9) && G.mode === 'play') pause();
    } else { pad.bT = pad.yT = -1; if (G.mode === 'load') loadPad(dt, hit, down, mx, my, rx, ry); else if (G.mode === 'atlas') mapPad(dt, hit, down, mx, my, rx, ry, q.buttons); else padMenu(dt, hit, down, mx, my); }
  } pad.prev = q.buttons.map((b, i) => down(i));
}
/* Sticks are coarser than a mouse: slow the view over a target and ease onto it while firing. */
function padTarget() { if (!settings.aimHelp) return null; let best = null, s = lerp(.3, .16, P.ads); for (const e of stalkers) { if (e.dead || (e.state === 'prowl' && Math.hypot(e.x - P.x, e.z - P.z) > 24)) continue; const c0 = e.center(0), pts = [[c0.x, c0.y, c0.z]]; if (P.ads > .5) for (const h of weakOf(e)) pts.push(h); for (const c of pts) { const dx = c[0] - camera.position.x, dz = c[2] - camera.position.z, d = Math.hypot(dx, dz); if (d > 34 + 40 * P.ads) continue; const y = angDiff(cam.yaw, Math.atan2(-dx, -dz)), p = Math.atan2(camera.position.y - c[1], d) - cam.pitch - upTilt(), q = Math.abs(y) + Math.abs(p) * P.ads + d * .003 * (1 - P.ads); if (q < s) { s = q; best = { y, p }; } } } return best; }
const padFocus = () => { const t = padTarget(); return t && Math.hypot(t.y, t.p) < lerp(.13, .05, P.ads) ? .55 : 1; };
function assist(dt) { if (device !== 'pad' || !input.fire && !(P.snap > 0 && input.aim)) return; const t = padTarget(), k = Math.min(1, dt * (P.snap > 0 && input.aim ? 11 : lerp(3.2, 1.4, P.ads))); if (t) { cam.yaw += t.y * k; cam.pitch += t.p * k; } }
const menuItems = () => { const p = document.querySelector('.panel.on'); return p ? [...p.querySelectorAll('button:not(:disabled):not(.act),input')].filter(e => e.offsetParent !== null) : []; };
function menuMove(dx, dy) { // D-pad, stick or arrow keys move the focus
  const items = menuItems(); if (!items.length) return; let cur = document.activeElement; if (!items.includes(cur)) { cur = items.find(e => e.classList.contains('go')) || items[0]; cur.focus(); return; }
  if (dx && cur.type === 'range') { cur.value = +cur.value + dx * (+cur.step || .1); cur.dispatchEvent(new Event('input')); return; }
  const a = cur.getBoundingClientRect(), ax = a.left + a.width / 2, ay = a.top + a.height / 2; let best = null, bs = 1e9; for (const e of items) { if (e === cur) continue; const b = e.getBoundingClientRect(), x = b.left + b.width / 2 - ax, y = b.top + b.height / 2 - ay, f = x * dx + y * dy, o = Math.abs(x * dy) + Math.abs(y * dx), k = dx ? 2 : .6; if (f < 6 || (dx > 0 && b.left < a.right - 6) || (dx < 0 && b.right > a.left + 6)) continue; if (f + o * k < bs) { bs = f + o * k; best = e; } } if (best) { audio.ui(); best.focus(); best.scrollIntoView({ block: 'nearest' }); }
}
function padNav(dt, down, mx, my) { const dx = (down(15) || mx > .6 ? 1 : 0) - (down(14) || mx < -.6 ? 1 : 0), dy = (down(13) || my > .6 ? 1 : 0) - (down(12) || my < -.6 ? 1 : 0); if (!dx && !dy) pad.rep = 0; else if ((pad.rep -= dt) <= 0) { pad.rep = pad.held ? .13 : .34; pad.held = true; menuMove(dx, dy); } if (!dx && !dy) pad.held = false; }
function padMenu(dt, hit, down, mx, my) { // A chooses, B backs out
  const items = menuItems(); if (!items.length) { if (hit(1) || hit(9)) back(); return; } if (!items.includes(document.activeElement)) (items.find(e => e.classList.contains('go')) || items[0]).focus();
  padNav(dt, down, mx, my);
  if (hit(0)) { audio.ui('uiOk'); document.activeElement.click(); } else if (hit(1) || (hit(3) && G.mode === 'rig') || (hit(9) && G.mode === 'pause')) back();
}
/* Without pointer lock, the mouse stops at the window edge, so the edge keeps turning. */
function edgeTurn(dt) { if (device === 'pad' && !vp.on || locked || !G.started || hud.mx === undefined) return; if (hud.mx > .94) cam.yaw -= dt * 1.7; else if (hud.mx < .06) cam.yaw += dt * 1.7; }

/* ---- Set up controller: see what arrives, and teach the game each button if it's wrong. ---- */
const TEACH = [[0, 'A', 'the A button (bottom)'], [1, 'B', 'the B button (right)'], [2, 'X', 'the X button (left)'], [3, 'Y', 'the Y button (top)'], [4, 'LB', 'the left shoulder button (L1, LB)'], [5, 'RB', 'the right shoulder button (R1, RB)'], [6, 'LT', 'the left trigger (L2, LT)'], [7, 'RT', 'the right trigger (R2, RT)'], [8, 'View', 'the small View button, left of the screen (⧉)'], [9, 'Start', 'the small Menu button, right of the screen (☰)'], [10, 'L3', 'the left stick, clicked in'], [11, 'R3', 'the right stick, clicked in'], [12, 'D-pad up', 'D-pad up'], [13, 'D-pad down', 'D-pad down'], [14, 'D-pad left', 'D-pad left'], [15, 'D-pad right', 'D-pad right'], ['lx+', 'Left stick right', 'the left stick to the right', 1], ['lx-', 'Left stick left', 'the left stick to the left', 1], ['ly+', 'Left stick down', 'the left stick down', 1], ['ly-', 'Left stick up', 'the left stick up', 1], ['rx+', 'Right stick right', 'the right stick to the right', 2], ['ry+', 'Right stick down', 'the right stick down', 2]];
const padT = { from: 'pause', i: -1, map: null, keys: null, base: null, wait: 0, t: 0, id: '', move: 0, last: '', seenKeys: 0 };
const rawAll = () => padList().map(g => ({ g, b: g.buttons.map(press), a: [...g.axes] }));
function openPadset() { if (!['pause', 'title'].includes(G.mode)) return; padT.from = G.mode; padT.i = -1; padT.last = ''; padT.seenKeys = 0; padT.arm = true; show('pause', false); $('title').classList.remove('on'); G.mode = 'padset'; show('padset', true); drawPadset(); $('psGo').focus(); }
function closePadset() { store.set('settings', settings); show('padset', false); padT.i = -1; relabel(); if (padT.from === 'title') { G.mode = 'title'; $('title').classList.add('on'); } else { G.mode = 'pause'; show('pause', true); $('sPad').focus(); } pad.prev = Array(17).fill(true); pad.kind = ''; }
function drawPadset() { const T = padT.i >= 0; $('psTeach').style.display = T ? '' : 'none'; $('psLive').style.display = T ? 'none' : ''; $('psGo').textContent = T ? 'Skip this one' : 'Teach it my buttons'; $('psX').textContent = T ? 'Stop' : 'Done'; $('psR').style.display = !T && (vp.on || Object.keys(settings.pads).length) ? '' : 'none'; if (T) { $('psStep').textContent = `${padT.i + 1} of ${TEACH.length}`; $('psAsk').textContent = `${TEACH[padT.i][3] ? 'Push' : 'Press'} ${TEACH[padT.i][2]}`; } }
function teach(i) { padT.i = i; padT.t = 0; padT.wait = .15; padT.move = 0; const s = TEACH[i]; if (!s) return teachDone(); if (padT.map) { const c = { 'lx-': 'lx+', 'ly-': 'ly+' }[s[0]]; if (c && padT.map[c] && padT.map[c].a !== undefined) return teach(i + 1); } drawPadset(); }
function teachDone() { padT.i = -1; const k = padT.keys, n = Object.keys(k).length, m = padT.map ? Object.keys(padT.map).length : 0; if (m && m >= n) { settings.pads[padT.id] = padT.map; useKeypad(null); padT.last = `Learned ${m} controls. Try them now.`; } else if (n) { useKeypad(k); padT.last = `Learned ${n} controls. They arrive as keys and clicks, which works fine. Try them now.`; } else padT.last = 'Nothing arrived, so nothing was changed.'; store.set('settings', settings); pad.kind = ''; drawPadset(); $('psX').focus(); }
function learned(src, isKey) { const id = TEACH[padT.i][0]; if (isKey) { if (padT.keys[src] !== undefined && padT.keys[src] !== id) { $('psNote').textContent = 'That is the same as an earlier button. Press another, or skip it.'; return; } padT.keys[src] = id; } else padT.map[id] = src; $('psNote').textContent = ''; audio.ui('uiOk'); padT.got = src; padT.i2 = padT.i + 1; padT.release = true; padT.t = 0; }
/* Keys and clicks while this screen is up. Returns true when it used the event. */
function padsetKey(code, on) { if (G.mode !== 'padset') return false; padT.seenKeys++; if (padT.i < 0) { if (vp.key[code] !== undefined) { vp.st[vp.key[code]] = on; return false; } if (on) padT.heard = [code, performance.now()]; return false; } if (on && !padT.release && padT.wait <= 0) learned(code, true); if (!on && padT.release && padT.got === code) padT.got = null; return true; }
function stepPadset(dt) {
  const all = rawAll(); padT.t += dt; if (padT.i >= 0) {
    if (padT.wait > 0) { padT.wait -= dt; if (padT.wait <= 0) padT.base = all; return; }
    if (padT.release) { const s = padT.got; let held = false; if (s && s.b !== undefined) held = all.some(o => o.g.id === padT.id && o.b[s.b] > .4); else if (s && s.a !== undefined) { const o = all.find(q => q.g.id === padT.id), v = o ? o.a[s.a] : 0; held = Math.abs(v - s.r) > .3 && !(s.r === 0 && v < -.5 && s.s > 0); if (!held && s.s > 0 && v < -.5) s.r = -1; } else held = !!s; if (held && padT.t < 2.5) return; padT.release = false; return teach(padT.i2); }
    const wantStick = TEACH[padT.i][3]; for (const o of all) { const b0 = padT.base && padT.base.find(q => q.g.index === o.g.index); if (!b0) { padT.base = all; continue; } if (padT.id && padT.id !== o.g.id && Object.keys(padT.map).length) continue; let src = null; o.b.forEach((v, i) => { if (!src && v > .5 && b0.b[i] < .3) src = { b: i }; }); if (!src || wantStick) o.a.forEach((v, i) => { const r = b0.a[i], d = v - r; if (Math.abs(d) > .6 && Math.abs(v) <= 1.01 && (!src || wantStick)) src = { a: i, s: Math.sign(d), r: Math.abs(r) < .2 ? 0 : r }; }); if (src) { padT.id = o.g.id; learned(src); return; } }
    if (wantStick === 2 && padT.move > 90) { padT.move = 0; $('psNote').textContent = 'That one moves the mouse, so it already aims.'; return teach(padT.i + 1); }
    return;
  }
  const o = pickPad(), src = vp.on && (!o || !live(o.q)) ? keyPad() : o, names = []; if (src) { const q = src.q; TEACH.forEach(([i, n]) => { if (typeof i === 'number' && q.buttons[i] > .35) names.push(lab(n.length === 1 ? `<b>${n}</b>` : n).replace(/<\/?b>/g, '')); }); const [x, y] = zone(q.axes[0], q.axes[1]), [u, v] = zone(q.axes[2], q.axes[3]), dir = (a, b) => (b < -.4 ? 'up ' : b > .4 ? 'down ' : '') + (a < -.4 ? 'left' : a > .4 ? 'right' : ''); if (dir(x, y)) names.push('left stick ' + dir(x, y)); if (dir(u, v)) names.push('right stick ' + dir(u, v)); }
  if (o && o.g.id !== pad.id) { pad.id = o.g.id; relabel(); }
  $('psFound').textContent = pad.blocked ? 'This page is not allowed to read controllers. Open the downloaded game file in the browser instead.' : o ? `Found: ${o.g.id.slice(0, 70)}. ${{ standard: 'The browser knows its buttons.', guess: 'The browser does not know its buttons, so the game is guessing. Teach it if anything is wrong.', taught: 'Using the buttons you taught it.' }[o.q.kind]}` : vp.on ? 'Using the keys and clicks you taught it.' : 'No controller has reached the game yet. Press any button on it.';
  const h = padT.heard && performance.now() - padT.heard[1] < 1500 && !names.length ? padT.heard[0] : ''; $('psNow').textContent = names.length ? 'Pressed: ' + names.join(', ') : h ? `That arrived as ${/^M\d/.test(h) ? 'a mouse click' : 'the keyboard key ' + h.replace(/^(Key|Digit)/, '')}, not a controller button.` : 'Pressed: nothing';
  const dk = !o && (onDeck() || h); $('psDeck').style.display = dk ? '' : 'none'; $('psSaid').textContent = padT.last;
  // A pad can still work this screen: A presses, B leaves, D-pad moves
  if (src) { const q = src.q, down = i => q.buttons[i] > .4; if (padT.arm) { if (!live(q)) padT.arm = false; } else { const [mx, my] = zone(q.axes[0], q.axes[1]), hit = i => down(i) && !pad.prev[i]; if (hit(1) && !padT.last) closePadset(); else if (hit(0)) document.activeElement.click(); else { const dx = (down(15) || mx > .6 ? 1 : 0) - (down(14) || mx < -.6 ? 1 : 0), dy = (down(13) || my > .6 ? 1 : 0) - (down(12) || my < -.6 ? 1 : 0); if (!dx && !dy) pad.rep = 0; else if ((pad.rep -= dt) <= 0) { pad.rep = .3; menuMove(dx, dy); } } } pad.prev = q.buttons.map(v => v > .4); }
}
