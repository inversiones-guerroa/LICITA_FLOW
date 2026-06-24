import { app, BrowserWindow, ipcMain, shell, dialog } from 'electron'
import path from 'path'
import fs from 'fs'
import os from 'os'
import { fileURLToPath } from 'url'

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)

// Importar módulos de IPC
import { initDatabase } from './database.js'
import { registerEmpresaHandlers } from './ipc/empresa.js'
import { registerDocumentosHandlers } from './ipc/documentos.js'
import { registerEntesHandlers } from './ipc/entes.js'
import { registerPlantillasHandlers } from './ipc/plantillas.js'
import { registerLicitacionRequisitosHandlers } from './ipc/licitacionRequisitos.js'
import { registerLicitacionesHandlers } from './ipc/licitaciones.js'
import { registerGeneradorHandlers } from './ipc/generador.js'
import { registerPreviewHandlers } from './ipc/preview.js'

// Directorio de datos de la app
const APP_DATA_DIR = path.join(os.homedir(), 'LicitaFlow')
const DB_PATH = path.join(APP_DATA_DIR, 'licitaflow.db')
const VAULT_DIR = path.join(APP_DATA_DIR, 'boveda')
const EXPEDIENTES_DIR = path.join(APP_DATA_DIR, 'expedientes')
const PLANTILLAS_DIR = path.join(APP_DATA_DIR, 'plantillas')

// Asegurar que existan los directorios necesarios
function ensureDirectories() {
  [APP_DATA_DIR, VAULT_DIR, EXPEDIENTES_DIR, PLANTILLAS_DIR].forEach(dir => {
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true })
    }
  })
}

let mainWindow

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1280,
    height: 800,
    minWidth: 1024,
    minHeight: 600,
    frame: false,          // Sin barra de título nativa (usaremos la nuestra)
    backgroundColor: '#0f1117',
    webPreferences: {
      preload: path.join(__dirname, '../preload/index.js'),
      nodeIntegration: false,
      contextIsolation: true,
      sandbox: false
    }
  })

  // Desarrollo (electron-vite): servidor Vite. Producción / npm start: out/renderer
  const devServerUrl = process.env['ELECTRON_RENDERER_URL']
  if (devServerUrl) {
    mainWindow.loadURL(devServerUrl)
    mainWindow.webContents.openDevTools({ mode: 'detach' })
  } else {
    mainWindow.loadFile(path.join(__dirname, '../renderer/index.html'))
  }
}

app.whenReady().then(async () => {
  ensureDirectories()

  // Inicializar base de datos (sql.js init es asíncrono)
  let db;
  try {
    db = await initDatabase(DB_PATH)
  } catch (err) {
    console.error('Error inicializando base de datos:', err)
    dialog.showErrorBox('Error de Base de Datos', 'Hubo un problema al iniciar la base de datos o cargar sql.js. Asegúrate de que los archivos estén íntegros.\n\nDetalle: ' + err.message)
    app.quit()
    return
  }

  // Registrar todos los handlers IPC, pasando db y rutas necesarias
  const context = {
    db,
    dirs: { APP_DATA_DIR, VAULT_DIR, EXPEDIENTES_DIR, PLANTILLAS_DIR },
    mainWindow: () => mainWindow
  }

  registerEmpresaHandlers(context)
  registerDocumentosHandlers(context)
  registerEntesHandlers(context)
  registerPlantillasHandlers(context)
  registerLicitacionRequisitosHandlers(context)
  registerLicitacionesHandlers(context)
  registerGeneradorHandlers(context)
  registerPreviewHandlers(context)

  // IPC: Control de ventana (titlebar personalizado)
  ipcMain.on('win:minimize', () => mainWindow.minimize())
  ipcMain.on('win:maximize', () => {
    mainWindow.isMaximized() ? mainWindow.unmaximize() : mainWindow.maximize()
  })
  ipcMain.on('win:close', () => mainWindow.close())

  // IPC: Abrir diálogo de archivo
  ipcMain.handle('dialog:openFile', async (_, options) => {
    const result = await dialog.showOpenDialog(mainWindow, options)
    return result
  })

  // IPC: Abrir diálogo para guardar
  ipcMain.handle('dialog:saveFile', async (_, options) => {
    const result = await dialog.showSaveDialog(mainWindow, options)
    return result
  })

  // IPC: Abrir carpeta en explorador
  ipcMain.on('shell:openFolder', (_, folderPath) => {
    shell.openPath(folderPath)
  })

  // IPC: Abrir archivo con app predeterminada
  ipcMain.on('shell:openFile', (_, filePath) => {
    shell.openPath(filePath)
  })

  // IPC: Obtener rutas del sistema
  ipcMain.handle('app:getDirs', () => ({
    APP_DATA_DIR, VAULT_DIR, EXPEDIENTES_DIR, PLANTILLAS_DIR
  }))

  createWindow()

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow()
  })
})

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit()
})
