import path from 'path'
import fs from 'fs'
import { pathToFileURL } from 'url'
import { ipcMain } from 'electron'
import PizZip from 'pizzip'
import Docxtemplater from 'docxtemplater'
import ExcelJS from 'exceljs'
import { PDFDocument } from 'pdf-lib'

function registerGeneradorHandlers({ db, dirs }) {
  ipcMain.handle('generador:run', async (event, licitacionId) => {
    const sender = event.sender

    const sendProgress = (message, percent) => {
      sender.send('generador:progress', { message, percent })
    }

    try {
      // 1. Obtener datos de la licitación
      sendProgress('Obteniendo datos de la licitación...', 5)
      const licitacionIdNum = Number(licitacionId)
      if (!licitacionIdNum) throw new Error('ID de licitación inválido')

      const licitacion = db.prepare(`
        SELECT l.*, e.nombre as ente_nombre, e.logo_path as ente_logo
        FROM licitaciones l
        LEFT JOIN entes_contratantes e ON e.id = l.ente_id
        WHERE l.id = ?
      `).get(licitacionIdNum)

      if (!licitacion) throw new Error('Licitación no encontrada')

      const empresa = db.prepare('SELECT * FROM empresa_perfil WHERE id = 1').get()
      const items = db.prepare(`
        SELECT * FROM licitacion_items 
        WHERE licitacion_id = ? AND incluido = 1 
        ORDER BY orden
      `).all(licitacionId)

      // 2. Crear carpeta del expediente
      sendProgress('Creando carpeta del expediente...', 10)
      const folderName = sanitizeFolderName(`${licitacion.ente_nombre} - ${licitacion.nombre}`)
      const expedienteDir = path.join(dirs.EXPEDIENTES_DIR, folderName)

      if (!fs.existsSync(expedienteDir)) {
        fs.mkdirSync(expedienteDir, { recursive: true })
      }

      // 3. Procesar cada item
      const totalItems = items.length
      const archivosGenerados = []

      for (let i = 0; i < items.length; i++) {
        const item = items[i]
        const num = String(i + 1).padStart(2, '0')
        const percent = 10 + Math.round((i / totalItems) * 75)

        sendProgress(`Procesando: ${item.nombre}...`, percent)

        let archivoDestino = null

        if (item.tipo === 'documento') {
          // Copiar PDF estático
          archivoDestino = await procesarDocumentoEstatico(item, num, expedienteDir, db)
        } else if (item.tipo === 'plantilla') {
          // Generar desde plantilla
          archivoDestino = await procesarPlantilla(item, num, expedienteDir, db, empresa, licitacion)
        }

        if (archivoDestino) {
          archivosGenerados.push(archivoDestino)
          // Actualizar path en DB
          db.prepare('UPDATE licitacion_items SET archivo_generado_path = ?, generado = 1 WHERE id = ?')
            .run(archivoDestino, item.id)
        }
      }

      // 4. Crear índice del expediente (HTML → PDF vía Electron print)
      sendProgress('Generando índice del expediente...', 80)
      const indiceHtml = generarHtmlIndice(licitacion, empresa, items, archivosGenerados)
      const indiceDestino = path.join(expedienteDir, '00_INDICE.html')
      fs.writeFileSync(indiceDestino, indiceHtml, 'utf-8')

      // 4.5. Generar PDF Unificado (fusionar archivos soportados)
      sendProgress('Fusionando PDFs para versión unificada...', 87)
      const unificadoPath = await fusionarPdfs(archivosGenerados, expedienteDir, licitacion.nombre)

      sendProgress('Preparando vista previa para impresión...', 92)
      const previewPath = generarHtmlPreviewExpediente({
        licitacion,
        empresa,
        items,
        archivos: archivosGenerados,
        expedienteDir,
        indicePath: indiceDestino,
        unificadoPath,
      })

      // 5. Actualizar rutas en DB
      sendProgress('Guardando registro...', 95)
      db.prepare(`
        UPDATE licitaciones SET 
          carpeta_output_path = ?, pdf_unificado_path = ?, updated_at = CURRENT_TIMESTAMP
        WHERE id = ?
      `).run(expedienteDir, unificadoPath, licitacionId)

      sendProgress('¡Expediente generado con éxito!', 100)

      return {
        success: true,
        carpeta: expedienteDir,
        unificado: unificadoPath,
        archivos: archivosGenerados,
        indice: indiceDestino,
        previewHtml: previewPath,
        titulo: licitacion.nombre,
      }

    } catch (error) {
      console.error('[Generador] Error:', error)
      return { success: false, error: error.message }
    }
  })
}

