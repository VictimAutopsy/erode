/* Keeps the game current.
   One small file on the internet (update/latest.json) says which version is newest and what it is made of. Only files that
   changed are fetched, each is checked against its fingerprint, and nothing is used until all of it is there and right.
   Only the game itself is ever replaced, never the program around it: what arrives runs shut inside the game's window,
   with no way to the internet or to the disk. The version that came with the download is always there to fall back on. */
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const SHELL = 1, TRIES = 2; // SHELL: what this program can do for the game. A version that needs more says so, and then a fresh download is needed.
const NAME = /^[A-Za-z0-9_-][\w.-]*(\/[A-Za-z0-9_-][\w.-]*)*$/, SUM = /^[0-9a-f]{64}$/, CODE = /\.(html|js|json|wasm)$/;
const sha = b => crypto.createHash('sha256').update(b).digest('hex'), json = f => { try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch (e) { return null; } };
const sound = m => !!m && m.v === 1 && Number.isInteger(m.n) && m.n > 0 && Number.isInteger(m.shell) && !!m.files && !!m.files['index.html'] && Object.entries(m.files).length < 2000 && Object.entries(m.files).every(([k, f]) => NAME.test(k) && k !== 'version.json' && f && Number.isInteger(f.bytes) && f.bytes >= 0 && f.bytes < 3e8 && SUM.test(f.sha256));

