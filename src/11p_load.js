/* ---------- 11p. What he carries, and where it hangs ----------
   His body is the bag: one big thing on the back, a small one on each hip, one in the left hand, and a second on the
   back once the cargo frame is fitted. What you see on him is what he has.
   P.back, P.rack, P.hipl, P.hipr and P.hand hold the things; P.backM and so on are their models; S.gun is the weapon in use. */
const MNT = ['back', 'rack', 'hipl', 'hipr', 'hand'], SALV = ['tape', 'coil', 'sensor', 'cell', 'scrap'], SHELFS = ['tape', 'coil', 'sensor', 'scrap'], HIPKG = 14;
const MNAME = { back: 'Back', rack: 'Cargo frame', hipl: 'Left hip', hipr: 'Right hip', hand: 'Left hand' }, WHERE = { back: 'on your back', rack: 'on the cargo frame', hipl: 'on your left hip', hipr: 'on your right hip', hand: 'in your left hand' };
const framed = () => S.on.includes('frame'), mounts = () => MNT.filter(m => m !== 'rack' || framed()), worn = () => MNT.map(m => P[m]).filter(Boolean), same = (a, b) => !!a && !!b && a.k === b.k && a.t === b.t;
const small = i => i.k !== 'wpn' && itemKg(i) <= HIPKG, fits = (i, s) => mounts().includes(s) && (s !== 'hipl' && s !== 'hipr' || small(i));
/* The left hand is filled last: it is the one that tears machines apart. */
const slotFor = (i, not) => (small(i) ? ['hipl', 'hipr', 'back', 'rack', 'hand'] : ['back', 'rack', 'hand']).find(s => s !== not && !P[s] && fits(i, s)) || null;
const rawKg = () => P.bag.tape + P.bag.coil * 2 + P.bag.sensor + P.bag.cell * 7 + P.bag.scrap + worn().reduce((a, i) => a + itemKg(i), 0), loadKg = () => Math.round(rawKg() * (framed() ? .5 : 1));
/* What weight does: 3% slower for every 10 kg, and heard further. */
const slowBy = kg => clamp(kg / 340, 0, .3), heardAt = (kg, how) => Math.round({ soft: 6, walk: 18, run: 40 }[how] * (S.on.includes('soles') ? .45 : 1) * loud() * (1 + kg / 160));
const nameN = (k, n) => k === 'tape' || k === 'scrap' ? `${n} ${k}` : `${n} ${ITEMS[k].name}${n === 1 ? '' : 's'}`, listed = l => l.length > 1 ? l.slice(0, -1).join(', ') + ' and ' + l[l.length - 1] : l[0] || '', bagWords = b => listed(SALV.filter(k => b[k] > 0).map(k => nameN(k, b[k])));

/* ---- hanging things on him ---- */
const _bb = new THREE.Box3(), _bs = new V3();
function hang(s, i) { // puts the thing on him, whatever was there before
  unload(s); P[s] = i; const w = i.k === 'wpn', m = bigMesh(i), B = golem.B; P[s + 'M'] = m; let mid = 0; if (w) { m.updateMatrixWorld(true); _bb.setFromObject(m, true); mid = (_bb.min.z + _bb.max.z) / 2; } // a long gun hangs by its middle
  if (s === 'back') { m.position.set(w ? -mid : .05, .42, -1.02); m.rotation.set(0, w ? X90 : 0, w ? 0 : 1.35); B.torso.add(m); }
  else if (s === 'rack') { m.position.set(w ? -mid * .92 : .05, 1.66, w ? -.86 : -.9); m.rotation.set(0, w ? X90 : 0, w ? 0 : 1.42); m.scale.multiplyScalar(.92); B.torso.add(m); }
  else if (s === 'hand') { m.position.set(0, -.3, .22); m.scale.setScalar(.8); m.rotation.set(X90, 0, .3); B.hand_l.add(m); }
  else { // from a hook, drawn in close: whatever it is, it hangs just clear of the thigh
    const o = new Group(), e = s === 'hipl' ? 1 : -1; m.rotation.set(i.t === 'fork' ? Math.PI : 0, e * (i.k === 'up' ? .9 : .35), 0); o.add(m); m.updateMatrixWorld(true); _bb.setFromObject(m, true); _bb.getSize(_bs); const k = Math.min(.66, .62 / _bs.y, .5 / Math.max(_bs.x, _bs.z)); o.scale.setScalar(k); o.position.set(-(_bb.min.x + _bb.max.x) / 2 * k + e * .02, -_bb.max.y * k - .05, -_bb.max.z * k + .06); B[s === 'hipl' ? 'mnt_l' : 'mnt_r'].add(o); P[s + 'M'] = o;
  }
  P[s + 'M'].traverse(o => { if (o.isMesh) o.frustumCulled = false; }); return i;
}
function unload(s) { if (P[s + 'M']) P[s + 'M'].removeFromParent(); P[s + 'M'] = null; const i = P[s] || null; P[s] = null; return i; }
const strip = () => { for (const s of MNT) unload(s); };
function thud(i, k = .6) { const kg = itemKg(i); audio.play(kg > HIPKG ? 'lift' : 'clasp', { gain: k }); anim.flinch(0, -.4 * Math.min(1, kg / 24), .4); }
const liftSay = (i, s) => say(itemName(i).toUpperCase(), `${WHERE[s][0].toUpperCase() + WHERE[s].slice(1)}. ` + (i.k === 'odd' ? ODD[i.t].d + ' Tally wants it.' : i.k === 'part' ? 'A better one than yours. Bring it home to fit it.' : i.k === 'up' ? TOOL[i.t].d : i.t === S.gun ? 'A spare.' : `${padPrompts() ? 'Hold ' + btn('Y') : '1 or the mouse wheel'} to fight with it.`), 2.8, 'var(--amber)');
function carry(i, to) { // on the first place it fits. False when there is no room for it
  const s = to || slotFor(i); if (!s) return false; hang(s, i); thud(i); liftSay(i, s); if (G.place === 'world' && !S.sawLoad && (G.loadTip = (G.loadTip || 0) + 1) < 4) { $('hint').innerHTML = `<b>${padPrompts() ? btn('B') : 'I'}</b> to see and sort what you carry`; $('hint').style.opacity = 1; G.hintT = 8; } return true;
}

