/* ERODE as a desktop app: one window, no browser around it, nothing fetched from the internet. */
const { app, BrowserWindow, protocol, ipcMain, Menu, session, powerSaveBlocker, shell } = require('electron'), path = require('path'), fs = require('fs');
const DIR = path.join(__dirname, 'game'), TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.png': 'image/png' }, windowed = process.argv.includes('--windowed');
for (const [k, v] of [['ignore-gpu-blocklist'], ['enable-gpu-rasterization'], ['force_high_performance_gpu'], ['autoplay-policy', 'no-user-gesture-required'], ['disable-renderer-backgrounding'], ['disable-features', 'HardwareMediaKeyHandling,OverscrollHistoryNavigation'], ['disable-pinch'], ['disable-component-update'], ['disable-background-networking'], ['disable-domain-reliability'], ['no-pings']]) v ? app.commandLine.appendSwitch(k, v) : app.commandLine.appendSwitch(k);
protocol.registerSchemesAsPrivileged([{ scheme: 'erode', privileges: { standard: true, secure: true, supportFetchAPI: true } }]);
let win = null; const quit = () => { session.defaultSession.flushStorageData(); app.quit(); };
if (!app.requestSingleInstanceLock()) app.quit(); else {
  app.on('second-instance', () => { if (win) { if (win.isMinimized()) win.restore(); win.focus(); } });
  app.whenReady().then(() => {
    Menu.setApplicationMenu(null); powerSaveBlocker.start('prevent-display-sleep');
    const ses = session.defaultSession; ses.setSpellCheckerEnabled(false); try { ses.setSpellCheckerLanguages([]); } catch (e) { /* not on every system */ } ses.webRequest.onBeforeRequest((d, cb) => cb({ cancel: /^(https?|wss?|ftp):/.test(d.url) })); // nothing goes out
    protocol.handle('erode', r => { const p = path.normalize(path.join(DIR, decodeURIComponent(new URL(r.url).pathname))); if (!p.startsWith(DIR + path.sep)) return new Response('', { status: 403 }); try { return new Response(fs.readFileSync(p), { headers: { 'content-type': TYPES[path.extname(p)] || 'application/octet-stream' } }); } catch (e) { return new Response('', { status: 404 }); } });
    win = new BrowserWindow({ width: 1280, height: 800, fullscreen: !windowed, show: false, backgroundColor: '#0f130f', title: 'ERODE', icon: path.join(DIR, 'icon.png'), autoHideMenuBar: true, webPreferences: { preload: path.join(__dirname, 'preload.js'), contextIsolation: true, sandbox: true, nodeIntegration: false, backgroundThrottling: false, spellcheck: false } });
    win.once('ready-to-show', () => { win.show(); win.focus(); });
    const tell = () => win && !win.isDestroyed() && win.webContents.send('full', win.isFullScreen()); win.on('enter-full-screen', tell); win.on('leave-full-screen', tell);
    win.webContents.on('will-prevent-unload', e => e.preventDefault()); // the game asks before leaving a trip in its own menu
    win.webContents.on('will-navigate', e => e.preventDefault()); win.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
    win.webContents.on('before-input-event', (e, i) => { if (i.type === 'keyDown' && i.key === 'F11') { win.setFullScreen(!win.isFullScreen()); e.preventDefault(); } });
    win.webContents.on('render-process-gone', (e, d) => { fs.appendFileSync(path.join(app.getPath('userData'), 'erode.log'), new Date().toISOString() + ' game stopped: ' + d.reason + '\n'); if (d.reason !== 'clean-exit') win.reload(); });
    ipcMain.on('full', (e, v) => win.setFullScreen(!!v)); ipcMain.on('quit', quit); ipcMain.on('isFull', e => { e.returnValue = win.isFullScreen(); });
    win.loadURL('erode://game/index.html');
  });
  app.on('window-all-closed', () => app.quit());
}