/* game: the folder that came with the download. dir: where newer versions are kept. source: { latest: [urls], files: url with {at} and {name} }. */
module.exports = function updater({ game, dir, source, fetch, log = () => {} }) {
  const file = path.join(dir, 'state.json'), st = Object.assign({ good: 0, tries: {} }, json(file)), skip = new Set(); let cur, next = null, back = 0, busy = false, why = ''; if (typeof st.tries !== 'object' || !st.tries) st.tries = {};
  const save = () => { try { fs.mkdirSync(dir, { recursive: true }); fs.writeFileSync(file + '.new', JSON.stringify(st)); fs.renameSync(file + '.new', file); } catch (e) { log('could not write down the state: ' + e.message); } };
  const kept = () => { try { return fs.readdirSync(dir).filter(n => /^\d+$/.test(n)).map(Number).sort((a, b) => b - a); } catch (e) { return []; } };

  /* A version on the disk, if all of it is there and right. Big files of one that has run before are only measured. */
  function whole(d) {
    const m = json(path.join(d, 'version.json')); if (!sound(m)) return null;
    try { for (const [k, f] of Object.entries(m.files)) { const q = path.join(d, k); if (fs.statSync(q).size !== f.bytes || ((m.n > st.good || CODE.test(k)) && sha(fs.readFileSync(q)) !== f.sha256)) return null; } } catch (e) { return null; } return { n: m.n, dir: d, m };
  }
  const own = whole(game) || { n: 0, dir: game, m: null, own: true }; own.own = true;
  const given = n => skip.has(n) || (st.tries[n] || 0) >= TRIES;
  function pick() { for (const n of kept()) { if (n <= own.n) break; if (given(n)) continue; const v = whole(path.join(dir, String(n))); if (v && v.n === n && v.m.shell <= SHELL) return v; } return own; }
  const fresh = () => !cur.own && cur.n > st.good;
  const take = v => { cur = v; if (next && next.n <= cur.n) next = null; if (fresh()) { st.tries[cur.n] = (st.tries[cur.n] || 0) + 1; save(); } return cur; }; // counted before it starts, so one that takes everything down with it is counted too

  /* ---- fetching ---- */
  async function get(url, max, got) {
    const c = new AbortController(); let t; const wait = ms => { clearTimeout(t); t = setTimeout(() => c.abort(), ms); }; wait(got ? 15000 : 8000);
    try {
      const r = await fetch(url, { signal: c.signal, cache: 'no-store', headers: { 'user-agent': 'ERODE', accept: 'application/vnd.github.raw+json, */*' } }); if (!r.ok) throw new Error('answer ' + r.status); if (!r.body) return Buffer.alloc(0);
      const l = []; let n = 0; const q = r.body.getReader(); for (;;) { const { done, value } = await q.read(); if (done) break; n += value.length; if (n > max) { c.abort(); throw new Error('more than it should be'); } l.push(Buffer.from(value)); if (got) { wait(15000); got(n); } } return Buffer.concat(l, n);
    } finally { clearTimeout(t); }
  }
  async function newest() { let why; for (const u of source.latest) { try { const m = JSON.parse((await get(u, 1e6)).toString('utf8')); if (sound(m)) return m; why = 'not a list of a version'; } catch (e) { why = e.message; } } throw new Error(why || 'nowhere to look'); }

  /* 'none' nothing newer, 'ready' a newer one is here, 'shell' a newer one needs a fresh download, 'failed' could not find out or could not fetch it */
  async function look({ found = () => {}, got = () => {} } = {}) {
    if (!source || busy) return 'none'; busy = true;
    try {
      const m = await newest(); if (m.n <= Math.max(cur.n, next ? next.n : 0) || given(m.n)) return 'none'; if (m.shell > SHELL) { next = { n: m.n, shell: true, m }; return 'shell'; }
      const d = path.join(dir, String(m.n)), was = whole(d); if (was && was.n === m.n && Object.entries(m.files).every(([k, f]) => (was.m.files[k] || {}).sha256 === f.sha256)) { next = was; return 'ready'; }
      const all = Object.entries(m.files), have = ([k, f]) => !!cur.m && (cur.m.files[k] || {}).sha256 === f.sha256, sum = Math.max(1, all.filter(e => !have(e)).reduce((a, [, f]) => a + f.bytes, 0)); let past = 0; found(m.n, sum); fs.rmSync(d, { recursive: true, force: true });
      for (const e of all) {
        const [k, f] = e, q = path.join(d, k); let b = null; fs.mkdirSync(path.dirname(q), { recursive: true }); if (have(e)) { b = fs.readFileSync(path.join(cur.dir, k)); if (sha(b) !== f.sha256) b = null; }
        if (!b) { b = await get(source.files.replace('{at}', encodeURIComponent(m.at || 'main')).replace('{name}', k.split('/').map(encodeURIComponent).join('/')), f.bytes, n => got(Math.min(1, (past + n) / sum))); past += f.bytes; }
        if (b.length !== f.bytes || sha(b) !== f.sha256) throw new Error(k + ' did not arrive whole'); fs.writeFileSync(q, b);
      }
      fs.writeFileSync(path.join(d, 'version.json.new'), JSON.stringify(m)); fs.renameSync(path.join(d, 'version.json.new'), path.join(d, 'version.json')); // last: without it the folder does not count
      const v = whole(d); if (!v) throw new Error('it was not whole on the disk'); next = v; log('version ' + v.n + ' fetched'); return 'ready';
    } catch (e) { const w = e.name === 'AbortError' ? 'no answer in time' : e.message; if (w !== why) log('no new version: ' + (why = w)); return 'failed'; } finally { busy = false; }
  }

  /* Old versions go, except the one before the one in use. */
  function tidy() { let below = 0; for (const n of kept()) { if (n >= cur.n && !given(n) || next && next.n === n) continue; if (n < cur.n && n > own.n && !given(n) && !below++) continue; try { fs.rmSync(path.join(dir, String(n)), { recursive: true, force: true }); } catch (e) { /* next time */ } } for (const n of Object.keys(st.tries)) if (+n < cur.n) delete st.tries[n]; }

  take(pick());
  return {
    look, fresh, dir: () => cur.dir, info: () => ({ n: cur.n, back }), waiting: () => next && { n: next.n, shell: !!next.shell, notes: (Array.isArray(next.m.notes) ? next.m.notes : []).slice(0, 6).map(s => String(s).slice(0, 200)) },
    use() { if (!next || next.shell) return false; take(next); back = 0; return true; },
    alive() { if (!cur.own) { delete st.tries[cur.n]; st.good = Math.max(st.good, cur.n); } tidy(); if (fs.existsSync(dir)) save(); }, // it started, so it can be trusted
    leave() { if (fresh() && st.tries[cur.n]) { st.tries[cur.n]--; save(); } }, // closed while it was still starting: nobody's fault
    giveUp(why) { log('version ' + cur.n + ' did not start (' + why + ')'); back = cur.n; skip.add(cur.n); take(pick()); return cur.n; }
  };
};
module.exports.SHELL = SHELL; module.exports.sound = sound; module.exports.sha = sha;
