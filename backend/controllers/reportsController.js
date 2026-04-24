// =====================================================================
// CONTROLADOR DE REPORTES (nucleo del sistema)
// =====================================================================
// Permite crear reportes sin UPS inicialmente (Paso 1),
// y asigna el UPS en el Paso 2 mediante UPDATE.
// =====================================================================

const { pool } = require('../config/database');

/**
 * Genera un folio unico para un reporte.
 * Formato: MP-### (preventivo) o MC-### (correctivo)
 */
async function generarFolio(tipo) {
  const prefijo = tipo === 'preventivo' ? 'MP' : 'MC';
  const [filas] = await pool.query(
    'SELECT folio FROM reportes WHERE folio LIKE ? ORDER BY id DESC LIMIT 1',
    [prefijo + '-%']
  );

  if (filas.length === 0) {
    return prefijo + '-001';
  }

  const ultimoNumero = parseInt(filas[0].folio.split('-')[1], 10);
  const siguiente = String(ultimoNumero + 1).padStart(3, '0');
  return prefijo + '-' + siguiente;
}

/**
 * GET /api/reports — Lista reportes.
 */
async function listar(req, res) {
  try {
    const { tipo, tecnico_id, ups_id, fecha_desde, fecha_hasta, folio } = req.query;

    let sql = 'SELECT r.id, r.folio, r.tipo, r.fecha_servicio, r.estado, r.pdf_generado, ' +
              '       r.ups_id, r.empresa, ' +
              '       u.modelo AS ups_modelo, u.marca AS ups_marca, u.area AS ups_area, ' +
              '       t.id AS tecnico_id, t.nombre AS tecnico_nombre ' +
              'FROM reportes r ' +
              'LEFT JOIN ups_equipos u ON r.ups_id = u.id ' +
              'JOIN usuarios t ON r.tecnico_id = t.id ' +
              'WHERE 1=1';
    const params = [];

    if (req.usuario.rol === 'tecnico') {
      sql += ' AND r.tecnico_id = ?';
      params.push(req.usuario.id);
    } else if (tecnico_id) {
      sql += ' AND r.tecnico_id = ?';
      params.push(tecnico_id);
    }

    if (tipo)        { sql += ' AND r.tipo = ?';             params.push(tipo); }
    if (ups_id)      { sql += ' AND r.ups_id = ?';           params.push(ups_id); }
    if (fecha_desde) { sql += ' AND r.fecha_servicio >= ?';  params.push(fecha_desde); }
    if (fecha_hasta) { sql += ' AND r.fecha_servicio <= ?';  params.push(fecha_hasta); }
    if (folio)       { sql += ' AND r.folio LIKE ?';         params.push('%' + folio + '%'); }

    sql += ' ORDER BY r.fecha_servicio DESC, r.id DESC';

    const [filas] = await pool.query(sql, params);
    res.json({ reportes: filas });
  } catch (err) {
    console.error('[reports/listar]', err);
    res.status(500).json({ error: 'Error en el servidor' });
  }
}

/**
 * GET /api/reports/:id — Obtiene un reporte completo con sus relaciones.
 */
