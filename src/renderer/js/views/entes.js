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
    const container = document.getElementById('entes-list-container')

    if (entes.length === 0) {
      container.innerHTML = `
        <div class="empty-state">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
            <path d="M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2"/>
            <circle cx="9" cy="7" r="4"/>
            <path d="M23 21v-2a4 4 0 00-3-3.87"/>
            <path d="M16 3.13a4 4 0 010 7.75"/>
          </svg>
          <span class="empty-state-title">No hay entes contratantes</span>
          <span class="empty-state-desc">Agrega el primer ente usando el botón superior</span>
          <button class="btn btn-primary" onclick="document.getElementById('btn-add-ente').click()">Agregar Ente</button>
        </div>`
      return
    }

    container.innerHTML = `
      <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(320px,1fr));gap:16px">
        ${entes.map(e => `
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
                ${e.num_plantillas} formatos
              </span>
              <span class="badge badge--neutral">
                ${e.num_requisitos} requisitos
              </span>
            </div>
            <div style="display:flex;gap:8px;margin-top:4px">
              <button class="btn btn-secondary btn-sm" style="flex:1" onclick="window.verEnte(${e.id})">
                Ver Formatos y Requisitos
              </button>
              <button class="btn btn-secondary btn-sm btn-edit-ente" data-id="${e.id}" title="Editar">✏️</button>
              <button class="btn btn-danger btn-sm btn-del-ente" data-id="${e.id}" title="Eliminar">🗑</button>
            </div>
          </div>
        `).join('')}
      </div>
    `

    container.querySelectorAll('.btn-edit-ente').forEach(btn => {
      btn.addEventListener('click', () => openEnteModal(Number(btn.dataset.id)))
    })
    container.querySelectorAll('.btn-del-ente').forEach(btn => {
      btn.addEventListener('click', () => deleteEnte(Number(btn.dataset.id)))
    })
  }

  window.verEnte = (enteId) => {
    const ente = entes.find(e => e.id === enteId)
    if (!ente) return
    renderEnteDetail(container.closest('.view').parentElement, ente)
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
          <textarea id="ente-notas" rows="2" placeholder="Información adicional...">${ente?.notas || ''}</textarea>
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
    const ok = await confirm('¿Eliminar este ente y todos sus formatos/requisitos?', 'Eliminar Ente')
    if (!ok) return
    await window.api.entes.delete(id)
    window.toast('Ente eliminado', 'success')
    await loadEntes()
  }

  document.getElementById('btn-add-ente')?.addEventListener('click', () => openEnteModal(null))
  await loadEntes()
}

// Detail view for a specific ente (formatos y requisitos)
async function renderEnteDetail(mainContent, ente) {
  mainContent.innerHTML = `
    <div class="view">
      <div class="view-header">
        <div style="display:flex;align-items:center;gap:14px">
          <button class="btn btn-secondary btn-sm" id="btn-back">← Volver</button>
          <div>
            <h1 class="view-title">${ente.nombre}</h1>
            <p class="view-subtitle">Formatos y Requisitos configurados para este ente</p>
          </div>
        </div>
      </div>

      <!-- Tabs -->
      <div style="display:flex;gap:0;border-bottom:1px solid var(--border);margin-bottom:24px">
        <button class="detail-tab active" data-tab="formatos" 
          style="padding:12px 20px;background:none;border:none;border-bottom:2px solid var(--brand);color:var(--brand-light);font-weight:600;cursor:pointer;font-size:13px">
          Formatos (${ente.num_plantillas})
        </button>
        <button class="detail-tab" data-tab="requisitos"
          style="padding:12px 20px;background:none;border:none;border-bottom:2px solid transparent;color:var(--text-secondary);font-weight:500;cursor:pointer;font-size:13px">
          Requisitos (${ente.num_requisitos})
        </button>
      </div>

      <div id="tab-content"></div>
    </div>
  `

  document.getElementById('btn-back')?.addEventListener('click', () => {
    window.router.navigate('entes')
  })

  document.querySelectorAll('.detail-tab').forEach(tab => {
    tab.addEventListener('click', () => {
      document.querySelectorAll('.detail-tab').forEach(t => {
        t.style.borderBottomColor = 'transparent'
        t.style.color = 'var(--text-secondary)'
      })
      tab.style.borderBottomColor = 'var(--brand)'
      tab.style.color = 'var(--brand-light)'
      renderTab(tab.dataset.tab)
    })
  })

  async function renderTab(tab) {
    const content = document.getElementById('tab-content')
    if (tab === 'formatos') {
      await renderFormatos(content, ente)
    } else {
      await renderRequisitos(content, ente)
    }
  }

  await renderTab('formatos')
}

