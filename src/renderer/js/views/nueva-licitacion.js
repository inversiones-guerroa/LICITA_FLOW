// Nueva Licitación - Wizard de 5 Pasos
export async function renderNuevaLicitacion(container, params = {}) {
  let wizardState = {
    step: 1,
    licitacion: { nombre: '', descripcion: '', ente_id: null, fecha_inicio: '', fecha_entrega: '', notas: '', numero_contratacion: '' },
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
          <label>Número de Contratación</label>
          <input type="text" id="s1-numero-contratacion" value="${s.numero_contratacion || ''}"
            placeholder="Ej: NC-2026-001 (Opcional)" />
        </div>
        <div class="form-group">
          <label>Descripción (opcional)</label>
          <textarea id="s1-desc" rows="2" placeholder="Detalles adicionales del proceso...">${s.descripcion}</textarea>
        </div>
        <div class="form-grid">
          <div class="form-group">
            <label>Fecha de Elaboración</label>
            <input type="date" id="s1-inicio" value="${s.fecha_inicio}" />
          </div>
          <div class="form-group">
            <label>Fecha de Charla Aclaratoria</label>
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
      numero_contratacion: document.getElementById('s1-numero-contratacion')?.value || '',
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
      plantillasItems.map(async item => {
        const p = await window.api.plantillas.get(item.referencia_id)
        let mappings = []
        let paragraphs = []
        if (p) {
          if (p.tipo === 'excel') {
            mappings = await window.api.plantillas.getMappings(p.id)
          } else if (p.tipo === 'word') {
            const pData = await window.api.plantillas.getParagraphs(p.id)
            if (pData.success) {
              paragraphs = pData.paragraphs
            }
          }
        }
        return { p, mappings, paragraphs }
      })
    )

    let formsHtml = `
      <style>
        .doc-paragraph { min-height: 1.5em; margin-bottom: 8px; padding: 4px; border: 1px dashed transparent; }
        .doc-paragraph:hover { border-color: #ccc; background: #fafafa; }
        .doc-paragraph:focus { border-color: #007bff; outline: none; background: #fff; }
      </style>
    `

    plantillaDetails.forEach(({ p, mappings, paragraphs }, detailIdx) => {
      if (!p) return
      
      const itemIdx = wizardState.itemsSeleccionados.findIndex(i => i.referencia_id === Number(p.id))
      const savedData = wizardState.itemsSeleccionados[itemIdx]?.datos_json || {}
      
      let fieldsHtml = ''
      
      if (p.tipo === 'excel') {
        if (mappings.length === 0) {
          fieldsHtml = `<p style="color:var(--text-muted);font-size:13px">No hay celdas mapeadas para este archivo Excel.</p>`
        } else {
          fieldsHtml = `<div class="form-grid">`
          mappings.forEach(m => {
            if (m.tipo_mapeo === 'excel_cell') {
              const savedVal = savedData[m.identificador_clave] || ''
              fieldsHtml += `
                <div class="form-group">
                  <label>Celda ${m.etiqueta_celda} (${m.identificador_clave})</label>
                  <input type="text" class="campo-input" 
                    data-item="${itemIdx}" data-key="${m.identificador_clave}"
                    value="${savedVal}"
                    placeholder="Valor para ${m.identificador_clave}" />
                </div>
              `
            }
          })
          fieldsHtml += `</div>`
        }
      } else {
        // Word or HTML
        const keysToIgnore = new Set([
          'empresa.razon_social', 'empresa.rif', 'empresa.direccion', 'empresa.ciudad', 'empresa.telefono', 'empresa.email',
          'empresa.representante_legal', 'empresa.cargo_representante', 'empresa.representante_cedula',
          'empresa.registro_mercantil', 'empresa.registro_numero', 'empresa.registro_tomo', 'empresa.registro_expediente',
          'empresa.registro_folios', 'empresa.registro_fecha', 'empresa.registro_circunscripcion', 'empresa.registro_clausula',
          'empresa.modificaciones_estatutarias', 'empresa.contribuyente_especial', 'empresa.nil', 'empresa.afiliacion_patronal',
          'empresa.domicilio',
          
          'representante.nombre_completo', 'representante.apellidos', 'representante.cedula', 'representante.cargo', 'representante.nacionalidad',
          'representante.estado_civil', 'representante.profesion', 'representante.domicilio',
          
          'licitacion.numero_proceso', 'licitacion.fecha_actual_texto', 'licitacion.objeto_servicio', 'licitacion.ciudad_firma',
          'licitacion.fecha_elaboracion', 'licitacion.fecha_charla', 'licitacion.fecha_charla_aclaratoria', 'licitacion.numero_contratacion',
          
          'nombre_empresa', 'empresa_nombre', 'razon_social',
          'rif', 'rif_empresa', 'empresa_rif',
          'direccion', 'direccion_empresa',
          'ciudad', 'ciudad_empresa',
          'telefono', 'telefono_empresa',
          'email', 'email_empresa',
          'representante_legal', 'representante', 'representante_empresa', 'representante_apellidos',
          'cargo_representante', 'cargo',
          'registro_mercantil', 'registro',
          'nombre_proceso', 'nombre_ente', 'fecha_actual',
          'fecha_elaboracion', 'fecha_charla', 'fecha_charla_aclaratoria', 'numero_contratacion',
          '_hoja_membretada_path'
        ])

        const campos = JSON.parse(p.campos_json || '[]').filter(c => {
          const k = String(c.key || '').toLowerCase().trim()
          return !keysToIgnore.has(k)
        })

        if (campos.length > 0) {
          fieldsHtml = `<div class="form-grid">`
          campos.forEach(campo => {
            const savedVal = savedData[campo.key] || campo.default || ''
            fieldsHtml += `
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
          })
          fieldsHtml += `</div>`
        } else {
          fieldsHtml = `<p style="color:var(--text-muted);font-size:13px">Este formato no requiere campos dinámicos personalizados adicionales.</p>`
        }
      }

      let editorHtml = ''
      if (p.tipo === 'word' && paragraphs.length > 0) {
        const customParagraphs = savedData.custom_paragraphs || paragraphs.map(pg => pg.text)
        
        const paragraphsHtml = customParagraphs.map((txt, i) => {
          return `<div class="doc-paragraph" contenteditable="true" data-item="${itemIdx}" data-pindex="${i}">${escapeAttr(txt)}</div>`
        }).join('')
        
        editorHtml = `
          <div style="margin-top:20px;border-top:1px solid var(--border);padding-top:16px">
            <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px">
              <label style="margin:0;font-weight:600">Edición en línea del Documento Word</label>
              <button class="btn btn-secondary btn-sm" onclick="const ed = this.parentElement.nextElementSibling; ed.style.display = ed.style.display === 'none' ? 'block' : 'none'">Mostrar / Ocultar Editor</button>
            </div>
            <div class="word-editor-container" style="margin-top:10px;width:100%">
              <div class="word-editor" style="background:#fff;color:#000;padding:24px;border:1px solid #ccc;border-radius:4px;max-height:400px;overflow-y:auto;font-family:'Times New Roman',serif;font-size:12pt;box-shadow:inset 0 1px 3px rgba(0,0,0,0.1)">
                ${paragraphsHtml}
              </div>
            </div>
          </div>
        `
      }

      formsHtml += `
        <div class="card" style="margin-bottom:16px">
          <h3 style="font-size:14px;font-weight:700;margin-bottom:16px;padding-bottom:10px;border-bottom:1px solid var(--border)">
            <code style="color:var(--brand-light);font-size:12px;background:var(--brand-glow);padding:2px 8px;border-radius:4px;margin-right:8px">${p.codigo || ''}</code>
            ${p.nombre}
          </h3>
          ${fieldsHtml}
          ${editorHtml}
        </div>
      `
    })

    document.getElementById('step-content').innerHTML = formsHtml || `<p>Sin formatos para llenar.</p>`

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

    document.querySelectorAll('.doc-paragraph').forEach(pEl => {
      pEl.addEventListener('input', (e) => {
        const itemIdx = Number(e.target.dataset.item)
        const pIndex = Number(e.target.dataset.pindex)
        if (!wizardState.itemsSeleccionados[itemIdx].datos_json) {
          wizardState.itemsSeleccionados[itemIdx].datos_json = {}
        }
        if (!wizardState.itemsSeleccionados[itemIdx].datos_json.custom_paragraphs) {
          const allParas = e.target.parentElement.querySelectorAll('.doc-paragraph')
          wizardState.itemsSeleccionados[itemIdx].datos_json.custom_paragraphs = Array.from(allParas).map(el => el.textContent)
        }
        wizardState.itemsSeleccionados[itemIdx].datos_json.custom_paragraphs[pIndex] = e.target.textContent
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
          ${genResult.zipPath ? `
            <button class="btn btn-success" onclick="window.api.shell.openFile('${genResult.zipPath.replace(/\\/g, '\\\\')}')">
              📦 Abrir Archivo ZIP
            </button>
          ` : ''}
          <button class="btn btn-secondary" onclick="window.api.shell.openFolder('${genResult.carpeta.replace(/\\/g, '\\\\')}')">
            📂 Abrir Carpeta
          </button>
          <button class="btn btn-secondary" onclick="window.router.navigate('licitaciones')">
            Mis Licitaciones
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
