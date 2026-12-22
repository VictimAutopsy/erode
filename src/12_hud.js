/* ---------- 11. HUD ---------- */
const hud = { hit: 0, callT: 0, callD: 1, tick: 0, seen: [], key: new Set() };
const JUNK = '?#_0x8F%/█▒';
/* Memory damage eats characters. Stable for a quarter second so it reads as corruption, not noise. */
function scr(s, k = 1) { const m = subs.sev('memory') * k; if (m < .12) return s; const q = Math.floor(G.t * 4); let o = ''; for (let i = 0; i < s.length; i++) o += s[i] !== ' ' && hash(i * 7 + s.length * 31, q + i) < m * .62 ? JUNK[Math.floor(hash(i, q * 3) * JUNK.length)] : s[i]; return o; }
function say(a, b = '', t = 2, c = 'var(--crit)') { const e = $('call'); e.textContent = scr(a, .8); e.style.color = c; if (b) { const s = document.createElement('small'); s.textContent = scr(b, .8); e.append(s); } hud.callT = hud.callD = t; }
const silEls = {}; document.querySelectorAll('#sil [data-s]').forEach(e => silEls[e.dataset.s] = e);
const TAGS = { leg_l: [-2, 178], leg_r: [92, 178], arm_l: [-14, 98], arm_r: [114, 98], optic: [48, 2], memory: [47, 72], ear_l: [8, 24], ear_r: [84, 24] };
const ICON = { tape: '<svg viewBox="0 0 20 20"><circle cx="10" cy="10" r="6" fill="none" stroke="#dfe3e4" stroke-width="5"/></svg>', coil: '<svg viewBox="0 0 20 20"><path d="M3 16c0-8 4-8 4-2s4 4 4-3 4-6 6-7" fill="none" stroke="#ff9a4a" stroke-width="2.4"/></svg>', sensor: '<svg viewBox="0 0 20 20"><path d="M10 2l7 8-7 8-7-8z" fill="none" stroke="#74dcff" stroke-width="2.4"/></svg>' };
const bagN = () => P.bag.tape + P.bag.coil + P.bag.sensor;
function bar(id, label, val, txt, low) { const e = $(id); e.children[0].textContent = scr(label, .7); e.children[1].textContent = scr(txt); e.querySelector('i').style.transform = `scaleX(${clamp(val / 100)})`; e.className = low ? 'low' : ''; }
function drawHud() {
  let tags = ''; for (const id of IDS) { const s = subs.state(id); silEls[id].setAttribute('class', (s === 'ok' ? '' : s) + (subs.s[id].patch > 0 ? ' patched' : '')); if (s === 'crit' || s === 'dead') tags += `<text x="${TAGS[id][0]}" y="${TAGS[id][1]}">${s === 'crit' ? 'CRIT' : 'LOST'}</text>`; } if ($('crittags').innerHTML !== tags) $('crittags').innerHTML = tags;
  const it = subs.integrity(), lo = subs.locomotion(), m = subs.sev('memory'), dead = id => subs.eff(id) <= 0;
  $('lines').textContent = m > .5 ? [scr('ERR: 0x8F_SYS?', .35), '??_SCRAP', 'INTEG_??%', scr('SYS_ERR_DMG', .35)].join('\n') : [m > .12 ? 'ERR: 0x8F_SYS?' : it > 85 ? 'SYS: NOMINAL' : 'SYS: DEGRADED', scr('SCRAP: ' + bagN()), scr('INTEG: ' + Math.round(it) + '%'), scr('SPIRE: ' + Math.round(Math.hypot(P.x - SPIRE.x, P.z - SPIRE.z)) + ' m')].join('\n');
  bar('bInt', 'CHASSIS INTEGRITY:', it, Math.round(it) + '%' + (it < 36 ? ' - CRITICAL' : ''), it < 50);
  const limb = dead('leg_l') && dead('leg_r') ? 'BOTH SEVERED' : dead('leg_l') ? 'L-LIMB SEVERED' : dead('leg_r') ? 'R-LIMB SEVERED' : ''; bar('bLoc', limb ? 'LOCOMOTION FAILURE:' : 'LOCOMOTION:', lo, limb || Math.round(lo) + '%', lo < 60 || !!limb);
  bar('bCore', 'CORE OUTPUT:', P.core, Math.round(P.core) + '%', P.core < 26);
  const bg = m > .5 ? '' : Object.keys(ITEMS).map(k => `<span>${ICON[k]}${P.bag[k]}</span>`).join(''); if ($('bag').innerHTML !== bg && hud.bg !== bg) { $('bag').innerHTML = bg; hud.bg = bg; }
  $('prompt').innerHTML = P.ext > 0 && P.ext < 1 ? 'Extracting…' : P.rig ? 'Taping ' + SYS[P.rig.id].name.toLowerCase() + '…' : bagN() && subs.integrity() < 97 && G.mode === 'play' ? `<b>${device === 'pad' ? 'Y' : 'R'}</b> to patch a part` : '';
  drawMap();
}
/* Minimap: explored cells live in a list, and memory damage drops the oldest. */
const CELL = 4; const mctx = $('map').querySelector('canvas').getContext('2d');
function forget(f) { const n = Math.ceil(hud.seen.length * f); for (const c of hud.seen.splice(0, n)) hud.key.delete(c.k); }
function drawMap() {
  const m = subs.sev('memory'), c = mctx, S = 340, H = 170, rr = m > .85 ? 1 : 4, px = Math.round(P.x / CELL), pz = Math.round(P.z / CELL), scale = 4.1;
  for (let i = -rr; i <= rr; i++) for (let j = -rr; j <= rr; j++) { if (i * i + j * j > rr * rr + 1) continue; const x = (px + i) * CELL, z = (pz + j) * CELL, k = (px + i) + ',' + (pz + j); if (!hud.key.has(k) && wallD(x, z) < 1) { hud.key.add(k); hud.seen.push({ k, x, z }); } } if (m > .15 && hud.seen.length > 14) for (let i = 0; i < m * 2.2; i++) { const o = hud.seen.shift(); hud.key.delete(o.k); }
  c.clearRect(0, 0, S, S); c.save(); c.beginPath(); c.arc(H, H, 140, 0, TAU); c.clip(); c.fillStyle = 'rgba(24,18,17,.62)'; c.fillRect(0, 0, S, S); c.fillStyle = `rgba(150,138,126,${.62 - m * .3})`; for (const o of hud.seen) { const x = H + (o.x - P.x) * scale, y = H + (o.z - P.z) * scale; if (Math.abs(x - H) < 160 && Math.abs(y - H) < 160) c.fillRect(x - 9, y - 9, 18, 18); }
  if (m < .6) { for (const d of drops) { c.fillStyle = '#ffb14d'; c.fillRect(H + (d.x - P.x) * scale - 5, H + (d.z - P.z) * scale - 5, 10, 10); } c.fillStyle = '#ff5b47'; for (const e of stalkers) if (e.state !== 'prowl') { c.beginPath(); c.arc(H + (e.x - P.x) * scale, H + (e.z - P.z) * scale, 7, 0, TAU); c.fill(); } }
  c.translate(H, H); c.rotate(-cam.yaw); const g = c.createRadialGradient(0, 0, 0, 0, 0, 120); g.addColorStop(0, 'rgba(234,223,198,.4)'); g.addColorStop(1, 'rgba(234,223,198,0)'); c.fillStyle = g; c.beginPath(); c.moveTo(0, 0); c.arc(0, 0, 120, -X90 - .5, -X90 + .5); c.fill(); c.fillStyle = '#eadfc6'; c.beginPath(); c.moveTo(0, -15); c.lineTo(10, 11); c.lineTo(0, 5); c.lineTo(-10, 11); c.fill(); c.restore();
  c.fillStyle = 'rgba(0,0,0,.2)'; for (let y = 34; y < 306; y += 6) { const w = Math.sqrt(Math.max(0, 140 * 140 - (y - H) ** 2)); c.fillRect(H - w, y, w * 2, 2); } if (m > .2) for (let i = 0; i < m * 90; i++) { const a = mr(TAU), q = Math.sqrt(Math.random()) * 138; c.fillStyle = `rgba(${mr() < .5 ? '234,223,198' : '20,14,13'},.5)`; c.fillRect(H + Math.cos(a) * q, H + Math.sin(a) * q, mr(4, 26), 2); }
  c.strokeStyle = 'rgba(234,223,198,.75)'; c.lineWidth = 3; c.beginPath(); c.arc(H, H, 141, 0, TAU); c.stroke(); for (let i = 0; i < 32; i++) { const a = i / 32 * TAU; c.beginPath(); c.moveTo(H + Math.cos(a) * 141, H + Math.sin(a) * 141); c.lineTo(H + Math.cos(a) * 149, H + Math.sin(a) * 149); c.stroke(); }
  c.font = '700 26px "Roboto Condensed",sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; for (const [t, x, y] of [['N', 0, -1], ['E', 1, 0], ['S', 0, 1], ['W', -1, 0]]) { c.fillStyle = '#17110f'; c.beginPath(); c.arc(H + x * 146, H + y * 146, 16, 0, TAU); c.fill(); c.fillStyle = '#eadfc6'; c.fillText(m > .6 && hash(t.charCodeAt(0), Math.floor(G.t)) < m ? '?' : t, H + x * 146, H + y * 146 + 1); }
  if (m < .75) { const a = Math.atan2(SPIRE.z - P.z, SPIRE.x - P.x); c.save(); c.translate(H + Math.cos(a) * 124, H + Math.sin(a) * 124); c.rotate(a + X90); c.fillStyle = '#ffb14d'; c.beginPath(); c.moveTo(0, -13); c.lineTo(10, 8); c.lineTo(-10, 8); c.fill(); c.restore(); } $('maptag').className = m > .3 ? 'on' : '';
}
/* Cracked visor: six impacts at the edges, revealed one by one. */
function buildCracks() {
  const W = innerWidth, H = innerHeight, u = Math.min(W, H), r = mulberry(77), f = (a, b) => a + r() * (b - a), svg = $('cracks'); svg.setAttribute('viewBox', `0 0 ${W} ${H}`); let out = '';
  for (const [x, y, s] of [[.945, .66, .3], [.06, .3, .24], [.8, .02, .3], [.2, .98, .32], [.985, .24, .42], [.02, .74, .46]]) {
    const cx = x * W, cy = y * H, n = 11, arms = []; let d = '', thin = ''; for (let i = 0; i < n; i++) { let a = i / n * TAU + f(-.2, .2), l = 0, px = cx, py = cy; const L = u * s * f(.45, 1.25), pts = [[px, py]]; d += `M${px.toFixed(1)} ${py.toFixed(1)}`; while (l < L) { const st = f(.08, .2) * L; l += st; a += f(-.27, .27); px += Math.cos(a) * st; py += Math.sin(a) * st; pts.push([px, py]); d += `L${px.toFixed(1)} ${py.toFixed(1)}`; if (r() < .35) { const b = a + (r() < .5 ? -1 : 1) * f(.4, 1), q = st * f(.6, 1.8); thin += `M${px.toFixed(1)} ${py.toFixed(1)}l${(Math.cos(b) * q).toFixed(1)} ${(Math.sin(b) * q).toFixed(1)}`; } } arms.push(pts); }
    for (let i = 0; i < n; i++) for (const k of [1, 2]) { const p = arms[i][k], q = arms[(i + 1) % n][k]; if (p && q && r() < .75) thin += `M${p[0].toFixed(1)} ${p[1].toFixed(1)}L${q[0].toFixed(1)} ${q[1].toFixed(1)}`; } const fill = arms.map(a => (a[1] || a[0]).map(v => v.toFixed(1)).join(' ')).join('L');
    out += `<g fill="none" stroke-linejoin="round"><path d="M${fill}Z" fill="rgba(225,235,240,.1)"/><path d="${d}" stroke="rgba(0,0,0,.5)" stroke-width="2.6" transform="translate(1.4 1.6)"/><path d="${d}" stroke="rgba(236,240,242,.78)" stroke-width="1.25"/><path d="${thin}" stroke="rgba(236,240,242,.5)" stroke-width=".8"/><circle cx="${cx}" cy="${cy}" r="${u * .008}" fill="rgba(255,255,255,.65)"/></g>`;
  } svg.innerHTML = out; drawCracks();
}
function drawCracks() { const n = Math.ceil(subs.sev('optic') * 6 - .25); [...$('cracks').children].forEach((g, i) => g.setAttribute('class', i < n ? 'on' : '')); }
/* Threat arcs around the crosshair are what the ears hear, so a deaf side shows nothing. */
const arcs = Array.from({ length: 4 }, () => { const e = document.createElement('div'); e.className = 'threat'; e.innerHTML = '<i></i>'; $('threats').append(e); return e; });
function drawArcs() { let i = 0; for (const e of stalkers) { if (i > 3 || e.dead || e.state !== 'tell') continue; const s = audio.at(e.x, e.z, 40), rel = Math.atan2(e.x - P.x, -(e.z - P.z)) + cam.yaw, a = arcs[i++]; a.style.opacity = clamp((s.hear - .25) * 1.5); a.style.transform = `rotate(${rel}rad) scale(${1.1 - .25 * (1 - e.t / e.t0)})`; } for (; i < 4; i++) arcs[i].style.opacity = 0; }
