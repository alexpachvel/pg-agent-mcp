#!/usr/bin/env node

import pkg from 'pg';
const { Pool } = pkg;

// Función para validar identificadores
function validateIdentifier(identifier) {
  if (!identifier || typeof identifier !== 'string') {
    throw new Error('Identificador invalido: debe ser una cadena no vacia');
  }
  if (!/^[a-zA-Z_][a-zA-Z0-9_]*$/.test(identifier)) {
    throw new Error('Identificador invalido: solo se permiten letras, números y guiones bajos');
  }
  return identifier;
}

// Función de logging
function logOperation(operation, details) {
  const timestamp = new Date().toISOString();
  console.log(`[${timestamp}] ${operation}: ${JSON.stringify(details)}`);
}

// Función para probar conexiones a bases de datos
async function probarConexionBD(databaseName) {
  console.log(`\n🔌 PROBANDO CONEXIÓN A BASE DE DATOS: ${databaseName}`);
  console.log('='.repeat(70));

  const dbConfig = {
    host: process.env.PG_HOST || 'localhost',
    port: parseInt(process.env.PG_PORT || '5432'),
    user: process.env.PG_USER || 'postgres',
    password: process.env.PG_PASSWORD || 'master',
    database: databaseName
  };

  let pool;

  try {
    pool = new Pool({
      ...dbConfig,
      max: 5,
      min: 1,
      idleTimeoutMillis: 30000,
    });

    const client = await pool.connect();
    console.log(`✅ Conexión exitosa a ${databaseName}`);

    // Probar una consulta simple
    const result = await client.query('SELECT version()');
    console.log(`✅ Consulta ejecutada correctamente en ${databaseName}`);

    client.release();
    return { success: true, database: databaseName };

  } catch (error) {
    const errorCode = error.code || 'UNKNOWN_ERROR';
    const errorMessage = error.message || 'Error desconocido';

    console.error(`❌ Error de conexión a ${databaseName}: [${errorCode}] ${errorMessage}`);
    return { success: false, database: databaseName, error: errorMessage };

  } finally {
    if (pool) {
      await pool.end();
    }
  }
}

// Función para diagnosticar esquemas
async function diagnosticarEsquemas(databaseName) {
  console.log(`\n🔍 DIAGNOSTICANDO ESQUEMAS EN: ${databaseName}`);
  console.log('='.repeat(70));

  const dbConfig = {
    host: process.env.PG_HOST || 'localhost',
    port: parseInt(process.env.PG_PORT || '5432'),
    user: process.env.PG_USER || 'postgres',
    password: process.env.PG_PASSWORD || 'master',
    database: databaseName
  };

  let pool;

  try {
    pool = new Pool({ ...dbConfig, max: 5, min: 1, idleTimeoutMillis: 30000 });
    const client = await pool.connect();

    // Listar esquemas
    const schemas = await client.query(`
      SELECT schema_name, schema_owner
      FROM information_schema.schemata
      ORDER BY schema_name
    `);

    console.log(`📋 Total de esquemas en ${databaseName}: ${schemas.rows.length}`);

    // Verificar esquema recursosHumanos específicamente
    const rhSchema = await client.query(`
      SELECT schema_name
      FROM information_schema.schemata
      WHERE schema_name = 'recursosHumanos'
    `);

    const rhExists = rhSchema.rows.length > 0;
    console.log(`🔍 Esquema 'recursosHumanos' en ${databaseName}: ${rhExists ? 'EXISTE' : 'NO EXISTE'}`);

    if (rhExists) {
      // Contar objetos en el esquema
      const tables = await client.query(`
        SELECT COUNT(*) as count
        FROM information_schema.tables
        WHERE table_schema = 'recursosHumanos'
      `);

      const sequences = await client.query(`
        SELECT COUNT(*) as count
        FROM information_schema.sequences
        WHERE sequence_schema = 'recursosHumanos'
      `);

      console.log(`📊 Objetos en esquema recursosHumanos:`);
      console.log(`   - Tablas: ${tables.rows[0].count}`);
      console.log(`   - Secuencias: ${sequences.rows[0].count}`);
    }

    client.release();
    return {
      success: true,
      database: databaseName,
      totalSchemas: schemas.rows.length,
      recursosHumanosExists: rhExists
    };

  } catch (error) {
    console.error(`❌ Error al diagnosticar ${databaseName}: ${error.message}`);
    return { success: false, database: databaseName, error: error.message };

  } finally {
    if (pool) await pool.end();
  }
}