async function renderFormatos(container, ente) {
  const plantillas = await window.api.plantillas.list(ente.id)

  const tipoLabels = { html: '🌐 HTML', word: '📝 Word', excel: '📊 Excel', estatico: '📄 PDF' }

  container.innerHTML = `
    <div style="display:flex;justify-content:flex-end;margin-bottom:16px">
      <button class="btn btn-primary" id="btn-add-plantilla">+ Agregar Formato</button>
    </div>
    ${plantillas.length === 0 
      ? '<div class="empty-state"><span class="empty-state-title">No hay formatos configurados</span></div>'
      : `<div class="table-wrapper">
          <table>
            <thead><tr><th>Código</th><th>Nombre</th><th>Tipo</th><th>Campos</th><th style="text-align:right">Acciones</th></tr></thead>
            <tbody>
              ${plantillas.map(p => {
                const campos = JSON.parse(p.campos_json || '[]')
                return `<tr>
                  <td><code style="color:var(--brand-light);font-size:12px">${p.codigo || '—'}</code></td>
                  <td style="font-weight:500">${p.nombre}</td>
                  <td><span class="badge badge--brand" style="font-size:10px">${tipoLabels[p.tipo] || p.tipo}</span></td>
                  <td style="color:var(--text-secondary)">${campos.length} campos</td>
                  <td><div class="td-actions">
                    <button class="btn btn-secondary btn-sm btn-edit-plt" data-id="${p.id}">Editar</button>
                    <button class="btn btn-danger btn-sm btn-del-plt" data-id="${p.id}">Eliminar</button>
                  </div></td>
                </tr>`
              }).join('')}
            </tbody>
          </table>
        </div>`
    }
  `

  document.getElementById('btn-add-plantilla')?.addEventListener('click', () => openPlantillaModal(null, ente, () => renderFormatos(container, ente)))
  container.querySelectorAll('.btn-edit-plt').forEach(btn => btn.addEventListener('click', () => openPlantillaModal(Number(btn.dataset.id), ente, () => renderFormatos(container, ente))))
  container.querySelectorAll('.btn-del-plt').forEach(btn => btn.addEventListener('click', async () => {
    const ok = await confirm('¿Eliminar este formato?', 'Eliminar Formato')
    if (!ok) return
    await window.api.plantillas.delete(Number(btn.dataset.id))
    window.toast('Formato eliminado', 'success')
    await renderFormatos(container, ente)
  }))
}

