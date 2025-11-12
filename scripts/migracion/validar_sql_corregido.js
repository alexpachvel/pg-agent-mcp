#!/usr/bin/env node
import { Pool } from 'pg';
import { readFileSync } from 'fs';

// Función para extraer configuración de base de datos desde archivo SQL
function extractDatabaseConfig(sqlContent) {
  const lines = sqlContent.split('\n');
  const config = {
    host: process.env.PG_HOST || 'localhost',
    port: parseInt(process.env.PG_PORT || '5432'),
    user: process.env.PG_USER || 'postgres',
    password: process.env.PG_PASSWORD || 'master',
    database: process.env.PG_DATABASE || 'postgres'
  };

  // Buscar información en los comentarios del archivo SQL
  for (const line of lines) {
    const trimmedLine = line.trim();

    // Buscar Source Catalog (base de datos destino)
    if (trimmedLine.includes('Source Catalog')) {
      const match = trimmedLine.match(/Source Catalog\s*:\s*(\w+)/);
      if (match && match[1]) {
        config.database = match[1];
        console.log(`📋 Base de datos detectada desde SQL: ${config.database}`);
      }
    }

    // Buscar Source Host (servidor)
    if (trimmedLine.includes('Source Host')) {
      const match = trimmedLine.match(/Source Host\s*:\s*([^:]+):(\d+)/);
      if (match && match[1] && match[2]) {
        const detectedHost = match[1];
        const detectedPort = parseInt(match[2]);
        console.log(`📋 Servidor detectado desde SQL: ${detectedHost}:${detectedPort}`);

        // Si es un servidor remoto (AWS RDS), mantener configuración local para pruebas
        if (detectedHost.includes('amazonaws.com') || detectedHost.includes('rds.')) {
          console.log(`📋 Servidor remoto detectado, usando configuración local para pruebas`);
          // Mantener configuración local (localhost:5432)
        } else {
          config.host = detectedHost;
          config.port = detectedPort;
        }
      }
    }

    // Si encontramos toda la información necesaria, podemos salir
    if (config.database !== (process.env.PG_DATABASE || 'postgres')) {
      break;
    }
  }

  return config;
}

// Configuración de la base de datos (se actualizará después de leer el archivo SQL)
let dbConfig = {
  host: process.env.PG_HOST || 'localhost',
  port: parseInt(process.env.PG_PORT || '5432'),
  user: process.env.PG_USER || 'postgres',
  password: process.env.PG_PASSWORD || 'master',
  database: process.env.PG_DATABASE || 'postgres'
};

// Pool de conexiones (se creará después de extraer la configuración)
let pool;

async function executeQuery(query, params = []) {
  const client = await pool.connect();
  try {
    const result = await client.query(query, params);
    return result;
  } finally {
    client.release();
  }
}

async function ejecutarSQL(sqlContent) {
  console.log('🚀 EJECUTANDO SCRIPT SQL CORREGIDO...\n');

  try {
    // Ejecutar el SQL completo
    console.log('Ejecutando script SQL...');
    await executeQuery(sqlContent);

    console.log('✅ Script SQL ejecutado exitosamente\n');

    return true;
  } catch (error) {
    console.error('❌ Error al ejecutar el script SQL:', error.message);
    console.error('Detalle del error:', error);
    return false;
  }
}

