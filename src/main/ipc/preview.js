import { BrowserWindow, ipcMain, shell } from 'electron'
import path from 'path'
import fs from 'fs'
import { fileURLToPath } from 'url'

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)

let previewWindow = null

function getPreviewPreloadPath() {
  return path.join(__dirname, '../preload/preview.js')
}

function registerPreviewHandlers({ mainWindow }) {
  ipcMain.handle('preview:openExpediente', async (_, options) => {
    const { previewHtmlPath, pdfPath, titulo, carpeta } = options || {}

    if (!previewHtmlPath || !fs.existsSync(previewHtmlPath)) {
      return { success: false, error: 'No se encontró el archivo de vista previa del expediente.' }
    }

    if (previewWindow && !previewWindow.isDestroyed()) {
      previewWindow.focus()
      previewWindow.loadFile(previewHtmlPath)
      return { success: true }
    }

    previewWindow = new BrowserWindow({
      width: 1100,
      height: 820,
      minWidth: 800,
      minHeight: 600,
      title: titulo ? `Vista previa — ${titulo}` : 'Vista previa del expediente',
      parent: mainWindow?.() || undefined,
      modal: false,
      autoHideMenuBar: true,
      backgroundColor: '#525659',
      webPreferences: {
        preload: getPreviewPreloadPath(),
        contextIsolation: true,
        nodeIntegration: false,
        sandbox: false,
      },
    })

    previewWindow.previewMeta = { pdfPath, carpeta }

    previewWindow.on('closed', () => {
      previewWindow = null
    })

    await previewWindow.loadFile(previewHtmlPath)
    return { success: true }
  })

  ipcMain.handle('preview:print', async () => {
    if (!previewWindow || previewWindow.isDestroyed()) {
      return { success: false, error: 'No hay ventana de vista previa abierta.' }
    }

    return new Promise((resolve) => {
      previewWindow.webContents.print(
        {
          silent: false,
          printBackground: true,
          color: true,
        },
        (success, failureReason) => {
          resolve({ success, error: success ? null : failureReason || 'Impresión cancelada' })
        }
      )
    })
  })

  ipcMain.on('preview:close', () => {
    if (previewWindow && !previewWindow.isDestroyed()) {
      previewWindow.close()
    }
  })

  ipcMain.on('preview:openFolder', (_, folderPath) => {
    if (folderPath) shell.openPath(folderPath)
  })
}

export { registerPreviewHandlers }
