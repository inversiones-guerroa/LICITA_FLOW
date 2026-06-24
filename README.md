# LicitaFlow 📋

**Sistema de Gestión de Licitaciones para Venezuela**

LicitaFlow es una aplicación de escritorio para Windows que automatiza la gestión de procesos de licitación y contratación pública, generando documentos Word profesionales a partir de plantillas personalizables.

---

## ✨ Características

- 📁 Gestión completa de licitaciones y expedientes
- 📝 Generación automática de documentos Word con variables dinámicas
- 🏢 Perfil de empresa configurable (datos, representante legal, registro mercantil)
- 🏛️ Gestión de entes contratantes
- 📄 Bóveda de documentos estáticos con control de vencimiento
- 🔧 Plantillas de documentos personalizables por ente
- 🖨️ Hoja membretada personalizable

---

## 📥 Instalación

1. Ve a la sección de [**Releases**](../../releases) de este repositorio
2. Descarga el archivo `LicitaFlow Setup X.X.X.exe`
3. Ejecuta el instalador y sigue los pasos
4. La aplicación se instala y queda lista para usar sin configuración adicional

> ✅ No necesitas instalar Node.js, Python ni ningún otro software adicional.

---

## 🔧 Variables de Plantilla Disponibles

Al crear documentos Word, puedes usar las siguientes variables entre dobles llaves `{{variable}}`:

### Datos de la Empresa
| Variable | Descripción |
|---|---|
| `{{empresa_nombre}}` | Razón social |
| `{{empresa_rif}}` | RIF |
| `{{empresa_direccion}}` | Dirección |
| `{{empresa_ciudad}}` | Ciudad |
| `{{empresa_telefono}}` | Teléfono |
| `{{empresa_email}}` | Email |

### Representante Legal
| Variable | Descripción |
|---|---|
| `{{representante_nombre}}` | Nombre completo |
| `{{representante_apellidos}}` | Solo apellidos |
| `{{representante_cedula}}` | Cédula |
| `{{representante_cargo}}` | Cargo |
| `{{representante_profesion}}` | Profesión |

### Licitación
| Variable | Descripción |
|---|---|
| `{{licitacion_numero}}` | Número de licitación |
| `{{licitacion_numero_contratacion}}` | Número de contratación |
| `{{licitacion_objeto}}` | Objeto/descripción |
| `{{licitacion_nombre_proceso}}` | Nombre del proceso |
| `{{fecha_elaboracion}}` | Fecha de elaboración |
| `{{fecha_charla_aclaratoria}}` | Fecha de charla aclaratoria |

---

## 🛠️ Desarrollo (Para Programadores)

### Requisitos
- Node.js 18 LTS o superior
- npm

### Instalación
```bash
git clone https://github.com/inversiones-guerroa/LICITA_FLOW.git
cd LICITA_FLOW
npm install
```

### Comandos disponibles
```bash
npm run dev       # Iniciar en modo desarrollo
npm run build     # Compilar código fuente
npm run dist      # Generar instalador .exe para Windows
```

---

## 📂 Datos del Usuario

La aplicación almacena todos los datos localmente en:
```
C:\Users\TuUsuario\LicitaFlow\
├── licitaflow.db     # Base de datos
├── plantillas\       # Plantillas Word
├── expedientes\      # Documentos generados
└── boveda\           # Documentos estáticos
```

---

## 📜 Licencia

ISC © Inversiones Guerroa
