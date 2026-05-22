import { ipcMain } from 'electron'

function registerEntesHandlers({ db }) {
  ipcMain.handle('entes:list', () => {
    return db.prepare(`
      SELECT e.*, 
        COUNT(DISTINCT p.id) as num_plantillas,
        COUNT(DISTINCT r.id) as num_requisitos
      FROM entes_contratantes e
      LEFT JOIN plantillas_formatos p ON p.ente_id = e.id AND p.activo = 1
      LEFT JOIN requisitos_tipo r ON r.ente_id = e.id AND r.activo = 1
      WHERE e.activo = 1
      GROUP BY e.id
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

function registerPlantillasHandlers({ db, dirs }) {
  ipcMain.handle('plantillas:list', (_, enteId) => {
    return db.prepare(`
      SELECT * FROM plantillas_formatos 
      WHERE ente_id = ? AND activo = 1 
      ORDER BY codigo, nombre
    `).all(enteId)
  })

  ipcMain.handle('plantillas:get', (_, id) => {
    return db.prepare('SELECT * FROM plantillas_formatos WHERE id = ?').get(id)
  })

  ipcMain.handle('plantillas:create', (_, data) => {
    const { ente_id, codigo, nombre, descripcion, tipo, archivo_plantilla_path, campos_json } = data
    const result = db.prepare(`
      INSERT INTO plantillas_formatos (ente_id, codigo, nombre, descripcion, tipo, archivo_plantilla_path, campos_json)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `).run(ente_id, codigo || '', nombre, descripcion || '', tipo || 'html', archivo_plantilla_path || '',
      typeof campos_json === 'string' ? campos_json : JSON.stringify(campos_json || []))
    return { success: true, id: result.lastInsertRowid }
  })

  ipcMain.handle('plantillas:update', (_, id, data) => {
    const { codigo, nombre, descripcion, tipo, archivo_plantilla_path, campos_json } = data
    db.prepare(`
      UPDATE plantillas_formatos SET
        codigo = ?, nombre = ?, descripcion = ?, tipo = ?,
        archivo_plantilla_path = ?, campos_json = ?
      WHERE id = ?
    `).run(codigo || '', nombre, descripcion || '', tipo || 'html', archivo_plantilla_path || '',
      typeof campos_json === 'string' ? campos_json : JSON.stringify(campos_json || []), id)
    return { success: true }
  })

  ipcMain.handle('plantillas:delete', (_, id) => {
    db.prepare('UPDATE plantillas_formatos SET activo = 0 WHERE id = ?').run(id)
    return { success: true }
  })
}

export { registerEntesHandlers, registerPlantillasHandlers }
