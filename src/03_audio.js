/* ---------- 3. ErosionAudioEngine ----------
   voice > distance lowpass > gain > pan (width collapses) > world bus, plus a send into two generated rooms
   world bus > splitter > [L: lowpass + gain] [R: lowpass + gain] > merger > compressor > out
   so a dead ear removes that channel for everything in the world. */
const BANK = {};
class ErosionAudioEngine {
  constructor() { this.ctx = null; this.width = 1; this.ear = { l: 1, r: 1 }; this.recent = {}; this.voices = 0; this.bufs = {}; this.room = 0; this.beat = 0; this.nextBeat = 0; this.heat = 0; this.bellT = 6; this.ambT = 5; this.beds = {}; }
  start() {
    if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {}); return; }
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return; const c = this.ctx = new AC(); this.build(c); this.erode();
  }
  build(c) {
    this.master = c.createGain(); this.master.gain.value = settings.vol; const comp = c.createDynamicsCompressor(); comp.threshold.value = -15; comp.ratio.value = 4.5; comp.attack.value = .004; comp.release.value = .16; this.master.connect(comp).connect(c.destination);
    this.world = c.createGain(); this.world.channelCount = 2; this.world.channelCountMode = 'explicit'; const split = c.createChannelSplitter(2), merge = c.createChannelMerger(2); this.world.connect(split); merge.connect(this.master); this.ch = {};
    ['l', 'r'].forEach((k, i) => { const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 18000; const g = c.createGain(); split.connect(lp, i); lp.connect(g).connect(merge, 0, i); this.ch[k] = { lp, g }; });
    for (const k in BANK) this.bufs[k] = BANK[k].map(d => { const b = c.createBuffer(1, d.length, SR); b.copyToChannel(d, 0); return b; });
    /* rooms: an open valley with cliff echoes, and a riveted steel hall */
    const ir = (sec, dec, dark, taps) => { const n = Math.floor(sec * c.sampleRate), b = c.createBuffer(2, n, c.sampleRate); for (let k = 0; k < 2; k++) { const d = b.getChannelData(k); let y = 0; for (let i = 0; i < n; i++) { const t = i / c.sampleRate, a = dark * Math.exp(-t * 1.5); y += a * ((Math.random() * 2 - 1) - y); d[i] = y * Math.exp(-t * dec) * Math.min(1, t * 60); } for (const [t, g] of taps) { const at = Math.floor((t + k * .013) * c.sampleRate); for (let i = 0; i < 1800 && at + i < n; i++) d[at + i] += (Math.random() * 2 - 1) * g * Math.exp(-i / 420); } } return b; };
    this.sends = [[ir(3.2, 1.9, .2, [[.19, .3], [.37, .22], [.66, .15], [1.1, .08]]), .5], [ir(1.9, 3, .55, [[.021, .5], [.043, .4], [.071, .3]]), .75]].map(([b, g]) => { const i = c.createGain(), v = c.createConvolver(), o = c.createGain(); v.buffer = b; o.gain.value = g; i.connect(v).connect(o).connect(this.world); i.gain.value = 0; return i; }); this.send = c.createGain(); this.sends.forEach(s => this.send.connect(s));
    { const d = c.createDelay(1), f = c.createGain(), l = c.createBiquadFilter(), o = this.pitG = c.createGain(); d.delayTime.value = .43; f.gain.value = .46; l.type = 'lowpass'; l.frequency.value = 1900; o.gain.value = 0; this.send.connect(d); d.connect(l).connect(f).connect(d); l.connect(o).connect(this.world); } // the Borehole answers
    this.music = c.createGain(); this.music.gain.value = .55; this.music.connect(this.world); this.music.connect(this.send);
    const n = c.sampleRate * 3, nb = this.noise = c.createBuffer(1, n, c.sampleRate), d = nb.getChannelData(0); for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
    const cb = c.createBuffer(1, n, c.sampleRate), e = cb.getChannelData(0); let v = 0; for (let i = 0; i < n; i++) { if (Math.random() < .0007) v = mr(-1, 1); v *= .93; e[i] = v + (Math.random() - .5) * .05; }
    ['l', 'r'].forEach((k, i) => { const s = c.createBufferSource(); s.buffer = cb; s.loop = true; const g = c.createGain(), p = c.createStereoPanner(); g.gain.value = 0; p.pan.value = i ? 1 : -1; s.connect(g).connect(p).connect(this.master); s.start(0, i * 1.3); this.ch[k].crackle = g.gain; });
    this.wind = this.bedNoise('bandpass', 300, .7); this.gust = this.bedNoise('bandpass', 900, 3); this.roar = this.bedNoise('lowpass', 150, 1); this.hush = this.bedNoise('highpass', 5200, .5); this.pour = this.bedNoise('highpass', 1500, .4); this.drum = this.bedNoise('bandpass', 560, .6);
    for (const [k, dest] of [['gravel'], ['scrape'], ['motor'], ['hover'], ['weld'], ['engine'], ['holo'], ['patter'], ['choirU', 1], ['choirO', 1], ['choirA', 1], ['bow', 1], ['rail'], ['railm']]) this.bed(k, dest ? this.music : this.world); this.bed('choirO', this.music, 'choirO2'); this.bed('bow', this.music, 'bow2');
  }
  bedNoise(type, f, q) { const c = this.ctx, s = c.createBufferSource(), b = c.createBiquadFilter(), g = c.createGain(), p = c.createStereoPanner(); s.buffer = this.noise; s.loop = true; b.type = type; b.frequency.value = f; b.Q.value = q; g.gain.value = 0; s.connect(b).connect(g).connect(p).connect(this.world); s.start(0, Math.random() * 2); return { g: g.gain, f: b.frequency, p: p.pan }; }
  bed(k, dest, as = k) { if (!this.bufs[k]) return; const c = this.ctx, s = c.createBufferSource(), g = c.createGain(), p = c.createStereoPanner(); s.buffer = this.bufs[k][0]; s.loop = true; g.gain.value = 0; s.connect(g).connect(p).connect(dest); s.start(0, Math.random()); this.beds[as] = { g: g.gain, r: s.playbackRate, p: p.pan }; }
  set(b, gain, rate, pan, k = .12) { if (!b || !Number.isFinite(gain + (rate || 0) + (pan || 0))) return; const t = this.ctx.currentTime; b.g.setTargetAtTime(gain, t, k); if (rate) b.r.setTargetAtTime(rate, t, k); if (pan !== undefined) b.p.setTargetAtTime(clamp(pan, -1, 1), t, k); }
  /* Read ear damage and rebuild the hearing model. */
  erode() {
    const l = this.ear.l = 1 - subs.sev('ear_l'), r = this.ear.r = 1 - subs.sev('ear_r'); this.width = Math.min(l, r) * .85 + .15 * Math.max(l, r); if (!this.ctx) return; const t = this.ctx.currentTime;
    for (const [k, q] of [['l', l], ['r', r]]) { this.ch[k].lp.frequency.setTargetAtTime(320 * Math.pow(56, q), t, .1); this.ch[k].g.gain.setTargetAtTime(.14 + .86 * q, t, .1); this.ch[k].crackle.setTargetAtTime(q > .97 ? 0 : (1 - q) * .09, t, .1); }
  }
  /* World position > pan, distance gain, and how well the ear on that side still hears it. */
  at(x, z, reach = 30) { const dx = x - cam.x, dz = z - cam.z, d = Math.hypot(dx, dz) || 1, side = (dx * Math.cos(cam.yaw) - dz * Math.sin(cam.yaw)) / d, q = side < 0 ? this.ear.l : this.ear.r; return { d, pan: side * this.width * Math.min(1, d / 3), gain: clamp(1 - d / reach) ** 1.7, hear: lerp(1, q, Math.min(1, Math.abs(side) * 1.6)) }; }
  sand(k, near) { this.sandK = k; if (!this.ctx) return; if (!this.sandN) { const c = this.ctx, b = c.createBufferSource(), n = c.createBuffer(1, c.sampleRate * 3, c.sampleRate), d = n.getChannelData(0); let q = 0; for (let i = 0; i < d.length; i++) { q = q * .6 + (Math.random() * 2 - 1) * .4; d[i] = q; } b.buffer = n; b.loop = true; const f = c.createBiquadFilter(), g = c.createGain(); f.type = 'bandpass'; f.Q.value = .5; f.frequency.value = 300; g.gain.value = 0; b.connect(f).connect(g).connect(this.master || this.world); b.start(); this.sandN = { f, g }; this.sandV = 0; } const v = Math.max(near * .1, k * .42); if (Math.abs(v - this.sandV) > .008) { this.sandV = v; this.sandN.g.gain.setTargetAtTime(v, this.ctx.currentTime, .4); this.sandN.f.frequency.setTargetAtTime(280 + 1100 * k, this.ctx.currentTime, .5); } }
  pit(k) { if (this.pitG && Math.abs((this.pitK || 0) - k) > .02) { this.pitK = k; this.pitG.gain.setTargetAtTime(k * 1.5, this.ctx.currentTime, .3); } }
  /* One voice. x,z place it in the world; without them it belongs to the brute. */
  play(k, { x, z, reach = 45, gain = .5, rate = 1, vary = .05, pan = 0, wet = .3, lp = 0, delay = 0, dest } = {}) {
    const bs = this.bufs[k]; if (!this.ctx || !bs || this.ctx.state !== 'running') return; const c = this.ctx, now = c.currentTime; let cut = lp || 18000; if (x !== undefined) { const s = this.at(x, z, reach); gain *= s.gain * s.hear * (1 - .72 * (this.sandK || 0)); pan = s.pan; cut = Math.min(cut, 900 + 17000 * Math.pow(1 - clamp(s.d / reach), 1.6)); wet += .6 * clamp(s.d / reach); }
    if (gain < .004 || this.voices > 44) return; const r = this.recent[k] || (this.recent[k] = []); while (r.length && now - r[0] > .06) r.shift(); if (r.length > 2) return; r.push(now);
    const s = c.createBufferSource(), g = c.createGain(), p = c.createStereoPanner(); s.buffer = pick(bs); s.playbackRate.value = rate * mr(1 - vary, 1 + vary); g.gain.value = gain; p.pan.value = clamp(pan, -1, 1); let n = s; if (cut < 16000) { const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = cut; f.Q.value = .4; n = s.connect(f); } n.connect(g).connect(p).connect(dest || this.world); if (wet > .02) { const w = c.createGain(); w.gain.value = wet; p.connect(w).connect(this.send); } this.voices++; s.onended = () => { this.voices--; p.disconnect(); }; s.start(now + delay); return s;
  }
  step(left, sev, hard = 1, plate) { const pan = left ? -.22 : .22; this.play(plate ? 'stepPlate' : 'stepAsh', { gain: .42 * hard, pan, wet: plate ? .4 : .14, vary: .08 }); this.play('servo', { gain: .07 + .07 * sev, pan, rate: 1 - sev * .25, vary: .12, wet: .1 }); if (sev > .3) this.play('ping', { gain: .1 * sev, pan, rate: .7 }); }
  shot(id = 'rifle') { this.play(id, { gain: { rifle: .5, riveter: .68, longbolt: .55, arc: .55 }[id], pan: .06, wet: { rifle: .5, riveter: .7, longbolt: .35, arc: .6 }[id], vary: .03 }); }
  dry() { this.play('dry', { gain: .3 }); }
  swing(big) { this.play('whoosh', { gain: big ? .55 : .4, rate: big ? .75 : 1 }); this.play('servo', { gain: .16, rate: .8 }); }
  clang(x, z, big) { this.play(big ? 'clang' : 'ping', { x, z, gain: big ? .75 : .4 }); }
  growl(x, z) { this.play('growl', { x, z, reach: 55, gain: .6 }); } shriek(x, z) { this.play('lcall', { x, z, reach: 220, gain: 1, wet: .6 }); } chirp(x, z) { this.play('lure', { x, z, reach: 80, gain: .6 }); }
  cue(x, z, kind) { const s = this.at(x, z, 40); this.play({ legs: 'tellLegs', arms: 'tellArms', head: 'tellHead' }[kind], { x, z, reach: 40, gain: .85 * s.hear }); }
  lunge(x, z) { this.play('lunge', { x, z, reach: 40, gain: .8 }); }
  wreck(x, z) { this.play('wreck', { x, z, reach: 70, gain: .9 }); }
  boom(x, z) { this.play('cannon', { gain: .85, wet: .9 }); if (x !== undefined) this.play('boom', { x, z, reach: 200, gain: 1, wet: .8, delay: .08 }); }
  hurt(id) { this.play('hurt', { gain: .8, wet: .3 }); if (id && id.startsWith('ear') && this.ctx) { const p = id === 'ear_l' ? -1 : 1, c = this.ctx, o = c.createOscillator(), g = c.createGain(), pn = c.createStereoPanner(); o.frequency.value = 5600; pn.pan.value = p; g.gain.setValueAtTime(.07, c.currentTime); g.gain.exponentialRampToValueAtTime(.0001, c.currentTime + 3); o.connect(g).connect(pn).connect(this.master); o.start(); o.stop(c.currentTime + 3); } }
  get() { this.play('pick', { gain: .42, wet: .15 }); } tape() { this.play('tape', { gain: .5, wet: .1 }); } fixed() { this.play('ratchet', { gain: .5 }); } ui(k = 'uiMove') { this.play(k, { gain: .3, wet: 0, vary: 0, dest: this.master }); }
  swell(st) { this.play('ghorn', { gain: .3 + .1 * st, rate: 1.5 - st * .14, vary: 0, wet: .9, lp: 900 + st * 500 }); }
  speak(i) { this.play('say' + i, { gain: .62, wet: 1, vary: 0, rate: .94 }); }
  /* Called every frame with everything the beds need to know. */
  frame(s) {
    if (!this.ctx || this.ctx.state !== 'running') return; const t = this.ctx.currentTime, set = (g, v, k = .2) => Number.isFinite(v) && g.setTargetAtTime(v, t, k), inn = s.indoor;
    set(this.sends[0].gain, s.home ? 0 : 1 - inn, .3); set(this.sends[1].gain, s.home ? .8 : inn, .3);
    set(this.wind.g, s.home ? .012 : (.1 + .05 * Math.sin(t * .31) + .16 * s.storm) * (1 - .6 * inn), .5); set(this.wind.f, 260 + 120 * Math.sin(t * .23) + 260 * s.storm, .5); set(this.gust.g, s.home ? 0 : Math.max(0, Math.sin(t * .47) * Math.sin(t * .19) - .2 + s.storm * .6) * .1 * (1 - .7 * inn), .4); set(this.gust.f, 700 + 500 * Math.sin(t * .7), .4); set(this.gust.p, .7 * Math.sin(t * .13) * this.width, .4); set(this.hush.g, s.storm * .035 * (1 - .6 * inn), .5); set(this.roar.g, s.furnace * .5 + (s.home ? .09 : 0), .4);
    set(this.pour.g, s.rain * .05 * (1 - .72 * inn), .6); set(this.drum.g, s.rain * .16 * inn, .6); this.set(this.beds.patter, s.rain * (.045 + .13 * inn), inn > .5 ? .8 : 1, 0, .6);
    this.set(this.beds.motor, .03 + .035 * clamp(s.speed / 8) + .03 * (1 - s.integ), .72 + .5 * clamp(s.speed / 8) + (1 - s.integ) * .1 * Math.sin(t * 7)); this.set(this.beds.scrape, s.drag * .22, .8 + s.speed * .06, 0, .05); this.set(this.beds.gravel, s.drag * .1 + (s.speed > 7 ? .05 : 0), 1, 0, .06);
    for (const [k, e, reach, g] of [['hover', s.mender, 34, .3], ['weld', s.weld, 26, .35], ['engine', s.hauler, 95, .5]]) { const q = e ? this.at(e.x, e.z, reach) : null; this.set(this.beds[k], q ? q.gain * q.hear * g : 0, 1, q ? q.pan : undefined); }
    this.score(t, s); this.life(t, s);
  }
  /* Adaptive score in D minor: silence and one bell while they sleep, the whole Choir when they sing. */
  score(t, s) {
    const st = s.stage, dt = Math.min(.1, t - (this.lt || t)); this.lt = t; this.heat = damp(this.heat, s.fight, s.fight > this.heat ? 1.6 : .35, dt); const h = this.heat, bar = Math.floor(this.beat / 16), root = [1, 1, .8409, .8909, 1, .7492, .8409, .9439][bar % 8], home = s.home; this.root = root;
    this.set(this.beds.bow, home ? .05 : .035 + .03 * st + .09 * h, root, 0, .5); this.set(this.beds.bow2, home ? .03 : st > 0 || h > .2 ? .025 + .02 * st + .06 * h : 0, root * 1.4983, 0, .5); this.set(this.beds.choirU, home ? .035 : [.0, .035, .06, .07, .08][st], root * .5, .1, 1.2); this.set(this.beds.choirO, home ? 0 : [0, 0, .04, .075, .11][st] * (.7 + .3 * Math.sin(t * .5)), root, -.35 * this.width, 1); this.set(this.beds.choirO2, home ? 0 : [0, 0, 0, .06, .1][st] * (.7 + .3 * Math.sin(t * .37)), root * 1.1892, .35 * this.width, 1); this.set(this.beds.choirA, home ? 0 : st > 3 ? .1 + .05 * Math.sin(t * .8) : 0, root * 1.4983, 0, 1);
    this.bellT -= dt; if (this.bellT < 0) { this.bellT = home ? mr(3.5, 7) : mr(6, 15) + h * 20; const n = pick([1, 1.1892, 1.4983, 1.7818, 2, .7492]); this.play('bell', { gain: home ? .16 : .13, rate: n, vary: 0, wet: .9, pan: mr(-.5, .5), dest: this.music }); if (Math.random() < .5) this.play('bell', { gain: .1, rate: n * pick([1.4983, .8909, 1.1225]), vary: 0, wet: .9, delay: .62, dest: this.music }); }
    if (t > this.nextBeat) { const b = this.beat++ % 16; this.nextBeat = Math.max(t, this.nextBeat) + .205 - .012 * st; if (h > .12) { const big = [0, 6, 10].includes(b) || (h > .75 && b === 13), sm = h > .4 && (b % 2 === 0 || h > .8); if (big) this.play('drum', { gain: .42 * Math.min(1, h + .25), rate: b ? 1 : .8, vary: .02, wet: .45, dest: this.music }); else if (sm) this.play('drum', { gain: .13 * h, rate: 1.7, wet: .3, pan: b % 4 ? .4 : -.4, dest: this.music }); if (h > .55 && b === 8) this.play('anvil', { gain: .2 * h, rate: root, vary: 0, wet: .6, dest: this.music }); } }
  }
  /* The valley makes noises of its own, somewhere you are not. */
  life(t, s) { if (t < this.ambT || s.home) return; this.ambT = t + mr(4, 13) - s.stage * 1.1; const a = mr(TAU), d = mr(20, 60), x = P.x + Math.cos(a) * d, z = P.z + Math.sin(a) * d, r = Math.random(); if (s.indoor > .5 || r < .4) this.play('creak', { x, z, reach: 95, gain: .3, wet: .7, rate: mr(.6, 1.1) }); else if (r < .7) this.play('farhit', { x, z, reach: 120, gain: .4, wet: .9 }); else if (r < .85 && s.stage) this.play('growl', { x, z, reach: 110, gain: .3, wet: 1, rate: .8 }); else this.play('clang', { x, z, reach: 100, gain: .14, wet: 1, rate: mr(.5, .8) }); }
  mute(on) { if (this.ctx) this.master.gain.setTargetAtTime(on ? 0 : settings.vol, this.ctx.currentTime, .08); }
}
const audio = new ErosionAudioEngine();