async function obtener(req, res) {
  try {
    const { id } = req.params;

    const [reportes] = await pool.query(
      'SELECT r.*, u.modelo AS ups_modelo, u.marca AS ups_marca, u.numero_serie AS ups_serie, ' +
      '       u.kva AS ups_kva, u.area AS ups_area, u.ubicacion AS ups_ubicacion, ' +
      '       t.nombre AS tecnico_nombre, t.iniciales AS tecnico_iniciales, ' +
      '       c.numero AS contrato_numero, c.cliente AS contrato_cliente, c.empresa AS contrato_empresa ' +
      'FROM reportes r ' +
      'LEFT JOIN ups_equipos u ON r.ups_id = u.id ' +
      'JOIN usuarios t ON r.tecnico_id = t.id ' +
      'LEFT JOIN contratos c ON r.contrato_id = c.id ' +
      'WHERE r.id = ?',
      [id]
    );

    if (reportes.length === 0) {
      return res.status(404).json({ error: 'Reporte no encontrado' });
    }

    const reporte = reportes[0];

    if (req.usuario.rol === 'tecnico' && reporte.tecnico_id !== req.usuario.id) {
      return res.status(403).json({
        error: 'Acceso denegado',
        mensaje: 'Solo puedes consultar tus propios reportes.'
      });
    }

    const [checklist] = await pool.query(
      'SELECT * FROM checklist_respuestas WHERE reporte_id = ? ORDER BY categoria_texto, id',
      [id]
    );

    const [fotos] = await pool.query(
      'SELECT id, momento, archivo_path FROM fotografias WHERE reporte_id = ?',
      [id]
    );

    const [firmas] = await pool.query(
      'SELECT id, rol_firmante, nombre_firmante, puesto_firmante, fecha_firma ' +
      'FROM firmas_digitales WHERE reporte_id = ?',
      [id]
    );

    res.json({ reporte, checklist, fotos, firmas });
  } catch (err) {
    console.error('[reports/obtener]', err);
    res.status(500).json({ error: 'Error en el servidor' });
  }
}

/**
 * POST /api/reports — Crea un nuevo reporte (estado "borrador")
 * UPS es OPCIONAL en esta etapa (se asigna en el Paso 2).
 */
async function crear(req, res) {
  try {
    const {
      tipo, fecha_servicio, ups_id,
      empresa, contacto, direccion, ciudad, estado_ubicacion, codigo_postal, telefono, email,
      calibre_cable_entrada, calibre_cable_salida,
      distancia_tablero_ups, distancia_ups_tablero,
      interruptor_entrada, interruptor_salida,
      voltaje_entrada_f1f2, voltaje_entrada_f1n, voltaje_entrada_f2n,
      voltaje_entrada_f1t, voltaje_entrada_f2t, voltaje_entrada_nt,
      voltaje_salida_f1f2, voltaje_salida_f1n, voltaje_salida_f2n,
      voltaje_salida_f1t, voltaje_salida_f2t, voltaje_salida_nt,
      corriente_entrada, corriente_salida, frecuencia, porcentaje_carga,
      numero_baterias, voltaje_banco, autonomia_minutos, temperatura,
      observaciones, recomendaciones,
      contrato_id
    } = req.body;

    // Solo tipo y fecha son obligatorios al crear
    if (!tipo || !fecha_servicio) {
      return res.status(400).json({
        error: 'Datos incompletos',
        mensaje: 'Tipo de mantenimiento y fecha de servicio son obligatorios.'
      });
    }

    if (!['preventivo', 'correctivo'].includes(tipo)) {
      return res.status(400).json({ error: 'Tipo invalido' });
    }

    // Si viene ups_id, verifica que exista
    if (ups_id) {
      const [ups] = await pool.query('SELECT id FROM ups_equipos WHERE id = ?', [ups_id]);
      if (ups.length === 0) {
        return res.status(400).json({ error: 'Equipo UPS no existe' });
      }
    }

    const folio = await generarFolio(tipo);

    const [result] = await pool.query(
      'INSERT INTO reportes (folio, tipo, fecha_servicio, tecnico_id, ups_id, contrato_id, ' +
      'empresa, contacto, direccion, ciudad, estado_ubicacion, codigo_postal, telefono, email, ' +
      'calibre_cable_entrada, calibre_cable_salida, distancia_tablero_ups, distancia_ups_tablero, ' +
      'interruptor_entrada, interruptor_salida, ' +
      'voltaje_entrada_f1f2, voltaje_entrada_f1n, voltaje_entrada_f2n, voltaje_entrada_f1t, voltaje_entrada_f2t, voltaje_entrada_nt, ' +
      'voltaje_salida_f1f2, voltaje_salida_f1n, voltaje_salida_f2n, voltaje_salida_f1t, voltaje_salida_f2t, voltaje_salida_nt, ' +
      'corriente_entrada, corriente_salida, frecuencia, porcentaje_carga, ' +
      'numero_baterias, voltaje_banco, autonomia_minutos, temperatura, ' +
      'observaciones, recomendaciones, estado) ' +
      'VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
      [
        folio, tipo, fecha_servicio, req.usuario.id, ups_id || null, contrato_id || null,
        empresa || null, contacto || null, direccion || null, ciudad || null,
        estado_ubicacion || null, codigo_postal || null, telefono || null, email || null,
        calibre_cable_entrada || null, calibre_cable_salida || null,
        distancia_tablero_ups || null, distancia_ups_tablero || null,
        interruptor_entrada || null, interruptor_salida || null,
        voltaje_entrada_f1f2 || null, voltaje_entrada_f1n || null, voltaje_entrada_f2n || null,
        voltaje_entrada_f1t || null, voltaje_entrada_f2t || null, voltaje_entrada_nt || null,
        voltaje_salida_f1f2 || null, voltaje_salida_f1n || null, voltaje_salida_f2n || null,
        voltaje_salida_f1t || null, voltaje_salida_f2t || null, voltaje_salida_nt || null,
        corriente_entrada || null, corriente_salida || null, frecuencia || null, porcentaje_carga || null,
        numero_baterias || null, voltaje_banco || null, autonomia_minutos || null, temperatura || null,
        observaciones || null, recomendaciones || null, 'borrador'
      ]
    );

    res.status(201).json({
      id: result.insertId,
      folio,
      mensaje: 'Reporte creado correctamente.'
    });
  } catch (err) {
    console.error('[reports/crear]', err);
    res.status(500).json({ error: 'Error en el servidor' });
  }
}