async function procesarDocumentoEstatico(item, num, expedienteDir, db) {
  const doc = db.prepare('SELECT * FROM documentos_estaticos WHERE id = ?').get(item.referencia_id)
  if (!doc || !doc.archivo_path || !fs.existsSync(doc.archivo_path)) {
    console.warn(`[Generador] Archivo no encontrado para: ${item.nombre}`)
    return null
  }

  const ext = path.extname(doc.archivo_path)
  const destNombre = `${num}_${sanitizeFolderName(item.nombre)}${ext}`
  const destPath = path.join(expedienteDir, destNombre)
  fs.copyFileSync(doc.archivo_path, destPath)
  return destPath
}

async function procesarPlantilla(item, num, expedienteDir, db, empresa, licitacion) {
  const plantilla = db.prepare('SELECT * FROM plantillas_formatos WHERE id = ?').get(item.referencia_id)
  if (!plantilla) return null

  const datos = typeof item.datos_json === 'string' ? JSON.parse(item.datos_json) : item.datos_json || {}

  // Variables del sistema disponibles en todos los formatos
  const variables = {
    nombre_empresa: empresa.nombre || '',
    rif: empresa.rif || '',
    direccion: empresa.direccion || '',
    ciudad: empresa.ciudad || '',
    telefono: empresa.telefono || '',
    email: empresa.email || '',
    representante_legal: empresa.representante_legal || '',
    cargo_representante: empresa.cargo_representante || '',
    registro_mercantil: empresa.registro_mercantil || '',
    nombre_proceso: licitacion.nombre || '',
    nombre_ente: licitacion.ente_nombre || '',
    fecha_actual: new Date().toLocaleDateString('es-VE', { day:'2-digit', month:'2-digit', year:'numeric' }),
    ...datos
  }

  if (plantilla.tipo === 'html') {
    return await procesarPlantillaHtml(plantilla, variables, num, expedienteDir, item.nombre)
  } else if (plantilla.tipo === 'word') {
    return await procesarPlantillaWord(plantilla, variables, num, expedienteDir, item.nombre)
  } else if (plantilla.tipo === 'excel') {
    return await procesarPlantillaExcel(plantilla, variables, num, expedienteDir, item.nombre)
  }

  return null
}

async function procesarPlantillaHtml(plantilla, variables, num, expedienteDir, nombre) {
  // Para plantillas HTML: generar el archivo con los datos sustituidos
  if (!plantilla.archivo_plantilla_path || !fs.existsSync(plantilla.archivo_plantilla_path)) {
    // Si no hay archivo, generar HTML básico con los campos llenados
    const html = generarHtmlBasico(plantilla, variables)
    const destNombre = `${num}_${sanitizeFolderName(nombre)}.html`
    const destPath = path.join(expedienteDir, destNombre)
    fs.writeFileSync(destPath, html, 'utf-8')
    return destPath
  }

  let template = fs.readFileSync(plantilla.archivo_plantilla_path, 'utf-8')
  Object.entries(variables).forEach(([key, val]) => {
    template = template.replaceAll(`{{${key}}}`, val || '')
  })

  const destNombre = `${num}_${sanitizeFolderName(nombre)}.html`
  const destPath = path.join(expedienteDir, destNombre)
  fs.writeFileSync(destPath, template, 'utf-8')
  return destPath
}

