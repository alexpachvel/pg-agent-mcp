-- Script de limpieza completa del esquema recursosHumanos
-- Elimina el esquema y todos sus objetos

DROP SCHEMA IF EXISTS "recursosHumanos" CASCADE;

-- Verificación
SELECT 'Esquema recursosHumanos eliminado exitosamente' AS mensaje;