/* ERODE as a desktop app: one window, no browser around it. The game itself reaches nothing on the internet;
   only this program does, to look for a newer version of the game (update.js). */
const { app, BrowserWindow, protocol, ipcMain, Menu, session, powerSaveBlocker } = require('electron'), path = require('path'), fs = require('fs'), updater = require('./update.js');
const GAME = path.join(__dirname, 'game'), windowed = process.argv.includes('--windowed'), LOOK = 2500, FETCH = 25000, SILENT = 45000, AGAIN = 300000, PATIENCE = 4000;
const TYPES = { html: 'text/html; charset=utf-8', js: 'text/javascript; charset=utf-8', json: 'application/json', css: 'text/css; charset=utf-8', txt: 'text/plain; charset=utf-8', png: 'image/png', jpg: 'image/jpeg', webp: 'image/webp', avif: 'image/avif', svg: 'image/svg+xml', woff2: 'font/woff2', glb: 'model/gltf-binary', wasm: 'application/wasm', mp3: 'audio/mpeg', ogg: 'audio/ogg', opus: 'audio/ogg', wav: 'audio/wav', mp4: 'video/mp4', webm: 'video/webm' };
for (const [k, v] of [['ignore-gpu-blocklist'], ['enable-gpu-rasterization'], ['force_high_performance_gpu'], ['autoplay-policy', 'no-user-gesture-required'], ['disable-renderer-backgrounding'], ['disable-features', 'HardwareMediaKeyHandling,OverscrollHistoryNavigation'], ['disable-pinch'], ['disable-component-update'], ['disable-background-networking'], ['disable-domain-reliability'], ['no-pings']]) v ? app.commandLine.appendSwitch(k, v) : app.commandLine.appendSwitch(k);
protocol.registerSchemesAsPrivileged([{ scheme: 'erode', privileges: { standard: true, secure: true, supportFetchAPI: true, stream: true } }]);
let win = null, up = null, awake = false; const quit = () => { session.defaultSession.flushStorageData(); app.quit(); };
const log = m => { try { const f = path.join(app.getPath('userData'), 'erode.log'); if (fs.existsSync(f) && fs.statSync(f).size > 2e5) fs.renameSync(f, f + '.old'); fs.appendFileSync(f, new Date().toISOString() + ' ' + m + '\n'); } catch (e) { /* no log then */ } };
const send = (n, v) => win && !win.isDestroyed() && win.webContents.send(n, v);

/* ---- starting a version, and watching that it really starts ---- */
let dog = 0, run = 0, here = false; // run: counts the starts, so a word from a page that is being replaced is not taken for one from the new page. here: the new one has taken over the window
const guard = () => { clearTimeout(dog); if (!awake && up.fresh()) dog = setTimeout(() => failed('it went silent'), SILENT); };
function start() { awake = here = false; guard(); win.loadURL('erode://game/index.html?run=' + ++run).catch(() => {}); }
function failed(why) { if (awake || !up.fresh()) return; up.giveUp(why); start(); }

/* ---- two ways to where new versions are kept ----
   Chromium's knows the settings of the computer, but on Linux it leans on a library of the system, and too old a copy of that takes the whole program down (Steam can bring its own).
   Node's needs nothing from the computer. So on Linux Node is asked first, elsewhere Chromium, and the other one when there is no answer. If the program ever died while Chromium was asking, it is left alone from the next start on. */
const nodeFirst = process.platform === 'linux';
function ways(chromium, node, file) {
  const note = o => { try { o ? fs.writeFileSync(file, JSON.stringify(o)) : fs.rmSync(file, { force: true }); } catch (e) { /* then the next start knows nothing of it */ } };
  let was = {}, told = false; try { was = JSON.parse(fs.readFileSync(file, 'utf8')) || {}; } catch (e) { /* nothing happened */ } const tell = o => { if (!told) { told = true; note(o); } }; // once for each start
  const died = !!was.asking || was.quiet >= 0, order = died ? [node] : nodeFirst ? [node, chromium] : [chromium, node]; if (was.asking) log('looking for a new version took the program down: the other way from now on');
  const soon = (f, u, o) => { const c = new AbortController(); let t; return Promise.race([f(u, { ...o, signal: AbortSignal.any([o.signal, c.signal]) }), new Promise((_, no) => { t = setTimeout(() => { no(new Error('no answer')); c.abort(); }, PATIENCE); })]).finally(() => clearTimeout(t)); };
  return {
    async fetch(u, o) {
      let why = null; for (const f of order) {
        if (f === chromium && !told) note({ asking: true });
        try { const r = await (f === order[order.length - 1] ? f(u, o) : soon(f, u, o)); if (died) tell({ quiet: 0 }); return r; } catch (e) { why = why || e; if (o.signal.aborted) break; } finally { if (f === chromium) tell(null); }
      } if (died) { const q = (was.quiet || 0) + 1; tell(q < 10 ? { quiet: q } : null); } throw why; // ten starts without an answer: then Chromium may try again
    },
    leave() { if (!died) tell(null); } // closed while it was asking: nobody's fault
  };
}

