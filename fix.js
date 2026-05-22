const fs = require('fs')
const path = require('path')

const dir = path.join(__dirname, 'src/main/ipc')
const files = fs.readdirSync(dir)

files.forEach(file => {
  if (!file.endsWith('.js')) return
  const fp = path.join(dir, file)
  let c = fs.readFileSync(fp, 'utf-8')
  
  // Reemplazar malos imports
  c = c.replace(/import {  } from ''/g, 'import { ipcMain } from \'electron\'')
  
  // Asegurar que ipcMain no quede duplicado sin embargo
  if (c.indexOf('import { ipcMain } from \'electron\'') !== c.lastIndexOf('import { ipcMain } from \'electron\'')) {
      c = c.replace('import { ipcMain } from \'electron\'\r\n', '')
  }
  
  // Buscar export vacío
  if (c.includes('export {  }')) {
    const matches = [...c.matchAll(/function\s+(register[a-zA-Z0-9_]+Handlers)/g)]
    if (matches.length > 0) {
      const names = matches.map(m => m[1]).join(', ')
      c = c.replace(/export {  }/, `export { ${names} }`)
    }
  }

  // generador.js specific: restore `fs`, `path`, and remove their bad replacements if any
  if (file === 'generador.js') {
    if (!c.includes('import fs from')) c = `import fs from 'fs'\n` + c
    if (!c.includes('import path from')) c = `import path from 'path'\n` + c
  }

  // documentos.js specific
  if (file === 'documentos.js') {
    if (!c.includes('import fs from')) c = `import fs from 'fs'\n` + c
    if (!c.includes('import path from')) c = `import path from 'path'\n` + c
  }

  // Remove duplicate imports
  const lines = c.split(/\r?\n/)
  const uniqueLines = []
  const seenImports = new Set()
  lines.forEach(line => {
      if (line.startsWith('import ')) {
          if (seenImports.has(line)) return
          seenImports.add(line)
      }
      uniqueLines.push(line)
  })
  c = uniqueLines.join('\n')

  fs.writeFileSync(fp, c, 'utf-8')
})

console.log('Fijados todos los archivos IPC')
