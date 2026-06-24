import path from 'path'
import fs from 'fs'
import initSqlJs from 'sql.js'
import { fileURLToPath } from 'url'

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)

let db = null

async function initDatabase(dbPath) {
  const SQL = await initSqlJs()

  // Load existing DB or create new
  if (fs.existsSync(dbPath)) {
    const fileBuffer = fs.readFileSync(dbPath)
    db = new SQL.Database(fileBuffer)
  } else {
    db = new SQL.Database()
  }

  // Save helper: persist DB to disk after every write
  const save = () => {
    const data = db.export()
    const buffer = Buffer.from(data)
    fs.writeFileSync(dbPath, buffer)
  }

  // Run migrations on existing DB
  runMigrations(db)

  // Run schema
  const schemaPath = path.join(__dirname, '../../database/schema.sql')
  let schema
  if (fs.existsSync(schemaPath)) {
    schema = fs.readFileSync(schemaPath, 'utf-8')
  } else {
    schema = getEmbeddedSchema()
  }

  applySchema(db, schema)
  save()

  console.log('[DB] Base de datos inicializada en:', dbPath)

  // Wrap db in a synchronous-like API compatible with our IPC handlers
  // sql.js uses a different API than better-sqlite3, so we adapt it
  return createAdapter(db, save)
}

function runMigrations(sqlDb) {
  // 1. Agregar columnas nuevas a empresa_perfil si faltan
  const columnsToAdd = [
    ['representante_cedula', "TEXT DEFAULT ''"],
    ['representante_nacionalidad', "TEXT DEFAULT ''"],
    ['representante_estado_civil', "TEXT DEFAULT ''"],
    ['representante_profesion', "TEXT DEFAULT ''"],
    ['representante_domicilio', "TEXT DEFAULT ''"],
    ['representante_apellidos', "TEXT DEFAULT ''"],
    ['registro_numero', "TEXT DEFAULT ''"],
    ['registro_tomo', "TEXT DEFAULT ''"],
    ['registro_expediente', "TEXT DEFAULT ''"],
    ['registro_folios', "TEXT DEFAULT ''"],
    ['registro_fecha', "TEXT DEFAULT ''"],
    ['registro_circunscripcion', "TEXT DEFAULT ''"],
    ['registro_clausula', "TEXT DEFAULT ''"],
    ['modificaciones_estatutarias', "TEXT DEFAULT ''"],
    ['contribuyente_especial', "TEXT DEFAULT ''"],
    ['nil', "TEXT DEFAULT ''"],
    ['afiliacion_patronal', "TEXT DEFAULT ''"],
    ['hoja_membretada_path', "TEXT DEFAULT ''"]
  ]

  const empresaCols = []
  try {
    const stmt = sqlDb.prepare("PRAGMA table_info(empresa_perfil)")
    while (stmt.step()) {
      empresaCols.push(stmt.getAsObject().name)
    }
    stmt.free()
  } catch (e) {
    // Tabla no existe aún
  }

  columnsToAdd.forEach(([name, def]) => {
    if (empresaCols.length > 0 && !empresaCols.includes(name)) {
      console.log(`[DB Migration] Añadiendo columna ${name} a empresa_perfil...`)
      try {
        sqlDb.run(`ALTER TABLE empresa_perfil ADD COLUMN ${name} ${def}`)
      } catch (err) {
        console.error(`Error añadiendo columna ${name} a empresa_perfil:`, err)
      }
    }
  })

  // 2. Asegurar que plantillas_formatos tenga la columna ente_id
  let hasEnteId = false
  try {
    const stmt = sqlDb.prepare("PRAGMA table_info(plantillas_formatos)")
    while (stmt.step()) {
      if (stmt.getAsObject().name === 'ente_id') {
        hasEnteId = true
      }
    }
    stmt.free()
  } catch (e) {
    // Tabla no existe aún
  }

  if (!hasEnteId && empresaCols.length > 0) { // Si la tabla existe pero le falta la columna
    console.log('[DB Migration] Añadiendo columna ente_id a plantillas_formatos...')
    try {
      sqlDb.run("ALTER TABLE plantillas_formatos ADD COLUMN ente_id INTEGER REFERENCES entes_contratantes(id) ON DELETE CASCADE")
    } catch (err) {
      console.error('[DB Migration] Error añadiendo ente_id a plantillas_formatos:', err)
    }
  }

  // Eliminar tablas obsoletas
  console.log('[DB Migration] Limpiando tablas de requisitos locales...')
  try {
    sqlDb.run('DROP TABLE IF EXISTS requisitos_tipo')
    sqlDb.run('DROP TABLE IF EXISTS secciones_requisitos')
  } catch (err) {
    // Ignorar si no existen
  }

  // Agregar columna numero_contratacion a licitaciones si falta
  let licitacionCols = []
  try {
    const stmt = sqlDb.prepare("PRAGMA table_info(licitaciones)")
    while (stmt.step()) {
      licitacionCols.push(stmt.getAsObject().name)
    }
    stmt.free()
  } catch (e) {}

  if (licitacionCols.length > 0 && !licitacionCols.includes('numero_contratacion')) {
    console.log('[DB Migration] Añadiendo columna numero_contratacion a licitaciones...')
    try {
      sqlDb.run("ALTER TABLE licitaciones ADD COLUMN numero_contratacion TEXT DEFAULT ''")
    } catch (err) {
      console.error('[DB Migration] Error añadiendo numero_contratacion a licitaciones:', err)
    }
  }

  // 3. Crear tablas nuevas si no existen en bases de datos viejas
  const tablesToEnsure = [
    `CREATE TABLE IF NOT EXISTS plantilla_mapeos (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      plantilla_id INTEGER NOT NULL REFERENCES plantillas_formatos(id) ON DELETE CASCADE,
      identificador_clave TEXT NOT NULL,
      etiqueta_celda TEXT NOT NULL,
      tipo_mapeo TEXT NOT NULL
    )`,
    `CREATE TABLE IF NOT EXISTS variable_respuestas_historial (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      nombre_variable TEXT NOT NULL UNIQUE,
      valor_variable TEXT,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )`,
    `CREATE TABLE IF NOT EXISTS licitacion_requisitos (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      licitacion_id INTEGER NOT NULL REFERENCES licitaciones(id) ON DELETE CASCADE,
      nombre TEXT NOT NULL,
      descripcion TEXT DEFAULT '',
      condicion TEXT DEFAULT 'OBLIGATORIO',
      cumplido INTEGER DEFAULT 0,
      orden INTEGER DEFAULT 0
    )`
  ]

  tablesToEnsure.forEach(stmt => {
    try {
      sqlDb.run(stmt)
    } catch (err) {
      console.warn('[DB Migration] Tabla ya existe o error benigno:', String(err.message || err).slice(0, 80))
    }
  })
}

