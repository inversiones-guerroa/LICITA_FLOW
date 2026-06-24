import fs from 'fs'
import PizZip from 'pizzip'

/**
 * Extrae todas las etiquetas {{variable}} de un archivo .docx.
 * Escanea el cuerpo del documento, cabeceras y pies de página.
 * @param {Buffer} fileBuffer - Buffer del archivo .docx.
 * @returns {string[]} Array de variables encontradas.
 */
export function extractTags(fileBuffer) {
  const zip = new PizZip(fileBuffer)
  const tags = new Set()

  // Recorrer todos los archivos dentro del ZIP que están en la carpeta 'word'
  Object.keys(zip.files).forEach(filename => {
    if (filename.startsWith('word/') && filename.endsWith('.xml')) {
      const file = zip.files[filename]
      if (file) {
        const text = file.asText()
        // Eliminar las etiquetas XML completas para limpiar el texto y unir
        // posibles divisiones de tags de MS Word (ej. {{ y el nombre en nodos distintos)
        const plainText = text.replace(/<[^>]+>/g, '')
        
        // Expresión regular para encontrar {{tag}}
        const regex = /\{\{([^}]+)\}\}/g
        let match
        while ((match = regex.exec(plainText)) !== null) {
          const tag = match[1].trim()
          // Evitar registrar loops o condicionales que inician con #, /, ^ o de traducción
          if (tag && !['#', '/', '^', '>'].includes(tag[0])) {
            tags.add(tag)
          }
        }
      }
    }
  })

  return Array.from(tags)
}

/**
 * Lee un archivo de disco, extrae sus tags e inserta los resultados en la BD.
 * @param {Object} db - Instancia de base de datos.
 * @param {number} plantillaId - ID de la plantilla en plantillas_formatos.
 * @param {string} filePath - Ruta absoluta del archivo en disco.
 * @returns {Promise<string[]>} Array de tags extraídos.
 */
export async function parseAndSaveTags(db, plantillaId, filePath) {
  if (!fs.existsSync(filePath)) {
    throw new Error(`El archivo de plantilla no existe en la ruta: ${filePath}`)
  }

  const fileBuffer = fs.readFileSync(filePath)
  const tags = extractTags(fileBuffer)

  // Registrar en la base de datos
  db.prepare('DELETE FROM variables_plantilla WHERE plantilla_id = ?').run(plantillaId)

  if (tags.length > 0) {
    const insert = db.prepare('INSERT INTO variables_plantilla (plantilla_id, nombre_variable) VALUES (?, ?)')
    tags.forEach(tag => {
      insert.run(plantillaId, tag)
    })
  }

  return tags
}