async function procesarPlantillaWord(plantilla, variables, num, expedienteDir, nombre) {
  try {
    const content = fs.readFileSync(plantilla.archivo_plantilla_path, 'binary')
    const zip = new PizZip(content)
    const doc = new Docxtemplater(zip, {
      paragraphLoop: true,
      linebreaks: true,
      delimiters: { start: '{{', end: '}}' }
    })

    doc.render(variables)
    const buf = doc.getZip().generate({ type: 'nodebuffer' })

    const destNombre = `${num}_${sanitizeFolderName(nombre)}.docx`
    const destPath = path.join(expedienteDir, destNombre)
    fs.writeFileSync(destPath, buf)
    return destPath
  } catch (error) {
    console.error('[Generador] Error Word:', error)
    return null
  }
}

async function procesarPlantillaExcel(plantilla, variables, num, expedienteDir, nombre) {
  try {
    const workbook = new ExcelJS.Workbook()
    await workbook.xlsx.readFile(plantilla.archivo_plantilla_path)

    const campos = JSON.parse(plantilla.campos_json || '[]')

    workbook.eachSheet((sheet) => {
      campos.forEach(campo => {
        if (campo.celda && variables[campo.key] !== undefined) {
          sheet.getCell(campo.celda).value = variables[campo.key] || ''
        }
      })
    })

    const destNombre = `${num}_${sanitizeFolderName(nombre)}.xlsx`
    const destPath = path.join(expedienteDir, destNombre)
    await workbook.xlsx.writeFile(destPath)
    return destPath
  } catch (error) {
    console.error('[Generador] Error Excel:', error)
    return null
  }
}

function generarHtmlBasico(plantilla, variables) {
  const campos = JSON.parse(plantilla.campos_json || '[]')
  const filas = campos.map(campo => `
    <tr>
      <td class="label">${campo.label}</td>
      <td class="valor">${variables[campo.key] || ''}</td>
    </tr>
  `).join('')

  return `<!DOCTYPE html>
<html lang="es">
<head>
  <meta charset="UTF-8">
  <title>${plantilla.nombre}</title>
  <style>
    body { font-family: Arial, sans-serif; font-size: 11pt; margin: 2cm; }
    h1 { text-align: center; font-size: 13pt; }
    table { width: 100%; border-collapse: collapse; }
    td { padding: 6px 10px; border: 1px solid #000; }
    .label { font-weight: bold; width: 40%; background: #f0f0f0; }
    .empresa { text-align: center; margin-bottom: 20px; }
  </style>
</head>
<body>
  <div class="empresa">
    <strong>${variables.nombre_empresa}</strong><br>
    RIF: ${variables.rif}
  </div>
  <h1>${plantilla.codigo ? plantilla.codigo + ' - ' : ''}${plantilla.nombre}</h1>
  <p style="text-align:center;font-style:italic">("${variables.nombre_proceso}")</p>
  <table>${filas}</table>
  <br>
  <p><strong>Representante Legal:</strong> ${variables.representante_legal}</p>
  <p><strong>Cargo:</strong> ${variables.cargo_representante}</p>
</body>
</html>`
}

async function fusionarPdfs(archivos, expedienteDir, nombreLicitacion) {
  try {
    const mergedPdf = await PDFDocument.create()

    for (const file of archivos) {
      if (!file) continue
      const ext = path.extname(file).toLowerCase()
      
      // We only merge actual PDFs via pdf-lib in this naive approach
      if (ext === '.pdf') {
        try {
          const pdfBytes = fs.readFileSync(file)
          const pdfDoc = await PDFDocument.load(pdfBytes)
          const copiedPages = await mergedPdf.copyPages(pdfDoc, pdfDoc.getPageIndices())
          copiedPages.forEach((page) => mergedPdf.addPage(page))
        } catch (err) {
          console.warn('[Generador] No se pudo agregar al PDF unificado:', file, err.message)
        }
      }
    }

    if (mergedPdf.getPageCount() > 0) {
      const mergedBytes = await mergedPdf.save()
      const destName = sanitizeFolderName(`UNIFICADO_${nombreLicitacion}.pdf`)
      const destPath = path.join(expedienteDir, destName)
      fs.writeFileSync(destPath, mergedBytes)
      return destPath
    }
    
    return ''
  } catch (err) {
    console.error('[Generador] Error fusionando PDFs:', err)
    return ''
  }
}

