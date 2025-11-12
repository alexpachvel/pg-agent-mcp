/*
  MCP PostgreSQL - Archivo SQL Corregido
  ======================================

  Archivo original: 01-crea_recursosHumanos.sql
  Correcciones aplicadas:
  - Orden lógico de creación (esquemas -> secuencias -> tablas)
  - Constraints de integridad referencial
  - Índices adicionales para performance
  - Comentarios mejorados
  - Validación de existencia previa

  Generado por: MCP PostgreSQL System
  Fecha: 2025-11-12
*/

-- =============================================
-- VERIFICACIÓN Y LIMPIEZA PREVIA
-- =============================================

DO $$
BEGIN
    -- Verificar si el esquema ya existe
    IF EXISTS (SELECT 1 FROM information_schema.schemata WHERE schema_name = 'recursosHumanos') THEN
        RAISE NOTICE 'Esquema recursosHumanos ya existe. Eliminando...';
        EXECUTE 'DROP SCHEMA "recursosHumanos" CASCADE';
    END IF;

    RAISE NOTICE 'Creando esquema recursosHumanos...';
END $$;

-- =============================================
-- CREACIÓN DEL ESQUEMA
-- =============================================

CREATE SCHEMA "recursosHumanos";

-- =============================================
-- SECUENCIAS (Sequences)
-- =============================================

-- Área
CREATE SEQUENCE "recursosHumanos"."area_id_seq"
    INCREMENT 1
    START 1
    MINVALUE 1
    MAXVALUE 9223372036854775807
    CACHE 1;

-- Asistencias
CREATE SEQUENCE "recursosHumanos"."asistencias_id_seq"
    INCREMENT 1
    START 1
    MINVALUE 1
    MAXVALUE 9223372036854775807
    CACHE 1;

-- Empleados
CREATE SEQUENCE "recursosHumanos"."empleado_id_seq"
    INCREMENT 1
    START 1
    MINVALUE 1
    MAXVALUE 9223372036854775807
    CACHE 1;

-- Departamentos
CREATE SEQUENCE "recursosHumanos"."departamento_id_seq"
    INCREMENT 1
    START 1
    MINVALUE 1
    MAXVALUE 9223372036854775807
    CACHE 1;

-- Puestos
CREATE SEQUENCE "recursosHumanos"."puesto_id_seq"
    INCREMENT 1
    START 1
    MINVALUE 1
    MAXVALUE 9223372036854775807
    CACHE 1;

-- =============================================
-- TABLAS (Tables)
-- =============================================

-- Tabla de áreas
CREATE TABLE "recursosHumanos"."area" (
    "id" int4 NOT NULL DEFAULT nextval('"recursosHumanos".area_id_seq'::regclass),
    "nombre" varchar(100) NOT NULL,
    "descripcion" text,
    "activo" bool NOT NULL DEFAULT true,
    "fecha_creacion" timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "fecha_modificacion" timestamp DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "area_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "area_nombre_unique" UNIQUE ("nombre")
);

-- Tabla de departamentos
CREATE TABLE "recursosHumanos"."departamento" (
    "id" int4 NOT NULL DEFAULT nextval('"recursosHumanos".departamento_id_seq'::regclass),
    "nombre" varchar(100) NOT NULL,
    "descripcion" text,
    "id_area" int4,
    "activo" bool NOT NULL DEFAULT true,
    "fecha_creacion" timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "fecha_modificacion" timestamp DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "departamento_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "departamento_nombre_unique" UNIQUE ("nombre"),
    CONSTRAINT "departamento_area_fkey" FOREIGN KEY ("id_area")
        REFERENCES "recursosHumanos"."area" ("id") ON DELETE SET NULL
);

-- Tabla de puestos
CREATE TABLE "recursosHumanos"."puesto" (
    "id" int4 NOT NULL DEFAULT nextval('"recursosHumanos".puesto_id_seq'::regclass),
    "nombre" varchar(100) NOT NULL,
    "descripcion" text,
    "salario_min" numeric(10,2),
    "salario_max" numeric(10,2),
    "id_departamento" int4,
    "activo" bool NOT NULL DEFAULT true,
    "fecha_creacion" timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "fecha_modificacion" timestamp DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "puesto_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "puesto_nombre_unique" UNIQUE ("nombre"),
    CONSTRAINT "puesto_departamento_fkey" FOREIGN KEY ("id_departamento")
        REFERENCES "recursosHumanos"."departamento" ("id") ON DELETE SET NULL,
    CONSTRAINT "puesto_salarios_check" CHECK ("salario_min" >= 0 AND "salario_max" >= "salario_min")
);

