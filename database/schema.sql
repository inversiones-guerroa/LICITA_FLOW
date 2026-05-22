-- =============================================
-- LicitaFlow - Database Schema v1.0
-- =============================================

PRAGMA foreign_keys = ON;

-- =============================================
-- BLOQUE 1: LA EMPRESA QUE USA EL SOFTWARE
-- =============================================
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

-- Insertar perfil vacío por defecto
INSERT OR IGNORE INTO empresa_perfil (id) VALUES (1);

-- =============================================
-- BLOQUE 2: BÓVEDA DE DOCUMENTOS ESTÁTICOS
-- =============================================
CREATE TABLE IF NOT EXISTS documentos_estaticos (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    nombre TEXT NOT NULL,
    descripcion TEXT DEFAULT '',
    archivo_path TEXT NOT NULL DEFAULT '',
    fecha_emision DATE,
    fecha_vencimiento DATE,
    categoria TEXT DEFAULT 'legal',
    -- Categorías: legal, laboral, ambiental, financiero, tecnico, otro
    nunca_vence INTEGER DEFAULT 0,
    activo INTEGER DEFAULT 1,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- =============================================
-- BLOQUE 3: ENTES CONTRATANTES
-- =============================================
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

-- Insertar ente inicial de prueba (necesario para las FK de secciones)
INSERT OR IGNORE INTO entes_contratantes (id, nombre, rif, notas) 
VALUES (1, 'PDVSA VASSA', 'G-20000000-0', 'Cliente inicial de prueba con formatos estáticos y dinámicos');

-- =============================================
-- BLOQUE 4: SECCIONES DE REQUISITOS (Agrupadores)
-- Ej: "SECCIÓN I - DOCUMENTOS LEGALES"
-- =============================================
CREATE TABLE IF NOT EXISTS secciones_requisitos (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    ente_id INTEGER NOT NULL REFERENCES entes_contratantes(id) ON DELETE CASCADE,
    nombre TEXT NOT NULL,
    descripcion TEXT DEFAULT '',
    orden INTEGER DEFAULT 0
);

INSERT OR IGNORE INTO secciones_requisitos (id, ente_id, nombre, orden) 
VALUES (1, 1, 'Legales y Financieros', 1);

INSERT OR IGNORE INTO secciones_requisitos (id, ente_id, nombre, orden) 
VALUES (2, 1, 'Técnicos', 2);

-- =============================================
-- BLOQUE 5: PLANTILLAS DE FORMATOS POR ENTE
-- =============================================
CREATE TABLE IF NOT EXISTS plantillas_formatos (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    ente_id INTEGER NOT NULL REFERENCES entes_contratantes(id) ON DELETE CASCADE,
    codigo TEXT DEFAULT '',
    nombre TEXT NOT NULL,
    descripcion TEXT DEFAULT '',
    tipo TEXT NOT NULL DEFAULT 'html',
    -- html | word | excel | estatico
    archivo_plantilla_path TEXT DEFAULT '',
    campos_json TEXT DEFAULT '[]',
    -- JSON: [{"key":"campo1","label":"Label","tipo":"text|number|date|select|textarea","default":"","requerido":true}]
    activo INTEGER DEFAULT 1,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- =============================================
-- BLOQUE 6: REQUISITOS TIPO POR ENTE
-- La representación de la tabla de la Imagen 1
-- =============================================
CREATE TABLE IF NOT EXISTS requisitos_tipo (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    ente_id INTEGER NOT NULL REFERENCES entes_contratantes(id) ON DELETE CASCADE,
    seccion_id INTEGER REFERENCES secciones_requisitos(id),
    nombre TEXT NOT NULL,
    descripcion TEXT DEFAULT '',
    condicion TEXT DEFAULT 'OBLIGATORIO',
    -- OBLIGATORIO | CONDICIONAL | OPCIONAL
    tipo_requisito TEXT DEFAULT 'documento',
    -- documento | plantilla
    documento_id INTEGER REFERENCES documentos_estaticos(id),
    plantilla_id INTEGER REFERENCES plantillas_formatos(id),
    orden INTEGER DEFAULT 0,
    activo INTEGER DEFAULT 1
);

-- =============================================
-- BLOQUE 7: LICITACIONES (PROCESOS)
-- =============================================
CREATE TABLE IF NOT EXISTS licitaciones (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    nombre TEXT NOT NULL,
    descripcion TEXT DEFAULT '',
    ente_id INTEGER NOT NULL REFERENCES entes_contratantes(id),
    fecha_inicio DATE,
    fecha_entrega DATE,
    estado TEXT DEFAULT 'en_proceso',
    -- en_proceso | enviada | ganada | perdida | archivada
    carpeta_output_path TEXT DEFAULT '',
    pdf_unificado_path TEXT DEFAULT '',
    notas TEXT DEFAULT '',
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- =============================================
-- BLOQUE 8: ITEMS DEL EXPEDIENTE POR LICITACIÓN
-- =============================================
CREATE TABLE IF NOT EXISTS licitacion_items (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    licitacion_id INTEGER NOT NULL REFERENCES licitaciones(id) ON DELETE CASCADE,
    tipo TEXT NOT NULL,
    -- documento | plantilla
    referencia_id INTEGER NOT NULL,
    nombre TEXT NOT NULL,
    orden INTEGER DEFAULT 0,
    incluido INTEGER DEFAULT 1,
    datos_json TEXT DEFAULT '{}',
    -- JSON con valores llenados en el wizard
    archivo_generado_path TEXT DEFAULT '',
    generado INTEGER DEFAULT 0
);

-- =============================================
-- ÍNDICES PARA PERFORMANCE
-- =============================================
CREATE INDEX IF NOT EXISTS idx_documentos_categoria ON documentos_estaticos(categoria);
CREATE INDEX IF NOT EXISTS idx_requisitos_ente ON requisitos_tipo(ente_id);
CREATE INDEX IF NOT EXISTS idx_plantillas_ente ON plantillas_formatos(ente_id);
CREATE INDEX IF NOT EXISTS idx_licitaciones_estado ON licitaciones(estado);
CREATE INDEX IF NOT EXISTS idx_items_licitacion ON licitacion_items(licitacion_id);
