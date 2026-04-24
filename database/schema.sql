-- =====================================================================
-- SISTEMA UPS — HOSPITAL GENERAL DE MÉXICO
-- CRISMA Ingeniería · Schema MySQL 8
-- =====================================================================
-- Este script crea la base de datos y todas las tablas del sistema.
-- Ejecutar una sola vez al iniciar el proyecto.
-- =====================================================================

DROP DATABASE IF EXISTS sistema_ups_hgm;
CREATE DATABASE sistema_ups_hgm CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE sistema_ups_hgm;

-- ---------------------------------------------------------------------
-- 1. USUARIOS (técnicos y administradores)
-- ---------------------------------------------------------------------
CREATE TABLE usuarios (
    id              INT AUTO_INCREMENT PRIMARY KEY,
    nombre          VARCHAR(120) NOT NULL,
    usuario         VARCHAR(60) NOT NULL UNIQUE,
    password_hash   VARCHAR(255) NOT NULL,
    rol             ENUM('tecnico','administrador') NOT NULL,
    iniciales       VARCHAR(4)  DEFAULT NULL,
    activo          TINYINT(1)  NOT NULL DEFAULT 1,
    created_at      TIMESTAMP   DEFAULT CURRENT_TIMESTAMP,
    updated_at      TIMESTAMP   DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_usuario (usuario),
    INDEX idx_rol (rol)
) ENGINE=InnoDB;