/* ---- on the ground ---- */
function clearSpot() { // a free bit of ground at his feet, in front first, never through a wall
  for (const r of [1.8, 1.25, 2.7]) for (const a of [0, .8, -.8, 1.5, -1.5, 2.2, -2.2]) {
    const ux = Math.sin(P.yaw + a), uz = Math.cos(P.yaw + a), x = P.x + ux * r, z = P.z + uz * r, q = { x, z, y: P.y }; collide(q, .45); if (Math.hypot(q.x - x, q.z - z) > .3 || things.some(o => !o.done && Math.hypot(o.x - x, o.z - z) < 1.05)) continue;
    if (!P.ride && Math.abs(groundY(x, z) - P.y) > 1.3 || castWorld(P.x, P.y + 1, P.z, ux, 0, uz, r + .4, false) < r + .3) continue; return { x, z };
  } return { x: P.x + Math.sin(P.yaw) * .6, z: P.z + Math.cos(P.yaw) * .6 };
}
function setDown(i) { const q = clearSpot(), o = leftHere(spawnBig(i, q.x, q.z)); o.g.visible = true; return o; }
function leftHere(o) { o.left = true; if (o.sv && o.sv[0] === 'b') o.sv = ['b', o.sv[1], 1]; return o; } // he put it there himself: his map remembers
const heapGeos = {}; function heapMesh(bag) { // what a small pile of salvage looks like
  const n = SALV.map(k => Math.min(3, bag[k] || 0)), id = n.join(''), at = [[0, 0], [.3, .12], [-.26, .2], [.08, -.32], [-.34, -.16], [.36, -.22], [.02, .36], [-.12, -.02], [.2, .4], [-.42, .1], [.44, .06], [-.2, -.4]]; let j = 0;
  if (!heapGeos[id]) { const k = new Kit(); SALV.forEach((t, a) => { for (let i = 0; i < n[a]; i++) { const [x, z] = at[j++], up = t === 'tape'; k.add(itemGeo[t].clone(), x, up ? .07 + .13 * (i === 2) : .13, z, up ? 0 : X90, 0, up ? .05 : j * 1.3); } }); heapGeos[id] = k.geo(); }
  const m = new Mesh(heapGeos[id], ironMat); m.castShadow = true; return m;
}
function bundle(bag, x, z) { // salvage put down on purpose stays put until it is picked up on purpose
  const g = new Group(), h = new Mesh(haloGeo, haloMat), b = {}; for (const k of SALV) if (bag[k] > 0) b[k] = bag[k]; h.position.y = 1.4; g.add(heapMesh(b), h);
  return addThing({ kind: 'pack', sv: ['g', b], bag: b, x, z, g, label: 'Pick up ' + bagWords(b), dur: .3, use(o) { takeBundle(o); say(bagWords(o.bag).toUpperCase(), '', 1.4, 'var(--amber)'); } });
}
function takeBundle(o) { for (const k in o.bag) P.bag[k] += o.bag[k]; takeThing(o); audio.get(); dressBag(); }
function putSalvage(k, n) { // onto the pile already at his feet, if there is one
  n = Math.min(n, P.bag[k]); if (n < 1) return null; P.bag[k] -= n; dressBag(); const o = things.find(o => o.kind === 'pack' && Math.hypot(o.x - P.x, o.z - P.z) < 3.4), q = o || clearSpot(), b = { ...(o ? o.bag : {}) }; b[k] = (b[k] || 0) + n; if (o) takeThing(o); const p = bundle(b, q.x, q.z); p.g.visible = true; return p;
}
function dropBig() { // in a hurry: one thing, and it lands how it lands
  const s = ['hand', 'back', 'rack', 'hipl', 'hipr'].find(s => P[s]); if (!s) return say('NOTHING TO DROP', '', .9, 'var(--bone)'); const i = unload(s); setDown(i); audio.play('drop', { gain: P.quiet ? .35 : .6 }); noise(P.x, P.z, P.quiet ? 14 : 24); say(itemName(i).toUpperCase(), 'Dropped.', 1.1, 'var(--bone)');
}
const nearThings = () => G.place !== 'world' ? [] : things.filter(o => !o.done && !o.ride && (o.kind === 'big' || o.kind === 'pack') && Math.hypot(o.x - P.x, o.z - P.z) < 5.5 && Math.abs(o.y - P.y) < 3.5 && (() => { const dx = o.x - P.x, dz = o.z - P.z, l = Math.hypot(dx, dz); return l < 1.6 || castWorld(P.x, P.y + 1.1, P.z, dx / l, 0, dz / l, l, false) > l - .7; })()).sort((a, b) => Math.hypot(a.x - P.x, a.z - P.z) - Math.hypot(b.x - P.x, b.z - P.z)).slice(0, 8);