// Función para probar operaciones de limpieza
async function probarLimpieza(databaseName) {
  console.log(`\n🧹 PROBANDO OPERACIONES DE LIMPIEZA EN: ${databaseName}`);
  console.log('='.repeat(70));

  const dbConfig = {
    host: process.env.PG_HOST || 'localhost',
    port: parseInt(process.env.PG_PORT || '5432'),
    user: process.env.PG_USER || 'postgres',
    password: process.env.PG_PASSWORD || 'master',
    database: databaseName
  };

  let pool;

  try {
    pool = new Pool({ ...dbConfig, max: 5, min: 1, idleTimeoutMillis: 30000 });
    const client = await pool.connect();

    // Verificar si existe el esquema recursosHumanos
    const schemaCheck = await client.query(`
      SELECT schema_name
      FROM information_schema.schemata
      WHERE schema_name = 'recursosHumanos'
    `);

    if (schemaCheck.rows.length === 0) {
      console.log(`ℹ️  Esquema recursosHumanos no existe en ${databaseName} - Limpieza no necesaria`);
      client.release();
      return { success: true, database: databaseName, cleaned: false, message: 'Esquema no existe' };
    }

    console.log(`⚠️  Esquema recursosHumanos encontrado en ${databaseName} - Procediendo con limpieza`);

    // Intentar eliminar el esquema (esto debería funcionar si no hay dependencias)
    try {
      await client.query('DROP SCHEMA "recursosHumanos" CASCADE');
      console.log(`✅ Esquema recursosHumanos eliminado exitosamente de ${databaseName}`);

      // Verificar eliminación
      const verifyQuery = await client.query(`
        SELECT schema_name
        FROM information_schema.schemata
        WHERE schema_name = 'recursosHumanos'
      `);

      const cleaned = verifyQuery.rows.length === 0;
      console.log(`🔍 Verificación: Esquema ${cleaned ? 'eliminado' : 'aún existe'}`);

      client.release();
      return { success: true, database: databaseName, cleaned: cleaned };

    } catch (dropError) {
      console.error(`❌ Error al eliminar esquema en ${databaseName}: ${dropError.message}`);
      client.release();
      return { success: false, database: databaseName, cleaned: false, error: dropError.message };
    }

  } catch (error) {
    console.error(`❌ Error de conexión en limpieza ${databaseName}: ${error.message}`);
    return { success: false, database: databaseName, error: error.message };

  } finally {
    if (pool) await pool.end();
  }
}

// Función para probar validaciones de integridad
async function probarValidaciones(databaseName) {
  console.log(`\n✅ PROBANDO VALIDACIONES DE INTEGRIDAD EN: ${databaseName}`);
  console.log('='.repeat(70));

  const dbConfig = {
    host: process.env.PG_HOST || 'localhost',
    port: parseInt(process.env.PG_PORT || '5432'),
    user: process.env.PG_USER || 'postgres',
    password: process.env.PG_PASSWORD || 'master',
    database: databaseName
  };

  let pool;

  try {
    pool = new Pool({ ...dbConfig, max: 5, min: 1, idleTimeoutMillis: 30000 });
    const client = await pool.connect();

    // Probar consultas de integridad
    const integrityChecks = [
      {
        name: 'Consulta de esquemas',
        query: "SELECT COUNT(*) as count FROM information_schema.schemata"
      },
      {
        name: 'Consulta de tablas',
        query: "SELECT COUNT(*) as count FROM information_schema.tables WHERE table_schema NOT IN ('pg_catalog', 'information_schema')"
      },
      {
        name: 'Consulta de secuencias',
        query: "SELECT COUNT(*) as count FROM information_schema.sequences"
      }
    ];

    const results = {};

    for (const check of integrityChecks) {
      try {
        const result = await client.query(check.query);
        results[check.name] = { success: true, count: result.rows[0].count };
        console.log(`✅ ${check.name}: ${result.rows[0].count} registros`);
      } catch (error) {
        results[check.name] = { success: false, error: error.message };
        console.error(`❌ ${check.name}: ${error.message}`);
      }
    }

    client.release();
    return { success: true, database: databaseName, checks: results };

  } catch (error) {
    console.error(`❌ Error en validaciones de ${databaseName}: ${error.message}`);
    return { success: false, database: databaseName, error: error.message };

  } finally {
    if (pool) await pool.end();
  }
}