-- ---------------------------------------------------------------------
-- 2. CONTRATOS
-- ---------------------------------------------------------------------
CREATE TABLE contratos (
    id              INT AUTO_INCREMENT PRIMARY KEY,
    numero          VARCHAR(60) NOT NULL UNIQUE,
    cliente         VARCHAR(200) NOT NULL DEFAULT 'Hospital General de México',
    empresa         VARCHAR(200) NOT NULL DEFAULT 'CRISMA Ingeniería',
    fecha_inicio    DATE,
    fecha_fin       DATE,
    activo          TINYINT(1)  NOT NULL DEFAULT 1,
    created_at      TIMESTAMP   DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

-- ---------------------------------------------------------------------
-- 3. EQUIPOS UPS
-- ---------------------------------------------------------------------
CREATE TABLE ups_equipos (
    id              VARCHAR(20) PRIMARY KEY,      -- Ej: U-310
    modelo          VARCHAR(120) NOT NULL,
    marca           VARCHAR(60)  NOT NULL,
    numero_serie    VARCHAR(120) NOT NULL,
    kva             DECIMAL(8,2) NOT NULL,
    area            VARCHAR(120) NOT NULL,        -- Ej: Torre Quirúrgica
    ubicacion       VARCHAR(200),
    tipo_ups        VARCHAR(80)  DEFAULT 'Doble conversión online',
    contrato_id     INT,
    activo          TINYINT(1)   NOT NULL DEFAULT 1,
    created_at      TIMESTAMP    DEFAULT CURRENT_TIMESTAMP,
    updated_at      TIMESTAMP    DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (contrato_id) REFERENCES contratos(id) ON DELETE SET NULL,
    INDEX idx_area (area),
    INDEX idx_marca (marca)
) ENGINE=InnoDB;

-- ---------------------------------------------------------------------
-- 4. CATEGORÍAS DEL CHECKLIST
-- ---------------------------------------------------------------------
CREATE TABLE checklist_categorias (
    id              INT AUTO_INCREMENT PRIMARY KEY,
    nombre          VARCHAR(120) NOT NULL,
    orden           INT NOT NULL DEFAULT 0,
    activo          TINYINT(1)   NOT NULL DEFAULT 1
) ENGINE=InnoDB;

-- ---------------------------------------------------------------------
-- 5. ÍTEMS DEL CHECKLIST
-- ---------------------------------------------------------------------
CREATE TABLE checklist_items (
    id              INT AUTO_INCREMENT PRIMARY KEY,
    categoria_id    INT NOT NULL,
    descripcion     VARCHAR(255) NOT NULL,
    orden           INT NOT NULL DEFAULT 0,
    activo          TINYINT(1)   NOT NULL DEFAULT 1,
    created_at      TIMESTAMP    DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (categoria_id) REFERENCES checklist_categorias(id) ON DELETE CASCADE,
    INDEX idx_categoria (categoria_id)
) ENGINE=InnoDB;

-- ---------------------------------------------------------------------
-- 6. REPORTES (tabla central del sistema)
-- ---------------------------------------------------------------------
CREATE TABLE reportes (
    id                      INT AUTO_INCREMENT PRIMARY KEY,
    folio                   VARCHAR(30) NOT NULL UNIQUE,  -- MP-013, MC-001
    tipo                    ENUM('preventivo','correctivo') NOT NULL,
    fecha_servicio          DATE NOT NULL,
    hora_inicio             TIME,
    hora_fin                TIME,
    tecnico_id              INT NOT NULL,
    ups_id                  VARCHAR(20) NOT NULL,
    contrato_id             INT,

    -- Instalación eléctrica
    calibre_cable_entrada   VARCHAR(40),
    calibre_cable_salida    VARCHAR(40),
    distancia_tablero_ups   VARCHAR(40),
    distancia_ups_tablero   VARCHAR(40),
    interruptor_entrada     VARCHAR(120),
    interruptor_salida      VARCHAR(120),

    -- Mediciones de voltaje (entrada)
    voltaje_entrada_f1f2    DECIMAL(6,2),
    voltaje_entrada_f1n     DECIMAL(6,2),
    voltaje_entrada_f2n     DECIMAL(6,2),
    voltaje_entrada_f1t     DECIMAL(6,2),
    voltaje_entrada_f2t     DECIMAL(6,2),
    voltaje_entrada_nt      DECIMAL(6,2),

    -- Mediciones de voltaje (salida)
    voltaje_salida_f1f2     DECIMAL(6,2),
    voltaje_salida_f1n      DECIMAL(6,2),
    voltaje_salida_f2n      DECIMAL(6,2),
    voltaje_salida_f1t      DECIMAL(6,2),
    voltaje_salida_f2t      DECIMAL(6,2),
    voltaje_salida_nt       DECIMAL(6,2),

    -- Corriente
    corriente_entrada       DECIMAL(6,2),
    corriente_salida        DECIMAL(6,2),
    frecuencia              DECIMAL(4,1),
    porcentaje_carga        DECIMAL(5,2),

    -- Banco de baterías
    numero_baterias         INT,
    voltaje_banco           DECIMAL(6,2),
    autonomia_minutos       INT,
    temperatura             DECIMAL(4,1),

    -- Observaciones
    observaciones           TEXT,
    recomendaciones         TEXT,

    estado                  ENUM('borrador','completado','firmado') NOT NULL DEFAULT 'borrador',
    pdf_generado            TINYINT(1)   NOT NULL DEFAULT 0,
    pdf_path                VARCHAR(255),

    created_at              TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at              TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,

    FOREIGN KEY (tecnico_id)   REFERENCES usuarios(id),
    FOREIGN KEY (ups_id)       REFERENCES ups_equipos(id),
    FOREIGN KEY (contrato_id)  REFERENCES contratos(id) ON DELETE SET NULL,
    INDEX idx_folio (folio),
    INDEX idx_tecnico (tecnico_id),
    INDEX idx_ups (ups_id),
    INDEX idx_fecha (fecha_servicio),
    INDEX idx_tipo (tipo)
) ENGINE=InnoDB;

-- ---------------------------------------------------------------------
-- 7. RESPUESTAS DEL CHECKLIST
-- ---------------------------------------------------------------------
CREATE TABLE checklist_respuestas (
    id              INT AUTO_INCREMENT PRIMARY KEY,
    reporte_id      INT NOT NULL,
    item_id         INT NOT NULL,
    item_texto      VARCHAR(255) NOT NULL,  -- snapshot al momento del reporte
    categoria_texto VARCHAR(120) NOT NULL,  -- snapshot al momento del reporte
    resultado       ENUM('correcto','incorrecto','no_aplica') NOT NULL,
    observacion     VARCHAR(500),
    FOREIGN KEY (reporte_id) REFERENCES reportes(id) ON DELETE CASCADE,
    FOREIGN KEY (item_id)    REFERENCES checklist_items(id),
    INDEX idx_reporte (reporte_id)
) ENGINE=InnoDB;

-- ---------------------------------------------------------------------
-- 8. FOTOGRAFÍAS (antes, durante, después)
-- ---------------------------------------------------------------------
CREATE TABLE fotografias (
    id              INT AUTO_INCREMENT PRIMARY KEY,
    reporte_id      INT NOT NULL,
    momento         ENUM('antes','durante','despues') NOT NULL,
    archivo_path    VARCHAR(300) NOT NULL,
    mime_type       VARCHAR(40),
    tamano_bytes    INT,
    created_at      TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (reporte_id) REFERENCES reportes(id) ON DELETE CASCADE,
    UNIQUE KEY uniq_reporte_momento (reporte_id, momento)
) ENGINE=InnoDB;

-- ---------------------------------------------------------------------
-- 9. FIRMAS DIGITALES (4 responsables)
-- ---------------------------------------------------------------------
CREATE TABLE firmas_digitales (
    id                  INT AUTO_INCREMENT PRIMARY KEY,
    reporte_id          INT NOT NULL,
    rol_firmante        ENUM('area_usuaria','supervisor_contrato','tecnico','admin_contrato') NOT NULL,
    nombre_firmante     VARCHAR(120) NOT NULL,
    puesto_firmante     VARCHAR(120),
    firma_base64        LONGTEXT NOT NULL,  -- imagen PNG en base64 del Canvas
    fecha_firma         TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (reporte_id) REFERENCES reportes(id) ON DELETE CASCADE,
    UNIQUE KEY uniq_reporte_rol (reporte_id, rol_firmante)
) ENGINE=InnoDB;
