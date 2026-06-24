// Entes Contratantes View
import { openModal, closeModal, confirm } from '../components/modal.js'

export async function renderEntes(container) {
  container.innerHTML = `
    <div class="view">
      <div class="view-header">
        <div>
          <h1 class="view-title">Entes Contratantes</h1>
          <p class="view-subtitle">Gestiona los clientes contratantes y sus plantillas de formatos y requisitos</p>
        </div>
        <button class="btn btn-primary" id="btn-add-ente">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="16"/>
            <line x1="8" y1="12" x2="16" y2="12"/>
          </svg>
          Nuevo Ente
        </button>
      </div>
      <div id="entes-list-container">
        <div style="text-align:center;padding:40px"><div class="spinner" style="margin:0 auto"></div></div>
      </div>
    </div>
  `

  let entes = []

  async function loadEntes() {
    entes = await window.api.entes.list()
    const listContainer = document.getElementById('entes-list-container')

    if (entes.length === 0) {
      listContainer.innerHTML = `
        <div class="empty-state">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
            <path d="M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2"/>
            <circle cx="9" cy="7" r="4"/>
            <path d="M23 21v-2a4 4 0 00-3-3.87"/>
            <path d="M16 3.13a4 4 0 010 7.75"/>
          </svg>
          <span class="empty-state-title">No hay entes contratantes</span>
          <span class="empty-state-desc">Agrega el primer ente usando el botón superior</span>
          <button class="btn btn-primary" id="btn-empty-add">Agregar Ente</button>
        </div>`
      document.getElementById('btn-empty-add')?.addEventListener('click', () => openEnteModal())
      return
    }

    // Load templates for each ente to display template count
    const entesWithTemplates = await Promise.all(entes.map(async (e) => {
      const plantillas = await window.api.plantillas.list(e.id)
      return {
        ...e,
        num_plantillas: plantillas.length
      }
    }))

    listContainer.innerHTML = `
      <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(320px,1fr));gap:16px">
        ${entesWithTemplates.map(e => `
          <div class="card" style="display:flex;flex-direction:column;gap:12px">
            <div style="display:flex;align-items:center;gap:12px">
              <div style="width:44px;height:44px;background:var(--bg-elevated);border:1px solid var(--border);border-radius:10px;display:flex;align-items:center;justify-content:center;overflow:hidden;flex-shrink:0">
                ${e.logo_path 
                  ? `<img src="file://${e.logo_path}" style="width:100%;height:100%;object-fit:contain" />`
                  : `<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="var(--text-muted)" stroke-width="2">
                       <path d="M3 9l9-7 9 7v11a2 2 0 01-2 2H5a2 2 0 01-2-2z"/>
                     </svg>`
                }
              </div>
              <div style="flex:1;min-width:0">
                <div style="font-weight:700;font-size:14px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${e.nombre}</div>
                ${e.rif ? `<div style="font-size:11px;color:var(--text-muted)">RIF: ${e.rif}</div>` : ''}
              </div>
            </div>
            <div style="display:flex;gap:8px">
              <span class="badge badge--brand">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="width:10px;height:10px">
                  <path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z"/>
                </svg>
                ${e.num_plantillas || 0} formatos
              </span>
              <span class="badge badge--neutral">
                📍 ${e.ciudad || 'Sin Ciudad'}
              </span>
            </div>
            <div style="display:flex;gap:8px;margin-top:4px">
              <button class="btn btn-secondary btn-sm btn-view-ente" style="flex:1" data-id="${e.id}">
                Ver Formatos y Licitaciones
              </button>
              <button class="btn btn-secondary btn-sm btn-edit-ente" data-id="${e.id}" title="Editar">✏️</button>
              <button class="btn btn-danger btn-sm btn-del-ente" data-id="${e.id}" title="Eliminar">🗑</button>
            </div>
          </div>
        `).join('')}
      </div>
    `

    listContainer.querySelectorAll('.btn-view-ente').forEach(btn => {
      btn.addEventListener('click', () => {
        const ente = entes.find(x => x.id === Number(btn.dataset.id))
        if (ente) renderEnteDetail(container, ente)
      })
    })
    listContainer.querySelectorAll('.btn-edit-ente').forEach(btn => {
      btn.addEventListener('click', () => openEnteModal(Number(btn.dataset.id)))
    })
    listContainer.querySelectorAll('.btn-del-ente').forEach(btn => {
      btn.addEventListener('click', () => deleteEnte(Number(btn.dataset.id)))
    })
  }

  async function openEnteModal(enteId) {
    const ente = enteId ? entes.find(e => e.id === enteId) : null
    let selectedLogoPath = ente?.logo_path || ''

    openModal({
      title: ente ? 'Editar Ente Contratante' : 'Nuevo Ente Contratante',
      body: `
        <div class="form-group">
          <label>Nombre del Ente *</label>
          <input type="text" id="ente-nombre" value="${ente?.nombre || ''}" placeholder="PDVSA VASSA, Casa de la Moneda..." />
        </div>
        <div class="form-grid">
          <div class="form-group">
            <label>RIF</label>
            <input type="text" id="ente-rif" value="${ente?.rif || ''}" placeholder="G-20000000-0" />
          </div>
          <div class="form-group">
            <label>Ciudad</label>
            <input type="text" id="ente-ciudad" value="${ente?.ciudad || ''}" placeholder="Caracas" />
          </div>
        </div>
        <div class="form-group">
          <label>Logo del Ente (aparece en los formatos)</label>
          <div style="display:flex;gap:10px;align-items:center">
            <button type="button" class="btn btn-secondary btn-sm" id="btn-logo-ente">Seleccionar Logo</button>
            <span id="logo-ente-name" style="font-size:12px;color:var(--text-secondary)">
              ${selectedLogoPath ? selectedLogoPath.split(/[\\/]/).pop() : 'Ninguno'}
            </span>
          </div>
        </div>
        <div class="form-group">
          <label>Notas</label>
          <textarea id="ente-notas" rows="2" placeholder="Información adicional...">${ente?.notes || ente?.notas || ''}</textarea>
        </div>
      `,
      footer: `
        <button type="button" class="btn btn-secondary" id="modal-cancel">Cancelar</button>
        <button type="button" class="btn btn-primary" id="modal-save">${ente ? 'Actualizar' : 'Crear Ente'}</button>
      `
    })

    document.getElementById('btn-logo-ente')?.addEventListener('click', async () => {
      const result = await window.api.dialog.openFile({
        title: 'Logo del Ente',
        filters: [{ name: 'Imágenes', extensions: ['png', 'jpg', 'jpeg', 'svg'] }],
        properties: ['openFile']
      })
      if (!result.canceled && result.filePaths[0]) {
        selectedLogoPath = result.filePaths[0]
        document.getElementById('logo-ente-name').textContent = selectedLogoPath.split(/[\\/]/).pop()
      }
    })

    document.getElementById('modal-cancel')?.addEventListener('click', () => closeModal())
    document.getElementById('modal-save')?.addEventListener('click', async () => {
      const nombre = document.getElementById('ente-nombre').value.trim()
      if (!nombre) { window.toast('Ingresa el nombre del ente', 'warning'); return }
      const data = {
        nombre,
        rif: document.getElementById('ente-rif').value,
        ciudad: document.getElementById('ente-ciudad').value,
        logo_path: selectedLogoPath,
        notas: document.getElementById('ente-notas').value,
      }
      if (enteId) {
        await window.api.entes.update(enteId, data)
        window.toast('Ente actualizado', 'success')
      } else {
        await window.api.entes.create(data)
        window.toast('Ente creado correctamente', 'success')
      }
      closeModal()
      await loadEntes()
    })
  }

  async function deleteEnte(id) {
    const ok = await confirm('¿Eliminar este ente contratante? Las licitaciones asociadas mantendrán su registro pero las plantillas se desactivarán.', 'Eliminar Ente')
    if (!ok) return
    await window.api.entes.delete(id)
    window.toast('Ente eliminado', 'success')
    await loadEntes()
  }

  document.getElementById('btn-add-ente')?.addEventListener('click', () => openEnteModal())

  await loadEntes()
}

