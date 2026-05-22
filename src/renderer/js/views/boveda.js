// Bóveda Legal View
import { confirm } from '../components/modal.js'
import { openModal, closeModal } from '../components/modal.js'

const CATEGORIAS = {
  legal: { label: 'Legal', icon: '⚖️' },
  laboral: { label: 'Laboral', icon: '👷' },
  ambiental: { label: 'Ambiental', icon: '🌿' },
  financiero: { label: 'Financiero', icon: '💰' },
  tecnico: { label: 'Técnico', icon: '🔧' },
  otro: { label: 'Otro', icon: '📄' },
}

const ESTADO_BADGE = {
  vigente: 'success',
  por_vencer: 'warning',
  vencido: 'danger',
  sin_fecha: 'neutral',
}

const ESTADO_LABEL = {
  vigente: 'Vigente',
  por_vencer: 'Por Vencer',
  vencido: 'VENCIDO',
  sin_fecha: 'Sin Vencimiento',
}

export async function renderBoveda(container) {
  container.innerHTML = `
    <div class="view">
      <div class="view-header">
        <div>
          <h1 class="view-title">Bóveda Legal</h1>
          <p class="view-subtitle">Administra los documentos estáticos de tu empresa (solvencias, registros, certificados)</p>
        </div>
        <button class="btn btn-primary" id="btn-add-doc">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="16"/>
            <line x1="8" y1="12" x2="16" y2="12"/>
          </svg>
          Agregar Documento
        </button>
      </div>

      <!-- Filter tabs -->
      <div style="display:flex;gap:8px;margin-bottom:20px;flex-wrap:wrap" id="categoria-tabs">
        <button class="btn btn-secondary btn-sm tab-btn active" data-cat="todos" style="border-radius:99px">
          Todos
        </button>
        ${Object.entries(CATEGORIAS).map(([k, v]) => `
          <button class="btn btn-secondary btn-sm tab-btn" data-cat="${k}" style="border-radius:99px">
            ${v.icon} ${v.label}
          </button>
        `).join('')}
      </div>

      <div class="table-wrapper" id="docs-table-wrapper">
        <div style="padding:20px;text-align:center" id="docs-loading">
          <div class="spinner" style="margin:0 auto"></div>
        </div>
      </div>
    </div>
  `

  let allDocs = []
  let filtroActivo = 'todos'

  async function loadDocs() {
    try {
      allDocs = await window.api.documentos.list()
      renderTable()
    } catch (err) {
      document.getElementById('docs-table-wrapper').innerHTML = `
        <div class="empty-state"><span>Error cargando documentos</span></div>
      `
    }
  }

  function renderTable() {
    const filtered = filtroActivo === 'todos' ? allDocs : allDocs.filter(d => d.categoria === filtroActivo)
    const wrapper = document.getElementById('docs-table-wrapper')

    if (filtered.length === 0) {
      wrapper.innerHTML = `
        <div class="empty-state">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
            <rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0110 0v4"/>
          </svg>
          <span class="empty-state-title">No hay documentos</span>
          <span class="empty-state-desc">Agrega documentos usando el botón superior</span>
        </div>
      `
      return
    }

    wrapper.innerHTML = `
      <table>
        <thead>
          <tr>
            <th>Documento</th>
            <th>Categoría</th>
            <th>F. Emisión</th>
            <th>F. Vencimiento</th>
            <th>Estado</th>
            <th style="text-align:right">Acciones</th>
          </tr>
        </thead>
        <tbody>
          ${filtered.map(doc => `
            <tr data-id="${doc.id}">
              <td>
                <div style="font-weight:500">${doc.nombre}</div>
                ${doc.descripcion ? `<div style="font-size:11px;color:var(--text-muted)">${doc.descripcion}</div>` : ''}
              </td>
              <td>
                <span style="font-size:12px">
                  ${CATEGORIAS[doc.categoria]?.icon || ''} ${CATEGORIAS[doc.categoria]?.label || doc.categoria}
                </span>
              </td>
              <td style="color:var(--text-secondary);font-size:12px">${formatDate(doc.fecha_emision)}</td>
              <td style="color:var(--text-secondary);font-size:12px">
                ${doc.nunca_vence ? '∞ No vence' : formatDate(doc.fecha_vencimiento)}
              </td>
              <td>
                <span class="badge badge--${ESTADO_BADGE[doc.estado_vencimiento] || 'neutral'}">
                  ${ESTADO_LABEL[doc.estado_vencimiento] || doc.estado_vencimiento}
                </span>
              </td>
              <td>
                <div class="td-actions">
                  ${doc.archivo_path ? `
                    <button class="btn btn-secondary btn-sm" onclick="openDocFile('${escapePath(doc.archivo_path)}')">
                      Abrir
                    </button>
                  ` : ''}
                  <button class="btn btn-secondary btn-sm btn-edit" data-id="${doc.id}">Editar</button>
                  <button class="btn btn-danger btn-sm btn-del" data-id="${doc.id}">Eliminar</button>
                </div>
              </td>
            </tr>
          `).join('')}
        </tbody>
      </table>
    `

    // Bind edit/delete buttons
    wrapper.querySelectorAll('.btn-edit').forEach(btn => {
      btn.addEventListener('click', () => openDocModal(Number(btn.dataset.id)))
    })
    wrapper.querySelectorAll('.btn-del').forEach(btn => {
      btn.addEventListener('click', () => deleteDoc(Number(btn.dataset.id)))
    })
  }

  // Filter tabs
  document.querySelectorAll('.tab-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'))
      btn.classList.add('active')
      filtroActivo = btn.dataset.cat
      renderTable()
    })
  })

  // Open file handler
  window.openDocFile = (path) => {
    window.api.shell.openFile(path)
  }

  // Add button
  document.getElementById('btn-add-doc')?.addEventListener('click', () => openDocModal(null))

  async function openDocModal(docId) {
    const doc = docId ? allDocs.find(d => d.id === docId) : null
    let selectedFilePath = doc?.archivo_path || ''

    const bodyHtml = `
      <div class="form-group">
        <label>Nombre del Documento *</label>
        <input type="text" id="doc-nombre" value="${doc?.nombre || ''}" 
               placeholder="Solvencia IVSS, RNC Detallado, Acta Constitutiva..." />
      </div>
      <div class="form-grid">
        <div class="form-group">
          <label>Categoría</label>
          <select id="doc-categoria">
            ${Object.entries(CATEGORIAS).map(([k, v]) => `
              <option value="${k}" ${(doc?.categoria || 'legal') === k ? 'selected' : ''}>${v.icon} ${v.label}</option>
            `).join('')}
          </select>
        </div>
        <div class="form-group">
          <label>Condición de Vencimiento</label>
          <select id="doc-nunca-vence">
            <option value="0" ${!doc?.nunca_vence ? 'selected' : ''}>Tiene fecha de vencimiento</option>
            <option value="1" ${doc?.nunca_vence ? 'selected' : ''}>No vence (ej: Acta Constitutiva)</option>
          </select>
        </div>
      </div>
      <div class="form-grid" id="fechas-container" style="${doc?.nunca_vence ? 'display:none' : ''}">
        <div class="form-group">
          <label>Fecha de Emisión</label>
          <input type="date" id="doc-emision" value="${doc?.fecha_emision || ''}" />
        </div>
        <div class="form-group">
          <label>Fecha de Vencimiento</label>
          <input type="date" id="doc-vencimiento" value="${doc?.fecha_vencimiento || ''}" />
        </div>
      </div>
      <div class="form-group">
        <label>Descripción (opcional)</label>
        <textarea id="doc-descripcion" rows="2" placeholder="Notas adicionales...">${doc?.descripcion || ''}</textarea>
      </div>
      <div class="form-group">
        <label>Archivo PDF</label>
        <div style="display:flex;gap:10px;align-items:center">
          <button type="button" class="btn btn-secondary btn-sm" id="btn-select-file">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="width:14px;height:14px">
              <path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4"/>
              <polyline points="17,8 12,3 7,8"/><line x1="12" y1="3" x2="12" y2="15"/>
            </svg>
            Seleccionar PDF
          </button>
          <span id="file-selected" style="font-size:12px;color:var(--text-secondary);word-break:break-all">
            ${selectedFilePath ? selectedFilePath.split(/[\\/]/).pop() : 'Ningún archivo seleccionado'}
          </span>
        </div>
      </div>
    `

    const footerHtml = `
      <button type="button" class="btn btn-secondary" id="modal-cancel">Cancelar</button>
      <button type="button" class="btn btn-primary" id="modal-save">
        ${doc ? 'Actualizar' : 'Guardar'}
      </button>
    `

    openModal({ title: doc ? 'Editar Documento' : 'Agregar Documento', body: bodyHtml, footer: footerHtml })

    // Toggle fechas
    document.getElementById('doc-nunca-vence')?.addEventListener('change', (e) => {
      document.getElementById('fechas-container').style.display = e.target.value === '1' ? 'none' : ''
    })

    // Select file
    document.getElementById('btn-select-file')?.addEventListener('click', async () => {
      const result = await window.api.dialog.openFile({
        title: 'Seleccionar Documento',
        filters: [{ name: 'Documentos', extensions: ['pdf', 'png', 'jpg', 'jpeg'] }],
        properties: ['openFile']
      })
      if (!result.canceled && result.filePaths[0]) {
        selectedFilePath = result.filePaths[0]
        document.getElementById('file-selected').textContent = selectedFilePath.split(/[\\/]/).pop()
      }
    })

    document.getElementById('modal-cancel')?.addEventListener('click', () => closeModal())

    document.getElementById('modal-save')?.addEventListener('click', async () => {
      const nombre = document.getElementById('doc-nombre').value.trim()
      if (!nombre) { window.toast('Ingresa el nombre del documento', 'warning'); return }

      const data = {
        nombre,
        descripcion: document.getElementById('doc-descripcion').value,
        archivo_path: selectedFilePath,
        fecha_emision: document.getElementById('doc-emision')?.value || null,
        fecha_vencimiento: document.getElementById('doc-vencimiento')?.value || null,
        categoria: document.getElementById('doc-categoria').value,
        nunca_vence: document.getElementById('doc-nunca-vence').value === '1',
      }

      try {
        if (docId) {
          await window.api.documentos.update(docId, data)
          window.toast('Documento actualizado', 'success')
        } else {
          await window.api.documentos.create(data)
          window.toast('Documento agregado a la bóveda', 'success')
        }
        closeModal()
        await loadDocs()
      } catch (err) {
        window.toast('Error: ' + err.message, 'error')
      }
    })
  }

  async function deleteDoc(id) {
    const ok = await confirm('¿Eliminar este documento de la bóveda? Esta acción no puede deshacerse.', 'Eliminar Documento')
    if (!ok) return
    await window.api.documentos.delete(id)
    window.toast('Documento eliminado', 'success')
    await loadDocs()
  }

  await loadDocs()
}

function formatDate(dateStr) {
  if (!dateStr) return '—'
  const d = new Date(dateStr + 'T00:00:00')
  return d.toLocaleDateString('es-VE', { day: '2-digit', month: '2-digit', year: 'numeric' })
}

function escapePath(p) {
  return p.replace(/\\/g, '\\\\').replace(/'/g, "\\'")
}
