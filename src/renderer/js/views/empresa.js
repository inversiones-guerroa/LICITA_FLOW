// Mi Empresa View
export async function renderEmpresa(container) {
  const empresa = await window.api.empresa.get() || {}

  container.innerHTML = `
    <div class="view">
      <div class="view-header">
        <div>
          <h1 class="view-title">Mi Empresa</h1>
          <p class="view-subtitle">Configura los datos de tu empresa. Se usarán automáticamente en todos los formatos.</p>
        </div>
      </div>

      <div style="display:grid;grid-template-columns:1fr 300px;gap:24px;align-items:start">
        <!-- Form -->
        <div class="card">
          <form id="empresa-form">
            <div class="form-grid">
              <div class="form-group form-full">
                <label>Nombre de la Empresa</label>
                <input type="text" name="nombre" 
                  placeholder="Ej: Construcciones y Servicios Industriales, CA"
                  value="${empresa.nombre || ''}" />
              </div>
              <div class="form-group">
                <label>RIF</label>
                <input type="text" name="rif" placeholder="J-12345678-9" value="${empresa.rif || ''}" />
              </div>
              <div class="form-group">
                <label>Registro Mercantil</label>
                <input type="text" name="registro_mercantil" placeholder="Tomo, Folio, Número..." 
                  value="${empresa.registro_mercantil || ''}" />
              </div>
              <div class="form-group form-full">
                <label>Dirección</label>
                <input type="text" name="direccion" placeholder="Av. Principal, Edificio Torre, Piso 4..."
                  value="${empresa.direccion || ''}" />
              </div>
              <div class="form-group">
                <label>Ciudad / Estado</label>
                <input type="text" name="ciudad" placeholder="Caracas, Distrito Capital"
                  value="${empresa.ciudad || ''}" />
              </div>
              <div class="form-group">
                <label>Teléfono</label>
                <input type="tel" name="telefono" placeholder="0212-555-1234"
                  value="${empresa.telefono || ''}" />
              </div>
              <div class="form-group">
                <label>Email</label>
                <input type="email" name="email" placeholder="info@empresa.com"
                  value="${empresa.email || ''}" />
              </div>
              <div class="form-group">
                <label>Representante Legal</label>
                <input type="text" name="representante_legal" placeholder="Nombre Completo"
                  value="${empresa.representante_legal || ''}" />
              </div>
              <div class="form-group form-full">
                <label>Cargo del Representante</label>
                <input type="text" name="cargo_representante" placeholder="Director General / Presidente"
                  value="${empresa.cargo_representante || ''}" />
              </div>
            </div>

            <div style="display:flex;gap:12px;margin-top:8px">
              <button type="submit" class="btn btn-primary" id="btn-save-empresa">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                  <path d="M19 21H5a2 2 0 01-2-2V5a2 2 0 012-2h11l5 5v11a2 2 0 01-2 2z"/>
                  <polyline points="17,21 17,13 7,13 7,21"/><polyline points="7,3 7,8 15,8"/>
                </svg>
                Guardar Cambios
              </button>
            </div>
          </form>
        </div>

        <!-- Logo Panel -->
        <div>
          <div class="card" style="text-align:center">
            <h3 style="font-size:12px;font-weight:600;color:var(--text-secondary);text-transform:uppercase;letter-spacing:0.8px;margin-bottom:16px">
              Logo de la Empresa
            </h3>
            <div class="logo-preview" id="logo-preview" style="width:140px;height:140px;margin:0 auto 16px;border-radius:16px;cursor:pointer">
              ${empresa.logo_path 
                ? `<img src="file://${empresa.logo_path}" alt="Logo" id="logo-img" />`
                : `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" style="width:48px;height:48px;color:var(--text-muted)">
                     <rect x="3" y="3" width="18" height="18" rx="2"/>
                     <circle cx="8.5" cy="8.5" r="1.5"/>
                     <polyline points="21,15 16,10 5,21"/>
                   </svg>`
              }
            </div>
            <p style="font-size:11px;color:var(--text-muted);margin-bottom:12px">
              PNG o JPG recomendado.<br>Aparecerá en los formatos generados.
            </p>
            <button class="btn btn-secondary btn-sm" id="btn-cambiar-logo" style="width:100%">
              Cambiar Logo
            </button>
            ${empresa.logo_path 
              ? `<button class="btn btn-danger btn-sm" id="btn-quitar-logo" style="width:100%;margin-top:8px">Quitar Logo</button>`
              : ''
            }
          </div>

          <!-- Variables del sistema -->
          <div class="card" style="margin-top:16px">
            <h3 style="font-size:12px;font-weight:600;color:var(--text-secondary);text-transform:uppercase;letter-spacing:0.8px;margin-bottom:12px">
              Variables Disponibles
            </h3>
            <p style="font-size:11px;color:var(--text-muted);margin-bottom:10px">
              Usa estas variables en las plantillas:
            </p>
            <div style="display:flex;flex-direction:column;gap:4px">
              ${[
                ['{{nombre_empresa}}', 'Nombre'],
                ['{{rif}}', 'RIF'],
                ['{{representante_legal}}', 'Representante'],
                ['{{cargo_representante}}', 'Cargo'],
                ['{{direccion}}', 'Dirección'],
                ['{{telefono}}', 'Teléfono'],
                ['{{fecha_actual}}', 'Fecha actual'],
                ['{{nombre_proceso}}', 'Nombre de la licitación'],
                ['{{nombre_ente}}', 'Ente contratante'],
              ].map(([v, d]) => `
                <div style="display:flex;align-items:center;justify-content:space-between;padding:5px 8px;background:var(--bg-elevated);border-radius:4px">
                  <code style="font-size:10px;color:var(--brand-light)">${v}</code>
                  <span style="font-size:10px;color:var(--text-muted)">${d}</span>
                </div>
              `).join('')}
            </div>
          </div>
        </div>
      </div>
    </div>
  `

  // Save form
  document.getElementById('empresa-form')?.addEventListener('submit', async (e) => {
    e.preventDefault()
    const btn = document.getElementById('btn-save-empresa')
    btn.disabled = true
    btn.innerHTML = '<div class="spinner"></div> Guardando...'

    const fd = new FormData(e.target)
    const data = Object.fromEntries(fd.entries())
    data.logo_path = empresa.logo_path || ''

    try {
      await window.api.empresa.save(data)
      window.toast('Datos de empresa guardados correctamente', 'success')
      // Update sidebar
      const nameEl = document.getElementById('sidebar-company-name')
      if (nameEl) nameEl.textContent = data.nombre
    } catch (err) {
      window.toast('Error al guardar: ' + err.message, 'error')
    } finally {
      btn.disabled = false
      btn.innerHTML = `
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <path d="M19 21H5a2 2 0 01-2-2V5a2 2 0 012-2h11l5 5v11a2 2 0 01-2 2z"/>
          <polyline points="17,21 17,13 7,13 7,21"/><polyline points="7,3 7,8 15,8"/>
        </svg>
        Guardar Cambios
      `
    }
  })

  // Change logo
  document.getElementById('btn-cambiar-logo')?.addEventListener('click', async () => {
    const result = await window.api.dialog.openFile({
      title: 'Seleccionar Logo',
      filters: [{ name: 'Imágenes', extensions: ['png', 'jpg', 'jpeg', 'svg'] }],
      properties: ['openFile']
    })

    if (!result.canceled && result.filePaths[0]) {
      const logoPath = result.filePaths[0]
      empresa.logo_path = logoPath

      const preview = document.getElementById('logo-preview')
      preview.innerHTML = `<img src="file://${logoPath}" alt="Logo" />`

      // Update sidebar logo
      const sidebarLogo = document.getElementById('sidebar-logo')
      if (sidebarLogo) {
        sidebarLogo.innerHTML = `<img src="file://${logoPath}" alt="Logo" />`
      }

      window.toast('Logo seleccionado. Guarda los cambios para aplicarlo.', 'info')
    }
  })

  // Remove logo
  document.getElementById('btn-quitar-logo')?.addEventListener('click', async () => {
    empresa.logo_path = ''
    const preview = document.getElementById('logo-preview')
    preview.innerHTML = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" style="width:48px;height:48px;color:var(--text-muted)">
      <rect x="3" y="3" width="18" height="18" rx="2"/>
      <circle cx="8.5" cy="8.5" r="1.5"/>
      <polyline points="21,15 16,10 5,21"/>
    </svg>`
  })
}