// Detail view for a specific Ente contratante (Formatos + Licitaciones Activas)
async function renderEnteDetail(mainContent, ente) {
  let activeTab = 'formatos'
  let plantillas = []
  let licitaciones = []

  async function loadData() {
    plantillas = await window.api.plantillas.list(ente.id)
    const allLicitaciones = await window.api.licitaciones.list()
    licitaciones = allLicitaciones.filter(l => l.ente_id === ente.id)
  }

  function renderView() {
    mainContent.innerHTML = `
      <div class="view">
        <div class="view-header">
          <div style="display:flex;align-items:center;gap:14px">
            <button class="btn btn-secondary btn-sm" id="btn-back">← Volver</button>
            <div>
              <h1 class="view-title">${ente.nombre}</h1>
              <p class="view-subtitle">Formatos pregrabados y licitaciones del Ente Contratante</p>
            </div>
          </div>
        </div>

        <div class="card" style="margin-bottom:20px; display:grid; grid-template-columns: 1fr 2fr; gap: 20px;">
          <div style="border-right: 1px solid var(--border); padding-right: 20px;">
            <div style="display:flex; justify-content:center; margin-bottom: 12px;">
              <div style="width:90px;height:90px;background:var(--bg-elevated);border:1px solid var(--border);border-radius:12px;display:flex;align-items:center;justify-content:center;overflow:hidden;flex-shrink:0">
                ${ente.logo_path 
                  ? `<img src="file://${ente.logo_path}" style="width:100%;height:100%;object-fit:contain" />`
                  : `<svg width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="var(--text-muted)" stroke-width="1.5">
                       <path d="M3 9l9-7 9 7v11a2 2 0 01-2 2H5a2 2 0 01-2-2z"/>
                     </svg>`
                }
              </div>
            </div>
            <div style="font-weight:700; font-size:15px; text-align:center; margin-bottom: 4px;">${ente.nombre}</div>
            <div style="font-size:11px; color:var(--text-muted); text-align:center;">RIF: ${ente.rif || 'Sin RIF'}</div>
            <div style="font-size:11px; color:var(--text-muted); text-align:center; margin-top: 4px;">📍 ${ente.ciudad || 'Sin Ciudad'}</div>
          </div>
          <div>
            <h3 style="font-size:13px; font-weight:600; margin-bottom: 6px; color:var(--text-secondary)">Notas y Observaciones</h3>
            <p style="font-size:12px; color:var(--text-secondary); white-space: pre-wrap; line-height: 1.5; background: var(--bg-elevated); padding: 10px; border-radius: 8px; border: 1px solid var(--border); min-height: 80px; margin:0">
              ${ente.notas || 'No hay notas ingresadas para este ente.'}
            </p>
          </div>
        </div>

        <!-- Pestañas -->
        <div style="display:flex; border-bottom: 1px solid var(--border); margin-bottom: 20px; gap: 16px;">
          <button class="tab-btn ${activeTab === 'formatos' ? 'active' : ''}" id="tab-btn-formatos" style="background:none; border:none; padding:10px 16px; font-weight:600; cursor:pointer; color: ${activeTab === 'formatos' ? 'var(--brand-light)' : 'var(--text-muted)'}; border-bottom: 2px solid ${activeTab === 'formatos' ? 'var(--brand-light)' : 'transparent'}">
            Formatos / Plantillas (${plantillas.length})
          </button>
          <button class="tab-btn ${activeTab === 'licitaciones' ? 'active' : ''}" id="tab-btn-licitaciones" style="background:none; border:none; padding:10px 16px; font-weight:600; cursor:pointer; color: ${activeTab === 'licitaciones' ? 'var(--brand-light)' : 'var(--text-muted)'}; border-bottom: 2px solid ${activeTab === 'licitaciones' ? 'var(--brand-light)' : 'transparent'}">
            Historial de Licitaciones (${licitaciones.length})
          </button>
        </div>

        <div id="tab-content"></div>
      </div>
    `

    document.getElementById('btn-back')?.addEventListener('click', () => {
      window.router.navigate('entes')
    })

    document.getElementById('tab-btn-formatos')?.addEventListener('click', () => {
      activeTab = 'formatos'
      renderView()
    })

    document.getElementById('tab-btn-licitaciones')?.addEventListener('click', () => {
      activeTab = 'licitaciones'
      renderView()
    })

    if (activeTab === 'formatos') {
      renderTabFormatos()
    } else {
      renderTabLicitaciones()
    }
  }

  function renderTabFormatos() {
    const container = document.getElementById('tab-content')
    
    let formatsHtml = `
      <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:16px">
        <h3 style="font-size:15px; font-weight:700; margin:0">Plantillas del Ente</h3>
        <button class="btn btn-primary btn-sm" id="btn-add-formato">
          + Cargar Formato
        </button>
      </div>
    `

    if (plantillas.length === 0) {
      formatsHtml += `
        <div class="card" style="text-align:center; padding: 40px; color:var(--text-muted)">
          <p style="margin:0 0 12px">No hay formatos Word o Excel pregrabados para este Ente.</p>
          <button class="btn btn-secondary btn-sm" id="btn-empty-add-formato">Subir Primer Formato</button>
        </div>
      `
      container.innerHTML = formatsHtml
      
      document.getElementById('btn-add-formato')?.addEventListener('click', () => openFormatoModal())
      document.getElementById('btn-empty-add-formato')?.addEventListener('click', () => openFormatoModal())
      return
    }

    formatsHtml += `
      <div class="table-wrapper">
        <table>
          <thead>
            <tr>
              <th style="width:80px">Código</th>
              <th>Nombre del Formato</th>
              <th>Tipo</th>
              <th>Archivo</th>
              <th style="text-align:right">Acciones</th>
            </tr>
          </thead>
          <tbody>
            ${plantillas.map(p => `
              <tr>
                <td><code style="background:var(--bg-elevated); padding:2px 6px; border-radius:4px">${p.codigo || '—'}</code></td>
                <td style="font-weight:600">${p.nombre}</td>
                <td>
                  <span class="badge badge--${p.tipo === 'excel' ? 'success' : 'brand'}">
                    ${p.tipo.toUpperCase()}
                  </span>
                </td>
                <td style="font-size:11px; color:var(--text-muted); max-width:200px; overflow:hidden; text-overflow:ellipsis" title="${p.archivo_plantilla_path}">
                  ${p.archivo_plantilla_path ? p.archivo_plantilla_path.split(/[\\/]/).pop() : 'No cargado'}
                </td>
                <td style="text-align:right">
                  <button class="btn btn-secondary btn-sm btn-edit-formato" data-id="${p.id}">✏️ Mapeos</button>
                  <button class="btn btn-danger btn-sm btn-del-formato" data-id="${p.id}">🗑</button>
                </td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      </div>
    `
    container.innerHTML = formatsHtml

    document.getElementById('btn-add-formato')?.addEventListener('click', () => openFormatoModal())
    container.querySelectorAll('.btn-edit-formato').forEach(btn => {
      btn.addEventListener('click', () => openFormatoModal(Number(btn.dataset.id)))
    })
    container.querySelectorAll('.btn-del-formato').forEach(btn => {
      btn.addEventListener('click', async () => {
        const ok = await confirm('¿Eliminar esta plantilla de formato?', 'Eliminar Plantilla')
        if (ok) {
          await window.api.plantillas.delete(Number(btn.dataset.id))
          window.toast('Formato eliminado', 'success')
          await loadData()
          renderView()
        }
      })
    })
  }

  function renderTabLicitaciones() {
    const container = document.getElementById('tab-content')
    if (licitaciones.length === 0) {
      container.innerHTML = `
        <div class="card" style="text-align:center; padding: 32px; color: var(--text-muted); font-size: 13px;">
          No hay licitaciones registradas para este cliente contratante.
        </div>
      `
      return
    }

    container.innerHTML = `
      <div class="table-wrapper">
        <table>
          <thead>
            <tr>
              <th>Nombre de Licitación</th>
              <th>Estado</th>
              <th>Elaboración</th>
              <th>Charla Aclaratoria</th>
              <th style="text-align:right">Acción</th>
            </tr>
          </thead>
          <tbody>
            ${licitaciones.map(l => `
              <tr>
                <td style="font-weight:600">${l.nombre}</td>
                <td><span class="badge badge--${l.estado === 'en_proceso' ? 'brand' : l.estado === 'ganada' ? 'success' : 'neutral'}">${l.estado.toUpperCase().replace('_', ' ')}</span></td>
                <td>${l.fecha_inicio || '—'}</td>
                <td>${l.fecha_entrega || '—'}</td>
                <td style="text-align:right">
                  <button class="btn btn-secondary btn-sm btn-go-lic" data-id="${l.id}">Ir a Licitación</button>
                </td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      </div>
    `

    container.querySelectorAll('.btn-go-lic').forEach(btn => {
      btn.addEventListener('click', () => {
        window.router.navigate('licitaciones')
      })
    })
  }

  async function openFormatoModal(plantillaId) {
    const isEdit = !!plantillaId
    const plantilla = isEdit ? plantillas.find(p => p.id === plantillaId) : null
    
    let tempPath = plantilla?.archivo_plantilla_path || ''
    let mappings = []

    if (isEdit) {
      mappings = await window.api.plantillas.getMappings(plantillaId)
    }

    openModal({
      title: isEdit ? 'Editar Plantilla / Mapeos' : 'Cargar Nueva Plantilla',
      body: `
        <div class="form-grid">
          <div class="form-group">
            <label>Código del Formato</label>
            <input type="text" id="p-codigo" value="${plantilla?.codigo || ''}" placeholder="Ej: Formato I.19" />
          </div>
          <div class="form-group">
            <label>Nombre del Formato *</label>
            <input type="text" id="p-nombre" value="${plantilla?.nombre || ''}" placeholder="Declaración Jurada, FSCL, etc." />
          </div>
        </div>
        <div class="form-group">
          <label>Descripción</label>
          <input type="text" id="p-desc" value="${plantilla?.descripcion || ''}" placeholder="Descripción breve..." />
        </div>
        <div class="form-grid">
          <div class="form-group">
            <label>Tipo de Documento</label>
            <select id="p-tipo">
              <option value="word" ${plantilla?.tipo === 'word' ? 'selected' : ''}>Word (.docx)</option>
              <option value="excel" ${plantilla?.tipo === 'excel' ? 'selected' : ''}>Excel (.xlsx)</option>
            </select>
          </div>
          <div class="form-group">
            <label>Archivo de Plantilla *</label>
            <div style="display:flex;gap:8px">
              <button class="btn btn-secondary btn-sm" type="button" id="btn-upload-file">Seleccionar Archivo</button>
              <span id="p-file-name" style="font-size:11px;color:var(--text-secondary);align-self:center;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:180px">
                ${tempPath ? tempPath.split(/[\\/]/).pop() : 'Ninguno seleccionado'}
              </span>
            </div>
          </div>
        </div>

        <!-- Contenedor de Mapeos (Para Excel) -->
        <div id="excel-mappings-container" style="display: ${plantilla?.tipo === 'excel' ? 'block' : 'none'}; border-top:1px solid var(--border); padding-top:14px; margin-top:14px">
          <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:10px">
            <h4 style="margin:0; font-size:13px; font-weight:600">Receta inteligente de celdas (Excel)</h4>
            <button class="btn btn-secondary btn-sm" type="button" id="btn-add-mapping-row">+ Agregar Mapeo</button>
          </div>
          <p style="font-size:11px; color:var(--text-muted); margin:0 0 10px">
            Mapea variables globales del perfil de la empresa o datos del proceso a celdas específicas en Excel:
          </p>
          <div id="mapping-rows" style="display:flex; flex-direction:column; gap:8px; max-height: 180px; overflow-y: auto; padding-right: 4px;">
            <!-- Filas dinámicas -->
          </div>
        </div>
      `,
      footer: `
        <button type="button" class="btn btn-secondary" id="modal-cancel">Cancelar</button>
        <button type="button" class="btn btn-primary" id="modal-save">${isEdit ? 'Actualizar Formato' : 'Crear Formato'}</button>
      `
    })

    const typeSelect = document.getElementById('p-tipo')
    const mappingContainer = document.getElementById('excel-mappings-container')
    const mappingRowsDiv = document.getElementById('mapping-rows')

    typeSelect?.addEventListener('change', () => {
      mappingContainer.style.display = typeSelect.value === 'excel' ? 'block' : 'none'
    })

    // Rellenar mappings existentes si es Excel
    if (isEdit && mappings.length > 0) {
      mappings.forEach(m => addMappingRow(m.identificador_clave, m.etiqueta_celda))
    } else {
      // Agregar una fila por defecto
      addMappingRow('', '')
    }

    document.getElementById('btn-add-mapping-row')?.addEventListener('click', () => {
      addMappingRow('', '')
    })

    function addMappingRow(key = '', cell = '') {
      const row = document.createElement('div')
      row.style.display = 'flex'
      row.style.gap = '8px'
      row.style.alignItems = 'center'
      row.className = 'mapping-row'

      row.innerHTML = `
        <input type="text" class="map-key" style="flex:2" placeholder="Variable (Ej: empresa.rif, salario_diario)" value="${key}" />
        <input type="text" class="map-cell" style="flex:1" placeholder="Celda (Ej: B8)" value="${cell}" />
        <button class="btn btn-danger btn-sm btn-remove-row" style="padding: 4px 8px" type="button">🗑</button>
      `

      row.querySelector('.btn-remove-row')?.addEventListener('click', () => {
        row.remove()
      })

      mappingRowsDiv.appendChild(row)
    }

    document.getElementById('btn-upload-file')?.addEventListener('click', async () => {
      const isExcel = typeSelect.value === 'excel'
      const filterName = isExcel ? 'Excel' : 'Word'
      const extensions = isExcel ? ['xlsx'] : ['docx']

      const result = await window.api.dialog.openFile({
        title: `Seleccionar Plantilla ${filterName}`,
        filters: [{ name: filterName, extensions }],
        properties: ['openFile']
      })

      if (!result.canceled && result.filePaths[0]) {
        const srcPath = result.filePaths[0]
        const filename = `${Date.now()}_${srcPath.split(/[\\/]/).pop()}`
        
        // Copiar archivo al directorio interno de la app
        const copyResult = await window.api.plantillas.copyToTemplates(srcPath, filename)
        if (copyResult.success) {
          tempPath = copyResult.path
          document.getElementById('p-file-name').textContent = filename
        } else {
          window.toast('Error al copiar la plantilla', 'error')
        }
      }
    })

    document.getElementById('modal-cancel')?.addEventListener('click', () => closeModal())
    document.getElementById('modal-save')?.addEventListener('click', async () => {
      const nombre = document.getElementById('p-nombre').value.trim()
      const codigo = document.getElementById('p-codigo').value.trim()
      const descripcion = document.getElementById('p-desc').value.trim()
      const tipo = typeSelect.value

      if (!nombre) { window.toast('Ingresa el nombre del formato', 'warning'); return }
      if (!tempPath) { window.toast('Selecciona un archivo de plantilla', 'warning'); return }

      // Extraer mappings del formulario si es Excel
      const extraMapeos = []
      if (tipo === 'excel') {
        const rows = document.querySelectorAll('.mapping-row')
        rows.forEach(r => {
          const keyInput = r.querySelector('.map-key').value.trim()
          const cellInput = r.querySelector('.map-cell').value.trim()
          if (keyInput && cellInput) {
            extraMapeos.push({
              identificador_clave: keyInput,
              etiqueta_celda: cellInput,
              tipo_mapeo: 'excel_cell'
            })
          }
        })
      }

      const payload = {
        ente_id: ente.id,
        codigo,
        nombre,
        descripcion,
        tipo,
        archivo_plantilla_path: tempPath,
        mapeos: extraMapeos,
        // Mantener vacíos por defecto, el backend los autogenerará si es Word
        campos_json: tipo === 'excel' ? JSON.stringify(extraMapeos.map(m => ({
          key: m.identificador_clave,
          label: m.identificador_clave.replace(/_/g, ' ').replace(/\./g, ' '),
          tipo: 'text',
          celda: m.etiqueta_celda
        }))) : '[]'
      }

      try {
        if (isEdit) {
          await window.api.plantillas.update(plantillaId, payload)
          window.toast('Formato actualizado correctamente', 'success')
        } else {
          await window.api.plantillas.create(payload)
          window.toast('Formato cargado y mapeado correctamente', 'success')
        }
        closeModal()
        await loadData()
        renderView()
      } catch (err) {
        window.toast(`Error al guardar: ${err.message}`, 'error')
      }
    })
  }

  // Load and render
  await loadData()
  renderView()
}
