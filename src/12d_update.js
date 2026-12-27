/* ---------- 12d. New versions ----------
   The desktop app fetches them by itself (desktop/update.js). Here the player hears about it, and starts one when it suits. */
const upReady = () => UP.n > VERSION && !UP.shell, upWas = store.get('ver', 0), upKnown = !!store.get('save', null); // upKnown: somebody has played here before, so there is something to be new against
const upOpen = () => $('upP').classList.contains('on'); let upTold = !upFresh; // upTold: the word that it was updated has been read, or there is none
const upNews = () => { const l = []; if (upKnown) for (let n = VERSION; n > Math.max(upWas, VERSION - 5) && l.length < 5; n--) l.push(...NEWS[n] || []); return l.slice(0, 5); }, upSeen = () => store.set('ver', VERSION);
upDraw = () => {
  const t = $('tNew'), p = $('pNew'), e = s => String(s).replace(/[&<>"]/g, c => `&#${c.charCodeAt(0)};`), l = a => a.map(s => `<p>${e(s)}</p>`).join(''), go = c => `<button class="upgo">${UP.going ? 'Starting it…' : `Start version ${UP.n}${c ? ` (${btn(c)})` : ''}`}</button>`; let a = '', b = '';
  if (upReady()) { a = `<h4>Version ${UP.n} is ready</h4>${l(UP.notes.slice(0, 3))}${go(padPrompts() ? 'X' : '')}`; b = `<h4>Version ${UP.n} is ready</h4>${l(UP.notes.slice(0, 2))}${go('')}`; }
  else if (UP.shell) a = b = `<h4>Version ${UP.n} is out</h4><p>This one has to be downloaded once. After that they come by themselves again.</p>`;
  else if (UP.back) a = `<h4>Version ${UP.back} would not start here</h4><p>This is still version ${VERSION}, and nothing is lost.</p>`;
  else a = `Version ${VERSION}`;
  t.className = p.className = 'vnew'; t.innerHTML = a; p.innerHTML = b || `<small>Version ${VERSION}</small>`; for (const x of document.querySelectorAll('.upgo')) x.onclick = ev => { ev.stopPropagation(); upUse(); };
  /* The same as a question that waits for an answer, over the title: first that it has been updated, once, then that a newer one is ready, until it is put off. */
  const said = !upTold, ask = said || upReady() && UP.later !== UP.n; if (!risen || G.mode !== 'title' || !ask) return; const n = said ? upNews() : UP.notes.slice(0, 5), k = (c, w) => w + (padPrompts() ? ` (${btn(c)})` : ''), go2 = $('upGo'), at2 = upOpen() ? document.activeElement : null;
  $('upT').textContent = said ? `Updated to version ${VERSION}` : `Version ${UP.n} is ready`; $('upS').textContent = said ? upWas && upWas < VERSION ? `You had version ${upWas}. Your things are all still here.` : upKnown ? 'Your things are all still here.' : 'The download had an older one in it. This is the newest.' : 'Starting it takes about as long as opening the game. Your things stay as they are.';
  $('upL').innerHTML = n.length ? `<h3>What is new</h3>${l(n)}` : ''; go2.textContent = said ? k('A', 'Carry on') : UP.going ? 'Starting it…' : k('A', `Start version ${UP.n}`); $('upNo').textContent = k('B', 'Later'); $('upNo').style.display = said || UP.going ? 'none' : ''; $('upF').textContent = said || UP.going ? '' : 'If you wait, it starts by itself the next time you open the game.';
  if (!upOpen()) { show('upP', true); UP.at = performance.now(); } if (!at2 || !$('upP').contains(at2) || at2.offsetParent === null) go2.focus();
};
function upShut() { if (UP.going || performance.now() - UP.at < 500) return; if (!upTold) { upTold = true; upSeen(); } else UP.later = UP.n; show('upP', false); document.activeElement?.blur?.(); pad.prev = Array(17).fill(true); upDraw(); } /* half a second first: a button pressed while it was loading is not an answer */
$('upGo').onclick = () => { if (!upTold) upShut(); else if (performance.now() - UP.at > 500) upUse(); }; $('upNo').onclick = upShut;
function upKey(e) { if (ARROW[e.code]) { e.preventDefault(); menuMove(...ARROW[e.code]); } else if (e.code === 'Escape') { e.preventDefault(); upShut(); } else if (['Enter', 'NumpadEnter', 'Space', 'KeyE'].includes(e.code)) { e.preventDefault(); (document.activeElement === $('upNo') ? $('upNo') : $('upGo')).click(); } }
function upUse() { if (!upReady() || UP.going || !DESK) return; UP.going = true; upDraw(); if (G.mode === 'pause') tripSave(); setTimeout(() => DESK.use(), 150); }
/* While he is out: one line, in a quiet moment, once for each version. */
function stepUp() { if (!upReady() || UP.told === UP.n || G.hintT > 0 || G.fight > .15 || G.t < 5) return; UP.told = UP.n; hint(10); G.hintUp = true; $('hint').innerHTML = hintHTML(); }