async function openPlantillaModal(plantillaId, ente, onSave) {
  const p = plantillaId ? await window.api.plantillas.get(plantillaId) : null
  let campos = p ? JSON.parse(p.campos_json || '[]') : []

  openModal({
    title: p ? 'Editar Formato' : 'Nuevo Formato',
    size: 'lg',
    body: `
      <div class="form-grid">
        <div class="form-group">
          <label>Código del Formato</label>
          <input type="text" id="p-codigo" value="${p?.codigo || ''}" placeholder="I.25, F-01..." />
        </div>
        <div class="form-group">
          <label>Tipo</label>
          <select id="p-tipo">
            <option value="html" ${p?.tipo === 'html' ? 'selected' : ''}>🌐 HTML (Formulario en pantalla)</option>
            <option value="word" ${p?.tipo === 'word' ? 'selected' : ''}>📝 Word (.docx con variables)</option>
            <option value="excel" ${p?.tipo === 'excel' ? 'selected' : ''}>📊 Excel (.xlsx con celdas)</option>
            <option value="estatico" ${p?.tipo === 'estatico' ? 'selected' : ''}>📄 PDF Estático</option>
          </select>
        </div>
      </div>
      <div class="form-group">
        <label>Nombre del Formato *</label>
        <input type="text" id="p-nombre" value="${p?.nombre || ''}" placeholder="Cálculo de Gastos Administrativos..." />
      </div>
      <div class="form-group">
        <label>Descripción</label>
        <textarea id="p-desc" rows="2">${p?.descripcion || ''}</textarea>
      </div>

      <div style="border-top:1px solid var(--border);margin:16px 0;padding-top:16px">
        <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:12px">
          <label style="margin:0">Campos del Formulario</label>
          <button type="button" class="btn btn-secondary btn-sm" id="btn-add-campo">+ Agregar Campo</button>
        </div>
        <div id="campos-list" style="display:flex;flex-direction:column;gap:8px"></div>
        <p style="font-size:11px;color:var(--text-muted);margin-top:8px">
          Estos campos se mostrarán en pantalla para que el administrador los llene antes de generar el documento.
        </p>
      </div>
    `,
    footer: `
      <button type="button" class="btn btn-secondary" id="modal-cancel">Cancelar</button>
      <button type="button" class="btn btn-primary" id="modal-save">${p ? 'Actualizar' : 'Guardar'}</button>
    `
  })

  const renderCampos = () => {
    const list = document.getElementById('campos-list')
    if (!list) return
    list.innerHTML = campos.length === 0
      ? '<p style="color:var(--text-muted);font-size:12px">No hay campos. Los datos fijos de la empresa se incluyen automáticamente.</p>'
      : campos.map((c, i) => `
          <div style="display:grid;grid-template-columns:1fr 1.5fr auto;gap:8px;align-items:start;background:var(--bg-elevated);padding:10px;border-radius:8px">
            <input type="text" placeholder="Clave (ej: sueldo_gerente)" value="${c.key || ''}" 
              class="campo-key" data-i="${i}" style="font-size:12px" />
            <input type="text" placeholder="Etiqueta visible" value="${c.label || ''}"
              class="campo-label" data-i="${i}" style="font-size:12px" />
            <button type="button" class="btn btn-danger btn-sm campo-del" data-i="${i}">✕</button>
          </div>
        `).join('')

    list.querySelectorAll('.campo-key').forEach(el => {
      el.addEventListener('input', e => { campos[Number(e.target.dataset.i)].key = e.target.value })
    })
    list.querySelectorAll('.campo-label').forEach(el => {
      el.addEventListener('input', e => { campos[Number(e.target.dataset.i)].label = e.target.value })
    })
    list.querySelectorAll('.campo-del').forEach(el => {
      el.addEventListener('click', e => {
        campos.splice(Number(e.target.dataset.i), 1)
        renderCampos()
      })
    })
  }

  renderCampos()

  document.getElementById('btn-add-campo')?.addEventListener('click', () => {
    campos.push({ key: '', label: '', tipo: 'text' })
    renderCampos()
  })

  document.getElementById('modal-cancel')?.addEventListener('click', () => closeModal())
  document.getElementById('modal-save')?.addEventListener('click', async () => {
    const nombre = document.getElementById('p-nombre').value.trim()
    if (!nombre) { window.toast('Ingresa el nombre del formato', 'warning'); return }
    const data = {
      ente_id: ente.id,
      codigo: document.getElementById('p-codigo').value,
      nombre,
      descripcion: document.getElementById('p-desc').value,
      tipo: document.getElementById('p-tipo').value,
      campos_json: JSON.stringify(campos),
    }
    if (plantillaId) {
      await window.api.plantillas.update(plantillaId, data)
      window.toast('Formato actualizado', 'success')
    } else {
      await window.api.plantillas.create(data)
      window.toast('Formato creado', 'success')
    }
    closeModal()
    await onSave()
  })
}

