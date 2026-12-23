/* ---------- 11j. A trip that waits for you. ----------
   While you are out, the trip is written down every so often and whenever the game closes. Starting the game again
   puts you back where you stood. What was hunting you has lost the trail, but the Choir is as awake as you left it. */
const TRIP_G = ['t', 'kills', 'hits', 'shots', 'patches', 'threat', 'top', 'floor', 'towers', 'echoOut', 'huntT', 'region', 'seed', 'toldWet', 'toldGlass', 'toldArr', 'toldBore', 'toldRows', 'toldLock', 'toldBone', 'heartUsed', 'toldStir'];
function tripSave() {
  if (G.place !== 'world' || !['play', 'pause', 'rig', 'atlas', 'panel', 'load', 'ride'].includes(G.mode)) return false; knownSave(); const r1 = v => Math.round(v * 10) / 10, on = RIDE.on ? portStep(G.region) : null;
  store.set('trip', { v: 1, at: Date.now(), g: TRIP_G.map(k => G[k]), p: on ? [r1(on[0]), r1(on[2]), on[3], on[4], .12, P.core, P.side] : [r1(P.x), r1(P.z), P.yaw, cam.yaw, cam.pitch, P.core, P.side], sub: IDS.map(id => { const s = subs.s[id]; return [s.base, s.patch, s.hold || 0].map(r1); }), bag: P.bag, back: P.back || null, hand: P.hand || null, on: { rack: P.rack || null, hipl: P.hipl || null, hipr: P.hipr || null }, gun: S.gun, shards: P.shards, wait: P.toolT, far: farSave(),
    met: SITES.filter(s => s.met).map(s => s.id), nodes: SITES.filter(s => s.nodes).map(s => [s.id, s.nodes.map(n => n.hp)]), things: things.filter(o => o.sv && !o.ride).map(o => [r1(o.x), r1(o.z), o.done && o.kind === 'crate' ? 1 : 0, ...o.sv]), drops: drops.map(d => [r1(d.x), r1(d.z), d.type]), seen: hud.seen.flatMap(c => [c.x / CELL, c.z / CELL]) }); return true;
}
const tripDrop = () => store.set('trip', null), tripWaiting = () => { const t = store.get('trip', null); return t && t.v === 1 && DROPS[t.g[TRIP_G.indexOf('region')]] ? t : null; };
function tripLoad(t) {
  clearRun(); G.place = 'world'; G.mode = 'play'; document.body.classList.remove('home'); TRIP_G.forEach((k, i) => { if (t.g[i] !== null && t.g[i] !== undefined) G[k] = t.g[i]; }); if (t.gun) S.gun = t.gun; else S.odd = null; S.out ||= { gun: S.gun, took: [] }; rnd = mulberry(G.seed);
  [P.x, P.z, P.yaw, cam.yaw, cam.pitch, P.core, P.side] = t.p; if (portD(P.x, P.z) < 10 && portD.u < portD.q.um + .6) [P.x, , P.z, P.yaw, cam.yaw] = portStep(G.region); /* a trip from before there were tunnels: where he stood is rock now */ P.y = groundY(P.x, P.z); IDS.forEach((id, i) => { const s = subs.s[id]; [s.base, s.patch, s.hold] = t.sub[i]; }); subs.emit('reset'); applyDamageLook(false); Object.assign(P.bag, t.bag); P.shards = t.shards.slice(); Object.assign(P.toolT, t.wait);
  hud.seen = []; hud.key.clear(); for (let i = 0; i < t.seen.length; i += 2) { const x = t.seen[i] * CELL, z = t.seen[i + 1] * CELL, k = t.seen[i] + ',' + t.seen[i + 1]; hud.key.add(k); hud.seen.push({ k, x, z, hi: mesa(x, z) > .3, gr: lifeAt(x, z) > .45 }); }
  syncBloom(); bloomed = S.wardens.length; chunkQ = []; stream.i = null; stream(true); holdGun(S.gun); fitTools(golem, S.on); siteThings();
  for (const [x, z, done, k, a, b] of t.things) { if (k === 'c') { const o = crate(x, z, a, b); if (done) { o.done = true; o.g.children[1].visible = false; } } else if (k === 'b') { const o = spawnBig(a, x, z); if (b) leftHere(o); } else if (k === 's') { if (!S.shards.includes(a)) shardThing(a, x, z); } else if (k === 'n') noteThing(a, x, z); else if (k === 'g') bundle(a, x, z); } for (const [x, z, k] of t.drops) dropSalvage(x, z, k);
  if (!t.far) scatterLoot(s => s.bay);
  for (const s of SITES) { s.met = t.met.includes(s.id); const q = t.nodes.find(n => n[0] === s.id); if (q && s.nodes) s.nodes.forEach((n, i) => { n.hp = q[1][i] ?? n.hp; n.m.visible = n.hp > 0; }); }
  TRIP_G.forEach((k, i) => { if (t.g[i] !== null && t.g[i] !== undefined) G[k] = t.g[i]; }); farLoad(t.far); for (const s of MNT) { const i = t[s] || t.on && t.on[s]; if (i && fits(i, s)) hang(s, i); else if (i && !carry(i)) setDown(i); } if (S.echo && !pools.Echo.length) new Echo(0, 0).recycle(); spawnGiants(); setLamps(); stepDoors(0); cartOut(G.region); G.lull = G.t + 20; G.lk = G.kills; P.inv = 2; anim.play('wake'); hint(12);
  say('STILL OUT HERE', 'What was following you has lost the trail. The Choir has not gone back to sleep.', 4.5, 'var(--amber)'); G.dirT = 6;
}
let tripT = 40; function stepTrip(dt) { if (G.place !== 'world' || G.mode !== 'play') return; if ((tripT -= dt) < 0) { if (P.held || G.fight > .3) { tripT = 4; return; } tripT = 40; tripSave(); } }
for (const n of ['pagehide', 'beforeunload']) addEventListener(n, tripSave); document.addEventListener('visibilitychange', () => { if (document.hidden) tripSave(); });

/* The graphics card gave up: back to High, and start again. A trip is kept. */
function tooMuch(e) { if (!gfx().tex) return; e.preventDefault(); settings.gfx = 'high'; store.set('settings', settings); try { tripSave(); } catch (x) { /* nothing to keep */ } setTimeout(() => location.reload(), 400); }
function applyGfx(redo) {
  const g = gfx(), was = applyGfx.was; applyGfx.was = g; if (was !== g) paceRange(); tune(); if (g.tex) canvas.addEventListener('webglcontextlost', tooMuch, { once: true });
  if (redo && was && (was.near !== g.near || was.dense !== g.dense) && G.place === 'world') { for (const [k, c] of chunks) { world.remove(c); c.children[0].geometry.dispose(); c.children.forEach(m => m.isInstancedMesh && m.dispose()); chunks.delete(k); } chunkQ = []; stream.i = null; stream(true); }
}
