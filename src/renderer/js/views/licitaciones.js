// Licitaciones View
import { confirm } from '../components/modal.js'

const ESTADO_CONFIG = {
  en_proceso: { badge: 'brand', label: 'En Proceso', icon: '🔄' },
  enviada:    { badge: 'info',    label: 'Enviada',    icon: '📤' },
  ganada:     { badge: 'success', label: 'Ganada',     icon: '🏆' },
  perdida:    { badge: 'danger',  label: 'Perdida',    icon: '❌' },
  archivada:  { badge: 'neutral', label: 'Archivada',  icon: '📦' },
}

export async function renderLicitaciones(container) {
  container.innerHTML = `
    <div class="view">
      <div class="view-header">
        <div>
          <h1 class="view-title">Mis Licitaciones</h1>
          <p class="view-subtitle">Historial de todos los procesos de licitación</p>
        </div>
        <button class="btn btn-primary" id="btn-nueva">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="16"/>
            <line x1="8" y1="12" x2="16" y2="12"/>
          </svg>
          Nueva Licitación
        </button>
      </div>

      <!-- Filter bar -->
      <div style="display:flex;gap:8px;margin-bottom:20px;flex-wrap:wrap">
        <button class="btn btn-secondary btn-sm filter-btn active" data-estado="todos" style="border-radius:99px">Todos</button>
        ${Object.entries(ESTADO_CONFIG).map(([k, v]) => `
          <button class="btn btn-secondary btn-sm filter-btn" data-estado="${k}" style="border-radius:99px">
            ${v.icon} ${v.label}
          </button>
        `).join('')}
      </div>

      <div id="lic-container">
        <div style="text-align:center;padding:40px"><div class="spinner" style="margin:0 auto"></div></div>
      </div>
    </div>
  `

  document.getElementById('btn-nueva')?.addEventListener('click', () => {
    window.router.navigate('nueva-licitacion')
  })

  let allLics = []
  let filtro = 'todos'

  async function load() {
    allLics = await window.api.licitaciones.list()
    renderList()
  }

  function renderList() {
    const filtered = filtro === 'todos' ? allLics : allLics.filter(l => l.estado === filtro)
    const lic_container = document.getElementById('lic-container')

    if (filtered.length === 0) {
      lic_container.innerHTML = `
        <div class="empty-state">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
            <path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z"/>
            <polyline points="14,2 14,8 20,8"/>
          </svg>
          <span class="empty-state-title">No hay licitaciones todavía</span>
          <button class="btn btn-primary" onclick="window.router.navigate('nueva-licitacion')">Crear primera licitación</button>
        </div>`
      return
    }

    lic_container.innerHTML = `
      <div class="table-wrapper">
        <table>
          <thead>
            <tr>
              <th>Nombre del Proceso</th>
              <th>Ente Contratante</th>
              <th>Charla Aclaratoria</th>
              <th>Estado</th>
              <th>Items</th>
              <th style="text-align:right">Acciones</th>
            </tr>
          </thead>
          <tbody>
            ${filtered.map(l => {
              const ec = ESTADO_CONFIG[l.estado] || ESTADO_CONFIG.en_proceso
              return `
                <tr>
                  <td>
                    <div style="font-weight:600">${l.nombre}</div>
                    ${l.descripcion ? `<div style="font-size:11px;color:var(--text-muted)">${l.descripcion.substring(0,60)}</div>` : ''}
                  </td>
                  <td style="color:var(--text-secondary)">${l.ente_nombre}</td>
                  <td style="font-size:12px;color:var(--text-secondary)">${formatDate(l.fecha_entrega)}</td>
                  <td><span class="badge badge--${ec.badge}">${ec.icon} ${ec.label}</span></td>
                  <td style="color:var(--text-secondary)">${l.num_items} docs</td>
                  <td>
                    <div class="td-actions">
                      ${l.carpeta_output_path ? `
                        <button class="btn btn-success btn-sm" onclick="window.api.shell.openFolder('${escapePath(l.carpeta_output_path)}')">
                          📂 Carpeta
                        </button>
                      ` : ''}
                      <select class="btn btn-secondary btn-sm estado-select" data-id="${l.id}" style="padding:6px 8px;width:auto">
                        ${Object.entries(ESTADO_CONFIG).map(([k, v]) => `
                          <option value="${k}" ${l.estado === k ? 'selected' : ''}>${v.label}</option>
                        `).join('')}
                      </select>
                      <button class="btn btn-danger btn-sm btn-del-lic" data-id="${l.id}">🗑</button>
                    </div>
                  </td>
                </tr>
              `
            }).join('')}
          </tbody>
        </table>
      </div>
    `

    lic_container.querySelectorAll('.estado-select').forEach(sel => {
      sel.addEventListener('change', async (e) => {
        await window.api.licitaciones.updateEstado(Number(sel.dataset.id), e.target.value)
        window.toast('Estado actualizado', 'success')
        await load()
      })
    })

    lic_container.querySelectorAll('.btn-del-lic').forEach(btn => {
      btn.addEventListener('click', async () => {
        const ok = await confirm('¿Eliminar esta licitación y todos sus documentos registrados?', 'Eliminar Licitación')
        if (!ok) return
        await window.api.licitaciones.delete(Number(btn.dataset.id))
        window.toast('Licitación eliminada', 'success')
        await load()
      })
    })
  }

  document.querySelectorAll('.filter-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.filter-btn').forEach(b => b.classList.remove('active'))
      btn.classList.add('active')
      filtro = btn.dataset.estado
      renderList()
    })
  })

  await load()
}

function formatDate(d) {
  if (!d) return '—'
  return new Date(d + 'T00:00:00').toLocaleDateString('es-VE', { day: '2-digit', month: '2-digit', year: 'numeric' })
}

function escapePath(p) {
  return p?.replace(/\\/g, '\\\\').replace(/'/g, "\\'") || ''
}
