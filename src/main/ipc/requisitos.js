import { ipcMain } from 'electron'

function registerRequisitosHandlers({ db }) {
  // Listar secciones por ente
  ipcMain.handle('secciones:list', (_, enteId) => {
    return db.prepare(`
      SELECT s.*, COUNT(r.id) as num_requisitos
      FROM secciones_requisitos s
      LEFT JOIN requisitos_tipo r ON r.seccion_id = s.id AND r.activo = 1
      WHERE s.ente_id = ?
      GROUP BY s.id
      ORDER BY s.orden
    `).all(enteId)
  })

  ipcMain.handle('secciones:create', (_, data) => {
    const { ente_id, nombre, descripcion, orden } = data
    const result = db.prepare(`
      INSERT INTO secciones_requisitos (ente_id, nombre, descripcion, orden)
      VALUES (?, ?, ?, ?)
    `).run(ente_id, nombre, descripcion || '', orden || 0)
    return { success: true, id: result.lastInsertRowid }
  })

  ipcMain.handle('secciones:update', (_, id, data) => {
    const { nombre, descripcion, orden } = data
    db.prepare('UPDATE secciones_requisitos SET nombre = ?, descripcion = ?, orden = ? WHERE id = ?')
      .run(nombre, descripcion || '', orden || 0, id)
    return { success: true }
  })

  ipcMain.handle('secciones:delete', (_, id) => {
    db.prepare('DELETE FROM secciones_requisitos WHERE id = ?').run(id)
    return { success: true }
  })

  // Listar requisitos (con info de sección y documento/plantilla)
  ipcMain.handle('requisitos:list', (_, enteId) => {
    return db.prepare(`
      SELECT r.*,
        s.nombre as seccion_nombre,
        d.nombre as documento_nombre,
        d.archivo_path as documento_path,
        d.fecha_vencimiento as documento_vencimiento,
        CASE 
          WHEN d.nunca_vence = 1 THEN 'vigente'
          WHEN d.fecha_vencimiento < date('now') THEN 'vencido'
          WHEN d.fecha_vencimiento < date('now', '+30 days') THEN 'por_vencer'
          ELSE 'vigente'
        END as estado_documento,
        p.nombre as plantilla_nombre,
        p.codigo as plantilla_codigo,
        p.tipo as plantilla_tipo
      FROM requisitos_tipo r
      LEFT JOIN secciones_requisitos s ON s.id = r.seccion_id
      LEFT JOIN documentos_estaticos d ON d.id = r.documento_id
      LEFT JOIN plantillas_formatos p ON p.id = r.plantilla_id
      WHERE r.ente_id = ? AND r.activo = 1
      ORDER BY s.orden, r.orden
    `).all(enteId)
  })

  ipcMain.handle('requisitos:create', (_, data) => {
    const { ente_id, seccion_id, nombre, descripcion, condicion, tipo_requisito, documento_id, plantilla_id, orden } = data
    const result = db.prepare(`
      INSERT INTO requisitos_tipo 
        (ente_id, seccion_id, nombre, descripcion, condicion, tipo_requisito, documento_id, plantilla_id, orden)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(ente_id, seccion_id || null, nombre, descripcion || '', condicion || 'OBLIGATORIO',
      tipo_requisito || 'documento', documento_id || null, plantilla_id || null, orden || 0)
    return { success: true, id: result.lastInsertRowid }
  })

  ipcMain.handle('requisitos:update', (_, id, data) => {
    const { seccion_id, nombre, descripcion, condicion, tipo_requisito, documento_id, plantilla_id, orden } = data
    db.prepare(`
      UPDATE requisitos_tipo SET
        seccion_id = ?, nombre = ?, descripcion = ?, condicion = ?,
        tipo_requisito = ?, documento_id = ?, plantilla_id = ?, orden = ?
      WHERE id = ?
    `).run(seccion_id || null, nombre, descripcion || '', condicion || 'OBLIGATORIO',
      tipo_requisito || 'documento', documento_id || null, plantilla_id || null, orden || 0, id)
    return { success: true }
  })

  ipcMain.handle('requisitos:delete', (_, id) => {
    db.prepare('UPDATE requisitos_tipo SET activo = 0 WHERE id = ?').run(id)
    return { success: true }
  })

  ipcMain.handle('requisitos:reorder', (_, items) => {
    const update = db.prepare('UPDATE requisitos_tipo SET orden = ? WHERE id = ?')
    const tx = db.transaction((items) => {
      items.forEach(item => update.run(item.orden, item.id))
    })
    tx(items)
    return { success: true }
  })
}

export { registerRequisitosHandlers }
