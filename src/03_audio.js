/* ---------- 3. ErosionAudioEngine ----------
   source > StereoPanner (width collapses) > world bus > splitter
     > [L: lowpass + gain] [R: lowpass + gain] > merger > compressor > out
   so a dead ear removes that channel for everything in the world. */
class ErosionAudioEngine {
  constructor() { this.ctx = null; this.width = 1; this.ear = { l: 1, r: 1 }; }
  start() {
    if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {}); return; }
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
    const c = this.ctx = new AC();
    this.master = c.createGain(); this.master.gain.value = settings.vol;
    const comp = c.createDynamicsCompressor(); comp.threshold.value = -16; comp.ratio.value = 5;
    this.master.connect(comp).connect(c.destination);
    this.world = c.createGain(); this.world.channelCount = 2; this.world.channelCountMode = 'explicit';
    const split = c.createChannelSplitter(2), merge = c.createChannelMerger(2); this.world.connect(split); merge.connect(this.master);
    this.ch = {};
    ['l', 'r'].forEach((k, i) => {
      const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 18000; const g = c.createGain();
      split.connect(lp, i); lp.connect(g).connect(merge, 0, i); this.ch[k] = { lp, g };
    });
    // Noise and crackle beds
    const n = c.sampleRate * 2, nb = this.noise = c.createBuffer(1, n, c.sampleRate), d = nb.getChannelData(0); for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
    const cb = c.createBuffer(1, n * 2, c.sampleRate), e = cb.getChannelData(0); let v = 0; for (let i = 0; i < n * 2; i++) { if (Math.random() < .0007) v = mr(-1, 1); v *= .93; e[i] = v + (Math.random() - .5) * .05; }
    ['l', 'r'].forEach((k, i) => {
      const s = c.createBufferSource(); s.buffer = cb; s.loop = true; const g = c.createGain(), p = c.createStereoPanner(); g.gain.value = 0; p.pan.value = i ? 1 : -1;
      s.connect(g).connect(p).connect(this.master); s.start(0, i * 1.3); this.ch[k].crackle = g.gain;
    });
    this.wind = this.loop('bandpass', 340, .6, .16); this.scrape = this.loop('bandpass', 2600, 1.4, 0); this.furnace = this.loop('lowpass', 130, 1, 0);
    // Low minor drone and the spire's homing hum
    this.drone = c.createGain(); this.drone.gain.value = .05; const dl = c.createBiquadFilter(); dl.type = 'lowpass'; dl.frequency.value = 260; this.drone.connect(dl).connect(this.world);
    for (const f of [55, 55.4, 82.4, 65.4]) { const o = c.createOscillator(); o.type = 'sawtooth'; o.frequency.value = f; o.connect(this.drone); o.start(); }
    this.spireG = c.createGain(); this.spireG.gain.value = 0; this.spireP = c.createStereoPanner(); this.spireG.connect(this.spireP).connect(this.world);
    for (const f of [220, 330, 440.8]) { const o = c.createOscillator(); o.frequency.value = f; o.connect(this.spireG); o.start(); }
    this.erode();
  }
  loop(type, f, q, gain) { const c = this.ctx, s = c.createBufferSource(), b = c.createBiquadFilter(), g = c.createGain(); s.buffer = this.noise; s.loop = true; b.type = type; b.frequency.value = f; b.Q.value = q; g.gain.value = gain; s.connect(b).connect(g).connect(this.world); s.start(); return { g: g.gain, f: b.frequency }; }
  /* Read ear damage and rebuild the hearing model. */
  erode() {
    const l = this.ear.l = 1 - subs.sev('ear_l'), r = this.ear.r = 1 - subs.sev('ear_r');
    this.width = Math.min(l, r) * .85 + .15 * Math.max(l, r);
    if (!this.ctx) return; const t = this.ctx.currentTime;
    for (const [k, q] of [['l', l], ['r', r]]) {
      this.ch[k].lp.frequency.setTargetAtTime(320 * Math.pow(56, q), t, .1);
      this.ch[k].g.gain.setTargetAtTime(.14 + .86 * q, t, .1);
      this.ch[k].crackle.setTargetAtTime(q > .97 ? 0 : (1 - q) * .11, t, .1);
    }
  }
  /* World position > pan, distance gain, and how well the ear on that side still hears it. */
  at(x, z, reach = 30) {
    const dx = x - cam.x, dz = z - cam.z, d = Math.hypot(dx, dz) || 1, side = (dx * Math.cos(cam.yaw) - dz * Math.sin(cam.yaw)) / d;
    const q = side < 0 ? this.ear.l : this.ear.r;
    return { pan: side * this.width, gain: clamp(1 - d / reach) ** 1.5, hear: lerp(1, q, Math.min(1, Math.abs(side) * 1.6)) };
  }
  out(pan, gain) { const c = this.ctx, g = c.createGain(), p = c.createStereoPanner(); g.gain.value = 0; p.pan.value = clamp(pan, -1, 1); g.connect(p).connect(this.world); g.peak = Math.max(.0002, gain); return g; }
  env(g, a, d) { const t = this.ctx.currentTime; g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(g.peak, t + a); g.gain.exponentialRampToValueAtTime(.0001, t + a + d); return t + a + d + .02; }
  tone(type, f0, f1, dur, gain, pan = 0, a = .004) { if (!this.ctx || gain < .001) return; const c = this.ctx, o = c.createOscillator(), g = this.out(pan, gain); o.type = type; o.frequency.setValueAtTime(f0, c.currentTime); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), c.currentTime + a + dur); o.connect(g); const e = this.env(g, a, dur); o.start(); o.stop(e); }
  hiss(type, f0, f1, dur, gain, pan = 0, q = 1, a = .003) { if (!this.ctx || gain < .001) return; const c = this.ctx, s = c.createBufferSource(), b = c.createBiquadFilter(), g = this.out(pan, gain); s.buffer = this.noise; s.loop = true; b.type = type; b.Q.value = q; b.frequency.setValueAtTime(f0, c.currentTime); b.frequency.exponentialRampToValueAtTime(Math.max(30, f1), c.currentTime + a + dur); s.connect(b).connect(g); const e = this.env(g, a, dur); s.start(0, Math.random() * 1.8); s.stop(e); }
  step(left, sev) { const p = (left ? -.25 : .25) * this.width; this.tone('sine', 72, 30, .2, .5, p); this.tone('triangle', 410, 170, .09, .07, p); this.hiss('lowpass', 900, 200, .1, .2, p); if (sev > .3) this.hiss('bandpass', 1900, 900, .14, .16 * sev, p, 5); }
  shot() { this.hiss('lowpass', 4200, 260, .17, .5, .08); this.tone('square', 190, 48, .1, .2, .08); this.hiss('highpass', 5200, 2400, .05, .12, .08); }
  dry() { this.tone('square', 900, 700, .03, .06); }
  swing() { this.hiss('bandpass', 420, 1300, .2, .3, 0, 1.6, .05); }
  clang(x, z, big) { const s = this.at(x, z), g = s.gain * s.hear * (big ? .5 : .22); this.tone('triangle', mr(620, 900), 240, big ? .5 : .16, g, s.pan); this.hiss('bandpass', 2600, 700, big ? .4 : .1, g, s.pan, 2); }
  cue(x, z, kind) { const s = this.at(x, z, 40), g = s.gain * s.hear * s.hear; const f = kind === 'legs' ? 90 : kind === 'arms' ? 170 : 300; this.tone('sawtooth', f, f * 3.2, .62, .3 * g, s.pan, .12); this.tone('square', f * 4, f * 7, .5, .07 * g, s.pan, .2); }
  lunge(x, z) { const s = this.at(x, z); this.hiss('bandpass', 700, 2600, .3, .42 * s.gain * s.hear, s.pan, 1.2, .04); }
  wreck(x, z) { const s = this.at(x, z, 45), g = s.gain * s.hear; this.hiss('lowpass', 2600, 90, .8, .7 * g, s.pan); this.tone('triangle', 300, 40, .7, .5 * g, s.pan); for (let i = 0; i < 4; i++) setTimeout(() => this.tone('triangle', mr(500, 1500), 300, .2, .13 * g, s.pan), 90 + i * 85); }
  hurt(id) { this.tone('sawtooth', 130, 34, .5, .45); this.hiss('lowpass', 5000, 200, .45, .6); if (id && id.startsWith('ear') && this.ctx) { const p = id === 'ear_l' ? -1 : 1, c = this.ctx, o = c.createOscillator(), g = c.createGain(), pn = c.createStereoPanner(); o.frequency.value = 5600; pn.pan.value = p; g.gain.setValueAtTime(.09, c.currentTime); g.gain.exponentialRampToValueAtTime(.0001, c.currentTime + 3); o.connect(g).connect(pn).connect(this.master); o.start(); o.stop(c.currentTime + 3); } }
  get() { this.tone('triangle', 520, 1040, .18, .2); setTimeout(() => this.tone('triangle', 780, 1560, .2, .16), 80); }
  tape() { this.hiss('bandpass', 1500, 3400, .34, .32, 0, 3, .05); }
  fixed() { this.tone('square', 220, 440, .16, .1); setTimeout(() => this.tone('square', 330, 660, .22, .1), 120); }
  frame(speed, drag, foundry, sx, sz) {
    if (!this.ctx) return; const t = this.ctx.currentTime;
    this.scrape.g.setTargetAtTime(drag * .2, t, .05); this.scrape.f.setTargetAtTime(1700 + speed * 260, t, .1);
    this.furnace.g.setTargetAtTime(foundry * .7, t, .4); this.wind.g.setTargetAtTime(.17 * (1 - foundry * .5) + .05 * Math.sin(t * .4), t, .4);
    const s = this.at(sx, sz, 270); this.spireP.pan.setTargetAtTime(s.pan, t, .1); this.spireG.gain.setTargetAtTime(.012 + .05 * clamp(s.gain) * (.6 + .4 * Math.sin(t * 2.2)) * s.hear, t, .1);
  }
  mute(on) { if (this.ctx) this.master.gain.setTargetAtTime(on ? 0 : settings.vol, this.ctx.currentTime, .08); }
}
const audio = new ErosionAudioEngine();
