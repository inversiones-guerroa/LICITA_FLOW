import fs from 'fs'
import path from 'path'
import PizZip from 'pizzip'
import Docxtemplater from 'docxtemplater'

/**
 * Genera un buffer de Word (.docx) a partir de una plantilla e inyectando datos.
 * @param {string} templatePath - Ruta de la plantilla .docx.
 * @param {Object} data - Datos a inyectar en las variables.
 * @returns {Buffer} El buffer del archivo generado.
 */
export function generateDocx(templatePath, data) {
  if (!fs.existsSync(templatePath)) {
    throw new Error(`La plantilla no existe: ${templatePath}`)
  }

  const content = fs.readFileSync(templatePath, 'binary')
  const zip = new PizZip(content)
  
  const doc = new Docxtemplater(zip, {
    paragraphLoop: true,
    linebreaks: true,
    delimiters: { start: '{{', end: '}}' }
  })

  // Inyectar variables
  doc.render(data)

  // Retornar buffer empaquetado
  return doc.getZip().generate({ type: 'nodebuffer' })
}

/**
 * Empaqueta una lista de archivos existentes en un archivo .ZIP comprimido.
 * Usa PizZip (ya disponible) en lugar de archiver para evitar problemas de ESM/CJS con Vite.
 * @param {Object[]} files - Lista de archivos [{ name: '01_Doc.pdf', path: '/abs/doc.pdf' }].
 * @param {string} outputPath - Ruta completa del archivo .ZIP de salida.
 * @returns {Promise<string>} La ruta del archivo ZIP generado.
 */
export function generateZipPackage(files, outputPath) {
  return new Promise((resolve, reject) => {
    try {
      // Asegurar directorio de salida
      const dir = path.dirname(outputPath)
      if (dir && !fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true })
      }

      const zip = new PizZip()

      // Agregar cada archivo al ZIP
      let addedCount = 0
      files.forEach(file => {
        if (fs.existsSync(file.path)) {
          const fileData = fs.readFileSync(file.path)
          zip.file(file.name, fileData)
          addedCount++
        } else {
          console.warn(`[ZIP Generator] Saltando archivo inexistente: ${file.path}`)
        }
      })

      if (addedCount === 0) {
        reject(new Error('No se encontraron archivos para empaquetar'))
        return
      }

      // Generar el buffer del ZIP
      const zipBuffer = zip.generate({
        type: 'nodebuffer',
        compression: 'DEFLATE',
        compressionOptions: { level: 9 }
      })

      // Escribir al disco
      fs.writeFileSync(outputPath, zipBuffer)
      console.log(`[ZIP Generator] Archivo ZIP creado: ${zipBuffer.length} bytes en ${outputPath}`)
      resolve(outputPath)
    } catch (err) {
      console.error('[ZIP Generator] Error:', err)
      reject(err)
    }
  })
}

/**
 * Aplica una hoja membretada a un documento generado.
 * Copia headers, footers y media de la membretada al documento.
 * @param {Buffer} docBuffer - Buffer del documento generado.
 * @param {string} letterheadPath - Ruta de la hoja membretada .docx.
 * @returns {Buffer} Buffer del documento con la membretada aplicada.
 */
