// =====================================================================
// MIDDLEWARE DE UPLOAD DE FOTOGRAFIAS (RF-005 / HU-004)
// =====================================================================
// Maneja la subida de fotos en 3 momentos: antes, durante y despues.
// Usa multer con almacenamiento en disco.
// =====================================================================

const multer = require('multer');
const path = require('path');
const fs = require('fs');
require('dotenv').config();

const CARPETA_FOTOS = path.join(__dirname, '..', 'uploads', 'photos');

if (!fs.existsSync(CARPETA_FOTOS)) {
  fs.mkdirSync(CARPETA_FOTOS, { recursive: true });
}

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, CARPETA_FOTOS),
  filename: (req, file, cb) => {
    const reporteId = req.body.reporte_id || 'tmp';
    const momento = req.body.momento || 'desconocido';
    const ext = path.extname(file.originalname).toLowerCase() || '.jpg';
    const nombre = 'reporte_' + reporteId + '_' + momento + '_' + Date.now() + ext;
    cb(null, nombre);
  }
});

const fileFilter = (req, file, cb) => {
  const tiposPermitidos = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];
  if (tiposPermitidos.includes(file.mimetype)) {
    cb(null, true);
  } else {
    cb(new Error('Tipo de archivo no permitido. Solo se aceptan JPEG, PNG y WEBP.'), false);
  }
};

const maxSizeMb = parseInt(process.env.MAX_PHOTO_SIZE_MB || '5', 10);

const upload = multer({
  storage,
  fileFilter,
  limits: { fileSize: maxSizeMb * 1024 * 1024 }
});

module.exports = upload;
