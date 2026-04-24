# Sistema UPS — Hospital General de México

**CRISMA Ingeniería · Sistema de gestión digital de mantenimientos UPS**

## 🏥 Descripción

Sistema web completo para el registro, seguimiento y generación automática de reportes de mantenimientos preventivos y correctivos realizados a los Sistemas de Alimentación Ininterrumpible (UPS) del Hospital General de México "Dr. Eduardo Liceaga".

### Características principales

✅ **Roles separados**: Técnico y Administrador con acceso diferenciado  
✅ **Generación automática de folios** únicos (MP-xxx, MC-xxx)  
✅ **Checklist configurable** con más de 25 ítems por defecto  
✅ **Captura de evidencias fotográficas** (antes, durante, después)  
✅ **Firmas digitales** con Canvas API  
✅ **Reportes PDF institucionales** con diseño del HGM  
✅ **Responsive** (7" tablet a 27" desktop)  
✅ **Compatible** Chrome, Edge, Firefox en Android/iOS/Windows/macOS  

---

## 📋 Stack Tecnológico

| Capa | Tecnología | Versión |
|------|------------|---------|
| **Frontend** | React.js + Vite | 18.3.1 |
| **Backend** | Node.js + Express | 20.x / 4.19.2 |
| **Base de datos** | MySQL | 8.0+ |
| **Autenticación** | JWT + bcrypt | — |
| **PDF** | Puppeteer | 22.15.0 |
| **Uploads** | Multer | 1.4.5 |
| **Estilos** | Tailwind CSS | 3.4.4 |

---

## 🚀 Instalación rápida

### Prerrequisitos

- **Node.js** 20.x o superior
- **MySQL** 8.0 o superior  
- **Git**

### 1. Clonar el proyecto