export function applyLetterhead(docBuffer, letterheadPath) {
  if (!letterheadPath || !fs.existsSync(letterheadPath)) {
    console.warn('[Letterhead] Archivo de membretada no encontrado:', letterheadPath)
    return docBuffer
  }

  try {
    const letterheadContent = fs.readFileSync(letterheadPath, 'binary')
    const letterheadZip = new PizZip(letterheadContent)
    const docZip = new PizZip(docBuffer)

    // 1. Copiar headers y footers de la membretada al documento
    const filesToCopy = Object.keys(letterheadZip.files).filter(name => {
      return (
        name.startsWith('word/header') ||
        name.startsWith('word/footer') ||
        name.startsWith('word/media/') ||
        name === 'word/_rels/header1.xml.rels' ||
        name === 'word/_rels/header2.xml.rels' ||
        name === 'word/_rels/header3.xml.rels' ||
        name === 'word/_rels/footer1.xml.rels' ||
        name === 'word/_rels/footer2.xml.rels' ||
        name === 'word/_rels/footer3.xml.rels'
      )
    })

    filesToCopy.forEach(fileName => {
      const file = letterheadZip.files[fileName]
      if (!file.dir) {
        docZip.file(fileName, file.asUint8Array())
      }
    })

    // 2. Actualizar las relaciones del documento para incluir headers/footers
    const relsPath = 'word/_rels/document.xml.rels'
    if (letterheadZip.files[relsPath] && docZip.files[relsPath]) {
      const letterheadRels = letterheadZip.files[relsPath].asText()
      const docRels = docZip.files[relsPath].asText()

      // Extraer relaciones de header/footer de la membretada
      const headerFooterRels = []
      const relRegex = /<Relationship[^>]+(header|footer)[^>]*\/>/gi
      let match
      while ((match = relRegex.exec(letterheadRels)) !== null) {
        headerFooterRels.push(match[0])
      }

      if (headerFooterRels.length > 0) {
        // Remover relaciones de header/footer existentes en el doc
        let cleanedDocRels = docRels.replace(/<Relationship[^>]+(header|footer)[^>]*\/>/gi, '')
        // Insertar las nuevas antes de </Relationships>
        cleanedDocRels = cleanedDocRels.replace(
          '</Relationships>',
          headerFooterRels.join('\n') + '\n</Relationships>'
        )
        docZip.file(relsPath, cleanedDocRels)
      }
    }

    // 3. Actualizar document.xml para referenciar los headers/footers de la membretada
    if (letterheadZip.files['word/document.xml'] && docZip.files['word/document.xml']) {
      const letterheadDocXml = letterheadZip.files['word/document.xml'].asText()
      let docXml = docZip.files['word/document.xml'].asText()

      // Extraer referencias a header/footer del sectPr de la membretada
      const sectPrMatch = letterheadDocXml.match(/<w:sectPr\b[\s\S]*?<\/w:sectPr>/i)
      if (sectPrMatch) {
        const headerFooterRefs = []
        const refRegex = /<w:(headerReference|footerReference)[^\/]*\/>/gi
        let refMatch
        while ((refMatch = refRegex.exec(sectPrMatch[0])) !== null) {
          headerFooterRefs.push(refMatch[0])
        }

        if (headerFooterRefs.length > 0) {
          // Remover refs existentes y agregar las de la membretada
          docXml = docXml.replace(/<w:(headerReference|footerReference)[^\/]*\/>/gi, '')
          // Insertar justo después de <w:sectPr...>
          docXml = docXml.replace(
            /(<w:sectPr\b[^>]*>)/i,
            '$1' + headerFooterRefs.join('')
          )
          docZip.file('word/document.xml', docXml)
        }
      }
    }

    // 4. Copiar Content_Types si hay nuevos tipos de media
    if (letterheadZip.files['[Content_Types].xml'] && docZip.files['[Content_Types].xml']) {
      const letterheadCT = letterheadZip.files['[Content_Types].xml'].asText()
      let docCT = docZip.files['[Content_Types].xml'].asText()

      // Extraer overrides de header/footer
      const overrideRegex = /<Override[^>]+(header|footer)[^>]*\/>/gi
      let ctMatch
      const overrides = []
      while ((ctMatch = overrideRegex.exec(letterheadCT)) !== null) {
        // Solo agregar si no existe ya
        if (!docCT.includes(ctMatch[0])) {
          overrides.push(ctMatch[0])
        }
      }

      if (overrides.length > 0) {
        docCT = docCT.replace('</Types>', overrides.join('\n') + '\n</Types>')
        docZip.file('[Content_Types].xml', docCT)
      }
    }

    console.log('[Letterhead] Hoja membretada aplicada correctamente')
    return docZip.generate({ type: 'nodebuffer' })
  } catch (err) {
    console.error('[Letterhead] Error aplicando membretada:', err)
    return docBuffer // Si falla, retornar el documento sin cambios
  }
}
