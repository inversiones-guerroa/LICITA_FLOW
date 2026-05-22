// Nueva Licitación - Wizard de 5 Pasos
export async function renderNuevaLicitacion(container, params = {}) {
  let wizardState = {
    step: 1,
    licitacion: { nombre: '', descripcion: '', ente_id: null, fecha_inicio: '', fecha_entrega: '', notas: '' },
    enteNombre: '',
    itemsSeleccionados: [],
    itemsOrdenados: [],
    licitacionId: null,
  }

  const STEPS = [
    { num: 1, label: 'Identificar' },
    { num: 2, label: 'Documentos' },
    { num: 3, label: 'Llenar Datos' },
    { num: 4, label: 'Ordenar' },
    { num: 5, label: 'Generar' },
  ]

  function renderWizardHtml(activeStep) {
    const stepsHtml = STEPS.map(s => `
      <div class="wizard-step ${s.num === activeStep ? 'active' : s.num < activeStep ? 'done' : ''}">
        <div class="step-num">${s.num < activeStep ? '✓' : s.num}</div>
        <div class="step-label">${s.label}</div>
      </div>
    `).join('')

    return `
      <div class="view">
        <div class="view-header">
          <div>
            <h1 class="view-title">Nueva Licitación</h1>
            <p class="view-subtitle">Asistente de preparación de expediente</p>
          </div>
        </div>
        <div class="wizard-steps">${stepsHtml}</div>
        <div id="step-content"></div>
        <div style="display:flex;justify-content:space-between;margin-top:28px" id="wizard-nav">
          ${activeStep > 1 
            ? `<button class="btn btn-secondary" id="btn-prev">← Anterior</button>`
            : `<button class="btn btn-secondary" onclick="window.router.navigate('licitaciones')">← Cancelar</button>`
          }
          ${activeStep < 5
            ? `<button class="btn btn-primary" id="btn-next">Siguiente →</button>`
            : ''
          }
        </div>
      </div>
    `
  }

  async function goToStep(step) {
    wizardState.step = step
    container.innerHTML = renderWizardHtml(step)

    document.getElementById('btn-prev')?.addEventListener('click', () => goToStep(step - 1))
    document.getElementById('btn-next')?.addEventListener('click', () => nextStep())

    switch (step) {
      case 1: await renderStep1(); break
      case 2: await renderStep2(); break
      case 3: await renderStep3(); break
      case 4: renderStep4(); break
      case 5: await renderStep5(); break
    }
  }

  // --- PASO 1: Datos de la Licitación ---
  async function renderStep1() {
    const entes = await window.api.entes.list()
    const s = wizardState.licitacion

    document.getElementById('step-content').innerHTML = `
      <div class="card" style="max-width:720px">
        <div class="form-group">
          <label>Ente Contratante *</label>
          <select id="s1-ente">
            <option value="">— Selecciona el ente contratante —</option>
            ${entes.map(e => `<option value="${e.id}" ${s.ente_id == e.id ? 'selected' : ''}>${e.nombre}</option>`).join('')}
          </select>
        </div>
        <div class="form-group">
          <label>Nombre del Proceso / Licitación *</label>
          <input type="text" id="s1-nombre" value="${s.nombre}"
            placeholder="Ej: Transporte de Subestaciones Eléctricas 2026" />
        </div>
        <div class="form-group">
          <label>Descripción (opcional)</label>
          <textarea id="s1-desc" rows="2" placeholder="Detalles adicionales del proceso...">${s.descripcion}</textarea>
        </div>
        <div class="form-grid">
          <div class="form-group">
            <label>Fecha de Inicio</label>
            <input type="date" id="s1-inicio" value="${s.fecha_inicio}" />
          </div>
          <div class="form-group">
            <label>Fecha Límite de Entrega</label>
            <input type="date" id="s1-entrega" value="${s.fecha_entrega}" />
          </div>
        </div>
      </div>
    `
  }

  function validateStep1() {
    const enteId = document.getElementById('s1-ente')?.value
    const nombre = document.getElementById('s1-nombre')?.value.trim()
    if (!enteId) { window.toast('Selecciona un ente contratante', 'warning'); return false }
    if (!nombre) { window.toast('Ingresa el nombre del proceso', 'warning'); return false }
    const enteSelect = document.getElementById('s1-ente')
    wizardState.enteNombre = enteSelect.options[enteSelect.selectedIndex].text
    wizardState.licitacion = {
      ...wizardState.licitacion,
      ente_id: Number(enteId),
      nombre,
      descripcion: document.getElementById('s1-desc')?.value || '',
      fecha_inicio: document.getElementById('s1-inicio')?.value || '',
      fecha_entrega: document.getElementById('s1-entrega')?.value || '',
      notas: wizardState.licitacion.notas || '',
    }
    return true
  }

  // --- PASO 2: Documentos opcionales (formatos del ente + bóveda) ---
  async function renderStep2() {
    const enteId = wizardState.licitacion.ente_id
    const [plantillas, documentos] = await Promise.all([
      window.api.plantillas.list(enteId),
      window.api.documentos.list(),
    ])
    const selectedKeys = new Set(
      wizardState.itemsSeleccionados.map(i => `${i.tipo}-${i.referencia_id}`)
    )
    const tipoLabel = { html: 'HTML', word: 'Word', excel: 'Excel', estatico: 'Estático' }

    const plantillasHtml = plantillas.length === 0
      ? `<p style="color:var(--text-muted);font-size:13px;padding:8px 0">Sin formatos para este ente.</p>`
      : plantillas.map(p => {
          const key = `plantilla-${p.id}`
          const checked = selectedKeys.has(key)
          return `
            <label class="checklist-item ${checked ? 'checked' : ''}" for="doc-${key}">
              <input type="checkbox" id="doc-${key}" ${checked ? 'checked' : ''}
                data-tipo="plantilla" data-ref-id="${p.id}" data-nombre="${escapeAttr(p.nombre)}"
                style="width:18px;height:18px" />
              <div class="checklist-item-info">
                <div class="checklist-item-name">${p.nombre}</div>
                <div class="checklist-item-desc">${p.codigo ? p.codigo + ' · ' : ''}${tipoLabel[p.tipo] || p.tipo}</div>
              </div>
            </label>
          `
        }).join('')

    const documentosHtml = documentos.length === 0
      ? `<p style="color:var(--text-muted);font-size:13px;padding:8px 0">La bóveda legal está vacía.</p>`
      : documentos.filter(d => d.activo !== 0).map(d => {
          const key = `documento-${d.id}`
          const checked = selectedKeys.has(key)
          return `
            <label class="checklist-item ${checked ? 'checked' : ''}" for="doc-${key}">
              <input type="checkbox" id="doc-${key}" ${checked ? 'checked' : ''}
                data-tipo="documento" data-ref-id="${d.id}" data-nombre="${escapeAttr(d.nombre)}"
                style="width:18px;height:18px" />
              <div class="checklist-item-info">
                <div class="checklist-item-name">${d.nombre}</div>
                <div class="checklist-item-desc">${d.categoria || 'documento'}</div>
              </div>
            </label>
          `
        }).join('')

    document.getElementById('step-content').innerHTML = `
      <div class="alert alert--info" style="margin-bottom:16px">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <circle cx="12" cy="12" r="10"/><line x1="12" y1="16" x2="12" y2="12"/><line x1="12" y1="8" x2="12.01" y2="8"/>
        </svg>
        <div>Puedes continuar <strong>sin seleccionar documentos</strong>. Este paso es opcional.</div>
      </div>
      <div class="checklist-section">
        <div class="checklist-section-title">Formatos de ${wizardState.enteNombre}</div>
        ${plantillasHtml}
      </div>
      <div class="checklist-section" style="margin-top:20px">
        <div class="checklist-section-title">Documentos de la Bóveda Legal</div>
        ${documentosHtml}
      </div>
    `

    document.querySelectorAll('.checklist-item input[type="checkbox"]').forEach(cb => {
      cb.addEventListener('change', (e) => {
        e.target.closest('.checklist-item').classList.toggle('checked', e.target.checked)
      })
    })
  }

  function validateStep2() {
    const checked = document.querySelectorAll('.checklist-item input[type="checkbox"]:checked')
    wizardState.itemsSeleccionados = Array.from(checked)
      .filter(cb => cb.dataset.refId)
      .map(cb => ({
        tipo: cb.dataset.tipo,
        referencia_id: Number(cb.dataset.refId),
        nombre: cb.dataset.nombre,
        datos_json: {},
      }))
    wizardState.itemsOrdenados = [...wizardState.itemsSeleccionados]
    return true
  }

  // --- PASO 3: Llenar Datos de Plantillas ---
  async function renderStep3() {
    const plantillasItems = wizardState.itemsSeleccionados.filter(i => i.tipo === 'plantilla')

    if (plantillasItems.length === 0) {
      document.getElementById('step-content').innerHTML = `
        <div class="alert alert--success">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <path d="M22 11.08V12a10 10 0 11-5.93-9.14"/><polyline points="22,4 12,14.01 9,11.01"/>
          </svg>
          <div>No hay formatos con campos que llenar. Puedes continuar al siguiente paso.</div>
        </div>
      `
      return
    }

    const plantillaDetails = await Promise.all(
      plantillasItems.map(item => window.api.plantillas.get(item.referencia_id))
    )

    let formsHtml = ''
    plantillaDetails.forEach((p, idx) => {
      if (!p) return
      const campos = JSON.parse(p.campos_json || '[]')
      const itemIdx = wizardState.itemsSeleccionados.findIndex(i => i.referencia_id === Number(p.id))

      formsHtml += `
        <div class="card" style="margin-bottom:16px">
          <h3 style="font-size:14px;font-weight:700;margin-bottom:16px;padding-bottom:10px;border-bottom:1px solid var(--border)">
            <code style="color:var(--brand-light);font-size:12px;background:var(--brand-glow);padding:2px 8px;border-radius:4px;margin-right:8px">${p.codigo || ''}</code>
            ${p.nombre}
          </h3>
          ${campos.length === 0
            ? `<p style="color:var(--text-muted);font-size:13px">Este formato no tiene campos dinámicos configurados. Se generará automáticamente con los datos de la empresa.</p>`
            : `<div class="form-grid">
                ${campos.map(campo => {
                  const savedVal = wizardState.itemsSeleccionados[itemIdx]?.datos_json?.[campo.key] || campo.default || ''
                  return `
                    <div class="form-group">
                      <label>${campo.label}${campo.requerido ? ' *' : ''}</label>
                      ${campo.tipo === 'textarea' 
                        ? `<textarea class="campo-input" data-item="${itemIdx}" data-key="${campo.key}" rows="3">${savedVal}</textarea>`
                        : `<input type="${campo.tipo || 'text'}" class="campo-input" 
                            data-item="${itemIdx}" data-key="${campo.key}"
                            value="${savedVal}"
                            placeholder="${campo.label}" />`
                      }
                    </div>
                  `
                }).join('')}
              </div>`
          }
        </div>
      `
    })

    document.getElementById('step-content').innerHTML = formsHtml || `<p>Sin formatos para llenar.</p>`

    // Bind inputs to state
    document.querySelectorAll('.campo-input').forEach(input => {
      input.addEventListener('input', (e) => {
        const itemIdx = Number(e.target.dataset.item)
        const key = e.target.dataset.key
        if (!wizardState.itemsSeleccionados[itemIdx].datos_json) {
          wizardState.itemsSeleccionados[itemIdx].datos_json = {}
        }
        wizardState.itemsSeleccionados[itemIdx].datos_json[key] = e.target.value
      })
    })
  }

  // --- PASO 4: Ordenar Documentos ---
  function renderStep4() {
    wizardState.itemsOrdenados = [...wizardState.itemsSeleccionados]

    const renderList = () => {
      const list = document.getElementById('sortable')
      if (!list) return
      list.innerHTML = wizardState.itemsOrdenados.map((item, i) => `
        <div class="sortable-item" draggable="true" data-idx="${i}">
          <div class="drag-handle"><span></span><span></span><span></span></div>
          <div class="item-num">${String(i + 1).padStart(2, '0')}</div>
          <div style="flex:1">
            <div style="font-weight:500;font-size:13px">${item.nombre}</div>
            <div style="font-size:11px;color:var(--text-muted)">${item.tipo === 'documento' ? '📄 Documento Estático' : '📝 Formato Dinámico'}</div>
          </div>
        </div>
      `).join('')

      // Drag & Drop
      let dragIdx = null
      list.querySelectorAll('.sortable-item').forEach(el => {
        el.addEventListener('dragstart', () => {
          dragIdx = Number(el.dataset.idx)
          el.classList.add('dragging')
        })
        el.addEventListener('dragend', () => el.classList.remove('dragging'))
        el.addEventListener('dragover', (e) => { e.preventDefault(); el.classList.add('over') })
        el.addEventListener('dragleave', () => el.classList.remove('over'))
        el.addEventListener('drop', (e) => {
          e.preventDefault()
          el.classList.remove('over')
          const dropIdx = Number(el.dataset.idx)
          if (dragIdx !== null && dragIdx !== dropIdx) {
            const moved = wizardState.itemsOrdenados.splice(dragIdx, 1)[0]
            wizardState.itemsOrdenados.splice(dropIdx, 0, moved)
            renderList()
          }
        })
      })
    }

    document.getElementById('step-content').innerHTML = `
      <div style="max-width:600px">
        <p style="color:var(--text-secondary);font-size:13px;margin-bottom:16px">
          Arrastra los elementos para definir el orden en que aparecerán en el expediente impreso:
        </p>
        <div class="sortable-list" id="sortable"></div>
        <p style="font-size:11px;color:var(--text-muted);margin-top:16px">
          El sistema numerará automáticamente cada documento según este orden (01_, 02_, etc.)
        </p>
      </div>
    `

    renderList()
  }

  // --- PASO 5: Generar Expediente ---
  async function renderStep5() {
    document.getElementById('wizard-nav').innerHTML = ''

    document.getElementById('step-content').innerHTML = `
      <div style="max-width:600px">
        <div class="card">
          <h3 style="font-size:15px;font-weight:700;margin-bottom:8px">Resumen del Expediente</h3>
          <p style="color:var(--text-secondary);font-size:13px;margin-bottom:16px">
            <strong>${wizardState.licitacion.nombre}</strong> — ${wizardState.enteNombre}
          </p>
          <div style="margin-bottom:16px">
            ${wizardState.itemsOrdenados.length === 0
              ? '<p style="color:var(--text-muted);font-size:13px">Sin documentos en el expediente. Se creará el registro de la licitación.</p>'
              : wizardState.itemsOrdenados.map((item, i) => `
              <div style="display:flex;align-items:center;gap:10px;padding:8px 0;border-bottom:1px solid var(--border)">
                <span class="item-num">${String(i + 1).padStart(2, '0')}</span>
                <span style="font-size:13px">${item.nombre}</span>
                <span style="margin-left:auto;font-size:11px;color:var(--text-muted)">${item.tipo}</span>
              </div>
            `).join('')}
          </div>
          <div id="gen-status"></div>
          <button class="btn btn-primary btn-lg" style="width:100%" id="btn-generar">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <path d="M22 11.08V12a10 10 0 11-5.93-9.14"/><polyline points="22,4 12,14.01 9,11.01"/>
            </svg>
            Generar Expediente Completo
          </button>
        </div>
      </div>
    `

    document.getElementById('btn-generar')?.addEventListener('click', async () => {
      await runGeneration()
    })
  }

  async function runGeneration() {
    const btn = document.getElementById('btn-generar')
    if (btn) btn.disabled = true
    const statusDiv = document.getElementById('gen-status')

    try {
      // 1. Crear la licitación en la DB
      statusDiv.innerHTML = `<div class="alert alert--info"><div class="spinner"></div><span>Creando registro...</span></div>`
      const result = await window.api.licitaciones.create(wizardState.licitacion)
      const licitacionId = Number(result?.id)
      if (!licitacionId) throw new Error('No se pudo crear la licitación. Intenta de nuevo.')
      wizardState.licitacionId = licitacionId

      // 2. Guardar los items con sus datos
      const itemsToSave = wizardState.itemsOrdenados.map((item, idx) => ({
        ...item,
        orden: idx,
        incluido: 1,
      }))
      await window.api.licitaciones.saveItems(licitacionId, itemsToSave)

      // 3. Escuchar progreso
      statusDiv.innerHTML = `
        <div style="margin-bottom:12px">
          <div style="display:flex;justify-content:space-between;margin-bottom:6px">
            <span id="prog-msg" style="font-size:13px;color:var(--text-secondary)">Iniciando...</span>
            <span id="prog-pct" style="font-size:13px;font-weight:600">0%</span>
          </div>
          <div class="progress-bar"><div class="progress-fill" id="prog-fill" style="width:0%"></div></div>
        </div>
      `

      const removeListener = window.api.generador.onProgress(({ message, percent }) => {
        const msgEl = document.getElementById('prog-msg')
        const pctEl = document.getElementById('prog-pct')
        const fillEl = document.getElementById('prog-fill')
        if (msgEl) msgEl.textContent = message
        if (pctEl) pctEl.textContent = percent + '%'
        if (fillEl) fillEl.style.width = percent + '%'
      })

      // 4. Ejecutar generador
      const genResult = await window.api.generador.run(licitacionId)
      removeListener()

      if (!genResult.success) throw new Error(genResult.error || 'Error desconocido')

      if (genResult.previewHtml) {
        const previewResult = await window.api.preview.openExpediente({
          previewHtmlPath: genResult.previewHtml,
          pdfPath: genResult.unificado || '',
          titulo: genResult.titulo || wizardState.licitacion.nombre,
          carpeta: genResult.carpeta,
        })
        if (!previewResult?.success) {
          window.toast(previewResult?.error || 'No se pudo abrir la vista previa', 'warning')
        }
      }

      // 5. Éxito
      statusDiv.innerHTML = `
        <div class="alert alert--success">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <path d="M22 11.08V12a10 10 0 11-5.93-9.14"/><polyline points="22,4 12,14.01 9,11.01"/>
          </svg>
          <div>
            <strong>¡Expediente generado con éxito!</strong><br>
            <span style="font-size:12px">${genResult.archivos.length} documentos procesados</span>
          </div>
        </div>
        <div style="display:flex;gap:10px;margin-top:12px;flex-wrap:wrap">
          <button class="btn btn-primary" id="btn-ver-preview">👁️ Ver vista previa / Imprimir</button>
          <button class="btn btn-success" onclick="window.api.shell.openFolder('${genResult.carpeta.replace(/\\/g, '\\\\')}')">
            📂 Abrir Carpeta del Expediente
          </button>
          <button class="btn btn-primary" onclick="window.router.navigate('licitaciones')">
            Ver Mis Licitaciones
          </button>
          <button class="btn btn-secondary" onclick="window.router.navigate('nueva-licitacion')">
            Nueva Licitación
          </button>
        </div>
      `
      window.toast('¡Expediente generado con éxito!', 'success', 6000)

      document.getElementById('btn-ver-preview')?.addEventListener('click', () => {
        window.api.preview.openExpediente({
          previewHtmlPath: genResult.previewHtml,
          pdfPath: genResult.unificado || '',
          titulo: genResult.titulo || wizardState.licitacion.nombre,
          carpeta: genResult.carpeta,
        })
      })

    } catch (err) {
      console.error('[Wizard] Error:', err)
      statusDiv.innerHTML = `
        <div class="alert alert--danger">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <circle cx="12" cy="12" r="10"/><line x1="15" y1="9" x2="9" y2="15"/>
            <line x1="9" y1="9" x2="15" y2="15"/>
          </svg>
          <div><strong>Error al generar:</strong> ${err.message}</div>
        </div>
      `
      if (btn) btn.disabled = false
    }
  }

  async function nextStep() {
    const step = wizardState.step
    if (step === 1 && !validateStep1()) return
    if (step === 2 && !validateStep2()) return
    await goToStep(step + 1)
  }

  // Start wizard
  await goToStep(1)
}

function escapeAttr(str) {
  return (str || '').replace(/"/g, '&quot;').replace(/'/g, '&#39;')
}