/**
 * PUT /api/reports/:id — Actualiza los datos de un reporte
 * Permite asignar el ups_id después de la creación.
 */
async function actualizar(req, res) {
  try {
    const { id } = req.params;

    const [check] = await pool.query(
      'SELECT tecnico_id, estado FROM reportes WHERE id = ?',
      [id]
    );
    if (check.length === 0) {
      return res.status(404).json({ error: 'Reporte no encontrado' });
    }
    if (req.usuario.rol === 'tecnico' && check[0].tecnico_id !== req.usuario.id) {
      return res.status(403).json({ error: 'Acceso denegado' });
    }
    if (check[0].estado === 'firmado') {
      return res.status(400).json({
        error: 'Reporte firmado',
        mensaje: 'No se puede editar un reporte ya firmado.'
      });
    }

    // ups_id ahora también se puede actualizar desde el Paso 2
    const camposPermitidos = [
      'ups_id',
      'empresa', 'contacto', 'direccion', 'ciudad', 'estado_ubicacion', 'codigo_postal', 'telefono', 'email',
      'calibre_cable_entrada', 'calibre_cable_salida',
      'distancia_tablero_ups', 'distancia_ups_tablero',
      'interruptor_entrada', 'interruptor_salida',
      'voltaje_entrada_f1f2', 'voltaje_entrada_f1n', 'voltaje_entrada_f2n',
      'voltaje_entrada_f1t', 'voltaje_entrada_f2t', 'voltaje_entrada_nt',
      'voltaje_salida_f1f2', 'voltaje_salida_f1n', 'voltaje_salida_f2n',
      'voltaje_salida_f1t', 'voltaje_salida_f2t', 'voltaje_salida_nt',
      'corriente_entrada', 'corriente_salida', 'frecuencia', 'porcentaje_carga',
      'numero_baterias', 'voltaje_banco', 'autonomia_minutos', 'temperatura',
      'observaciones', 'recomendaciones'
    ];

    const campos = [];
    const valores = [];
    for (const c of camposPermitidos) {
      if (req.body[c] !== undefined) {
        campos.push(c + ' = ?');
        // Convierte cadenas vacías a null
        const v = req.body[c];
        valores.push(v === '' ? null : v);
      }
    }

    if (campos.length === 0) {
      return res.status(400).json({ error: 'Sin cambios que aplicar' });
    }

    valores.push(id);

    await pool.query(
      'UPDATE reportes SET ' + campos.join(', ') + ' WHERE id = ?',
      valores
    );

    res.json({ mensaje: 'Reporte actualizado correctamente.' });
  } catch (err) {
    console.error('[reports/actualizar]', err);
    res.status(500).json({ error: 'Error en el servidor' });
  }
}

