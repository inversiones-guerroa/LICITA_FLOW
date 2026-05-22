const { contextBridge, ipcRenderer } = require('electron')

contextBridge.exposeInMainWorld('previewApi', {
  print: () => ipcRenderer.invoke('preview:print'),
  close: () => ipcRenderer.send('preview:close'),
  openFolder: (folderPath) => ipcRenderer.send('preview:openFolder', folderPath),
})