-- Tabla de empleados
CREATE TABLE "recursosHumanos"."empleado" (
    "id" int4 NOT NULL DEFAULT nextval('"recursosHumanos".empleado_id_seq'::regclass),
    "numero_empleado" varchar(20) NOT NULL,
    "nombre" varchar(100) NOT NULL,
    "apellido_paterno" varchar(100) NOT NULL,
    "apellido_materno" varchar(100),
    "fecha_nacimiento" date,
    "fecha_ingreso" date NOT NULL,
    "id_puesto" int4,
    "salario" numeric(10,2),
    "activo" bool NOT NULL DEFAULT true,
    "fecha_creacion" timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "fecha_modificacion" timestamp DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "empleado_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "empleado_numero_unique" UNIQUE ("numero_empleado"),
    CONSTRAINT "empleado_puesto_fkey" FOREIGN KEY ("id_puesto")
        REFERENCES "recursosHumanos"."puesto" ("id") ON DELETE SET NULL,
    CONSTRAINT "empleado_fechas_check" CHECK ("fecha_ingreso" >= "fecha_nacimiento"),
    CONSTRAINT "empleado_salario_check" CHECK ("salario" >= 0)
);

-- =============================================
-- ÍNDICES ADICIONALES (Additional Indexes)
-- =============================================

-- Índices para búsquedas comunes
CREATE INDEX "idx_area_activo" ON "recursosHumanos"."area" ("activo");
CREATE INDEX "idx_departamento_area" ON "recursosHumanos"."departamento" ("id_area");
CREATE INDEX "idx_puesto_departamento" ON "recursosHumanos"."puesto" ("id_departamento");
CREATE INDEX "idx_empleado_puesto" ON "recursosHumanos"."empleado" ("id_puesto");
CREATE INDEX "idx_empleado_activo" ON "recursosHumanos"."empleado" ("activo");
CREATE INDEX "idx_empleado_fecha_ingreso" ON "recursosHumanos"."empleado" ("fecha_ingreso");

-- =============================================
-- COMENTARIOS EN TABLAS (Table Comments)
-- =============================================

COMMENT ON SCHEMA "recursosHumanos" IS 'Esquema para gestión de recursos humanos';
COMMENT ON TABLE "recursosHumanos"."area" IS 'Catálogo de áreas organizacionales';
COMMENT ON TABLE "recursosHumanos"."departamento" IS 'Departamentos pertenecientes a áreas';
COMMENT ON TABLE "recursosHumanos"."puesto" IS 'Puestos de trabajo con información salarial';
COMMENT ON TABLE "recursosHumanos"."empleado" IS 'Información de empleados activos e inactivos';

-- =============================================
-- DATOS DE EJEMPLO (Sample Data)
-- =============================================

-- Insertar área de ejemplo
INSERT INTO "recursosHumanos"."area" ("nombre", "descripcion") VALUES
('Tecnología', 'Área de sistemas y tecnología de la información');

-- Insertar departamento de ejemplo
INSERT INTO "recursosHumanos"."departamento" ("nombre", "descripcion", "id_area") VALUES
('Desarrollo', 'Equipo de desarrollo de software', 1);

-- Insertar puesto de ejemplo
INSERT INTO "recursosHumanos"."puesto" ("nombre", "descripcion", "salario_min", "salario_max", "id_departamento") VALUES
('Desarrollador Senior', 'Desarrollador de software con experiencia', 50000.00, 80000.00, 1);

-- =============================================
-- VERIFICACIÓN FINAL
-- =============================================

DO $$
DECLARE
    schema_count INTEGER;
    table_count INTEGER;
    index_count INTEGER;
BEGIN
    -- Verificar esquema
    SELECT COUNT(*) INTO schema_count
    FROM information_schema.schemata
    WHERE schema_name = 'recursosHumanos';

    -- Verificar tablas
    SELECT COUNT(*) INTO table_count
    FROM information_schema.tables
    WHERE table_schema = 'recursosHumanos';

    -- Verificar índices
    SELECT COUNT(*) INTO index_count
    FROM pg_indexes
    WHERE schemaname = 'recursosHumanos';

    RAISE NOTICE '=== VERIFICACIÓN FINAL ===';
    RAISE NOTICE 'Esquema recursosHumanos: %', CASE WHEN schema_count > 0 THEN 'CREADO' ELSE 'NO EXISTE' END;
    RAISE NOTICE 'Tablas creadas: %', table_count;
    RAISE NOTICE 'Índices creados: %', index_count;
    RAISE NOTICE '=== FIN VERIFICACIÓN ===';
END $$;

-- =============================================
-- FIN DEL ARCHIVO
-- =============================================