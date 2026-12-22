/* ---------- 1b. Extra hands ----------
   Textures and sounds are plain arithmetic, so other processor cores work them out while this one builds the world. The page finds
   its own marked parts and gives them to background workers as text. Where a site does not allow workers, the same functions run here. */
const HANDS = { ws: [], load: [], jobs: [], got: 0, here: 0, last: 0, bad: false,
  up() { try {
    const text = [...document.scripts].map(s => s.textContent).find(t => t.includes('/*<' + 'W*/')) || '', part = [...text.matchAll(/\/\*<W\*\/([\s\S]*?)\/\*W>\*\//g)].map(m => m[1]); if (part.length < 5) return;
    const code = `const TJ = [], makeTex = (...a) => { TJ.push(a); return {}; };\n${part.join('\n')}\nonmessage = e => { const [id, kind, x, sig] = e.data; let l = null; try { if (kind === 't') { if (TJ[x] && TJ[x][1].toString().length === sig) l = texPixels(...TJ[x]); } else l = kind === 's' ? Array.from({ length: SYN[x][0] }, SYN[x][1]) : [choirSpeak(x)]; } catch (er) { l = null; } postMessage([id, l], (l || []).filter(Boolean).map(b => b.buffer)); };`;
    const url = URL.createObjectURL(new Blob([code], { type: 'text/javascript' })), n = clamp((navigator.hardwareConcurrency || 2) - 1, 1, 4); for (let i = 0; i < n; i++) { const w = new Worker(url); w.onerror = () => { this.bad = true; }; w.onmessage = e => { this.last = performance.now(); this.got++; const j = this.jobs[e.data[0]]; if (!j.ok && e.data[1]) { j.ok = true; j.fill(e.data[1]); } else if (!j.ok) j.no = true; }; this.ws.push(w); this.load.push(0); } setTimeout(() => URL.revokeObjectURL(url), 60000);
  } catch (e) { this.ws.length = 0; } },
  /* fill takes the finished arrays; here works them out on this side if nobody else did */
  ask(kind, x, sig, weight, fill, here) { const id = this.jobs.push({ fill, here, ok: false, kind, x }) - 1; if (!this.ws.length) return; const w = this.load.indexOf(Math.min(...this.load)); this.load[w] += weight; this.ws[w].postMessage([id, kind, x, sig]); },
  async done(msg) { // wait for the last of them, and do whatever was not done
    this.last = performance.now(); for (;;) { const left = this.jobs.filter(j => !j.ok); if (!left.length) break; const quiet = !this.ws.length || this.bad || performance.now() - this.last > 9000, j = left.find(j => j.no || quiet); if (j) { j.ok = true; j.fill(j.here()); this.here++; } await breathe(msg(Math.round((1 - left.length / this.jobs.length) * 100))); } for (const w of this.ws) w.terminate(); this.ws.length = 0; }
};
HANDS.up();
