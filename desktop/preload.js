const { contextBridge, ipcRenderer } = require('electron'), run = +new URLSearchParams(location.search).get('run');
contextBridge.exposeInMainWorld('desktop', {
  full: v => ipcRenderer.send('full', v), isFull: () => ipcRenderer.sendSync('isFull'), onFull: f => ipcRenderer.on('full', (e, v) => f(v)), quit: () => ipcRenderer.send('quit'),
  /* updates: hold waits while the newest version is looked up, beat says it is still starting, alive says it has started, use starts the one that is waiting */
  version: () => ipcRenderer.sendSync('version'), hold: () => ipcRenderer.invoke('hold', run), beat: () => ipcRenderer.send('beat', run), alive: () => ipcRenderer.send('alive', run), use: () => ipcRenderer.send('use', run), onUpdate: f => ipcRenderer.on('update', (e, v) => f(v))
});