\`\`\`bash
git clone <tu-repo>
cd sistema-ups-hgm
\`\`\`

### 2. Configurar la base de datos

\`\`\`sql
# Conectar a MySQL como root
mysql -u root -p

# Ejecutar los scripts de instalación
source database/schema.sql
source database/seed.sql
\`\`\`

Esto crea:
- Base de datos \`sistema_ups_hgm\`
- 6 usuarios (1 admin + 5 técnicos)
- 4 equipos UPS de ejemplo  
- 26 ítems del checklist en 4 categorías
- 1 contrato activo

### 3. Configurar el backend

\`\`\`bash
cd backend
npm install
cp .env.example .env
\`\`\`

Editar \`.env\` con tus datos:
\`\`\`env
DB_HOST=localhost
DB_USER=root
DB_PASSWORD=tu_password_mysql
DB_NAME=sistema_ups_hgm
JWT_SECRET=cambia_esta_clave_por_una_muy_larga_y_aleatoria
\`\`\`

### 4. Configurar el frontend

\`\`\`bash
cd ../frontend
npm install
cp .env.example .env
\`\`\`

### 5. Arrancar el sistema

**Terminal 1 (Backend):**
\`\`\`bash
cd backend
npm run dev
# API corriendo en http://localhost:4000
\`\`\`

**Terminal 2 (Frontend):**
\`\`\`bash
cd frontend
npm run dev
# Frontend corriendo en http://localhost:5173
\`\`\`

---

## 👥 Usuarios por defecto

| Rol | Usuario | Contraseña | Acceso |
|-----|---------|------------|--------|
| **Administrador** | \`lozano.ramon\` | \`Crisma2026\` | Panel completo |
| **Técnico** | \`hernandez.irving\` | \`Crisma2026\` | Solo sus reportes |

*(Hay 5 técnicos más en el seed.sql)*

---

## 📚 Estructura del proyecto

\`\`\`
sistema-ups-hgm/
├── database/
│   ├── schema.sql              # Estructura de BD (9 tablas)
│   └── seed.sql                # Datos iniciales
├── backend/
│   ├── server.js               # Servidor Express principal
│   ├── controllers/            # 8 controladores (auth, users, ups, reports...)
│   ├── routes/                 # 8 rutas REST
│   ├── middleware/            # JWT + upload (multer)
│   └── utils/pdfGenerator.js   # Generador PDF con Puppeteer
└── frontend/
    ├── src/
    │   ├── components/         # Layout, SignaturePad, PhotoCapture...
    │   ├── context/           # AuthContext
    │   ├── pages/             # Login, dashboards, formularios
    │   └── services/api.js    # Cliente Axios
    └── tailwind.config.js     # Colores CRISMA
\`\`\`

---

## 🔧 API Endpoints

| Método | Endpoint | Descripción |
|--------|----------|-------------|
| \`POST\` | \`/api/auth/login\` | Inicio de sesión |
| \`GET\` | \`/api/reports\` | Lista reportes (con control de acceso) |
| \`POST\` | \`/api/reports\` | Crear reporte (genera folio automático) |
| \`GET\` | \`/api/pdf/:reporteId\` | Descargar PDF del reporte |
| \`POST\` | \`/api/photos/base64\` | Subir foto desde cámara |
| \`POST\` | \`/api/signatures\` | Guardar firma digital |
| \`GET\` | \`/api/checklist\` | Obtener checklist activo |
| \`POST\` | \`/api/users\` | Crear técnico (solo admin) |

*Ver \`backend/routes/\` para la lista completa.*

---

## 📱 Uso del sistema

### Para técnicos

1. **Login** con credenciales asignadas
2. **Dashboard**: KPIs personales + acceso rápido a "Nuevo reporte"
3. **Nuevo reporte**: Formulario guiado en 5 pasos:
   - Datos generales del servicio
   - Selección del equipo UPS  
   - Instalación eléctrica y mediciones
   - Checklist de verificación (26 ítems)
   - Fotos y firmas digitales
4. **Mis reportes**: Historial personal con descarga de PDFs

### Para administradores  

1. **Dashboard general**: KPIs del sistema + resumen por técnico
2. **Gestión de técnicos**: Alta, edición y desactivación de cuentas
3. **Catálogo UPS**: Registro de equipos con fichas técnicas completas
4. **Configuración del checklist**: Agregar, editar y reordenar ítems
5. **Todos los reportes**: Vista completa con filtros avanzados

---

## 🛠️ Desarrollo

### Comandos útiles

\`\`\`bash
# Generar hash de contraseña
cd backend && npm run hash

# Linter y build del frontend
cd frontend && npm run build

# Ver logs del servidor
cd backend && npm start
\`\`\`

### Estructura de la BD

La base de datos implementa el modelo relacional del Capítulo 3:

- \`usuarios\` — Técnicos y administradores
- \`ups_equipos\` — Catálogo de equipos UPS
- \`reportes\` — Núcleo del sistema con todos los campos técnicos
- \`checklist_respuestas\` — Respuestas del checklist por reporte
- \`fotografias\` — 3 fotos por reporte (antes, durante, después)
- \`firmas_digitales\` — 4 firmas por reporte (área usuaria, supervisor, técnico, admin)

---

## 📄 Cumplimiento de requerimientos

### Requerimientos Funcionales (RF)

- **RF-001** ✅ Folio único automático (MP-xxx, MC-xxx)
- **RF-002** ✅ Login seguro con JWT + bcrypt  
- **RF-003** ✅ Control de acceso por roles
- **RF-004** ✅ CRUD de técnicos (solo admin)
- **RF-005** ✅ Evidencias fotográficas (3 momentos)
- **RF-006** ✅ Firmas digitales (Canvas API)
- **RF-007** ✅ Checklist con 26+ ítems configurables
- **RF-010** ✅ Validación completa antes de generar PDF
- **RF-011** ✅ PDF institucional con Puppeteer
- **RF-012** ✅ Búsqueda con filtros múltiples
- **RF-014** ✅ Acceso por rol (técnico: solo suyos / admin: todos)

### Requerimientos No Funcionales (RNF)

- **RNF-001** ✅ Responsive 7" a 27" 
- **RNF-002** ✅ Chrome, Edge, Firefox en Android/iOS/Windows/macOS
- **RNF-005** ✅ JWT + control de acceso + bcrypt cost 10
- **RNF-007** ✅ Respuesta < 3s (pool de conexiones MySQL)
- **RNF-010** ✅ PDF idéntico al formato institucional del HGM

---

## 🐛 Troubleshooting

### Backend no arranca

\`\`\`bash
# Verificar conexión a MySQL
mysql -u root -p -e "SELECT 1"

# Revisar .env
cat backend/.env

# Logs detallados
cd backend && NODE_ENV=development npm run dev
\`\`\`

### PDF no se genera

- **Error Puppeteer**: Instalar dependencias del sistema:
  \`\`\`bash
  # Ubuntu/Debian
  sudo apt-get update
  sudo apt-get install -y gconf-service libasound2-dev libatk1.0-dev libxss1
  \`\`\`

### Fotos no se suben

- Verificar carpeta \`backend/uploads/photos/\` con permisos de escritura
- Tamaño máximo: 5MB por foto (configurar en \`.env\`)

---

## 📞 Soporte

**Equipo de desarrollo:**
- Caballero Angulo Alma Areli
- Hernández Ortiz Irving Jair  
- Hernández Zárate Yazmin Oralia
- Herrera Velázquez Christian
- Herrera Velázquez Mario

**Asesor:** Lic. Lozano Zavala Ramón

**Universidad:** UTC — Ingeniería en Sistemas Computacionales

---

*Sistema desarrollado como proyecto de tesis para digitalizar los procesos de mantenimiento de UPS en el Hospital General de México "Dr. Eduardo Liceaga" — CRISMA Ingeniería (2026).*