async function renderRequisitos(container, ente) {
  const [secciones, requisitos, documentos, plantillas] = await Promise.all([
    window.api.secciones.list(ente.id),
    window.api.requisitos.list(ente.id),
    window.api.documentos.list(),
    window.api.plantillas.list(ente.id)
  ])

  const condBadge = { OBLIGATORIO: 'danger', CONDICIONAL: 'warning', OPCIONAL: 'neutral' }

  container.innerHTML = `
    <div style="display:flex;justify-content:flex-end;gap:8px;margin-bottom:16px">
      <button class="btn btn-secondary" id="btn-add-seccion">+ Nueva Sección</button>
      <button class="btn btn-primary" id="btn-add-req">+ Agregar Requisito</button>
    </div>

    ${secciones.length === 0 && requisitos.length === 0
      ? '<div class="empty-state"><span class="empty-state-title">No hay requisitos configurados</span><span class="empty-state-desc">Los requisitos son la lista de lo que pide este ente para cada licitación</span></div>'
      : `<div class="table-wrapper">
          <table>
            <thead><tr><th>#</th><th>Requisito</th><th>Sección</th><th>Condición</th><th>Vinculado a</th><th style="text-align:right">Acciones</th></tr></thead>
            <tbody>
              ${requisitos.map((r, i) => `
                <tr>
                  <td style="color:var(--text-muted);font-size:12px">${i + 1}</td>
                  <td>
                    <div style="font-weight:500">${r.nombre}</div>
                    ${r.descripcion ? `<div style="font-size:11px;color:var(--text-muted)">${r.descripcion.substring(0,80)}...</div>` : ''}
                  </td>
                  <td style="font-size:12px;color:var(--text-secondary)">${r.seccion_nombre || '—'}</td>
                  <td><span class="badge badge--${condBadge[r.condicion] || 'neutral'}" style="font-size:10px">${r.condicion}</span></td>
                  <td style="font-size:12px;color:var(--text-secondary)">
                    ${r.documento_nombre || r.plantilla_nombre ? `📎 ${r.documento_nombre || (r.plantilla_codigo ? r.plantilla_codigo + ' - ' : '') + r.plantilla_nombre}` : '—'}
                  </td>
                  <td><div class="td-actions">
                    <button class="btn btn-secondary btn-sm btn-edit-req" data-id="${r.id}">Editar</button>
                    <button class="btn btn-danger btn-sm btn-del-req" data-id="${r.id}">Eliminar</button>
                  </div></td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>`
    }
  `

  document.getElementById('btn-add-req')?.addEventListener('click', () =>
    openRequisitoModal(null, ente, secciones, documentos, plantillas, () => renderRequisitos(container, ente)))
  container.querySelectorAll('.btn-edit-req').forEach(btn => btn.addEventListener('click', () => {
    const req = requisitos.find(r => r.id === Number(btn.dataset.id))
    openRequisitoModal(req, ente, secciones, documentos, plantillas, () => renderRequisitos(container, ente))
  }))
  container.querySelectorAll('.btn-del-req').forEach(btn => btn.addEventListener('click', async () => {
    const ok = await confirm('¿Eliminar este requisito?', 'Eliminar')
    if (!ok) return
    await window.api.requisitos.delete(Number(btn.dataset.id))
    window.toast('Requisito eliminado', 'success')
    await renderRequisitos(container, ente)
  }))
}

async function openRequisitoModal(req, ente, secciones, documentos, plantillas, onSave) {
  openModal({
    title: req ? 'Editar Requisito' : 'Nuevo Requisito',
    body: `
      <div class="form-group">
        <label>Nombre del Requisito *</label>
        <input type="text" id="req-nombre" value="${req?.nombre || ''}" 
          placeholder="Manifestación de Voluntad para Participar" />
      </div>
      <div class="form-group">
        <label>Descripción</label>
        <textarea id="req-desc" rows="2">${req?.descripcion || ''}</textarea>
      </div>
      <div class="form-grid">
        <div class="form-group">
          <label>Sección</label>
          <select id="req-seccion">
            <option value="">Sin sección</option>
            ${secciones.map(s => `<option value="${s.id}" ${req?.seccion_id === s.id ? 'selected' : ''}>${s.nombre}</option>`).join('')}
          </select>
        </div>
        <div class="form-group">
          <label>Condición</label>
          <select id="req-condicion">
            <option value="OBLIGATORIO" ${(req?.condicion || 'OBLIGATORIO') === 'OBLIGATORIO' ? 'selected' : ''}>OBLIGATORIO</option>
            <option value="CONDICIONAL" ${req?.condicion === 'CONDICIONAL' ? 'selected' : ''}>CONDICIONAL</option>
            <option value="OPCIONAL" ${req?.condicion === 'OPCIONAL' ? 'selected' : ''}>OPCIONAL</option>
          </select>
        </div>
      </div>
      <div class="form-group">
        <label>Tipo de Requisito</label>
        <select id="req-tipo">
          <option value="documento" ${(req?.tipo_requisito || 'documento') === 'documento' ? 'selected' : ''}>📄 Documento estático (de la Bóveda)</option>
          <option value="plantilla" ${req?.tipo_requisito === 'plantilla' ? 'selected' : ''}>📝 Formato/Plantilla</option>
          <option value="ninguno" ${req?.tipo_requisito === 'ninguno' ? 'selected' : ''}>ℹ️ Solo informativo</option>
        </select>
      </div>
      <div id="doc-selector" class="form-group" style="${req?.tipo_requisito === 'plantilla' || req?.tipo_requisito === 'ninguno' ? 'display:none' : ''}">
        <label>Documento vinculado</label>
        <select id="req-doc">
          <option value="">No vinculado</option>
          ${documentos.map(d => `<option value="${d.id}" ${req?.documento_id === d.id ? 'selected' : ''}>${d.nombre}</option>`).join('')}
        </select>
      </div>
      <div id="plt-selector" class="form-group" style="${req?.tipo_requisito !== 'plantilla' ? 'display:none' : ''}">
        <label>Formato/Plantilla vinculada</label>
        <select id="req-plt">
          <option value="">No vinculado</option>
          ${plantillas.map(p => `<option value="${p.id}" ${req?.plantilla_id === p.id ? 'selected' : ''}>${p.codigo ? p.codigo + ' - ' : ''}${p.nombre}</option>`).join('')}
        </select>
      </div>
    `,
    footer: `
      <button type="button" class="btn btn-secondary" id="modal-cancel">Cancelar</button>
      <button type="button" class="btn btn-primary" id="modal-save">${req ? 'Actualizar' : 'Guardar'}</button>
    `
  })

  document.getElementById('req-tipo')?.addEventListener('change', (e) => {
    document.getElementById('doc-selector').style.display = e.target.value === 'documento' ? '' : 'none'
    document.getElementById('plt-selector').style.display = e.target.value === 'plantilla' ? '' : 'none'
  })

  document.getElementById('modal-cancel')?.addEventListener('click', () => closeModal())
  document.getElementById('modal-save')?.addEventListener('click', async () => {
    const nombre = document.getElementById('req-nombre').value.trim()
    if (!nombre) { window.toast('Ingresa el nombre del requisito', 'warning'); return }
    const tipo = document.getElementById('req-tipo').value
    const data = {
      ente_id: ente.id,
      seccion_id: document.getElementById('req-seccion').value || null,
      nombre,
      descripcion: document.getElementById('req-desc').value,
      condicion: document.getElementById('req-condicion').value,
      tipo_requisito: tipo,
      documento_id: tipo === 'documento' ? (document.getElementById('req-doc').value || null) : null,
      plantilla_id: tipo === 'plantilla' ? (document.getElementById('req-plt').value || null) : null,
      orden: req?.orden || 0,
    }
    if (req) {
      await window.api.requisitos.update(req.id, data)
      window.toast('Requisito actualizado', 'success')
    } else {
      await window.api.requisitos.create(data)
      window.toast('Requisito creado', 'success')
    }
    closeModal()
    await onSave()
  })
}