/** Ejecuta el schema SQL sentencia por sentencia (sql.js no admite múltiples en un solo run). */
function applySchema(sqlDb, schema) {
  const statements = schema
    .split(';')
    .map(s => s.trim())
    .filter(s => s.length > 0 && !s.startsWith('--'))

  for (const statement of statements) {
    try {
      sqlDb.run(statement)
    } catch (err) {
      // Ignorar errores benignos al re-aplicar schema (tabla ya existe, etc.)
      const msg = String(err?.message || err)
      if (!msg.includes('already exists') && !msg.includes('duplicate column')) {
        console.warn('[DB] Schema statement warning:', msg.slice(0, 120))
      }
    }
  }
}

/**
 * Creates a better-sqlite3 compatible adapter over sql.js
 * so our existing IPC handlers work without modification
 */
function createAdapter(sqlDb, save) {
  const adapter = {
    _db: sqlDb,
    _save: save,

    prepare(sql) {
      return {
        _sql: sql,
        get(...params) {
          const stmt = sqlDb.prepare(sql)
          stmt.bind(params.length === 1 && Array.isArray(params[0]) ? params[0] : params)
          const result = stmt.step() ? stmt.getAsObject() : undefined
          stmt.free()
          return result
        },
        all(...params) {
          const stmt = sqlDb.prepare(sql)
          const rows = []
          stmt.bind(params.length === 1 && Array.isArray(params[0]) ? params[0] : params)
          while (stmt.step()) rows.push(stmt.getAsObject())
          stmt.free()
          return rows
        },
        run(...params) {
          // sql.js solo acepta (sql, arrayDeParams); no argumentos sueltos
          const bindParams = params.length === 1 && Array.isArray(params[0]) ? params[0] : [...params]
          sqlDb.run(sql, bindParams)
          let lastInsertRowid
          const idStmt = sqlDb.prepare('SELECT last_insert_rowid() AS id')
          if (idStmt.step()) {
            lastInsertRowid = idStmt.getAsObject().id
          }
          idStmt.free()
          const changes = sqlDb.getRowsModified()
          save()
          return { lastInsertRowid, changes }
        }
      }
    },

    exec(sql) {
      sqlDb.run(sql)
      save()
    },

    transaction(fn) {
      return (args) => {
        try {
          sqlDb.run('BEGIN TRANSACTION')
          fn(args)
          sqlDb.run('COMMIT')
          save()
        } catch (e) {
          try {
            sqlDb.run('ROLLBACK')
          } catch (_) {
            // Sin transacción activa (sql.js); ignorar
          }
          throw e
        }
      }
    }
  }

  return adapter
}

function getDb() {
  if (!db) throw new Error('Base de datos no inicializada')
  return db
}

