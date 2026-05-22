# Arquitectura de Backend: Sistema de Licitaciones y Plantillas DOCX

Este documento detalla el diseño de la base de datos y la implementación del backend en Node.js y Express, estructurado bajo principios de arquitectura limpia (separación por capas: Rutas, Controladores y Servicios).

---

## 1. Diseño del Esquema de Base de Datos (SQL)

El siguiente esquema está diseñado para PostgreSQL o MySQL. Garantiza integridad referencial y permite escalar la inyección dinámica de datos.

```sql
-- 1. Datos Maestros Globales de la Empresa
CREATE TABLE Empresas (
    id SERIAL PRIMARY KEY,
    razon_social VARCHAR(255) NOT NULL,
    rif VARCHAR(50) UNIQUE NOT NULL,
    representante_legal VARCHAR(255),
    direccion TEXT,
    telefono VARCHAR(50),
    email VARCHAR(100),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 2. Clientes y sus Plantillas Maestras
CREATE TABLE Plantillas_Clientes (
    id SERIAL PRIMARY KEY,
    nombre_cliente VARCHAR(255) NOT NULL, -- ej. "PDVSA", "Casa de la Moneda"
    nombre_plantilla VARCHAR(255) NOT NULL, -- ej. "Anexo A - Oferta Técnica"
    ruta_archivo VARCHAR(500) NOT NULL, -- URL o ruta en S3/Storage
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 3. Mapeo de Variables por Plantilla
-- Guarda las etiquetas dinámicas extraídas del DOCX (ej. "fecha_entrega", "monto_total")
CREATE TABLE Variables_Plantilla (
    id SERIAL PRIMARY KEY,
    plantilla_id INT NOT NULL,
    nombre_variable VARCHAR(100) NOT NULL,
    descripcion VARCHAR(255), 
    FOREIGN KEY (plantilla_id) REFERENCES Plantillas_Clientes(id) ON DELETE CASCADE
);

-- 4. Procesos de Licitaciones Activas
CREATE TABLE Licitaciones_Activas (
    id SERIAL PRIMARY KEY,
    empresa_id INT NOT NULL,
    cliente_id INT NOT NULL, -- Referencia virtual o agrupada al cliente
    codigo_proceso VARCHAR(100) NOT NULL,
    fecha_proceso DATE NOT NULL,
    monto_oferta DECIMAL(15, 2),
    estado VARCHAR(50) DEFAULT 'EN_PREPARACION',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (empresa_id) REFERENCES Empresas(id)
);

-- 5. Valores Dinámicos (Opcional pero recomendado para persistencia)
-- Guarda lo que el usuario llenó manualmente para una licitación específica
CREATE TABLE Valores_Licitacion (
    id SERIAL PRIMARY KEY,
    licitacion_id INT NOT NULL,
    nombre_variable VARCHAR(100) NOT NULL,
    valor TEXT NOT NULL,
    FOREIGN KEY (licitacion_id) REFERENCES Licitaciones_Activas(id) ON DELETE CASCADE
);
```

---

## 2. Estructura del Proyecto Node.js (Express)

```text
/src
 ├── /controllers
 │    └── documentController.js
 ├── /routes
 │    └── documentRoutes.js
 ├── /services
 │    ├── docxParserService.js
 │    ├── mappingService.js
 │    └── docxGeneratorService.js
 ├── /utils
 │    └── errorHandler.js
 └── app.js
```

### Paquetes necesarios:
`npm install express multer docxtemplater pizzip archiver`

---

## 3. Implementación Lógica (Servicios y Controladores)

### A. Servicio: Analizador de DOCX (Extracción con Regex)
Detecta automáticamente las etiquetas `{{variable}}` en un archivo subido.

