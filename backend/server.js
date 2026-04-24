// =====================================================================
// SERVIDOR PRINCIPAL — API REST del Sistema UPS - HGM
// =====================================================================
// Monta todos los modulos segun la seccion 3.6.7 del Capitulo 3:
// auth · users · ups · reports · checklist · photos · signatures · pdf
// =====================================================================

const express = require('express');
const cors = require('cors');
const path = require('path');
require('dotenv').config();

const { probarConexion } = require('./config/database');

// Rutas
const authRoutes       = require('./routes/auth');
const usersRoutes      = require('./routes/users');
const upsRoutes        = require('./routes/ups');
const reportsRoutes    = require('./routes/reports');
const checklistRoutes  = require('./routes/checklist');
const photosRoutes     = require('./routes/photos');
const signaturesRoutes = require('./routes/signatures');
const pdfRoutes        = require('./routes/pdf');

const app = express();
const PORT = process.env.PORT || 4000;

// -------- Middlewares globales --------
app.use(cors({
  origin: process.env.FRONTEND_URL || 'http://localhost:5173',
  credentials: true
}));

app.use(express.json({ limit: '50mb' }));           // Firmas base64 pueden ser grandes
app.use(express.urlencoded({ extended: true, limit: '50mb' }));

// Expone fotos subidas como archivos estaticos
app.use('/uploads/photos', express.static(path.join(__dirname, 'uploads', 'photos')));
app.use('/uploads/pdfs',   express.static(path.join(__dirname, 'uploads', 'pdfs')));

// -------- Rutas --------
app.get('/', (req, res) => {
  res.json({
    sistema: 'Sistema UPS - Hospital General de Mexico',
    empresa: 'CRISMA Ingenieria',
    version: '1.0.0',
    estado: 'en linea'
  });
});

app.use('/api/auth',       authRoutes);
app.use('/api/users',      usersRoutes);
app.use('/api/ups',        upsRoutes);
app.use('/api/reports',    reportsRoutes);
app.use('/api/checklist',  checklistRoutes);
app.use('/api/photos',     photosRoutes);
app.use('/api/signatures', signaturesRoutes);
app.use('/api/pdf',        pdfRoutes);

// -------- Manejo de errores global --------
app.use((err, req, res, next) => {
  console.error('[ERROR]', err.message);
  console.error(err.stack);
  res.status(err.status || 500).json({
    error: 'Error en el servidor',
    mensaje: process.env.NODE_ENV === 'production' ? 'Error interno' : err.message
  });
});

// 404
app.use((req, res) => {
  res.status(404).json({ error: 'Endpoint no encontrado', ruta: req.originalUrl });
});

// -------- Arranque --------
async function iniciar() {
  await probarConexion();
  app.listen(PORT, () => {
    console.log('==========================================================');
    console.log('  Sistema UPS - Hospital General de Mexico (CRISMA)');
    console.log('  API corriendo en http://localhost:' + PORT);
    console.log('  Entorno: ' + (process.env.NODE_ENV || 'development'));
    console.log('==========================================================');
  });
}

iniciar();
