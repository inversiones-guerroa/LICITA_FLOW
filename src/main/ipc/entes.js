import { ipcMain } from 'electron'

function registerEntesHandlers({ db }) {
  ipcMain.handle('entes:list', () => {
    return db.prepare(`
      SELECT e.*, 
        (SELECT COUNT(*) FROM licitaciones l WHERE l.ente_id = e.id) as num_licitaciones
      FROM entes_contratantes e
      WHERE e.activo = 1
      ORDER BY e.nombre
    `).all()
  })

  ipcMain.handle('entes:get', (_, id) => {
    return db.prepare('SELECT * FROM entes_contratantes WHERE id = ?').get(id)
  })

  ipcMain.handle('entes:create', (_, data) => {
    const { nombre, rif, logo_path, direccion, ciudad, contacto, email, notas } = data
    const result = db.prepare(`
      INSERT INTO entes_contratantes (nombre, rif, logo_path, direccion, ciudad, contacto, email, notas)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `).run(nombre, rif || '', logo_path || '', direccion || '', ciudad || '', contacto || '', email || '', notas || '')
    return { success: true, id: result.lastInsertRowid }
  })

  ipcMain.handle('entes:update', (_, id, data) => {
    const { nombre, rif, logo_path, direccion, ciudad, contacto, email, notas } = data
    db.prepare(`
      UPDATE entes_contratantes SET
        nombre = ?, rif = ?, logo_path = ?, direccion = ?, ciudad = ?,
        contacto = ?, email = ?, notas = ?
      WHERE id = ?
    `).run(nombre, rif || '', logo_path || '', direccion || '', ciudad || '', contacto || '', email || '', notas || '', id)
    return { success: true }
  })

  ipcMain.handle('entes:delete', (_, id) => {
    db.prepare('UPDATE entes_contratantes SET activo = 0 WHERE id = ?').run(id)
    return { success: true }
  })
}

export { registerEntesHandlers }