/**
 * PATCH /api/reports/:id/estado
 */
async function cambiarEstado(req, res) {
  try {
    const { id } = req.params;
    const { estado } = req.body;

    if (!['borrador', 'completado', 'firmado'].includes(estado)) {
      return res.status(400).json({ error: 'Estado invalido' });
    }

    const [result] = await pool.query(
      'UPDATE reportes SET estado = ? WHERE id = ?',
      [estado, id]
    );
    if (result.affectedRows === 0) {
      return res.status(404).json({ error: 'Reporte no encontrado' });
    }

    res.json({ mensaje: 'Estado actualizado.' });
  } catch (err) {
    console.error('[reports/cambiarEstado]', err);
    res.status(500).json({ error: 'Error en el servidor' });
  }
}

/**
 * GET /api/reports/dashboard/stats
 */
async function estadisticas(req, res) {
  try {
    const esAdmin = req.usuario.rol === 'administrador';
    const whereTecnico = esAdmin ? '' : ' WHERE tecnico_id = ?';
    const params = esAdmin ? [] : [req.usuario.id];

    const [kpis] = await pool.query(
      'SELECT ' +
      '  COUNT(*) AS total, ' +
      '  SUM(CASE WHEN tipo = \'preventivo\' THEN 1 ELSE 0 END) AS preventivos, ' +
      '  SUM(CASE WHEN tipo = \'correctivo\' THEN 1 ELSE 0 END) AS correctivos, ' +
      '  SUM(CASE WHEN MONTH(fecha_servicio) = MONTH(CURDATE()) AND YEAR(fecha_servicio) = YEAR(CURDATE()) THEN 1 ELSE 0 END) AS este_mes ' +
      'FROM reportes' + whereTecnico,
      params
    );

    let extras = {};
    if (esAdmin) {
      const [tecnicosActivos] = await pool.query(
        'SELECT COUNT(*) AS total FROM usuarios WHERE rol = \'tecnico\' AND activo = 1'
      );
      const [resumenTecnicos] = await pool.query(
        'SELECT t.nombre, t.iniciales, ' +
        '       COUNT(r.id) AS reportes, MAX(r.fecha_servicio) AS ultimo ' +
        'FROM usuarios t ' +
        'LEFT JOIN reportes r ON r.tecnico_id = t.id ' +
        'WHERE t.rol = \'tecnico\' AND t.activo = 1 ' +
        'GROUP BY t.id ORDER BY reportes DESC'
      );
      extras = { tecnicos_activos: tecnicosActivos[0].total, resumen_tecnicos: resumenTecnicos };
    } else {
      const [upsAsignados] = await pool.query(
        'SELECT COUNT(DISTINCT ups_id) AS total FROM reportes WHERE tecnico_id = ? AND ups_id IS NOT NULL',
        [req.usuario.id]
      );
      extras = { ups_a_cargo: upsAsignados[0].total };
    }

    res.json({ kpis: kpis[0], extras });
  } catch (err) {
    console.error('[reports/estadisticas]', err);
    res.status(500).json({ error: 'Error en el servidor' });
  }
}

module.exports = {
  listar, obtener, crear, actualizar, cambiarEstado, estadisticas, generarFolio
};
