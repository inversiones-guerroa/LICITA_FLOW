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

            <!-- Sección: Datos de la Empresa -->
            <h3 style="font-size:13px;font-weight:700;color:var(--brand-light);margin:0 0 12px;padding-bottom:8px;border-bottom:2px solid var(--brand-glow)">🏢 Datos de la Empresa</h3>
            <div class="form-grid">
              <div class="form-group form-full">
                <label>Nombre de la Empresa / Razón Social</label>
                <input type="text" name="nombre" 
                  placeholder="Ej: Construcciones y Servicios Industriales, CA"
                  value="${empresa.nombre || ''}" />
              </div>
              <div class="form-group">
                <label>RIF</label>
                <input type="text" name="rif" placeholder="J-12345678-9" value="${empresa.rif || ''}" />
              </div>
              <div class="form-group">
                <label>Contribuyente Especial</label>
                <input type="text" name="contribuyente_especial" placeholder="Nro. de Providencia o 'NO'" value="${empresa.contribuyente_especial || ''}" />
              </div>
              <div class="form-group form-full">
                <label>Dirección Fiscal</label>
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
                <label>Email de la Empresa</label>
                <input type="email" name="email" placeholder="info@empresa.com"
                  value="${empresa.email || ''}" />
              </div>
              <div class="form-group">
                <label>NIL (Número Identificación Laboral)</label>
                <input type="text" name="nil" placeholder="Ej: 123456-1" value="${empresa.nil || ''}" />
              </div>
              <div class="form-group">
                <label>Nro. Afiliación Patronal (IVSS)</label>
                <input type="text" name="afiliacion_patronal" placeholder="Ej: 10-234567-9" value="${empresa.afiliacion_patronal || ''}" />
              </div>
            </div>

            <!-- Sección: Registro Mercantil -->
            <h3 style="font-size:13px;font-weight:700;color:var(--brand-light);margin:24px 0 12px;padding-bottom:8px;border-bottom:2px solid var(--brand-glow)">📋 Registro Mercantil</h3>
            <div class="form-grid">
              <div class="form-group form-full">
                <label>Registro Mercantil (Jurisdicción)</label>
                <input type="text" name="registro_mercantil" placeholder="Ej: Primero de la Circunscripción Judicial" 
                  value="${empresa.registro_mercantil || ''}" />
              </div>
              <div class="form-group">
                <label>Número de Registro</label>
                <input type="text" name="registro_numero" placeholder="Ej: 56" value="${empresa.registro_numero || ''}" />
              </div>
              <div class="form-group">
                <label>Tomo</label>
                <input type="text" name="registro_tomo" placeholder="Ej: 80 A" value="${empresa.registro_tomo || ''}" />
              </div>
              <div class="form-group">
                <label>Folios</label>
                <input type="text" name="registro_folios" placeholder="Ej: 1-12" value="${empresa.registro_folios || ''}" />
              </div>
              <div class="form-group">
                <label>Nro. de Expediente</label>
                <input type="text" name="registro_expediente" placeholder="Ej: F-12345" value="${empresa.registro_expediente || ''}" />
              </div>
              <div class="form-group">
                <label>Fecha de Registro</label>
                <input type="text" name="registro_fecha" placeholder="DD/MM/AAAA" value="${empresa.registro_fecha || ''}" />
              </div>
              <div class="form-group">
                <label>Circunscripción Judicial</label>
                <input type="text" name="registro_circunscripcion" placeholder="Ej: Estado Carabobo" value="${empresa.registro_circunscripcion || ''}" />
              </div>
              <div class="form-group">
                <label>Cláusula del Registro</label>
                <input type="text" name="registro_clausula" placeholder="Ej: Décima Segunda" value="${empresa.registro_clausula || ''}" />
              </div>
              <div class="form-group form-full">
                <label>Modificaciones Estatutarias (Resumen)</label>
                <textarea name="modificaciones_estatutarias" rows="2" placeholder="Resumen de aumentos de capital, cesión de acciones, etc...">${empresa.modificaciones_estatutarias || ''}</textarea>
              </div>
            </div>

            <!-- Sección: Representante Legal -->
            <h3 style="font-size:13px;font-weight:700;color:var(--brand-light);margin:24px 0 12px;padding-bottom:8px;border-bottom:2px solid var(--brand-glow)">👤 Representante Legal</h3>
            <div class="form-grid">
              <div class="form-group">
                <label>Nombre Completo</label>
                <input type="text" name="representante_legal" placeholder="Nombre Completo"
                  value="${empresa.representante_legal || ''}" />
              </div>
              <div class="form-group">
                <label>Apellidos Completos</label>
                <input type="text" name="representante_apellidos" placeholder="Ej: Pérez González"
                  value="${empresa.representante_apellidos || ''}" />
              </div>
              <div class="form-group">
                <label>Cédula de Identidad</label>
                <input type="text" name="representante_cedula" placeholder="V-12.345.678"
                  value="${empresa.representante_cedula || ''}" />
              </div>
              <div class="form-group">
                <label>Cargo</label>
                <input type="text" name="cargo_representante" placeholder="Director General / Presidente"
                  value="${empresa.cargo_representante || ''}" />
              </div>
              <div class="form-group">
                <label>Nacionalidad</label>
                <input type="text" name="representante_nacionalidad" placeholder="Ej: venezolano(a)"
                  value="${empresa.representante_nacionalidad || ''}" />
              </div>
              <div class="form-group">
                <label>Estado Civil</label>
                <input type="text" name="representante_estado_civil" placeholder="Ej: casado(a), soltero(a)"
                  value="${empresa.representante_estado_civil || ''}" />
              </div>
              <div class="form-group">
                <label>Profesión</label>
                <input type="text" name="representante_profesion" placeholder="Ej: Ingeniero Civil"
                  value="${empresa.representante_profesion || ''}" />
              </div>
              <div class="form-group form-full">
                <label>Domicilio del Representante</label>
                <input type="text" name="representante_domicilio" placeholder="Ej: Av. Bolívar, Res. Las Palmas, Valencia"
                  value="${empresa.representante_domicilio || ''}" />
              </div>
            </div>

            <div style="display:flex;gap:12px;margin-top:16px">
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

        <!-- Sidebar -->
        <div>
          <!-- Logo Panel -->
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

          <!-- Hoja Membretada -->
          <div class="card" style="margin-top:16px;text-align:center">
            <h3 style="font-size:12px;font-weight:600;color:var(--text-secondary);text-transform:uppercase;letter-spacing:0.8px;margin-bottom:12px">
              📄 Hoja Membretada
            </h3>
            <p style="font-size:11px;color:var(--text-muted);margin-bottom:12px">
              Sube un Word (.docx) con el diseño corporativo (logo, pie de página, colores). El sistema aplicará estos encabezados y pies a cada documento generado.
            </p>
            <div id="membretada-status" style="padding:8px;background:var(--bg-elevated);border-radius:8px;margin-bottom:12px;font-size:11px;color:var(--text-secondary)">
              ${empresa.hoja_membretada_path 
                ? `✅ <strong>${empresa.hoja_membretada_path.split(/[\\/]/).pop()}</strong>`
                : '❌ No se ha cargado ninguna hoja membretada'
              }
            </div>
            <button class="btn btn-secondary btn-sm" id="btn-subir-membretada" style="width:100%">
              ${empresa.hoja_membretada_path ? 'Cambiar Hoja Membretada' : 'Subir Hoja Membretada'}
            </button>
            ${empresa.hoja_membretada_path 
              ? `<button class="btn btn-danger btn-sm" id="btn-quitar-membretada" style="width:100%;margin-top:8px">Quitar Membretada</button>`
              : ''
            }
          </div>

          <!-- Variables del sistema -->
          <div class="card" style="margin-top:16px">
            <style>
              .var-item:hover {
                background: var(--brand-glow) !important;
                border-color: var(--brand-light) !important;
                transform: translateY(-1px);
              }
            </style>
            <h3 style="font-size:13px;font-weight:700;color:var(--text-secondary);text-transform:uppercase;letter-spacing:0.8px;margin-bottom:12px;display:flex;align-items:center;gap:6px">
              <span>📋</span> Variables Disponibles
            </h3>
            <p style="font-size:12px;color:var(--text-secondary);margin-bottom:12px">
              Haz clic en cualquier variable para copiarla e inyectarla en tus plantillas Word:
            </p>
            <div style="display:flex;flex-direction:column;gap:6px;max-height:420px;overflow-y:auto;padding-right:4px">
              ${[
                ['empresa.* (Estructura Objeto)', ''],
                ['{{empresa.razon_social}}', 'Nombre o Razón Social'],
                ['{{empresa.rif}}', 'Número de RIF'],
                ['{{empresa.direccion}}', 'Dirección Fiscal'],
                ['{{empresa.ciudad}}', 'Ciudad'],
                ['{{empresa.telefono}}', 'Teléfono'],
                ['{{empresa.email}}', 'Correo Electrónico'],
                ['{{empresa.representante_legal}}', 'Representante Legal'],
                ['{{empresa.cargo_representante}}', 'Cargo del Representante'],
                ['{{empresa.representante_cedula}}', 'Cédula del Representante'],
                ['{{empresa.registro_mercantil}}', 'Registro Mercantil'],
                ['{{empresa.registro_numero}}', 'Número de Registro'],
                ['{{empresa.registro_tomo}}', 'Tomo de Registro'],
                ['{{empresa.registro_expediente}}', 'Expediente de Registro'],
                ['{{empresa.registro_folios}}', 'Folios de Registro'],
                ['{{empresa.registro_fecha}}', 'Fecha de Registro'],
                ['{{empresa.registro_circunscripcion}}', 'Circunscripción de Registro'],
                ['{{empresa.registro_clausula}}', 'Cláusula de Registro'],
                ['{{empresa.modificaciones_estatutarias}}', 'Modificaciones Estatutarias'],
                ['{{empresa.contribuyente_especial}}', 'Contribuyente Especial'],
                ['{{empresa.nil}}', 'NIL'],
                ['{{empresa.afiliacion_patronal}}', 'Afiliación Patronal'],
                ['{{empresa.domicilio}}', 'Domicilio (Alias de Dirección)'],

                ['representante.* (Estructura Objeto)', ''],
                ['{{representante.nombre_completo}}', 'Nombre del Representante'],
                ['{{representante.apellidos}}', 'Apellidos del Representante'],
                ['{{representante.cedula}}', 'Cédula del Representante'],
                ['{{representante.cargo}}', 'Cargo del Representante'],
                ['{{representante.nacionalidad}}', 'Nacionalidad del Representante'],
                ['{{representante.estado_civil}}', 'Estado Civil del Representante'],
                ['{{representante.profesion}}', 'Profesión del Representante'],
                ['{{representante.domicilio}}', 'Domicilio del Representante'],

                ['licitacion.* (Estructura Objeto)', ''],
                ['{{licitacion.nombre}}', 'Nombre del Proceso'],
                ['{{licitacion.nombre_proceso}}', 'Alias - Nombre Proceso'],
                ['{{licitacion.nombre_licitacion}}', 'Alias - Nombre Licitación'],
                ['{{licitacion.numero_proceso}}', 'Alias - Nro/Nombre Proceso'],
                ['{{licitacion.fecha_elaboracion}}', 'Fecha de Elaboración'],
                ['{{licitacion.fecha_charla}}', 'Fecha de Charla Aclaratoria'],
                ['{{licitacion.fecha_charla_aclaratoria}}', 'Alias - Charla Aclaratoria'],
                ['{{licitacion.numero_contratacion}}', 'Número de Contratación'],
                ['{{licitacion.fecha_actual_texto}}', 'Fecha de Hoy en Letras'],
                ['{{licitacion.ciudad_firma}}', 'Ciudad de Firma'],

                ['Variables Planas (Tradicionales)', ''],
                ['{{nombre_empresa}}', 'Nombre de la Empresa'],
                ['{{rif}}', 'RIF de la Empresa'],
                ['{{direccion}}', 'Dirección de la Empresa'],
                ['{{ciudad}}', 'Ciudad de la Empresa'],
                ['{{telefono}}', 'Teléfono de la Empresa'],
                ['{{email}}', 'Email de la Empresa'],
                ['{{representante_legal}}', 'Representante Legal'],
                ['{{cargo_representante}}', 'Cargo del Representante'],
                ['{{registro_mercantil}}', 'Registro Mercantil'],
                ['{{nombre_proceso}}', 'Nombre del Proceso'],
                ['{{nombre_licitacion}}', 'Nombre de Licitación'],
                ['{{nombre_ente}}', 'Nombre del Ente'],
                ['{{fecha_actual}}', 'Fecha de Hoy (DD/MM/AAAA)'],
                ['{{fecha_elaboracion}}', 'Fecha de Elaboración'],
                ['{{fecha_charla}}', 'Fecha de Charla Aclaratoria'],
                ['{{fecha_charla_aclaratoria}}', 'Alias - Charla Aclaratoria'],
                ['{{numero_contratacion}}', 'Número de Contratación'],
              ].map(([v, d]) => {
                if (!d) return `<div style="font-size:11px;font-weight:700;color:var(--text-secondary);margin-top:10px;margin-bottom:4px;padding:4px 8px;background:var(--brand-glow);border-radius:4px;border-left:3px solid var(--brand-light)">${v}</div>`
                return `
                <div class="var-item" title="Haz clic para copiar"
                  style="display:flex;align-items:center;justify-content:space-between;padding:8px 10px;background:var(--bg-elevated);border:1px solid var(--border);border-radius:6px;cursor:pointer;transition:all 0.15s ease;"
                  onclick="navigator.clipboard.writeText('${v}'); window.toast('Copiado: ${v}', 'success')">
                  <code style="font-size:11px;font-weight:600;color:var(--brand-light);font-family:monospace;">${v}</code>
                  <span style="font-size:11px;color:var(--text-secondary);text-align:right">${d}</span>
                </div>
              `}).join('')}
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
    data.hoja_membretada_path = empresa.hoja_membretada_path || ''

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

  // Upload Membretada
  document.getElementById('btn-subir-membretada')?.addEventListener('click', async () => {
    const result = await window.api.dialog.openFile({
      title: 'Seleccionar Hoja Membretada (.docx)',
      filters: [{ name: 'Word', extensions: ['docx'] }],
      properties: ['openFile']
    })

    if (!result.canceled && result.filePaths[0]) {
      empresa.hoja_membretada_path = result.filePaths[0]
      const filename = result.filePaths[0].split(/[\\/]/).pop()
      
      document.getElementById('membretada-status').innerHTML = `✅ <strong>${filename}</strong>`
      document.getElementById('btn-subir-membretada').textContent = 'Cambiar Hoja Membretada'
      
      window.toast('Hoja membretada seleccionada. Guarda los cambios para aplicarla.', 'info')
    }
  })

  // Remove Membretada
  document.getElementById('btn-quitar-membretada')?.addEventListener('click', () => {
    empresa.hoja_membretada_path = ''
    document.getElementById('membretada-status').innerHTML = '❌ No se ha cargado ninguna hoja membretada'
    document.getElementById('btn-subir-membretada').textContent = 'Subir Hoja Membretada'
    const quitarBtn = document.getElementById('btn-quitar-membretada')
    if (quitarBtn) quitarBtn.remove()
  })
}
