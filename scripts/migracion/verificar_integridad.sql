-- Script de verificación de integridad de datos
-- Confirmar creación de objetos y datos

-- Verificar secuencias creadas
SELECT schemaname, sequencename FROM pg_sequences WHERE schemaname = 'recursosHumanos';

-- Verificar tablas creadas
SELECT schemaname, tablename FROM pg_tables WHERE schemaname = 'recursosHumanos';

-- Verificar datos en tablas
SELECT 'area' AS tabla, COUNT(*) AS registros FROM "recursosHumanos"."area"
UNION ALL
SELECT 'aseguradorasDesviadas' AS tabla, COUNT(*) AS registros FROM "recursosHumanos"."aseguradorasDesviadas"
UNION ALL
SELECT 'asistenciaFinSemana' AS tabla, COUNT(*) AS registros FROM "recursosHumanos"."asistenciaFinSemana"
UNION ALL
SELECT 'asistenciaSabado' AS tabla, COUNT(*) AS registros FROM "recursosHumanos"."asistenciaSabado";

-- Verificar que no hay errores (este script se ejecuta después del principal)
SELECT 'Verificación completada exitosamente' AS mensaje;