/* ---- a second weapon ---- */
const spares = () => mounts().filter(m => P[m] && P[m].k === 'wpn');
function swapGun(s) { // the one in use and the one on that mount change places
  const l = spares(); if (!l.length) return false; s = s || l.find(m => MNT.indexOf(m) > MNT.indexOf(P.swapAt)) || l[0]; const i = unload(s), old = S.gun; S.gun = i.t; hang(s, { k: 'wpn', t: old }); P.swapAt = l.length > 1 ? s : null; holdGun(S.gun); return true;
}
function quickSwap() { if (G.place !== 'world' || P.held || P.zip || P.tear || P.rig || G.t < (P.swapT || 0) || !swapGun()) return; P.swapT = G.t + .3; P.fireT = Math.max(P.fireT, .5); audio.play('stow', { gain: .3 }); audio.play('draw', { gain: .5, delay: .16 }); if (P.aim > .3) P.aimHold = Math.max(P.aimHold, .4); say(GUN[S.gun].n.toUpperCase(), '', .9, 'var(--bone)'); }

/* ---- small things show on him too: rolls of tape on the hip chain, cells across the small of the back ---- */
const belt = { sig: '', iron: null, glow: null, tape: null, lit: hot(0xffb030, 1.15) }, beltGeo = {};
function dressBag() {
  const n = SALV.map(k => Math.min(k === 'cell' ? 4 : k === 'tape' ? 4 : k === 'scrap' ? Math.ceil(P.bag[k] / 6) : 2, P.bag[k])), sig = n.join(''); if (sig === belt.sig) return; belt.sig = sig; const B = golem.B, mk = (k, mat, p) => { const m = new Mesh(new THREE.BufferGeometry(), mat); m.frustumCulled = false; m.castShadow = true; p.add(m); return m; };
  if (!belt.iron) { belt.iron = mk('iron', ironMat, B.hips); belt.glow = mk('glow', belt.lit, B.hips); belt.tape = mk('tape', ironMat, B.chain); belt.glow.castShadow = false; }
  if (!beltGeo[sig]) { const r0 = rnd, [t, c, s, e, f] = n, a = new Kit(), g = new Kit(), r = new Kit(); for (let i = 0; i < t; i++) r.add(itemGeo.tape.clone().scale(.44, .5, .44), .02 + (i % 2) * .012, -.36 - i * .062, .012, .12 * (i % 2 ? 1 : -1), i, .1);
    for (let i = 0; i < e; i++) { const x = (i - (e - 1) / 2) * .118; a.add(itemGeo.cell.clone().scale(.36, .36, .36), x, .02, -.4 - .012 * Math.cos(x * 9), .1); g.add(prep(new THREE.CylinderGeometry(.047, .047, .074, 12, 1, true), 0xffffff), x, .02, -.4 - .012 * Math.cos(x * 9), .1); }
    for (let i = 0; i < c; i++) a.add(itemGeo.coil.clone().scale(.42, .42, .42), .32 + i * .012, -.02 - i * .1, -.3 - i * .02, 0, .5, X90 - .2); for (let i = 0; i < s; i++) a.add(itemGeo.sensor.clone().scale(.44, .44, .44), -.3 - i * .1, .02, -.33 + i * .05, .15, 0, .1 - i * .2); for (let i = 0; i < Math.min(3, f); i++) a.add(itemGeo.scrap.clone().scale(.62, .62, .62), -.04 + (i - 1) * .16, -.16 - (i % 2) * .05, -.42, .3, i * 1.7, i); beltGeo[sig] = [a, g, r].map(k => k.l.length ? k.geo() : null); rnd = r0; }
  [belt.iron, belt.glow, belt.tape].forEach((m, i) => { m.visible = !!beltGeo[sig][i]; if (m.visible) m.geometry = beltGeo[sig][i]; });
}

