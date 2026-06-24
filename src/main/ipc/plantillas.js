import path from 'path'
import fs from 'fs'
import { ipcMain } from 'electron'
import PizZip from 'pizzip'
import { parseAndSaveTags } from '../services/docxParserService.js'

function registerPlantillasHandlers({ db, dirs }) {
  // Auxiliar para guardar mappings
  function saveMappings(plantillaId, mappings) {
    db.prepare('DELETE FROM plantilla_mapeos WHERE plantilla_id = ?').run(plantillaId)
    if (mappings && Array.isArray(mappings)) {
      const stmt = db.prepare(`
        INSERT INTO plantilla_mapeos (plantilla_id, identificador_clave, etiqueta_celda, tipo_mapeo)
        VALUES (?, ?, ?, ?)
      `)
      mappings.forEach(m => {
        if (m.identificador_clave && m.etiqueta_celda) {
          stmt.run(plantillaId, m.identificador_clave, m.etiqueta_celda, m.tipo_mapeo || 'word_tag')
        }
      })
    }
  }

  // Listar todas las plantillas (catálogo global o filtrado por ente)
  ipcMain.handle('plantillas:list', (_, enteId) => {
    if (enteId !== undefined && enteId !== null && enteId !== '') {
      return db.prepare(`
        SELECT * FROM plantillas_formatos 
        WHERE activo = 1 AND ente_id = ?
        ORDER BY codigo, nombre
      `).all(Number(enteId))
    }
    return db.prepare(`
      SELECT * FROM plantillas_formatos 
      WHERE activo = 1 
      ORDER BY codigo, nombre
    `).all()
  })

  // Obtener una plantilla
  ipcMain.handle('plantillas:get', (_, id) => {
    return db.prepare('SELECT * FROM plantillas_formatos WHERE id = ?').get(id)
  })

  // Crear plantilla
  ipcMain.handle('plantillas:create', async (_, data) => {
    const { ente_id, codigo, nombre, descripcion, tipo, archivo_plantilla_path, campos_json, mapeos } = data
    
    const result = db.prepare(`
      INSERT INTO plantillas_formatos (ente_id, codigo, nombre, descripcion, tipo, archivo_plantilla_path, campos_json)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `).run(
      ente_id ? Number(ente_id) : null,
      codigo || '',
      nombre,
      descripcion || '',
      tipo || 'word',
      archivo_plantilla_path || '',
      typeof campos_json === 'string' ? campos_json : JSON.stringify(campos_json || [])
    )
    
    const id = result.lastInsertRowid

    // Sincronizar mapeos provistos
    if (mapeos) {
      saveMappings(id, mapeos)
    }

    // Si es Word, parsear variables y generar mapeos automáticos
    if (tipo === 'word' && archivo_plantilla_path && fs.existsSync(archivo_plantilla_path)) {
      try {
        const tags = await parseAndSaveTags(db, id, archivo_plantilla_path)
        
        // Auto-generar campos_json basados en los tags encontrados
        const autoCampos = tags.map(tag => ({
          key: tag,
          label: tag.replace(/_/g, ' ').replace(/([A-Z])/g, ' $1').trim().split(' ').map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(' '),
          tipo: 'text',
          requerido: false
        }))

        db.prepare('UPDATE plantillas_formatos SET campos_json = ? WHERE id = ?')
          .run(JSON.stringify(autoCampos), id)

        // Mapear automáticamente tags de Word
        const autoMappings = tags.map(tag => ({
          identificador_clave: tag,
          etiqueta_celda: tag,
          tipo_mapeo: 'word_tag'
        }))
        saveMappings(id, autoMappings)

      } catch (err) {
        console.error('[Plantillas IPC] Error al extraer tags en create:', err)
      }
    }

    return { success: true, id }
  })

  // Actualizar plantilla
  ipcMain.handle('plantillas:update', async (_, id, data) => {
    const { ente_id, codigo, nombre, descripcion, tipo, archivo_plantilla_path, campos_json, mapeos } = data
    
    db.prepare(`
      UPDATE plantillas_formatos SET
        ente_id = ?, codigo = ?, nombre = ?, descripcion = ?, tipo = ?,
        archivo_plantilla_path = ?, campos_json = ?
      WHERE id = ?
    `).run(
      ente_id ? Number(ente_id) : null,
      codigo || '',
      nombre,
      descripcion || '',
      tipo || 'word',
      archivo_plantilla_path || '',
      typeof campos_json === 'string' ? campos_json : JSON.stringify(campos_json || []),
      id
    )

    // Guardar los mapeos explícitos
    if (mapeos) {
      saveMappings(id, mapeos)
    }

    // Si es Word, parsear y sincronizar variables
    if (tipo === 'word' && archivo_plantilla_path && fs.existsSync(archivo_plantilla_path)) {
      try {
        const tags = await parseAndSaveTags(db, id, archivo_plantilla_path)
        
        let existingCampos = []
        try {
          existingCampos = JSON.parse(campos_json || '[]')
        } catch (_) {}

        const existingKeys = new Set(existingCampos.map(c => c.key))
        
        // Agregar nuevos tags que no existían
        tags.forEach(tag => {
          if (!existingKeys.has(tag)) {
            existingCampos.push({
              key: tag,
              label: tag.replace(/_/g, ' ').replace(/([A-Z])/g, ' $1').trim().split(' ').map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(' '),
              tipo: 'text',
              requerido: false
            })
          }
        })

        // Eliminar campos que ya no están en los tags de Word
        const tagsSet = new Set(tags)
        existingCampos = existingCampos.filter(c => tagsSet.has(c.key))

        db.prepare('UPDATE plantillas_formatos SET campos_json = ? WHERE id = ?')
          .run(JSON.stringify(existingCampos), id)

        // Sincronizar tabla de mapeos para Word
        const autoMappings = tags.map(tag => ({
          identificador_clave: tag,
          etiqueta_celda: tag,
          tipo_mapeo: 'word_tag'
        }))
        saveMappings(id, autoMappings)

      } catch (err) {
        console.error('[Plantillas IPC] Error al extraer tags en update:', err)
      }
    }

    return { success: true }
  })

  // Eliminar plantilla (soft delete)
  ipcMain.handle('plantillas:delete', (_, id) => {
    db.prepare('UPDATE plantillas_formatos SET activo = 0 WHERE id = ?').run(id)
    return { success: true }
  })

  // Obtener tags/variables de una plantilla
  ipcMain.handle('plantillas:getTags', (_, id) => {
    return db.prepare('SELECT * FROM variables_plantilla WHERE plantilla_id = ?').all(id)
  })

  // Obtener mappings de una plantilla
  ipcMain.handle('plantillas:getMappings', (_, id) => {
    return db.prepare('SELECT * FROM plantilla_mapeos WHERE plantilla_id = ?').all(id)
  })

  // Extraer texto y párrafos de Word (.docx) para edición inline
  ipcMain.handle('plantillas:getParagraphs', async (_, id) => {
    try {
      const plantilla = db.prepare('SELECT * FROM plantillas_formatos WHERE id = ?').get(id)
      if (!plantilla || !plantilla.archivo_plantilla_path || !fs.existsSync(plantilla.archivo_plantilla_path)) {
        throw new Error('Archivo de plantilla no encontrado en el servidor')
      }

      const content = fs.readFileSync(plantilla.archivo_plantilla_path)
      const zip = new PizZip(content)
      const docXml = zip.files['word/document.xml'].asText()

      const paragraphs = []
      // Buscar todos los bloques <w:p>
      const regex = /<w:p\b[^>]*>([\s\S]*?)<\/w:p>/g
      let match
      while ((match = regex.exec(docXml)) !== null) {
        const pContent = match[1]
        // Extraer texto de w:t
        const tRegex = /<w:t\b[^>]*>([^<]*?)<\/w:t>/g
        let tMatch
        let pText = ''
        while ((tMatch = tRegex.exec(pContent)) !== null) {
          pText += tMatch[1]
        }
        if (pContent.includes('<w:t')) {
          paragraphs.push({
            text: pText
          })
        }
      }

      const mappings = db.prepare('SELECT * FROM plantilla_mapeos WHERE plantilla_id = ?').all(id)

      return { success: true, paragraphs, mappings }
    } catch (err) {
      console.error('[Plantillas IPC] Error en getParagraphs:', err)
      return { success: false, error: err.message }
    }
  })

  // Copiar archivo de plantilla al directorio interno de la app
  ipcMain.handle('plantillas:copyToTemplates', async (_, sourcePath, filename) => {
    const dest = path.join(dirs.PLANTILLAS_DIR, filename)
    fs.copyFileSync(sourcePath, dest)
    return { success: true, path: dest }
  })
}

export { registerPlantillasHandlers }