function generarHtmlIndice(licitacion, empresa, items, archivos) {
  const filas = items.map((item, i) => `
    <tr>
      <td>${String(i + 1).padStart(2, '0')}</td>
      <td>${item.nombre}</td>
      <td>${item.tipo === 'documento' ? 'Documento Estático' : 'Formato Dinámico'}</td>
    </tr>
  `).join('')

  return `<!DOCTYPE html>
<html lang="es">
<head>
  <meta charset="UTF-8">
  <title>Índice - ${licitacion.nombre}</title>
  <style>
    body { font-family: Arial, sans-serif; font-size: 11pt; margin: 2cm; }
    h1,h2 { text-align: center; }
    table { width: 100%; border-collapse: collapse; margin-top: 20px; }
    th { background: #1a1a2e; color: white; padding: 8px; }
    td { padding: 8px; border: 1px solid #ccc; }
    tr:nth-child(even) { background: #f5f5f5; }
  </style>
</head>
<body>
  <h1>${empresa.nombre || 'Mi Empresa'}</h1>
  <h2>Expediente de Licitación</h2>
  <p><strong>Proceso:</strong> ${licitacion.nombre}</p>
  <p><strong>Ente Contratante:</strong> ${licitacion.ente_nombre}</p>
  <p><strong>Fecha:</strong> ${new Date().toLocaleDateString('es-VE')}</p>
  <table>
    <thead><tr><th>#</th><th>Documento</th><th>Tipo</th></tr></thead>
    <tbody>${filas}</tbody>
  </table>
</body>
</html>`
}