/* ---- packing at home, and settling up afterwards ----
   What he packs stays on the shelves' books until the trip is over, so nothing is lost if the game stops half way. */
const freeOf = (k, t) => (k === 'part' ? S.parts[t] : k === 'wpn' ? +S.guns.includes(t) - (S.gun === t) : k === 'odd' ? +(S.odd === t) : k === 'up' ? +(S.tools.includes(t) && !S.on.includes(t)) : S.stash[t] - P.bag[t]) - worn().filter(i => i.k === k && i.t === t).length;
function packOn() { // hang on him whatever he was told to take, as far as the shelves have it
  strip(); for (const k of ['tape', 'coil', 'sensor']) P.bag[k] = Math.min(S.pack[k], S.stash[k]); P.bag.cell = P.bag.scrap = 0; /* scrap stays at the bench */ for (const s of mounts()) { const i = S.pack.on[s]; if (i && fits(i, s) && freeOf(i.k, i.t) > 0) hang(s, { k: i.k, t: i.t }); }
  if (S.odd && S.pack.home !== S.odd) { const o = { k: 'odd', t: S.odd }, s = S.pack.at && !P[S.pack.at] && fits(o, S.pack.at) ? S.pack.at : slotFor(o); if (s) hang(s, o); } dressBag();
}
function packSave() { const on = {}; let odd = null; for (const s of mounts()) if (P[s]) { if (P[s].k === 'odd') odd = s; else on[s] = P[s]; } if (!framed() && S.pack.on.rack) on.rack = S.pack.on.rack; S.pack.on = on; S.pack.home = S.odd && !odd ? S.odd : null; S.pack.at = odd; save(); }
function armWith(t) { // at home: this one in his hands. If it was packed as a spare, the other takes its place
  if (t === S.gun) return; const s = MNT.find(m => P[m] && P[m].k === 'wpn' && P[m].t === t), old = S.gun; S.gun = t; if (s) hang(s, { k: 'wpn', t: old }); holdGun(t); packSave();
}
function settle(how) { // 'home', 'taken' by the Choir, or 'left' with nothing
  const out = S.out || { gun: S.gun, took: [] }, on = worn(), all = [{ k: 'wpn', t: S.gun }, ...on], guns = all.filter(i => i.k === 'wpn').map(i => i.t), had = [{ k: 'wpn', t: out.gun }, ...out.took], fresh = all.filter(i => { const n = had.findIndex(h => same(h, i)); if (n >= 0) had.splice(n, 1); return n < 0; }); S.out = null;
  for (const i of out.took) if (i.k === 'part') S.parts[i.t] = Math.max(0, S.parts[i.t] - 1); const gone = [out.gun, ...out.took.filter(i => i.k === 'wpn').map(i => i.t)], keep = S.guns.filter(g => !gone.includes(g));
  if (how === 'home') { for (const s in S.pack.on) { const i = S.pack.on[s]; if (i.k === 'wpn' && i.t === S.gun) S.pack.on[s] = { k: 'wpn', t: out.gun }; } for (const i of on) if (i.k === 'odd') S.odd = i.t; else if (i.k === 'part') S.parts[i.t]++; else if (i.k === 'up' && !S.tools.includes(i.t)) { S.tools.push(i.t); if (S.on.length < toolSlots()) S.on.push(i.t); } keep.push(...guns); }
  else if (how === 'left') { if (guns.includes(out.gun)) keep.push(out.gun); S.gun = out.gun; }
  S.guns = ['rifle', ...new Set(keep.filter(g => g !== 'rifle'))]; if (!S.guns.includes(S.gun)) S.gun = 'rifle'; return { guns: guns.filter(g => g !== 'rifle'), on, fresh, lost: had.filter(i => i.t !== 'rifle') }; // fresh: not what he set out with. lost: what he set out with and has not got
}
