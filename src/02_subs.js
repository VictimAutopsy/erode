/* ---------- 2. SubsystemManager: replaces HP ---------- */
const SYS = {
  leg_l: { name: 'LEFT LEG', group: 'legs', fx: 'Speed, steering, limp', want: 'tape' },
  leg_r: { name: 'RIGHT LEG', group: 'legs', fx: 'Speed, steering, limp', want: 'tape' },
  arm_l: { name: 'LEFT ARM', group: 'arms', fx: 'Strike rate, repair time', want: 'tape' },
  arm_r: { name: 'RIGHT ARM', group: 'arms', fx: 'Aim sway, fire rate', want: 'tape' },
  ear_l: { name: 'LEFT EAR', group: 'head', fx: 'Attack cues from the left', want: 'sensor' },
  ear_r: { name: 'RIGHT EAR', group: 'head', fx: 'Attack cues from the right', want: 'sensor' },
  optic: { name: 'OPTIC', group: 'head', fx: 'Cracks, blur, tunnel vision', want: 'sensor' },
  memory: { name: 'MEMORY BANK', group: 'head', fx: 'Map and readouts', want: 'coil' }
};
const IDS = Object.keys(SYS), noBag = () => ({ tape: 0, coil: 0, sensor: 0, cell: 0, scrap: 0 });
/* Better parts: S.lv says how many times each has been replaced by one from the valley (0 to 3). */
const LVN = 3, lvOf = id => S.lv[id] || 0, legLv = () => lvOf('leg_l') + lvOf('leg_r');
class SubsystemManager {
  constructor() { this.listeners = []; this.reset(); }
  reset() { this.s = {}; for (const id of IDS) this.s[id] = { base: 100, patch: 0 }; this.emit('reset'); }
  on(fn) { this.listeners.push(fn); }
  emit(type, id, data) { for (const f of this.listeners) f(type, id, data); }
  eff(id) { return Math.min(100, this.s[id].base + this.s[id].patch); }
  sev(id) { return 1 - this.eff(id) / 100; }              // 0 = intact, 1 = gone
  state(id) { const e = this.eff(id); return e <= 0 ? 'dead' : e < 36 ? 'crit' : e < 80 ? 'worn' : 'ok'; }
  integrity() { return IDS.reduce((a, id) => a + this.eff(id), 0) / IDS.length; }
  locomotion() { return (this.eff('leg_l') + this.eff('leg_r')) / 2; }
  /* Whole metal turns most of a blow, worn metal less of it, and tape hardly any: a taped part gives out in about half as many hits.
     Tape stays on until it is hit off. The metal under it only suffers once the tape is gone. A better part is tougher. */
  hit(id, dmg) {
    const s = this.s[id], before = this.state(id), k = 1 / (1 + .25 * lvOf(id)); let torn = false;
    if (s.patch > 0) { const d = dmg * .95 * k, over = d - s.patch; s.patch = Math.max(0, s.patch - d); torn = !s.patch; if (over > 0) s.base = Math.max(0, s.base - over * .5); }
    else s.base = Math.max(0, s.base - dmg * k * (s.base >= 80 ? .45 : .6));
    this.emit('hit', id, { before, after: this.state(id), torn });
  }
  patch(id, amount) { const s = this.s[id]; s.patch = Math.min(100 - s.base, s.patch + amount); this.emit('patch', id); }
  /* Which part a blow lands on: attack height decides the group, side decides the limb. */
  route(kind, side, front) {
    const want = kind === 'legs' ? ['leg_' + side] : kind === 'arms' ? ['arm_' + side] : front ? ['optic', 'ear_' + side, 'optic', 'memory'] : ['memory', 'ear_' + side, 'memory'];
    const alive = l => l.filter(i => this.eff(i) > 0);
    let c = alive(want); if (!c.length) c = alive(IDS.filter(i => SYS[i].group === kind)); if (!c.length) c = alive(IDS);
    return c.length ? pick(c) : null;
  }
}
const subs = new SubsystemManager();
