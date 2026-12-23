/* ---------- 12c. Full screen, and keeping presses out of the browser. ----------
   A handheld's layout can send Tab, Esc, Alt+arrows, a right click or the mouse's Back button. The game takes them all. */
settings.full ??= true;
const DESK = window.desktop || null; // set when running as the desktop app, which has a real window of its own
const fs = { off: false, at: -1e9, el: () => DESK ? fs.dk : document.fullscreenElement || document.webkitFullscreenElement, dk: DESK ? DESK.isFull() : false, can: () => !!(DESK || document.fullscreenEnabled || document.webkitFullscreenEnabled) };
/* Browsers allow this only straight after a real click, tap or key; a controller button does not count for most of them. */
function goFull() {
  if (fs.el() || !fs.can()) return; if (DESK) { DESK.full(true); return; } const d = document.documentElement, f = d.requestFullscreen || d.webkitRequestFullscreen; fs.at = performance.now(); let p; try { p = f.call(d, { navigationUI: 'hide' }); } catch (e) { return; }
  if (p && p.then) p.then(() => { fs.off = false; if (navigator.keyboard && navigator.keyboard.lock) navigator.keyboard.lock().catch(() => {}); }, () => {});
}
function leaveFull() { if (DESK) { DESK.full(false); return; } const f = document.exitFullscreen || document.webkitExitFullscreen; if (fs.el() && f) { const p = f.call(document); if (p && p.catch) p.catch(() => {}); } }
const wantFull = () => { if (!DESK && settings.full && !fs.off && performance.now() - fs.at > 400) goFull(); };
for (const n of ['fullscreenchange', 'webkitfullscreenchange']) document.addEventListener(n, () => { fs.at = performance.now(); if (!fs.el()) { fs.off = true; if (navigator.keyboard && navigator.keyboard.unlock) navigator.keyboard.unlock(); } fullLabel(); });
function fullLabel() { $('sFull').textContent = !fs.can() ? 'Not allowed on this page' : fs.el() ? 'On' : 'Off'; $('sFull').disabled = !fs.can(); $('tFull').style.display = fs.can() && !fs.el() ? '' : 'none'; }
const toggleFull = () => { if (fs.el()) { settings.full = false; leaveFull(); } else { settings.full = true; fs.off = false; goFull(); setTimeout(() => { if (!fs.el() && fs.can()) { $('sFull').textContent = 'Tap the screen once'; fs.off = false; } }, 500); } store.set('settings', settings); };
$('sFull').onclick = toggleFull; $('tFull').onclick = e => { e.stopPropagation(); toggleFull(); }; fullLabel();
addEventListener('pointerup', e => { if (e.target.closest && e.target.closest('#sFull,#tFull')) return; wantFull(); }, true);

if (DESK) {
  DESK.onFull(v => { fs.dk = v; fullLabel(); }); $('quit').style.display = $('tQuit').style.display = ''; if (!settings.full && fs.dk) DESK.full(false);
  $('tQuit').onclick = e => { e.stopPropagation(); DESK.quit(); };
  $('quit').onclick = () => { const b = $('quit'); b.textContent = 'Saving…'; tripSave(); setTimeout(() => DESK.quit(), 120); };
}
const PASS = /^(F5|F11|F12)$/, NAVK = /^(Browser|Launch|Media)|^(ContextMenu|Backspace|PageUp|PageDown|Home|End|Slash|Quote|F1|F3|F6|F7|F10)$/;
addEventListener('keydown', e => {
  if (PASS.test(e.code)) return; const typing = e.target.tagName === 'INPUT' && e.target.type !== 'range' && e.target.type !== 'checkbox', cmd = e.ctrlKey || e.metaKey; if (typing) return;
  if (G.mode === 'play' ? !(cmd && /^Key[RTNWLI]$/.test(e.code)) : NAVK.test(e.code) || e.altKey || /^Alt/.test(e.code)) e.preventDefault();
}, true);
addEventListener('keyup', e => { if (/^Alt|^ContextMenu/.test(e.code)) e.preventDefault(); }, true);
for (const n of ['mousedown', 'mouseup', 'auxclick', 'pointerdown', 'pointerup']) addEventListener(n, e => { if (e.button > 0) e.preventDefault(); }, true);
for (const n of ['contextmenu', 'dragstart', 'selectstart', 'gesturestart']) addEventListener(n, e => e.preventDefault(), true);
addEventListener('wheel', e => { if (e.ctrlKey || !document.querySelector('.panel.on')) e.preventDefault(); }, { passive: false, capture: true });
/* If something still gets through, the browser asks before it throws a trip away. */
addEventListener('beforeunload', e => { if (!DESK && G.place === 'world' && ['play', 'pause', 'rig', 'panel', 'atlas', 'load', 'ride'].includes(G.mode)) { e.preventDefault(); e.returnValue = ''; } });
/* Menus are cut from the same painted steel as everything else. */
const platePaint = () => { try { const c = document.createElement('canvas'), x = c.getContext('2d'); const n = c.width = c.height = uiZ * (devicePixelRatio || 1) > 1.35 ? 1024 : 384; x.drawImage(texArmor.map.image, 0, 0, n, n); document.documentElement.style.setProperty('--plate', `url(${c.toDataURL('image/jpeg', .72)})`); } catch (e) { /* plain is fine */ } }; // once the paint has arrived
/* The name is being eaten from the bottom up. */
try { const c = document.createElement('canvas'), x = c.getContext('2d'), k2 = innerHeight * (devicePixelRatio || 1) > 1200 ? 2 : 1, w = c.width = 640 * k2, h = c.height = 256 * k2, d = x.createImageData(w, h), rn = mulberry(9), N = Array.from({ length: 4225 }, rn), vn = (u, v) => { const i = Math.floor(u), j = Math.floor(v), a = u - i, b = v - j, q = (m, n) => N[((n % 65) * 65 + m % 65) % 4225], e = a * a * (3 - 2 * a), g = b * b * (3 - 2 * b); return lerp(lerp(q(i, j), q(i + 1, j), e), lerp(q(i, j + 1), q(i + 1, j + 1), e), g); };
  for (let j = 0, k = 3; j < h; j++) for (let i = 0; i < w; i++, k += 4) { const I = i / k2, J = j / k2, n = vn(I / 34, J / 34) * .5 + vn(I / 13, J / 13) * .3 + vn(I / 5, J / 5) * .2; d.data[k] = 255 * clamp((n - .17 - .3 * Math.pow(j / h, 1.6)) * 22); }
  x.putImageData(d, 0, 0); document.documentElement.style.setProperty('--eat', `url(${c.toDataURL()})`); } catch (e) { /* whole is fine */ }
