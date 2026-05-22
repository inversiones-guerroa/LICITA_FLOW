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
      registro_mercantil TEXT DEFAULT '',
      logo_path TEXT DEFAULT '',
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
    INSERT OR IGNORE INTO entes_contratantes (id, nombre, rif, notas) 
    VALUES (1, 'PDVSA VASSA', 'G-20000000-0', 'Cliente inicial de prueba con formatos estáticos y dinámicos');

    CREATE TABLE IF NOT EXISTS secciones_requisitos (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      ente_id INTEGER NOT NULL,
      nombre TEXT NOT NULL,
      descripcion TEXT DEFAULT '',
      orden INTEGER DEFAULT 0
    );
    INSERT OR IGNORE INTO secciones_requisitos (id, ente_id, nombre, orden) 
    VALUES (1, 1, 'Legales y Financieros', 1);
    
    INSERT OR IGNORE INTO secciones_requisitos (id, ente_id, nombre, orden) 
    VALUES (2, 1, 'Técnicos', 2);

    CREATE TABLE IF NOT EXISTS plantillas_formatos (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      ente_id INTEGER NOT NULL,
      codigo TEXT DEFAULT '',
      nombre TEXT NOT NULL,
      descripcion TEXT DEFAULT '',
      tipo TEXT NOT NULL DEFAULT 'html',
      archivo_plantilla_path TEXT DEFAULT '',
      campos_json TEXT DEFAULT '[]',
      activo INTEGER DEFAULT 1,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS requisitos_tipo (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      ente_id INTEGER NOT NULL,
      seccion_id INTEGER,
      nombre TEXT NOT NULL,
      descripcion TEXT DEFAULT '',
      condicion TEXT DEFAULT 'OBLIGATORIO',
      tipo_requisito TEXT DEFAULT 'documento',
      documento_id INTEGER,
      plantilla_id INTEGER,
      orden INTEGER DEFAULT 0,
      activo INTEGER DEFAULT 1
    );

    CREATE TABLE IF NOT EXISTS licitaciones (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      nombre TEXT NOT NULL,
      descripcion TEXT DEFAULT '',
      ente_id INTEGER NOT NULL,
      fecha_inicio DATE,
      fecha_entrega DATE,
      estado TEXT DEFAULT 'en_proceso',
      carpeta_output_path TEXT DEFAULT '',
      pdf_unificado_path TEXT DEFAULT '',
      notas TEXT DEFAULT '',
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS licitacion_items (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      licitacion_id INTEGER NOT NULL,
      tipo TEXT NOT NULL,
      referencia_id INTEGER NOT NULL,
      nombre TEXT NOT NULL,
      orden INTEGER DEFAULT 0,
      incluido INTEGER DEFAULT 1,
      datos_json TEXT DEFAULT '{}',
      archivo_generado_path TEXT DEFAULT '',
      generado INTEGER DEFAULT 0
    );
  `
}

export { initDatabase, getDb }
