const { contextBridge, ipcRenderer } = require('electron');
contextBridge.exposeInMainWorld('desktop', { full: v => ipcRenderer.send('full', v), isFull: () => ipcRenderer.sendSync('isFull'), onFull: f => ipcRenderer.on('full', (e, v) => f(v)), quit: () => ipcRenderer.send('quit') });
