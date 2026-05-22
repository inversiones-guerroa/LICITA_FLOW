// Dashboard View
export async function renderDashboard(container) {
  container.innerHTML = `
    <div class="view">
      <div class="view-header">
        <div>
          <h1 class="view-title">Dashboard</h1>
          <p class="view-subtitle">Resumen general del sistema</p>
        </div>
        <button class="btn btn-primary" id="btn-nueva-licitacion">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="16"/>
            <line x1="8" y1="12" x2="16" y2="12"/>
          </svg>
          Nueva Licitación
        </button>
      </div>

      <!-- Stats Grid -->
      <div class="stats-grid" id="stats-grid">
        <div class="stat-card stat-card--brand">
          <div class="stat-icon stat-icon--brand">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z"/>
              <polyline points="14,2 14,8 20,8"/>
            </svg>
          </div>
          <div class="stat-value" id="stat-en-proceso">—</div>
          <div class="stat-label">En Proceso</div>
        </div>
        <div class="stat-card stat-card--success">
          <div class="stat-icon stat-icon--success">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <path d="M22 11.08V12a10 10 0 11-5.93-9.14"/><polyline points="22,4 12,14.01 9,11.01"/>
            </svg>
          </div>
          <div class="stat-value" id="stat-ganadas">—</div>
          <div class="stat-label">Ganadas</div>
        </div>
        <div class="stat-card stat-card--warning">
          <div class="stat-icon stat-icon--warning">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <path d="M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z"/>
              <line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/>
            </svg>
          </div>
          <div class="stat-value" id="stat-por-vencer">—</div>
          <div class="stat-label">Docs. por Vencer</div>
        </div>
        <div class="stat-card stat-card--danger">
          <div class="stat-icon stat-icon--danger">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <circle cx="12" cy="12" r="10"/><line x1="15" y1="9" x2="9" y2="15"/>
              <line x1="9" y1="9" x2="15" y2="15"/>
            </svg>
          </div>
          <div class="stat-value" id="stat-vencidos">—</div>
          <div class="stat-label">Docs. Vencidos</div>
        </div>
      </div>

      <!-- Main content grid -->
      <div class="two-col" style="gap:24px">
        <!-- Licitaciones recientes -->
        <div>
          <h2 style="font-size:14px;font-weight:600;margin-bottom:14px;color:var(--text-secondary)">
            Licitaciones Recientes
          </h2>
          <div id="licitaciones-recientes">
            <div class="empty-state" style="padding:30px">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
                <path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z"/>
                <polyline points="14,2 14,8 20,8"/>
              </svg>
              <span class="empty-state-title">Sin licitaciones aún</span>
            </div>
          </div>
        </div>

        <!-- Alertas de documentos -->
        <div>
          <h2 style="font-size:14px;font-weight:600;margin-bottom:14px;color:var(--text-secondary)">
            Alertas de Documentos
          </h2>
          <div id="alertas-documentos">
            <div class="empty-state" style="padding:30px">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
                <rect x="3" y="11" width="18" height="11" rx="2"/>
                <path d="M7 11V7a5 5 0 0110 0v4"/>
              </svg>
              <span class="empty-state-title">Bóveda Legal vacía</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  `

  // Load data
  try {
    const [licStats, docStats] = await Promise.all([
      window.api.licitaciones.stats(),
      window.api.documentos.stats()
    ])

    // Stats
    document.getElementById('stat-en-proceso').textContent = licStats.en_proceso ?? 0
    document.getElementById('stat-ganadas').textContent = licStats.ganadas ?? 0
    document.getElementById('stat-por-vencer').textContent = docStats.por_vencer ?? 0
    document.getElementById('stat-vencidos').textContent = docStats.vencidos ?? 0

    // Licitaciones recientes
    if (licStats.recientes?.length > 0) {
      const estadoMap = {
        en_proceso: ['brand', 'En Proceso'],
        enviada: ['info', 'Enviada'],
        ganada: ['success', 'Ganada'],
        perdida: ['danger', 'Perdida'],
        archivada: ['neutral', 'Archivada']
      }

      document.getElementById('licitaciones-recientes').innerHTML = `
        <div style="display:flex;flex-direction:column;gap:8px">
          ${licStats.recientes.map(l => {
            const [tipo, label] = estadoMap[l.estado] || ['neutral', l.estado]
            return `
              <div class="card" style="padding:14px;cursor:pointer" 
                   onclick="window.router.navigate('licitaciones')">
                <div style="display:flex;align-items:center;justify-content:space-between;gap:12px">
                  <div style="flex:1;min-width:0">
                    <div style="font-weight:600;font-size:13px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">
                      ${l.nombre}
                    </div>
                    <div style="font-size:11px;color:var(--text-secondary);margin-top:2px">
                      ${l.ente_nombre}
                    </div>
                  </div>
                  <span class="badge badge--${tipo}">${label}</span>
                </div>
              </div>
            `
          }).join('')}
        </div>
      `
    }

    // Alertas de documentos
    const alertasHtml = []
    if (docStats.vencidos_lista?.length > 0) {
      docStats.vencidos_lista.forEach(d => {
        alertasHtml.push(`
          <div class="alert alert--danger" style="margin-bottom:8px;cursor:pointer"
               onclick="window.router.navigate('boveda')">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/>
              <line x1="12" y1="16" x2="12.01" y2="16"/>
            </svg>
            <div>
              <strong>${d.nombre}</strong> — Venció el ${formatDate(d.fecha_vencimiento)}
            </div>
          </div>
        `)
      })
    }

    if (alertasHtml.length === 0) {
      document.getElementById('alertas-documentos').innerHTML = `
        <div class="alert alert--success">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <path d="M22 11.08V12a10 10 0 11-5.93-9.14"/><polyline points="22,4 12,14.01 9,11.01"/>
          </svg>
          <span>Todos los documentos están vigentes ✓</span>
        </div>
      `
    } else {
      document.getElementById('alertas-documentos').innerHTML = alertasHtml.join('')
    }

  } catch (err) {
    console.error('[Dashboard] Error:', err)
  }

  // Nueva Licitación button
  document.getElementById('btn-nueva-licitacion')?.addEventListener('click', () => {
    window.router.navigate('nueva-licitacion')
  })
}

function formatDate(dateStr) {
  if (!dateStr) return 'Sin fecha'
  const d = new Date(dateStr + 'T00:00:00')
  return d.toLocaleDateString('es-VE', { day: '2-digit', month: '2-digit', year: 'numeric' })
}