```javascript
// src/services/docxParserService.js
const PizZip = require('pizzip');

class DocxParserService {
  /**
   * Analiza un buffer DOCX y extrae las etiquetas entre llaves {{ }}
   */
  static extractTags(fileBuffer) {
    try {
      const zip = new PizZip(fileBuffer);
      // Extraemos el XML principal del documento Word
      const content = zip.files['word/document.xml'].asText();
      
      // Regex para buscar {{etiqueta}} o {etiqueta} ignorando etiquetas XML intermedias
      // docxtemplater limpia las etiquetas internamente, pero a nivel de XML crudo 
      // a veces el texto se parte por formato. Un regex simplificado asumiendo texto plano:
      const rawText = content.replace(/<[^>]+>/g, ''); // Limpiar XML tags para juntar texto
      const regex = /\{\{([^}]+)\}\}/g;
      
      const tags = new Set();
      let match;
      while ((match = regex.exec(rawText)) !== null) {
        tags.add(match[1].trim());
      }
      
      return Array.from(tags);
    } catch (error) {
      throw new Error('Error al parsear el documento DOCX: ' + error.message);
    }
  }
}

module.exports = DocxParserService;
```

### B. Servicio: Mapeo de Faltantes
Compara las etiquetas extraídas con los datos maestros de la Empresa.

```javascript
// src/services/mappingService.js
class MappingService {
  /**
   * Compara los campos requeridos por las plantillas vs los datos maestros
   */
  static getMissingFields(requiredTags, empresaData) {
    // Definimos qué variables maneja el sistema globalmente (Diccionario)
    const knownCompanyFields = {
      'razon_social': empresaData.razon_social,
      'rif': empresaData.rif,
      'representante': empresaData.representante_legal,
      'direccion_empresa': empresaData.direccion
    };

    const missingFields = [];
    const autoFilledData = {};

    requiredTags.forEach(tag => {
      if (knownCompanyFields.hasOwnProperty(tag) && knownCompanyFields[tag] !== null) {
        autoFilledData[tag] = knownCompanyFields[tag];
      } else {
        missingFields.push(tag);
      }
    });

    return { autoFilledData, missingFields };
  }
}

module.exports = MappingService;
```

### C. Servicio: Generador DOCX y Compresor ZIP
Toma la data unida (maestra + manual) y genera los archivos.

```javascript
// src/services/docxGeneratorService.js
const PizZip = require('pizzip');
const Docxtemplater = require('docxtemplater');
const archiver = require('archiver');
const fs = require('fs');

class DocxGeneratorService {
  /**
   * Genera múltiples DOCX y los empaqueta en un ZIP.
   * @param {Array} plantillas Array de { nombre, filePath }
   * @param {Object} data Objeto con todas las variables { clave: 'valor' }
   */
  static async generateZip(plantillas, data) {
    return new Promise((resolve, reject) => {
      const archive = archiver('zip', { zlib: { level: 9 } });
      const buffers = [];

      // Capturar los datos del stream a un buffer final
      archive.on('data', data => buffers.push(data));
      archive.on('end', () => resolve(Buffer.concat(buffers)));
      archive.on('error', err => reject(err));

      try {
        plantillas.forEach(plantilla => {
          const content = fs.readFileSync(plantilla.filePath, 'binary');
          const zip = new PizZip(content);
          
          const doc = new Docxtemplater(zip, {
            paragraphLoop: true,
            linebreaks: true,
          });

          doc.render(data); // Inyección de variables

          const buf = doc.getZip().generate({
            type: 'nodebuffer',
            compression: 'DEFLATE',
          });

          // Agregar el archivo procesado al ZIP
          archive.append(buf, { name: plantilla.nombre });
        });

        archive.finalize();
      } catch (error) {
        reject(new Error('Error durante la generación de plantillas: ' + error.message));
      }
    });
  }
}

module.exports = DocxGeneratorService;
```

### D. Controlador (Orquestador)

