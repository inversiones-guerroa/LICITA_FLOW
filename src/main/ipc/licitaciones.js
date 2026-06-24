import { ipcMain } from 'electron'

function registerLicitacionesHandlers({ db }) {
  ipcMain.handle('licitaciones:list', () => {
    return db.prepare(`
      SELECT l.*, e.nombre as ente_nombre, e.logo_path as ente_logo,
        COUNT(li.id) as num_items
      FROM licitaciones l
      JOIN entes_contratantes e ON e.id = l.ente_id
      LEFT JOIN licitacion_items li ON li.licitacion_id = l.id
      GROUP BY l.id
      ORDER BY l.created_at DESC
    `).all()
  })

  ipcMain.handle('licitaciones:get', (_, id) => {
    const licitacion = db.prepare(`
      SELECT l.*, e.nombre as ente_nombre, e.logo_path as ente_logo
      FROM licitaciones l
      JOIN entes_contratantes e ON e.id = l.ente_id
      WHERE l.id = ?
    `).get(id)

    if (!licitacion) return null

    licitacion.items = db.prepare(`
      SELECT * FROM licitacion_items 
      WHERE licitacion_id = ? 
      ORDER BY orden
    `).all(id)

    return licitacion
  })

  ipcMain.handle('licitaciones:create', (_, data) => {
    const nombre = String(data?.nombre || '').trim()
    const enteId = Number(data?.ente_id)
    const descripcion = data?.descripcion || ''
    const fecha_inicio = data?.fecha_inicio || null
    const fecha_entrega = data?.fecha_entrega || null
    const notas = data?.notas || ''
    const numero_contratacion = data?.numero_contratacion || ''

    if (!nombre) throw new Error('El nombre de la licitación es obligatorio.')
    if (!enteId) throw new Error('Debes seleccionar un ente contratante válido.')

    const ente = db.prepare('SELECT id FROM entes_contratantes WHERE id = ?').get(enteId)
    if (!ente) throw new Error('El ente contratante seleccionado no existe.')

    try {
      const result = db.prepare(`
        INSERT INTO licitaciones (nombre, descripcion, ente_id, fecha_inicio, fecha_entrega, notas, numero_contratacion)
        VALUES (?, ?, ?, ?, ?, ?, ?)
      `).run(nombre, descripcion, enteId, fecha_inicio || null, fecha_entrega || null, notas, numero_contratacion)

      let id = Number(result.lastInsertRowid)

      if (!id) {
        const row = db.prepare(`
          SELECT id FROM licitaciones
          WHERE nombre = ? AND ente_id = ?
          ORDER BY id DESC LIMIT 1
        `).get(nombre, enteId)
        id = Number(row?.id)
      }

      if (!id) {
        throw new Error('No se pudo obtener el ID de la licitación recién creada.')
      }

      return { success: true, id }
    } catch (err) {
      const msg = String(err?.message || err)
      if (msg.includes('FOREIGN KEY')) {
        throw new Error('El ente contratante no es válido para crear la licitación.')
      }
      throw err
    }
  })

  ipcMain.handle('licitaciones:update', (_, id, data) => {
    const { nombre, descripcion, fecha_inicio, fecha_entrega, estado, notas, numero_contratacion } = data
    db.prepare(`
      UPDATE licitaciones SET
        nombre = ?, descripcion = ?, fecha_inicio = ?, fecha_entrega = ?,
        estado = ?, notas = ?, numero_contratacion = ?, updated_at = CURRENT_TIMESTAMP
      WHERE id = ?
    `).run(nombre, descripcion || '', fecha_inicio || null, fecha_entrega || null,
      estado || 'en_proceso', notas || '', numero_contratacion || '', id)
    return { success: true }
  })

  ipcMain.handle('licitaciones:updateEstado', (_, id, estado) => {
    db.prepare('UPDATE licitaciones SET estado = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?')
      .run(estado, id)
    return { success: true }
  })

  ipcMain.handle('licitaciones:delete', (_, id) => {
    db.prepare('DELETE FROM licitacion_items WHERE licitacion_id = ?').run(id)
    db.prepare('DELETE FROM licitaciones WHERE id = ?').run(id)
    return { success: true }
  })

  // Items del expediente
  ipcMain.handle('licitacion:saveItems', (_, licitacionId, items) => {
    db.prepare('DELETE FROM licitacion_items WHERE licitacion_id = ?').run(licitacionId)
    const insert = db.prepare(`
      INSERT INTO licitacion_items (licitacion_id, tipo, referencia_id, nombre, orden, incluido, datos_json)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `)
    const list = items || []
    list.forEach((item, idx) => {
      insert.run(
        licitacionId,
        item.tipo,
        item.referencia_id,
        item.nombre,
        item.orden ?? idx,
        item.incluido ? 1 : 0,
        typeof item.datos_json === 'string' ? item.datos_json : JSON.stringify(item.datos_json || {})
      )
    })
    return { success: true }
  })

  ipcMain.handle('licitacion:updateOutputPaths', (_, id, paths) => {
    db.prepare(`
      UPDATE licitaciones SET 
        carpeta_output_path = ?, pdf_unificado_path = ?, updated_at = CURRENT_TIMESTAMP
      WHERE id = ?
    `).run(paths.carpeta || '', paths.pdf || '', id)
    return { success: true }
  })

  // Stats para dashboard
  ipcMain.handle('licitaciones:stats', () => {
    return {
      en_proceso: db.prepare("SELECT COUNT(*) as c FROM licitaciones WHERE estado = 'en_proceso'").get().c,
      enviadas: db.prepare("SELECT COUNT(*) as c FROM licitaciones WHERE estado = 'enviada'").get().c,
      ganadas: db.prepare("SELECT COUNT(*) as c FROM licitaciones WHERE estado = 'ganada'").get().c,
      perdidas: db.prepare("SELECT COUNT(*) as c FROM licitaciones WHERE estado = 'perdida'").get().c,
      recientes: db.prepare(`
        SELECT l.*, e.nombre as ente_nombre
        FROM licitaciones l JOIN entes_contratantes e ON e.id = l.ente_id
        ORDER BY l.created_at DESC LIMIT 5
      `).all()
    }
  })
}

export { registerLicitacionesHandlers }
