/**
 * Obtiene el mapeo de campos auto-rellenados y faltantes para una lista de plantillas.
 * Utiliza los datos del perfil de la empresa y el historial de respuestas anteriores.
 * @param {Object} db - Instancia de base de datos.
 * @param {number[]} plantillaIds - Array de IDs de plantillas.
 * @returns {Promise<Object>} Objeto con campos auto-rellenados y faltantes.
 */
export async function getMissingFields(db, plantillaIds) {
  if (!plantillaIds || plantillaIds.length === 0) {
    return { autoRellenados: {}, faltantes: [] }
  }

  // 1. Cargar perfil de la empresa (id=1)
  const empresa = db.prepare('SELECT * FROM empresa_perfil WHERE id = 1').get() || {}

  // 2. Cargar todos los tags requeridos por las plantillas seleccionadas
  const placeholders = []
  const placeholdersSet = new Set()
  const questionMarks = plantillaIds.map(() => '?').join(',')
  
  const query = `
    SELECT DISTINCT nombre_variable 
    FROM variables_plantilla 
    WHERE plantilla_id IN (${questionMarks})
  `
  const rows = db.prepare(query).all(...plantillaIds)
  rows.forEach(r => placeholdersSet.add(r.nombre_variable))

  // 3. Cargar el historial de respuestas guardadas de licitaciones anteriores
  const historialRows = db.prepare('SELECT nombre_variable, valor_variable FROM variable_respuestas_historial').all()
  const historialMap = {}
  historialRows.forEach(h => {
    historialMap[h.nombre_variable] = h.valor_variable
  })

  // 4. Mapeo por defecto de datos maestros de la empresa (mapeo inteligente)
  const autoMappings = {
    // Normalizados
    nombre_empresa: empresa.nombre || '',
    empresa_nombre: empresa.nombre || '',
    razon_social: empresa.nombre || '',
    
    rif: empresa.rif || '',
    rif_empresa: empresa.rif || '',
    empresa_rif: empresa.rif || '',
    
    direccion: empresa.direccion || '',
    direccion_empresa: empresa.direccion || '',
    
    ciudad: empresa.ciudad || '',
    ciudad_empresa: empresa.ciudad || '',
    
    telefono: empresa.telefono || '',
    telefono_empresa: empresa.telefono || '',
    
    email: empresa.email || '',
    email_empresa: empresa.email || '',
    
    representante_legal: empresa.representante_legal || '',
    representante: empresa.representante_legal || '',
    representante_empresa: empresa.representante_legal || '',
    
    cargo_representante: empresa.cargo_representante || '',
    cargo: empresa.cargo_representante || '',
    
    registro_mercantil: empresa.registro_mercantil || '',
    registro: empresa.registro_mercantil || '',
  }

  const autoRellenados = {}
  const faltantes = []

  // 5. Analizar cada variable requerida por las plantillas
  placeholdersSet.forEach(tag => {
    const key = tag.toLowerCase().trim()
    
    if (autoMappings[key] !== undefined && autoMappings[key] !== '') {
      // Se auto-rellena con datos maestros de la empresa
      autoRellenados[tag] = {
        valor: autoMappings[key],
        origen: 'empresa',
        label: normalizarLabel(tag)
      }
    } else if (historialMap[tag] !== undefined) {
      // Se auto-rellena con datos de licitaciones anteriores (historial)
      autoRellenados[tag] = {
        valor: historialMap[tag],
        origen: 'historial',
        label: normalizarLabel(tag)
      }
    } else {
      // Falta por rellenar
      faltantes.push({
        key: tag,
        label: normalizarLabel(tag)
      })
    }
  })

  return { autoRellenados, faltantes }
}

/**
 * Guarda las respuestas provistas en el historial de variables para usos futuros.
 * Excluye variables maestras del perfil para evitar colisiones.
 * @param {Object} db - Instancia de base de datos.
 * @param {Object} variables - Objeto key-value con las respuestas ingresadas.
 */
export async function saveVariablesToHistory(db, variables) {
  if (!variables || Object.keys(variables).length === 0) return

  const keysToIgnore = new Set([
    'nombre_empresa', 'empresa_nombre', 'razon_social',
    'rif', 'rif_empresa', 'empresa_rif',
    'direccion', 'direccion_empresa',
    'ciudad', 'ciudad_empresa',
    'telefono', 'telefono_empresa',
    'email', 'email_empresa',
    'representante_legal', 'representante', 'representante_empresa',
    'cargo_representante', 'cargo',
    'registro_mercantil', 'registro'
  ])

  const upsert = db.prepare(`
    INSERT INTO variable_respuestas_historial (nombre_variable, valor_variable, updated_at)
    VALUES (?, ?, CURRENT_TIMESTAMP)
    ON CONFLICT(nombre_variable) DO UPDATE SET 
      valor_variable = excluded.valor_variable,
      updated_at = CURRENT_TIMESTAMP
  `)

  Object.entries(variables).forEach(([key, val]) => {
    const cleanKey = key.trim()
    const lowerKey = cleanKey.toLowerCase()
    
    // Solo persistimos en el historial si es una variable personalizada (no maestra de empresa)
    if (!keysToIgnore.has(lowerKey) && val !== undefined && val !== null && val !== '') {
      try {
        upsert.run(cleanKey, String(val))
      } catch (err) {
        console.warn(`[MappingService] No se pudo guardar variable "${cleanKey}" al historial:`, err.message)
      }
    }
  })
}

/**
 * Transforma un tag como "monto_total_licitacion" en "Monto Total Licitacion" para etiquetas amigables.
 */
function normalizarLabel(tag) {
  return tag
    .replace(/_/g, ' ')
    .replace(/([A-Z])/g, ' $1')
    .trim()
    .split(' ')
    .map(w => w.charAt(0).toUpperCase() + w.slice(1))
    .join(' ')
}
