const { contextBridge, ipcRenderer } = require('electron')

// Expone una API segura al renderer process a través de window.api
contextBridge.exposeInMainWorld('api', {
  // --- Window Controls ---
  window: {
    minimize: () => ipcRenderer.send('win:minimize'),
    maximize: () => ipcRenderer.send('win:maximize'),
    close: () => ipcRenderer.send('win:close'),
  },

  // --- Dialogs ---
  dialog: {
    openFile: (options) => ipcRenderer.invoke('dialog:openFile', options),
    saveFile: (options) => ipcRenderer.invoke('dialog:saveFile', options),
  },

  // --- Shell ---
  shell: {
    openFolder: (path) => ipcRenderer.send('shell:openFolder', path),
    openFile: (path) => ipcRenderer.send('shell:openFile', path),
  },

  // --- App ---
  app: {
    getDirs: () => ipcRenderer.invoke('app:getDirs'),
  },

  // --- Empresa ---
  empresa: {
    get: () => ipcRenderer.invoke('empresa:get'),
    save: (data) => ipcRenderer.invoke('empresa:save', data),
  },

  // --- Documentos Estáticos ---
  documentos: {
    list: () => ipcRenderer.invoke('documentos:list'),
    get: (id) => ipcRenderer.invoke('documentos:get', id),
    create: (data) => ipcRenderer.invoke('documentos:create', data),
    update: (id, data) => ipcRenderer.invoke('documentos:update', id, data),
    delete: (id) => ipcRenderer.invoke('documentos:delete', id),
    copyToVault: (src, filename) => ipcRenderer.invoke('documentos:copyToVault', src, filename),
    stats: () => ipcRenderer.invoke('documentos:stats'),
  },

  // --- Entes Contratantes ---
  entes: {
    list: () => ipcRenderer.invoke('entes:list'),
    get: (id) => ipcRenderer.invoke('entes:get', id),
    create: (data) => ipcRenderer.invoke('entes:create', data),
    update: (id, data) => ipcRenderer.invoke('entes:update', id, data),
    delete: (id) => ipcRenderer.invoke('entes:delete', id),
  },

  // --- Plantillas ---
  plantillas: {
    list: (enteId) => ipcRenderer.invoke('plantillas:list', enteId),
    get: (id) => ipcRenderer.invoke('plantillas:get', id),
    create: (data) => ipcRenderer.invoke('plantillas:create', data),
    update: (id, data) => ipcRenderer.invoke('plantillas:update', id, data),
    delete: (id) => ipcRenderer.invoke('plantillas:delete', id),
    getTags: (id) => ipcRenderer.invoke('plantillas:getTags', id),
    getMappings: (id) => ipcRenderer.invoke('plantillas:getMappings', id),
    getParagraphs: (id) => ipcRenderer.invoke('plantillas:getParagraphs', id),
    copyToTemplates: (src, filename) => ipcRenderer.invoke('plantillas:copyToTemplates', src, filename),
  },

  // --- Requisitos de Licitación ---
  licitacionRequisitos: {
    list: (licitacionId) => ipcRenderer.invoke('licitacion-requisitos:list', licitacionId),
    create: (data) => ipcRenderer.invoke('licitacion-requisitos:create', data),
    update: (id, data) => ipcRenderer.invoke('licitacion-requisitos:update', id, data),
    delete: (id) => ipcRenderer.invoke('licitacion-requisitos:delete', id),
    toggle: (id) => ipcRenderer.invoke('licitacion-requisitos:toggle', id),
  },

  // --- Licitaciones ---
  licitaciones: {
    list: () => ipcRenderer.invoke('licitaciones:list'),
    get: (id) => ipcRenderer.invoke('licitaciones:get', id),
    create: (data) => ipcRenderer.invoke('licitaciones:create', data),
    update: (id, data) => ipcRenderer.invoke('licitaciones:update', id, data),
    updateEstado: (id, estado) => ipcRenderer.invoke('licitaciones:updateEstado', id, estado),
    delete: (id) => ipcRenderer.invoke('licitaciones:delete', id),
    saveItems: (id, items) => ipcRenderer.invoke('licitacion:saveItems', id, items),
    updateOutputPaths: (id, paths) => ipcRenderer.invoke('licitacion:updateOutputPaths', id, paths),
    stats: () => ipcRenderer.invoke('licitaciones:stats'),
  },

  // --- Generador ---
  generador: {
    run: (licitacionId) => ipcRenderer.invoke('generador:run', licitacionId),
    mapping: (plantillaIds) => ipcRenderer.invoke('generador:mapping', plantillaIds),
    zip: (licitacionId) => ipcRenderer.invoke('generador:zip', licitacionId),
    onProgress: (callback) => {
      ipcRenderer.on('generador:progress', (_, data) => callback(data))
      return () => ipcRenderer.removeAllListeners('generador:progress')
    }
  },

  // --- Vista previa e impresión ---
  preview: {
    openExpediente: (options) => ipcRenderer.invoke('preview:openExpediente', options),
  },
})
