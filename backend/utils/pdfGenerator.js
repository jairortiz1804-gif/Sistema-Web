// =====================================================================
// GENERADOR DE PDF (Puppeteer)
// Implementa RF-011 y RNF-010: produce el reporte con la estructura
// institucional del Hospital General de Mexico.
// =====================================================================

const puppeteer = require('puppeteer');
const path = require('path');
const fs = require('fs');

/**
 * Convierte una ruta relativa /uploads/photos/xyz.jpg a un data URL base64
 * para que Puppeteer pueda renderizar la imagen sin depender del servidor HTTP.
 */
function rutaImagenABase64(rutaRelativa) {
  try {
    const nombre = path.basename(rutaRelativa);
    const rutaAbsoluta = path.join(__dirname, '..', 'uploads', 'photos', nombre);
    if (!fs.existsSync(rutaAbsoluta)) return '';
    const buffer = fs.readFileSync(rutaAbsoluta);
    const ext = path.extname(nombre).slice(1).toLowerCase();
    const mime = ext === 'jpg' ? 'jpeg' : ext;
    return 'data:image/' + mime + ';base64,' + buffer.toString('base64');
  } catch {
    return '';
  }
}

/**
 * Genera el HTML completo del reporte con diseno institucional.
 */
function generarHtmlReporte(datos) {
  const { reporte, checklist, fotos, firmas } = datos;

  const fechaServicio = reporte.fecha_servicio
    ? new Date(reporte.fecha_servicio).toLocaleDateString('es-MX',
        { day: '2-digit', month: 'long', year: 'numeric' })
    : '—';

  // Mapea fotos por momento
  const fotoMap = { antes: '', durante: '', despues: '' };
  for (const f of fotos) {
    fotoMap[f.momento] = rutaImagenABase64(f.archivo_path);
  }

  // Agrupa checklist por categoria
  const categoriasMap = {};
  for (const r of checklist) {
    if (!categoriasMap[r.categoria_texto]) categoriasMap[r.categoria_texto] = [];
    categoriasMap[r.categoria_texto].push(r);
  }

  // Mapea firmas por rol
  const firmaMap = {};
  for (const f of firmas) firmaMap[f.rol_firmante] = f;

  const etiquetasRolFirmante = {
    area_usuaria:        'Area usuaria',
    supervisor_contrato: 'Supervisor del contrato',
    tecnico:             'Tecnico responsable',
    admin_contrato:      'Administrador del contrato'
  };

  const textoResultado = {
    correcto:    'Correcto',
    incorrecto:  'Incorrecto',
    no_aplica:   'No aplica'
  };

  // -------------------- HTML --------------------
  return `<!DOCTYPE html>
<html lang="es">
<head>
<meta charset="UTF-8">
<title>Reporte ${reporte.folio}</title>
<style>
  @page { size: Letter; margin: 15mm 12mm; }
  * { box-sizing: border-box; }
  body {
    font-family: 'Helvetica', 'Arial', sans-serif;
    color: #1a1a1a;
    font-size: 10pt;
    margin: 0;
  }
  .encabezado {
    background: #0a2e5c;
    color: white;
    padding: 14px 16px;
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-bottom: 14px;
  }
  .encabezado h1 { margin: 0; font-size: 14pt; }
  .encabezado .empresa { font-size: 9pt; opacity: 0.9; }
  .encabezado .folio-box {
    background: white;
    color: #0a2e5c;
    padding: 6px 14px;
    border-radius: 4px;
    font-weight: bold;
    font-size: 11pt;
  }
  h2 {
    font-size: 11pt;
    color: #0a2e5c;
    border-bottom: 2px solid #0a2e5c;
    padding-bottom: 3px;
    margin: 14px 0 8px 0;
  }
  .grid-datos {
    display: grid;
    grid-template-columns: 1fr 1fr 1fr;
    gap: 6px 14px;
    margin-bottom: 10px;
  }
  .grid-datos-2col { grid-template-columns: 1fr 1fr; }
  .campo { display: flex; flex-direction: column; }
  .campo .etiqueta {
    font-size: 8pt;
    color: #666;
    text-transform: uppercase;
    letter-spacing: 0.3px;
  }
  .campo .valor {
    font-size: 10pt;
    font-weight: 600;
    color: #1a1a1a;
    border-bottom: 1px solid #ccc;
    padding: 2px 0;
    min-height: 14px;
  }
  table {
    width: 100%;
    border-collapse: collapse;
    margin-bottom: 10px;
    font-size: 9pt;
  }
  th {
    background: #e8eef7;
    color: #0a2e5c;
    text-align: left;
    padding: 5px 7px;
    font-weight: 600;
    border: 1px solid #b8c6dd;
  }
  td {
    padding: 4px 7px;
    border: 1px solid #d9d9d9;
    vertical-align: top;
  }
  .resultado-correcto  { color: #1a7e3c; font-weight: bold; }
  .resultado-incorrecto{ color: #b12a2a; font-weight: bold; }
  .resultado-no_aplica { color: #666; font-style: italic; }
  .categoria-header {
    background: #0a2e5c;
    color: white;
    padding: 4px 7px;
    font-weight: 600;
    font-size: 9pt;
  }
  .fotos-grid {
    display: grid;
    grid-template-columns: 1fr 1fr 1fr;
    gap: 10px;
    margin-bottom: 12px;
  }
  .foto-item {
    border: 1px solid #ccc;
    padding: 4px;
    text-align: center;
  }
  .foto-item img {
    width: 100%;
    height: 130px;
    object-fit: cover;
    display: block;
  }
  .foto-item .etiqueta {
    background: #0a2e5c;
    color: white;
    padding: 3px;
    font-size: 8pt;
    text-transform: uppercase;
    font-weight: 600;
  }
  .foto-vacia {
    width: 100%;
    height: 130px;
    background: #f0f0f0;
    display: flex;
    align-items: center;
    justify-content: center;
    color: #999;
    font-size: 9pt;
  }
  .observaciones {
    border: 1px solid #ccc;
    padding: 8px;
    min-height: 40px;
    margin-bottom: 10px;
    background: #fafafa;
    font-size: 9pt;
    white-space: pre-wrap;
  }
  .firmas-grid {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 14px;
    margin-top: 18px;
  }
  .firma-box {
    border: 1px solid #999;
    padding: 6px;
    text-align: center;
  }
  .firma-box .rol {
    background: #0a2e5c;
    color: white;
    padding: 3px;
    font-size: 8pt;
    font-weight: 600;
    margin-bottom: 4px;
    text-transform: uppercase;
  }
  .firma-box .imagen {
    height: 60px;
    display: flex;
    align-items: center;
    justify-content: center;
    border-bottom: 1px solid #333;
  }
  .firma-box .imagen img { max-height: 55px; max-width: 200px; }
  .firma-box .nombre { font-size: 9pt; font-weight: 600; margin-top: 3px; }
  .firma-box .puesto { font-size: 8pt; color: #555; }
  .firma-box .sin-firma { color: #b12a2a; font-size: 8pt; font-style: italic; }
  .pie {
    margin-top: 18px;
    padding-top: 8px;
    border-top: 1px solid #ccc;
    font-size: 7pt;
    color: #777;
    text-align: center;
  }
  .tipo-badge {
    display: inline-block;
    padding: 3px 10px;
    border-radius: 10px;
    font-weight: bold;
    font-size: 9pt;
    background: ${reporte.tipo === 'preventivo' ? '#d4f4dd' : '#fde4c8'};
    color: ${reporte.tipo === 'preventivo' ? '#1a7e3c' : '#b76a0a'};
  }
</style>
</head>
<body>

  <div class="encabezado">
    <div>
      <h1>REPORTE DE MANTENIMIENTO UPS</h1>
      <div class="empresa">${escaparHtml(reporte.contrato_empresa || 'CRISMA Ingenieria')} · ${escaparHtml(reporte.contrato_cliente || 'Hospital General de Mexico')}</div>
    </div>
    <div class="folio-box">${escaparHtml(reporte.folio)}</div>
  </div>

  <h2>1. Informacion general del servicio</h2>
  <div class="grid-datos">
    <div class="campo"><span class="etiqueta">No. contrato</span>
      <span class="valor">${escaparHtml(reporte.contrato_numero || '—')}</span></div>
    <div class="campo"><span class="etiqueta">Fecha de servicio</span>
      <span class="valor">${fechaServicio}</span></div>
    <div class="campo"><span class="etiqueta">Tipo de mantenimiento</span>
      <span class="valor"><span class="tipo-badge">${reporte.tipo === 'preventivo' ? 'Preventivo' : 'Correctivo'}</span></span></div>
    <div class="campo"><span class="etiqueta">Tecnico responsable</span>
      <span class="valor">${escaparHtml(reporte.tecnico_nombre)}</span></div>
    <div class="campo"><span class="etiqueta">Hora de inicio</span>
      <span class="valor">${reporte.hora_inicio || '—'}</span></div>
    <div class="campo"><span class="etiqueta">Hora de termino</span>
      <span class="valor">${reporte.hora_fin || '—'}</span></div>
  </div>

  <h2>2. Datos del equipo UPS</h2>
  <div class="grid-datos">
    <div class="campo"><span class="etiqueta">ID / Ubicacion</span>
      <span class="valor">${escaparHtml(reporte.ups_id)} · ${escaparHtml(reporte.ups_area)}</span></div>
    <div class="campo"><span class="etiqueta">Marca / Modelo</span>
      <span class="valor">${escaparHtml(reporte.ups_marca)} ${escaparHtml(reporte.ups_modelo)}</span></div>
    <div class="campo"><span class="etiqueta">KVA</span>
      <span class="valor">${reporte.ups_kva}</span></div>
    <div class="campo"><span class="etiqueta">Numero de serie</span>
      <span class="valor">${escaparHtml(reporte.ups_serie)}</span></div>
    <div class="campo"><span class="etiqueta">Tipo de UPS</span>
      <span class="valor">${escaparHtml(reporte.ups_tipo || '—')}</span></div>
    <div class="campo"><span class="etiqueta">Ubicacion fisica</span>
      <span class="valor">${escaparHtml(reporte.ups_ubicacion || '—')}</span></div>
  </div>

  <h2>3. Instalacion electrica</h2>
  <div class="grid-datos">
    <div class="campo"><span class="etiqueta">Calibre cable entrada</span>
      <span class="valor">${reporte.calibre_cable_entrada || '—'}</span></div>
    <div class="campo"><span class="etiqueta">Calibre cable salida</span>
      <span class="valor">${reporte.calibre_cable_salida || '—'}</span></div>
    <div class="campo"><span class="etiqueta">Distancia tablero → UPS</span>
      <span class="valor">${reporte.distancia_tablero_ups || '—'}</span></div>
    <div class="campo"><span class="etiqueta">Distancia UPS → tablero</span>
      <span class="valor">${reporte.distancia_ups_tablero || '—'}</span></div>
    <div class="campo"><span class="etiqueta">Interruptor entrada</span>
      <span class="valor">${reporte.interruptor_entrada || '—'}</span></div>
    <div class="campo"><span class="etiqueta">Interruptor salida</span>
      <span class="valor">${reporte.interruptor_salida || '—'}</span></div>
  </div>

  <h2>4. Mediciones electricas</h2>
  <table>
    <tr><th rowspan="2">Fases</th><th colspan="3">Voltaje entrada (V)</th><th colspan="3">Voltaje salida (V)</th></tr>
    <tr><th>F-F</th><th>F-N</th><th>F-T</th><th>F-F</th><th>F-N</th><th>F-T</th></tr>
    <tr>
      <td><b>F1</b></td>
      <td>${reporte.voltaje_entrada_f1f2 || '—'}</td>
      <td>${reporte.voltaje_entrada_f1n  || '—'}</td>
      <td>${reporte.voltaje_entrada_f1t  || '—'}</td>
      <td>${reporte.voltaje_salida_f1f2  || '—'}</td>
      <td>${reporte.voltaje_salida_f1n   || '—'}</td>
      <td>${reporte.voltaje_salida_f1t   || '—'}</td>
    </tr>
    <tr>
      <td><b>F2</b></td>
      <td>—</td>
      <td>${reporte.voltaje_entrada_f2n || '—'}</td>
      <td>${reporte.voltaje_entrada_f2t || '—'}</td>
      <td>—</td>
      <td>${reporte.voltaje_salida_f2n || '—'}</td>
      <td>${reporte.voltaje_salida_f2t || '—'}</td>
    </tr>
    <tr>
      <td><b>N-T</b></td>
      <td colspan="2">${reporte.voltaje_entrada_nt || '—'}</td>
      <td></td>
      <td colspan="2">${reporte.voltaje_salida_nt || '—'}</td>
      <td></td>
    </tr>
  </table>

  <div class="grid-datos">
    <div class="campo"><span class="etiqueta">Corriente entrada (A)</span>
      <span class="valor">${reporte.corriente_entrada || '—'}</span></div>
    <div class="campo"><span class="etiqueta">Corriente salida (A)</span>
      <span class="valor">${reporte.corriente_salida || '—'}</span></div>
    <div class="campo"><span class="etiqueta">Frecuencia (Hz)</span>
      <span class="valor">${reporte.frecuencia || '—'}</span></div>
    <div class="campo"><span class="etiqueta">Carga (%)</span>
      <span class="valor">${reporte.porcentaje_carga || '—'}</span></div>
    <div class="campo"><span class="etiqueta">No. baterias</span>
      <span class="valor">${reporte.numero_baterias || '—'}</span></div>
    <div class="campo"><span class="etiqueta">Voltaje banco (V)</span>
      <span class="valor">${reporte.voltaje_banco || '—'}</span></div>
  </div>

  <h2>5. Checklist de verificacion</h2>
  ${Object.entries(categoriasMap).map(([categoria, items]) => `
    <table>
      <tr><td colspan="3" class="categoria-header">${escaparHtml(categoria)}</td></tr>
      <tr><th style="width: 55%;">Item</th><th style="width: 18%;">Resultado</th><th>Observacion</th></tr>
      ${items.map(it => `
        <tr>
          <td>${escaparHtml(it.item_texto)}</td>
          <td class="resultado-${it.resultado}">${textoResultado[it.resultado]}</td>
          <td>${escaparHtml(it.observacion || '')}</td>
        </tr>
      `).join('')}
    </table>
  `).join('')}

  <h2>6. Evidencias fotograficas</h2>
  <div class="fotos-grid">
    <div class="foto-item">
      <div class="etiqueta">Antes</div>
      ${fotoMap.antes
        ? `<img src="${fotoMap.antes}" alt="Antes">`
        : '<div class="foto-vacia">Sin imagen</div>'}
    </div>
    <div class="foto-item">
      <div class="etiqueta">Durante</div>
      ${fotoMap.durante
        ? `<img src="${fotoMap.durante}" alt="Durante">`
        : '<div class="foto-vacia">Sin imagen</div>'}
    </div>
    <div class="foto-item">
      <div class="etiqueta">Despues</div>
      ${fotoMap.despues
        ? `<img src="${fotoMap.despues}" alt="Despues">`
        : '<div class="foto-vacia">Sin imagen</div>'}
    </div>
  </div>

  <h2>7. Observaciones y recomendaciones</h2>
  <div style="font-size: 8pt; color: #666; margin-bottom: 3px;">Observaciones tecnicas:</div>
  <div class="observaciones">${escaparHtml(reporte.observaciones || 'Sin observaciones.')}</div>
  <div style="font-size: 8pt; color: #666; margin-bottom: 3px;">Recomendaciones:</div>
  <div class="observaciones">${escaparHtml(reporte.recomendaciones || 'Sin recomendaciones.')}</div>

  <h2>8. Firmas digitales</h2>
  <div class="firmas-grid">
    ${['area_usuaria','supervisor_contrato','tecnico','admin_contrato'].map(rol => {
      const f = firmaMap[rol];
      return `
        <div class="firma-box">
          <div class="rol">${etiquetasRolFirmante[rol]}</div>
          <div class="imagen">
            ${f && f.firma_base64
              ? `<img src="${f.firma_base64}" alt="Firma">`
              : '<span class="sin-firma">Sin firma capturada</span>'}
          </div>
          <div class="nombre">${f ? escaparHtml(f.nombre_firmante) : '________________________'}</div>
          <div class="puesto">${f && f.puesto_firmante ? escaparHtml(f.puesto_firmante) : ''}</div>
        </div>
      `;
    }).join('')}
  </div>

  <div class="pie">
    Reporte generado digitalmente el ${new Date().toLocaleString('es-MX')}.
    Documento con validez institucional - Sistema UPS CRISMA Ingenieria.
  </div>

</body>
</html>`;
}

/**
 * Escapa caracteres HTML para evitar XSS en el PDF
 */
function escaparHtml(texto) {
  if (texto === null || texto === undefined) return '';
  return String(texto)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

/**
 * Lanza Puppeteer y convierte el HTML a PDF en la ruta indicada.
 */
async function generarPdfDesdeHtml(html, rutaSalida) {
  const browser = await puppeteer.launch({
    headless: 'new',
    args: ['--no-sandbox', '--disable-setuid-sandbox']
  });

  try {
    const page = await browser.newPage();
    await page.setContent(html, { waitUntil: 'networkidle0' });

    await page.pdf({
      path: rutaSalida,
      format: 'Letter',
      printBackground: true,
      margin: { top: '15mm', right: '12mm', bottom: '15mm', left: '12mm' }
    });
  } finally {
    await browser.close();
  }
}

module.exports = { generarHtmlReporte, generarPdfDesdeHtml };