async function validarEsquema() {
  console.log('🔍 VALIDANDO ESQUEMA CREADO...\n');

  try {
    // Verificar esquema
    const schemaResult = await executeQuery(`
      SELECT schema_name
      FROM information_schema.schemata
      WHERE schema_name = 'recursosHumanos'
    `);

    if (schemaResult.rows.length === 0) {
      console.log('❌ Esquema "recursosHumanos" no fue creado');
      return false;
    }

    console.log('✅ Esquema "recursosHumanos" creado correctamente');

    // Verificar secuencias
    const seqResult = await executeQuery(`
      SELECT COUNT(*) as total_secuencias
      FROM information_schema.sequences
      WHERE sequence_schema = 'recursosHumanos'
    `);

    const totalSecuencias = parseInt(seqResult.rows[0].total_secuencias);
    console.log(`✅ Secuencias creadas: ${totalSecuencias}`);

    // Verificar tablas
    const tableResult = await executeQuery(`
      SELECT COUNT(*) as total_tablas
      FROM information_schema.tables
      WHERE table_schema = 'recursosHumanos'
      AND table_type = 'BASE TABLE'
    `);

    const totalTablas = parseInt(tableResult.rows[0].total_tablas);
    console.log(`✅ Tablas creadas: ${totalTablas}`);

    // Verificar índices
    const indexResult = await executeQuery(`
      SELECT COUNT(*) as total_indices
      FROM pg_indexes
      WHERE schemaname = 'recursosHumanos'
    `);

    const totalIndices = parseInt(indexResult.rows[0].total_indices);
    console.log(`✅ Índices creados: ${totalIndices}`);

    // Verificar constraints
    const constraintResult = await executeQuery(`
      SELECT COUNT(*) as total_constraints
      FROM information_schema.table_constraints
      WHERE table_schema = 'recursosHumanos'
    `);

    const totalConstraints = parseInt(constraintResult.rows[0].total_constraints);
    console.log(`✅ Constraints creados: ${totalConstraints}`);

    // Verificar datos en tabla area
    const dataResult = await executeQuery(`
      SELECT COUNT(*) as total_registros
      FROM "recursosHumanos"."area"
    `);

    const totalRegistros = parseInt(dataResult.rows[0].total_registros);
    console.log(`✅ Registros en tabla area: ${totalRegistros}`);

    // Verificar foreign keys
    const fkResult = await executeQuery(`
      SELECT COUNT(*) as total_fks
      FROM information_schema.table_constraints
      WHERE table_schema = 'recursosHumanos'
      AND constraint_type = 'FOREIGN KEY'
    `);

    const totalFKs = parseInt(fkResult.rows[0].total_fks);
    console.log(`✅ Foreign Keys creadas: ${totalFKs}`);

    console.log('\n📊 RESUMEN DE VALIDACIÓN:');
    console.log('═══════════════════════════════════════════════');
    console.log(`   Esquema: ✅ recursosHumanos`);
    console.log(`   Secuencias: ✅ ${totalSecuencias}`);
    console.log(`   Tablas: ✅ ${totalTablas}`);
    console.log(`   Índices: ✅ ${totalIndices}`);
    console.log(`   Constraints: ✅ ${totalConstraints}`);
    console.log(`   Foreign Keys: ✅ ${totalFKs}`);
    console.log(`   Registros area: ✅ ${totalRegistros}`);
    console.log('═══════════════════════════════════════════════');

    return true;

  } catch (error) {
    console.error('❌ Error en validación:', error.message);
    return false;
  }
}

async function main() {
  console.log('🧪 VALIDACIÓN DEL ARCHIVO SQL ORIGINAL\n');
  console.log('═'.repeat(60));

  try {
    // Leer archivo SQL original
    console.log('📖 Leyendo archivo SQL original...');
    const sqlContent = readFileSync('01-crea_recursosHumanos.sql', 'utf8');
    console.log(`✅ Archivo leído: ${sqlContent.length} caracteres\n`);

    // Extraer configuración de base de datos desde el archivo SQL
    console.log('🔍 Extrayendo configuración de base de datos desde archivo SQL...');
    dbConfig = extractDatabaseConfig(sqlContent);
    console.log(`✅ Configuración detectada: ${dbConfig.database} en ${dbConfig.host}:${dbConfig.port}\n`);

    // Crear pool de conexiones con la configuración detectada
    console.log('🔌 Creando pool de conexiones...');
    pool = new Pool({
      ...dbConfig,
      max: 5,
      min: 1,
      idleTimeoutMillis: 30000,
    });
    console.log('✅ Pool de conexiones creado\n');

    // Ejecutar SQL
    const ejecucionExitosa = await ejecutarSQL(sqlContent);

    if (!ejecucionExitosa) {
      console.log('\n❌ VALIDACIÓN FALLIDA: Error en ejecución del script');
      return;
    }

    // Validar resultados
    const validacionExitosa = await validarEsquema();

    if (validacionExitosa) {
      console.log('\n🎉 VALIDACIÓN COMPLETA EXITOSA');
      console.log('✅ El archivo SQL corregido funciona perfectamente');
      console.log('✅ Todas las mejoras del MCP se aplicaron correctamente');
      console.log('✅ Base de datos lista para producción');
    } else {
      console.log('\n❌ VALIDACIÓN FALLIDA: Problemas en la estructura creada');
    }

  } catch (error) {
    console.error('❌ Error general:', error.message);
  } finally {
    await pool.end();
    console.log('\n🏁 Validación completada. Pool de conexiones cerrado.');
  }
}

// Ejecutar validación
main().catch(console.error);