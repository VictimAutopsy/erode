/* ---------- 12d. New versions ----------
   The desktop app fetches them by itself (desktop/update.js). Here the player hears about it, and starts one when it suits. */
const upReady = () => UP.n > VERSION && !UP.shell, upWas = store.get('ver', 0), upKnown = !!store.get('save', null); // upKnown: somebody has played here before, so there is something to be new against
const upNews = () => { const l = []; if (upKnown) for (let n = VERSION; n > Math.max(upWas, VERSION - 5) && l.length < 5; n--) l.push(...NEWS[n] || []); return l.slice(0, 5); }, upSeen = () => store.set('ver', VERSION);
upDraw = () => {
  const t = $('tNew'), p = $('pNew'), e = s => String(s).replace(/[&<>"]/g, c => `&#${c.charCodeAt(0)};`), l = a => a.map(s => `<p>${e(s)}</p>`).join(''), go = c => `<button class="upgo">${UP.going ? 'Starting it…' : `Start version ${UP.n}${c ? ` (${btn(c)})` : ''}`}</button>`; let a = '', b = '';
  if (upReady()) { a = `<h4>Version ${UP.n} is ready</h4>${l(UP.notes.slice(0, 3))}${go(padPrompts() ? 'X' : '')}`; b = `<h4>Version ${UP.n} is ready</h4>${l(UP.notes.slice(0, 2))}${go('')}`; }
  else if (UP.shell) a = b = `<h4>Version ${UP.n} is out</h4><p>This one has to be downloaded once. After that they come by themselves again.</p>`;
  else if (UP.back) a = `<h4>Version ${UP.back} would not start here</h4><p>This is still version ${VERSION}, and nothing is lost.</p>`;
  else { const n = upNews(); a = n.length ? `<h4>${upWas && upWas < VERSION - 1 ? `New since version ${upWas}` : `New in version ${VERSION}`}</h4>${l(n)}` : `Version ${VERSION}`; }
  t.className = p.className = 'vnew'; t.innerHTML = a; p.innerHTML = b || `<small>Version ${VERSION}</small>`; for (const x of document.querySelectorAll('.upgo')) x.onclick = ev => { ev.stopPropagation(); upUse(); };
};
function upUse() { if (!upReady() || UP.going || !DESK) return; UP.going = true; upDraw(); if (G.mode === 'pause') tripSave(); setTimeout(() => DESK.use(), 150); }
/* While he is out: one line, in a quiet moment, once for each version. */
function stepUp() { if (!upReady() || UP.told === UP.n || G.hintT > 0 || G.fight > .15 || G.t < 5) return; UP.told = UP.n; hint(10); G.hintUp = true; $('hint').innerHTML = hintHTML(); }
