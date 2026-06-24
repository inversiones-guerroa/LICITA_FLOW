import { ipcMain } from 'electron'

function registerLicitacionRequisitosHandlers({ db }) {
  // Listar requisitos de una licitación
  ipcMain.handle('licitacion-requisitos:list', (_, licitacionId) => {
    return db.prepare(`
      SELECT * FROM licitacion_requisitos
      WHERE licitacion_id = ?
      ORDER BY orden, id
    `).all(licitacionId)
  })

  // Crear requisito para una licitación
  ipcMain.handle('licitacion-requisitos:create', (_, data) => {
    const { licitacion_id, nombre, descripcion, condicion, cumplido, orden } = data
    const result = db.prepare(`
      INSERT INTO licitacion_requisitos (licitacion_id, nombre, descripcion, condicion, cumplido, orden)
      VALUES (?, ?, ?, ?, ?, ?)
    `).run(licitacion_id, nombre, descripcion || '', condicion || 'OBLIGATORIO', cumplido ? 1 : 0, orden || 0)
    
    return { success: true, id: result.lastInsertRowid }
  })

  // Actualizar requisito
  ipcMain.handle('licitacion-requisitos:update', (_, id, data) => {
    const { nombre, descripcion, condicion, cumplido, orden } = data
    db.prepare(`
      UPDATE licitacion_requisitos SET
        nombre = ?, descripcion = ?, condicion = ?, cumplido = ?, orden = ?
      WHERE id = ?
    `).run(nombre, descripcion || '', condicion || 'OBLIGATORIO', cumplido ? 1 : 0, orden || 0, id)
    
    return { success: true }
  })

  // Eliminar requisito
  ipcMain.handle('licitacion-requisitos:delete', (_, id) => {
    db.prepare('DELETE FROM licitacion_requisitos WHERE id = ?').run(id)
    return { success: true }
  })

  // Toggle estado del requisito (cumplido/no cumplido)
  ipcMain.handle('licitacion-requisitos:toggle', (_, id) => {
    const req = db.prepare('SELECT cumplido FROM licitacion_requisitos WHERE id = ?').get(id)
    if (!req) throw new Error('Requisito no encontrado')
    
    const nuevoEstado = req.cumplido === 1 ? 0 : 1
    db.prepare('UPDATE licitacion_requisitos SET cumplido = ? WHERE id = ?').run(nuevoEstado, id)
    
    return { success: true, cumplido: nuevoEstado }
  })
}

export { registerLicitacionRequisitosHandlers }
