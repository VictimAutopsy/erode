/* ---------- 7b. Automatic resolution. How many lines the graphics chip can draw in time, judged every second and a half from how long the frames took.
   Late: draw fewer lines, then cheaper shadows. On time: try a few more now and then, because a screen that waits for every frame hides how much room there is; what fails is not tried again for a while.
   If none of it helps, the picture was not the trouble (a frame limit, a busy processor): it gets everything back and that pace counts as normal. ---------- */
class Pace {
  constructor() { Object.assign(this, { h: 0, top: 0, least: 0, worst: 0, lean: 0, rich: 0, beat: 16.7, wait: 2, hold: 8, fine: false, trial: null, cut: null, calm: 0, no: 0, m: 0, f: 0, f1: 0 }); }
  range(top, least, worst, h) { const was = this.top; this.top = top; this.least = Math.round(Math.min(top, least)); this.worst = Math.round(Math.min(this.least, worst)); this.h = Math.round(clamp(h || this.h * (was ? top / was : 1) || top, this.worst, top)); this.trial = this.cut = null; }
  fresh() { this.wait = 2; this.hold = 8; this.beat = 16.7; this.trial = this.cut = null; this.calm = this.f = this.f1 = 0; } // somewhere else now: what was learned may not hold
  /* list: how long the last frames took, in ms. work: how long the page itself was busy in each. Says whether anything changed. */
  judge(list, work = 0) {
    const n = list.length, was = [this.h, this.lean, this.rich].join(); if (n < 5) return false; const s = [...list].sort((a, b) => a - b).slice(0, Math.ceil(n * .92)), m = this.m = s.reduce((a, v) => a + v, 0) / s.length, f0 = this.f; // the odd hitch does not count
    if (m < this.beat * .88) { this.beat = Math.max(16.7, m * 1.02); this.f1 = 0; }
    const f = this.f = list.filter(v => v > this.beat * 1.4).length / n, t = this.trial, l = this.f1, late = t ? m > this.beat * 1.05 || f > l + .08 : m > this.beat * 1.12 || f > l + .09 && f0 > l + .09;
    if (t) { if (late) { this[t.k] = t.was; this.wait = this.hold = Math.min(this.hold * 2, 200); this.trial = null; this.calm = this.f = 0; if (t.k === 'rich') this.no = 1; } else if (--t.left <= 0) { this.trial = null; this.hold = Math.max(8, this.hold / 2); this.wait = t.k === 'h' ? 0 : 4; } }
    if (!this.trial && late && !t) this.less(m, work); else if (!this.trial && !late) { this.cut = null; this.more(m); }
    return was !== [this.h, this.lean, this.rich].join();
  }
  less(m, work) {
    this.calm = 0; this.wait = Math.max(this.wait, 8); if (this.rich) { this.rich = 0; this.no = 1; return; }
    const c = this.cut, end = this.h <= this.least && this.lean; if (work > m * .85 || end && c && c.m < 40 && m > c.m * .95) { if (c) { this.h = c.h; this.lean = c.lean; } this.beat = m; this.f1 = Math.min(.8, this.f + .1); this.cut = null; return; } // it was not the picture
    if (!c) this.cut = { h: this.h, lean: this.lean, m };
    const floor = end && m > 28 ? this.worst : this.least; if (this.h > floor) this.h = Math.round(Math.max(floor, this.h * clamp(Math.sqrt(this.beat * .97 / m), m > 40 ? .6 : .78, .93)));
    else if (!this.lean) this.lean = 1; else { this.beat = Math.max(this.beat, Math.min(m, 40)); this.f1 = Math.min(.8, this.f + .1); } // this is what it can do
  }
  more(m) {
    this.calm++; this.wait -= m < 13.5 ? 4 : 1; if (this.wait > 0) return;
    if (this.h < this.top) this.tryOut('h', Math.min(this.top, Math.round(this.h * (m < 13.5 ? clamp(Math.sqrt(15.5 / m), 1.04, 1.18) : 1.1))), m < 11.5 ? 1 : 2);
    else if (this.lean) this.tryOut('lean', 0, 4); else if (this.fine && !this.rich && !this.no && this.calm > (m < 12 ? 8 : 24)) this.tryOut('rich', 1, 4);
  }
  tryOut(k, v, left) { this.trial = { k, was: this[k], left }; this[k] = v; }
}