```javascript
// src/controllers/documentController.js
const DocxParserService = require('../services/docxParserService');
const MappingService = require('../services/mappingService');
const DocxGeneratorService = require('../services/docxGeneratorService');

// Mock Models (Aquí usarías Sequelize, TypeORM o pg/mysql2)
const { Empresas, Plantillas_Clientes, Variables_Plantilla } = require('../models');

class DocumentController {
  
  // Endpoint 1: Subir plantilla y detectar variables
  static async uploadAndAnalyzeTemplate(req, res, next) {
    try {
      const fileBuffer = req.file.buffer;
      const { cliente_id, nombre_plantilla } = req.body;

      // 1. Extraer tags
      const tags = DocxParserService.extractTags(fileBuffer);

      // 2. Guardar en Base de Datos (Lógica simulada)
      /*
      const plantilla = await Plantillas_Clientes.create({ ... });
      const variablesPromises = tags.map(tag => Variables_Plantilla.create({ tag, plantilla_id }));
      await Promise.all(variablesPromises);
      */

      res.status(200).json({
        success: true,
        message: 'Plantilla analizada y guardada exitosamente.',
        detectedTags: tags
      });
    } catch (error) {
      next(error);
    }
  }

  // Endpoint 2: Mapeo de Faltantes
  static async checkMissingFields(req, res, next) {
    try {
      const { empresa_id, cliente_id } = req.params;

      // 1. Obtener datos maestros de la empresa (DB)
      const empresaData = {
        razon_social: "Tecnología C.A.",
        rif: "J-12345678-9",
        representante_legal: "Juan Pérez",
        direccion: "Caracas, Venezuela"
      };

      // 2. Obtener todas las variables requeridas por este cliente (DB)
      // Simulamos que el cliente requiere estas variables en sus plantillas:
      const requiredTags = ['razon_social', 'rif', 'monto_oferta', 'fecha_proceso', 'garantia_dias'];

      // 3. Evaluar faltantes
      const result = MappingService.getMissingFields(requiredTags, empresaData);

      res.status(200).json({
        success: true,
        data: result
      });
    } catch (error) {
      next(error);
    }
  }

  // Endpoint 3: Generar paquete ZIP final
  static async generateFinalPackage(req, res, next) {
    try {
      const { empresa_id, cliente_id, valores_manuales } = req.body;

      // 1. Obtener datos maestros (DB)
      const empresaData = { razon_social: "Tecnología C.A.", rif: "J-12345678-9" };
      
      // 2. Unir datos maestros con los datos llenados manualmente en el Frontend
      const finalData = { ...empresaData, ...valores_manuales };

      // 3. Buscar rutas de las plantillas del cliente (DB)
      const plantillas = [
        { nombre: 'Anexo_A.docx', filePath: '/rutas/locales/anexo_a.docx' },
        { nombre: 'Anexo_B.docx', filePath: '/rutas/locales/anexo_b.docx' }
      ];

      // 4. Inyectar y generar ZIP
      const zipBuffer = await DocxGeneratorService.generateZip(plantillas, finalData);

      // 5. Retornar el archivo descargable
      res.setHeader('Content-Type', 'application/zip');
      res.setHeader('Content-Disposition', `attachment; filename=Licitacion_${cliente_id}.zip`);
      res.status(200).send(zipBuffer);

    } catch (error) {
      next(error);
    }
  }
}

module.exports = DocumentController;
```

### E. Configuración de Rutas (Express)

```javascript
// src/routes/documentRoutes.js
const express = require('express');
const multer = require('multer');
const DocumentController = require('../controllers/documentController');

const router = express.Router();
const upload = multer({ storage: multer.memoryStorage() }); // Archivos en RAM temporalmente

router.post('/templates/analyze', upload.single('documento'), DocumentController.uploadAndAnalyzeTemplate);
router.get('/mapping/missing/:empresa_id/:cliente_id', DocumentController.checkMissingFields);
router.post('/generate/package', DocumentController.generateFinalPackage);

module.exports = router;
```