function sanitizeFolderName(name) {
  return name.replace(/[<>:"/\\|?*]/g, '_').substring(0, 80)
}

function toFileUrl(filePath) {
  if (!filePath) return ''
  try {
    return pathToFileURL(filePath).href
  } catch {
    return ''
  }
}

function generarHtmlPreviewExpediente({ licitacion, empresa, items, archivos, expedienteDir, indicePath, unificadoPath }) {
  const titulo = `${licitacion.nombre} — ${licitacion.ente_nombre}`
  const carpetaEsc = expedienteDir.replace(/\\/g, '\\\\').replace(/'/g, "\\'")

  let cuerpo = ''

  if (unificadoPath && fs.existsSync(unificadoPath)) {
    const pdfUrl = toFileUrl(unificadoPath)
    cuerpo += `
      <section class="doc-section">
        <h2 class="doc-title">Expediente unificado (PDF)</h2>
        <embed class="pdf-embed" type="application/pdf" src="${pdfUrl}" />
      </section>
    `
  }

  const listaArchivos = [indicePath, ...(archivos || [])].filter(Boolean)
  const vistos = new Set()

  listaArchivos.forEach((filePath, idx) => {
    if (!filePath || !fs.existsSync(filePath) || vistos.has(filePath)) return
    if (unificadoPath && filePath === unificadoPath) return
    vistos.add(filePath)

    const ext = path.extname(filePath).toLowerCase()
    const nombre = path.basename(filePath)
    const fileUrl = toFileUrl(filePath)

    if (ext === '.html' || ext === '.htm') {
      let inner = ''
      try {
        inner = fs.readFileSync(filePath, 'utf-8')
        const bodyMatch = inner.match(/<body[^>]*>([\s\S]*)<\/body>/i)
        if (bodyMatch) inner = bodyMatch[1]
      } catch {
        inner = `<p>No se pudo cargar ${nombre}</p>`
      }
      cuerpo += `
        <section class="doc-section page-break">
          <h2 class="doc-title">${nombre}</h2>
          <div class="html-doc">${inner}</div>
        </section>
      `
    } else if (ext === '.pdf') {
      cuerpo += `
        <section class="doc-section page-break">
          <h2 class="doc-title">${nombre}</h2>
          <embed class="pdf-embed" type="application/pdf" src="${fileUrl}" />
        </section>
      `
    } else {
      cuerpo += `
        <section class="doc-section page-break">
          <h2 class="doc-title">${nombre}</h2>
          <p class="muted">Archivo adjunto (${ext || 'sin extensión'}). Ábrelo desde la carpeta del expediente.</p>
        </section>
      `
    }
  })

  if (!cuerpo.trim()) {
    cuerpo = `
      <section class="doc-section">
        <p>Este expediente no incluye documentos para previsualizar. El registro de la licitación se guardó correctamente.</p>
        <ul>${items.map((it, i) => `<li>${String(i + 1).padStart(2, '0')} — ${it.nombre}</li>`).join('')}</ul>
      </section>
    `
  }

  const html = `<!DOCTYPE html>
<html lang="es">
<head>
  <meta charset="UTF-8" />
  <title>Vista previa — ${titulo}</title>
  <style>
    * { box-sizing: border-box; }
    body { margin: 0; font-family: 'Segoe UI', Arial, sans-serif; background: #525659; color: #111; }
    .toolbar {
      position: sticky; top: 0; z-index: 100;
      display: flex; align-items: center; gap: 10px; flex-wrap: wrap;
      padding: 12px 20px; background: #1e293b; color: #f8fafc;
      border-bottom: 1px solid #334155;
    }
    .toolbar h1 { font-size: 15px; font-weight: 600; margin: 0; flex: 1; min-width: 200px; }
    .toolbar button {
      padding: 8px 16px; border-radius: 8px; border: none; cursor: pointer;
      font-size: 13px; font-weight: 600;
    }
    .btn-print { background: #6366f1; color: #fff; }
    .btn-print:hover { background: #4f46e5; }
    .btn-folder { background: #334155; color: #fff; }
    .btn-close { background: transparent; color: #cbd5e1; border: 1px solid #475569; }
    .preview-wrap { max-width: 900px; margin: 24px auto; padding: 0 16px 40px; }
    .paper {
      background: #fff; border-radius: 4px; box-shadow: 0 4px 24px rgba(0,0,0,0.35);
      padding: 24px; min-height: 200px;
    }
    .doc-section { margin-bottom: 32px; }
    .doc-title {
      font-size: 14px; font-weight: 700; color: #334155;
      margin: 0 0 12px; padding-bottom: 8px; border-bottom: 2px solid #e2e8f0;
    }
    .pdf-embed { width: 100%; height: 80vh; min-height: 480px; border: 1px solid #e2e8f0; }
    .html-doc { font-size: 11pt; line-height: 1.5; }
    .html-doc table { width: 100%; border-collapse: collapse; }
    .muted { color: #64748b; font-size: 13px; }
    .page-break { page-break-before: always; }
    @media print {
      body { background: #fff; }
      .toolbar { display: none !important; }
      .preview-wrap { margin: 0; padding: 0; max-width: none; }
      .paper { box-shadow: none; border-radius: 0; padding: 0; }
      .pdf-embed { height: auto; min-height: 0; page-break-inside: avoid; }
    }
  </style>
</head>
<body>
  <div class="toolbar no-print">
    <h1>${titulo}</h1>
    <button type="button" class="btn-print" id="btn-print">🖨️ Imprimir…</button>
    <button type="button" class="btn-folder" id="btn-folder">📂 Carpeta</button>
    <button type="button" class="btn-close" id="btn-close">Cerrar</button>
  </div>
  <div class="preview-wrap">
    <div class="paper">
      <header style="text-align:center;margin-bottom:24px">
        <strong style="font-size:16px">${empresa?.nombre || 'Mi Empresa'}</strong><br/>
        <span style="font-size:12px;color:#64748b">Expediente de licitación · ${new Date().toLocaleDateString('es-VE')}</span>
      </header>
      ${cuerpo}
    </div>
  </div>
  <script>
    document.getElementById('btn-print')?.addEventListener('click', () => window.previewApi?.print());
    document.getElementById('btn-close')?.addEventListener('click', () => window.previewApi?.close());
    document.getElementById('btn-folder')?.addEventListener('click', () => window.previewApi?.openFolder('${carpetaEsc}'));
  </script>
</body>
</html>`

  const destPath = path.join(expedienteDir, 'PREVIEW_EXPEDIENTE.html')
  fs.writeFileSync(destPath, html, 'utf-8')
  return destPath
}

export { registerGeneradorHandlers }
