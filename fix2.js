const fs = require('fs')
const path = require('path')

const dir = path.join(__dirname, 'src/main/ipc')
const files = fs.readdirSync(dir)

files.forEach(file => {
  if (!file.endsWith('.js')) return
  const fp = path.join(dir, file)
  let c = fs.readFileSync(fp, 'utf-8')
  
  if (c.includes('createRequire')) {
      c = c.replace(/import \{ createRequire \} from 'module'[\s\S]*?const \{ ipcMain \} = require\('electron'\)/, 'import { ipcMain } from \'electron\'')
      fs.writeFileSync(fp, c, 'utf-8')
  }
})

console.log('Fixed requires in IPC')