/* ---- looking for a newer one: when the game opens, and every five minutes after ---- */
let opened = false, held = [], misses = 0; const open = () => { opened = true; for (const f of held.splice(0)) f(); };
async function look(first) {
  let t = first ? setTimeout(open, LOOK) : 0; // the game waits a moment for the answer, never long
  const r = await up.look({ found: () => { if (!opened) { clearTimeout(t); t = setTimeout(open, FETCH); send('update', { got: 0 }); } }, got: k => { if (!opened) send('update', { got: k }); } }); clearTimeout(t);
  if (r === 'ready' && !opened) { opened = true; held = []; up.use(); start(); } else { open(); if (r === 'ready' || r === 'shell') send('update', up.waiting()); }
  misses = r === 'failed' ? misses + 1 : 0; setTimeout(look, misses && misses < 4 ? 30000 : AGAIN);
}

if (!app.requestSingleInstanceLock()) app.quit(); else {
  app.on('second-instance', () => { if (win) { if (win.isMinimized()) win.restore(); win.focus(); } });
  app.whenReady().then(() => {
    Menu.setApplicationMenu(null); powerSaveBlocker.start('prevent-display-sleep');
    const plain = s => { s.setSpellCheckerEnabled(false); try { s.setSpellCheckerLanguages([]); } catch (e) { /* not on every system */ } return s; }, ses = plain(session.defaultSession); ses.webRequest.onBeforeRequest((d, cb) => cb({ cancel: /^(https?|wss?|ftp):/.test(d.url) })); // nothing goes out from the game
    const out = plain(session.fromPartition('updates', { cache: false })); let source = null; try { source = JSON.parse(fs.readFileSync(path.join(__dirname, 'source.json'), 'utf8')); } catch (e) { /* this copy does not look for updates */ }
    const known = source ? new Set([...source.latest, source.files].map(u => new URL(u).host)) : new Set(); out.webRequest.onBeforeRequest((d, cb) => cb({ cancel: !known.has(new URL(d.url).host) })); // and only to where new versions are kept
    const way = ways((u, o) => out.fetch(u, o), async (u, o) => { if (!known.has(new URL(u).host)) throw new Error('not a place for new versions'); try { return await fetch(u, { ...o, redirect: 'error' }); } catch (e) { throw e.cause && e.cause.message ? new Error(e.cause.message) : e; } }, path.join(app.getPath('userData'), 'looking.json'));
    up = updater({ game: GAME, dir: path.join(app.getPath('userData'), 'versions'), source, fetch: way.fetch, log });
    protocol.handle('erode', r => { const d = up.dir(), p = path.normalize(path.join(d, decodeURIComponent(new URL(r.url).pathname))); if (!p.startsWith(d + path.sep)) return new Response('', { status: 403 }); try { return new Response(fs.readFileSync(p), { headers: { 'content-type': TYPES[path.extname(p).slice(1)] || 'application/octet-stream', 'cache-control': 'no-store' } }); } catch (e) { return new Response('', { status: 404 }); } });
    win = new BrowserWindow({ width: 1280, height: 800, fullscreen: !windowed, show: false, backgroundColor: '#0f130f', title: 'ERODE', icon: path.join(GAME, 'icon.png'), autoHideMenuBar: true, webPreferences: { preload: path.join(__dirname, 'preload.js'), contextIsolation: true, sandbox: true, nodeIntegration: false, backgroundThrottling: false, spellcheck: false } });
    win.once('ready-to-show', () => { win.show(); win.focus(); });
    const tell = () => send('full', win.isFullScreen()), wc = win.webContents; win.on('enter-full-screen', tell); win.on('leave-full-screen', tell); win.on('close', () => { up.leave(); way.leave(); });
    wc.on('will-prevent-unload', e => e.preventDefault()); // the game asks before leaving a trip in its own menu
    wc.on('will-navigate', e => e.preventDefault()); wc.setWindowOpenHandler(() => ({ action: 'deny' }));
    wc.on('before-input-event', (e, i) => { if (i.type === 'keyDown' && i.key === 'F11') { win.setFullScreen(!win.isFullScreen()); e.preventDefault(); } });
    wc.on('did-navigate', () => { here = true; }); wc.on('did-fail-load', (e, code, m, u, main) => { if (main && code !== -3) failed('did not load: ' + m); }); // -3: replaced by another load
    wc.on('console-message', e => { if (here && e.level === 'error' && /^Uncaught/.test(e.message)) { if (!awake) log(e.message.slice(0, 300)); failed(e.message.slice(0, 120)); } });
    wc.on('render-process-gone', (e, d) => { log('game stopped: ' + d.reason); if (d.reason === 'clean-exit') return; if (!awake && up.fresh()) failed('it stopped: ' + d.reason); else start(); });
    ipcMain.on('full', (e, v) => win.setFullScreen(!!v)); ipcMain.on('quit', quit); ipcMain.on('isFull', e => { e.returnValue = win.isFullScreen(); });
    const mine = f => (e, n) => { if (n === run) f(); }; ipcMain.on('version', e => { e.returnValue = { ...up.info(), waiting: up.waiting(), looks: !!source }; }); ipcMain.handle('hold', (e, n) => n === run && opened ? 0 : new Promise(f => { if (n === run) held.push(f); }));
    ipcMain.on('beat', mine(guard)); ipcMain.on('alive', mine(() => { awake = true; clearTimeout(dog); up.alive(); })); ipcMain.on('use', mine(() => { ses.flushStorageData(); if (up.use()) start(); }));
    start(); if (source) look(true); else open();
  });
  app.on('window-all-closed', () => app.quit());
}