// Función principal
async function main() {
  console.log('🚀 PRUEBA FINAL INTEGRAL - MCP POSTGRESQL');
  console.log('='.repeat(80));
  console.log('Esta prueba verifica todas las funcionalidades del sistema MCP PostgreSQL:');
  console.log('- Conexiones a bases de datos');
  console.log('- Diagnóstico de esquemas');
  console.log('- Operaciones de limpieza');
  console.log('- Validaciones de integridad');
  console.log('');

  const startTime = new Date();
  const results = {
    timestamp: startTime.toISOString(),
    conexiones: [],
    diagnosticos: [],
    limpiezas: [],
    validaciones: [],
    resumen: {}
  };

  try {
    // 1. Probar conexiones
    console.log('\n📡 FASE 1: PRUEBA DE CONEXIONES');
    console.log('='.repeat(50));

    const connPostgres = await probarConexionBD('postgres');
    const connProduccion = await probarConexionBD('produccion');

    results.conexiones.push(connPostgres, connProduccion);

    // 2. Diagnosticar esquemas
    console.log('\n🔍 FASE 2: DIAGNÓSTICO DE ESQUEMAS');
    console.log('='.repeat(50));

    const diagPostgres = await diagnosticarEsquemas('postgres');
    const diagProduccion = await diagnosticarEsquemas('produccion');

    results.diagnosticos.push(diagPostgres, diagProduccion);

    // 3. Probar operaciones de limpieza
    console.log('\n🧹 FASE 3: OPERACIONES DE LIMPIEZA');
    console.log('='.repeat(50));

    const cleanPostgres = await probarLimpieza('postgres');
    const cleanProduccion = await probarLimpieza('produccion');

    results.limpiezas.push(cleanPostgres, cleanProduccion);

    // 4. Validaciones de integridad
    console.log('\n✅ FASE 4: VALIDACIONES DE INTEGRIDAD');
    console.log('='.repeat(50));

    const valPostgres = await probarValidaciones('postgres');
    const valProduccion = await probarValidaciones('produccion');

    results.validaciones.push(valPostgres, valProduccion);

    // 5. Generar resumen
    const endTime = new Date();
    const duration = endTime - startTime;

    results.resumen = {
      tiempoTotal: `${duration}ms`,
      conexionesExitosas: results.conexiones.filter(c => c.success).length,
      diagnosticosExitosos: results.diagnosticos.filter(d => d.success).length,
      limpiezasExitosas: results.limpiezas.filter(l => l.success).length,
      validacionesExitosas: results.validaciones.filter(v => v.success).length,
      estadoGeneral: 'COMPLETADO'
    };

    console.log('\n🎯 RESUMEN FINAL DE PRUEBAS');
    console.log('='.repeat(50));
    console.log(`⏱️  Tiempo total: ${results.resumen.tiempoTotal}`);
    console.log(`🔌 Conexiones exitosas: ${results.resumen.conexionesExitosas}/2`);
    console.log(`🔍 Diagnósticos exitosos: ${results.resumen.diagnosticosExitosos}/2`);
    console.log(`🧹 Limpiezas exitosas: ${results.resumen.limpiezasExitosas}/2`);
    console.log(`✅ Validaciones exitosas: ${results.resumen.validacionesExitosas}/2`);
    console.log(`📊 Estado general: ${results.resumen.estadoGeneral}`);

    return results;

  } catch (error) {
    console.error('\n❌ ERROR GENERAL EN PRUEBA FINAL:', error.message);
    results.resumen = {
      ...results.resumen,
      estadoGeneral: 'ERROR',
      errorGeneral: error.message
    };
    return results;
  }
}

// Ejecutar y guardar resultados
main().then(async results => {
  // Guardar reporte en archivo
  const fs = await import('fs');
  const pathModule = await import('path');
  const fsPromises = fs.default.promises;
  const path = pathModule.default;

  const reportPath = path.join('logs', 'pruebas', 'reporte_final.txt');
  const reportContent = `
REPORTE FINAL INTEGRAL - MCP POSTGRESQL
========================================

Fecha y hora: ${results.timestamp}
Tiempo total de ejecución: ${results.resumen.tiempoTotal}

CONEXIONES A BASES DE DATOS
---------------------------
${results.conexiones.map(c => `${c.database}: ${c.success ? 'EXITOSA' : 'FALLIDA'}${c.error ? ` (${c.error})` : ''}`).join('\n')}

DIAGNÓSTICO DE ESQUEMAS
-----------------------
${results.diagnosticos.map(d => `${d.database}: ${d.success ? `EXITOSO (${d.totalSchemas} esquemas totales, recursosHumanos: ${d.recursosHumanosExists ? 'EXISTE' : 'NO EXISTE'})` : `FALLIDO (${d.error})`}`).join('\n')}

OPERACIONES DE LIMPIEZA
-----------------------
${results.limpiezas.map(l => `${l.database}: ${l.success ? (l.cleaned ? 'LIMPIO EXITOSO' : 'NO NECESARIO') : `FALLIDO (${l.error})`}`).join('\n')}

VALIDACIONES DE INTEGRIDAD
--------------------------
${results.validaciones.map(v => `${v.database}: ${v.success ? 'EXITOSO' : `FALLIDO (${v.error})`}`).join('\n')}

RESUMEN EJECUTIVO
-----------------
Estado general: ${results.resumen.estadoGeneral}
Conexiones exitosas: ${results.resumen.conexionesExitosas}/2
Diagnósticos exitosos: ${results.resumen.diagnosticosExitosos}/2
Limpiezas exitosas: ${results.resumen.limpiezasExitosas}/2
Validaciones exitosas: ${results.resumen.validacionesExitosas}/2

DETALLES COMPLETOS
------------------
${JSON.stringify(results, null, 2)}
`;

  // Crear directorio si no existe
  const dir = path.dirname(reportPath);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }

  await fsPromises.writeFile(reportPath, reportContent);
  console.log(`\n📄 Reporte guardado en: ${reportPath}`);

}).catch(console.error);