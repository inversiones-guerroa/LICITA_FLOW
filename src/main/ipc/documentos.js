import path from 'path'
import fs from 'fs'
import { ipcMain } from 'electron'

function registerDocumentosHandlers({ db, dirs }) {
  // Listar todos
  ipcMain.handle('documentos:list', () => {
    return db.prepare(`
      SELECT *, 
        CASE 
          WHEN nunca_vence = 1 THEN 'vigente'
          WHEN fecha_vencimiento IS NULL THEN 'sin_fecha'
          WHEN fecha_vencimiento < date('now') THEN 'vencido'
          WHEN fecha_vencimiento < date('now', '+30 days') THEN 'por_vencer'
          ELSE 'vigente'
        END as estado_vencimiento
      FROM documentos_estaticos 
      WHERE activo = 1 
      ORDER BY categoria, nombre
    `).all()
  })

  // Obtener uno
  ipcMain.handle('documentos:get', (_, id) => {
    return db.prepare('SELECT * FROM documentos_estaticos WHERE id = ?').get(id)
  })

  // Crear
  ipcMain.handle('documentos:create', (_, data) => {
    const { nombre, descripcion, archivo_path, fecha_emision, fecha_vencimiento, categoria, nunca_vence } = data
    const result = db.prepare(`
      INSERT INTO documentos_estaticos 
        (nombre, descripcion, archivo_path, fecha_emision, fecha_vencimiento, categoria, nunca_vence)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `).run(nombre, descripcion || '', archivo_path || '', fecha_emision || null,
      fecha_vencimiento || null, categoria || 'legal', nunca_vence ? 1 : 0)

    return { success: true, id: result.lastInsertRowid }
  })

  // Actualizar
  ipcMain.handle('documentos:update', (_, id, data) => {
    const { nombre, descripcion, archivo_path, fecha_emision, fecha_vencimiento, categoria, nunca_vence } = data
    db.prepare(`
      UPDATE documentos_estaticos SET
        nombre = ?, descripcion = ?, archivo_path = ?, fecha_emision = ?,
        fecha_vencimiento = ?, categoria = ?, nunca_vence = ?
      WHERE id = ?
    `).run(nombre, descripcion || '', archivo_path || '', fecha_emision || null,
      fecha_vencimiento || null, categoria || 'legal', nunca_vence ? 1 : 0, id)

    return { success: true }
  })

  // Eliminar (soft delete)
  ipcMain.handle('documentos:delete', (_, id) => {
    db.prepare('UPDATE documentos_estaticos SET activo = 0 WHERE id = ?').run(id)
    return { success: true }
  })

  // Copiar archivo a la bóveda
  ipcMain.handle('documentos:copyToVault', async (_, sourcePath, filename) => {
    const dest = path.join(dirs.VAULT_DIR, filename)
    fs.copyFileSync(sourcePath, dest)
    return { success: true, path: dest }
  })

  // Estadísticas para el dashboard
  ipcMain.handle('documentos:stats', () => {
    return {
      total: db.prepare("SELECT COUNT(*) as c FROM documentos_estaticos WHERE activo = 1").get().c,
      vencidos: db.prepare(`
        SELECT COUNT(*) as c FROM documentos_estaticos 
        WHERE activo = 1 AND nunca_vence = 0 AND fecha_vencimiento < date('now')
      `).get().c,
      por_vencer: db.prepare(`
        SELECT COUNT(*) as c FROM documentos_estaticos 
        WHERE activo = 1 AND nunca_vence = 0 
        AND fecha_vencimiento >= date('now')
        AND fecha_vencimiento < date('now', '+30 days')
      `).get().c,
      vencidos_lista: db.prepare(`
        SELECT nombre, fecha_vencimiento FROM documentos_estaticos 
        WHERE activo = 1 AND nunca_vence = 0 AND fecha_vencimiento < date('now')
        ORDER BY fecha_vencimiento ASC LIMIT 10
      `).all()
    }
  })
}

export { registerDocumentosHandlers }