function getEmbeddedSchema() {
  return `
    PRAGMA foreign_keys = ON;

    CREATE TABLE IF NOT EXISTS empresa_perfil (
      id INTEGER PRIMARY KEY DEFAULT 1,
      nombre TEXT NOT NULL DEFAULT '',
      rif TEXT NOT NULL DEFAULT '',
      direccion TEXT DEFAULT '',
      ciudad TEXT DEFAULT '',
      telefono TEXT DEFAULT '',
      email TEXT DEFAULT '',
      representante_legal TEXT DEFAULT '',
      cargo_representante TEXT DEFAULT '',
      representante_cedula TEXT DEFAULT '',
      representante_nacionalidad TEXT DEFAULT '',
      representante_estado_civil TEXT DEFAULT '',
      representante_profesion TEXT DEFAULT '',
      representante_domicilio TEXT DEFAULT '',
      registro_mercantil TEXT DEFAULT '',
      registro_numero TEXT DEFAULT '',
      registro_tomo TEXT DEFAULT '',
      registro_expediente TEXT DEFAULT '',
      registro_folios TEXT DEFAULT '',
      registro_fecha TEXT DEFAULT '',
      registro_circunscripcion TEXT DEFAULT '',
      registro_clausula TEXT DEFAULT '',
      modificaciones_estatutarias TEXT DEFAULT '',
      contribuyente_especial TEXT DEFAULT '',
      nil TEXT DEFAULT '',
      afiliacion_patronal TEXT DEFAULT '',
      logo_path TEXT DEFAULT '',
      hoja_membretada_path TEXT DEFAULT '',
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );
    INSERT OR IGNORE INTO empresa_perfil (id) VALUES (1);

    CREATE TABLE IF NOT EXISTS documentos_estaticos (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      nombre TEXT NOT NULL,
      descripcion TEXT DEFAULT '',
      archivo_path TEXT NOT NULL DEFAULT '',
      fecha_emision DATE,
      fecha_vencimiento DATE,
      categoria TEXT DEFAULT 'legal',
      nunca_vence INTEGER DEFAULT 0,
      activo INTEGER DEFAULT 1,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS entes_contratantes (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      nombre TEXT NOT NULL,
      rif TEXT DEFAULT '',
      logo_path TEXT DEFAULT '',
      direccion TEXT DEFAULT '',
      ciudad TEXT DEFAULT '',
      contacto TEXT DEFAULT '',
      email TEXT DEFAULT '',
      notas TEXT DEFAULT '',
      activo INTEGER DEFAULT 1,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS plantillas_formatos (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      ente_id INTEGER REFERENCES entes_contratantes(id) ON DELETE CASCADE,
      codigo TEXT DEFAULT '',
      nombre TEXT NOT NULL,
      descripcion TEXT DEFAULT '',
      tipo TEXT NOT NULL DEFAULT 'word',
      archivo_plantilla_path TEXT DEFAULT '',
      campos_json TEXT DEFAULT '[]',
      activo INTEGER DEFAULT 1,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS variables_plantilla (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      plantilla_id INTEGER NOT NULL REFERENCES plantillas_formatos(id) ON DELETE CASCADE,
      nombre_variable TEXT NOT NULL,
      descripcion TEXT DEFAULT ''
    );

    CREATE TABLE IF NOT EXISTS plantilla_mapeos (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      plantilla_id INTEGER NOT NULL REFERENCES plantillas_formatos(id) ON DELETE CASCADE,
      identificador_clave TEXT NOT NULL,
      etiqueta_celda TEXT NOT NULL,
      tipo_mapeo TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS variable_respuestas_historial (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      nombre_variable TEXT NOT NULL UNIQUE,
      valor_variable TEXT,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS licitaciones (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      nombre TEXT NOT NULL,
      descripcion TEXT DEFAULT '',
      ente_id INTEGER NOT NULL REFERENCES entes_contratantes(id),
      fecha_inicio DATE,
      fecha_entrega DATE,
      estado TEXT DEFAULT 'en_proceso',
      carpeta_output_path TEXT DEFAULT '',
      pdf_unificado_path TEXT DEFAULT '',
      notas TEXT DEFAULT '',
      numero_contratacion TEXT DEFAULT '',
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS licitacion_items (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      licitacion_id INTEGER NOT NULL REFERENCES licitaciones(id) ON DELETE CASCADE,
      tipo TEXT NOT NULL,
      referencia_id INTEGER NOT NULL,
      nombre TEXT NOT NULL,
      orden INTEGER DEFAULT 0,
      incluido INTEGER DEFAULT 1,
      datos_json TEXT DEFAULT '{}',
      archivo_generado_path TEXT DEFAULT '',
      generado INTEGER DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS licitacion_requisitos (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      licitacion_id INTEGER NOT NULL REFERENCES licitaciones(id) ON DELETE CASCADE,
      nombre TEXT NOT NULL,
      descripcion TEXT DEFAULT '',
      condicion TEXT DEFAULT 'OBLIGATORIO',
      cumplido INTEGER DEFAULT 0,
      orden INTEGER DEFAULT 0
    );
  `
}

export { initDatabase, getDb }
