#!/usr/bin/env node

import pkg from 'pg';
const { Pool } = pkg;

// Función para diagnosticar esquemas en una base de datos
async function diagnosticarEsquemas(databaseName) {
  console.log(`\n🔍 DIAGNOSTICO DE ESQUEMAS EN BASE DE DATOS: ${databaseName}`);
  console.log('='.repeat(70));

  // Configuración de conexión
  const dbConfig = {
    host: process.env.PG_HOST || 'localhost',
    port: parseInt(process.env.PG_PORT || '5432'),
    user: process.env.PG_USER || 'postgres',
    password: process.env.PG_PASSWORD || 'master',
    database: databaseName
  };

  let pool;

  try {
    // Crear pool de conexiones
    console.log(`Conectando a base de datos: ${databaseName}...`);
    pool = new Pool({
      ...dbConfig,
      max: 5,
      min: 1,
      idleTimeoutMillis: 30000,
    });

    // Verificar conexión
    const client = await pool.connect();
    console.log(`Conexion exitosa a ${databaseName}`);

    // Listar TODOS los esquemas
    console.log(`\nListando TODOS los esquemas en ${databaseName}:`);
    const allSchemas = await client.query(`
      SELECT schema_name, schema_owner
      FROM information_schema.schemata
      ORDER BY schema_name
    `);

    console.log(`Total de esquemas encontrados: ${allSchemas.rows.length}`);
    allSchemas.rows.forEach(row => {
      console.log(`  - ${row.schema_name} (owner: ${row.schema_owner})`);
    });

    // Buscar específicamente esquemas relacionados con recursosHumanos
    console.log(`\nBuscando esquemas relacionados con 'recursoshumanos':`);
    const rhSchemas = await client.query(`
      SELECT schema_name, schema_owner
      FROM information_schema.schemata
      WHERE LOWER(schema_name) LIKE '%recursoshumanos%'
      ORDER BY schema_name
    `);

    if (rhSchemas.rows.length > 0) {
      console.log(`Esquemas encontrados: ${rhSchemas.rows.length}`);
      rhSchemas.rows.forEach(row => {
        console.log(`  - ${row.schema_name} (owner: ${row.schema_owner})`);
      });
    } else {
      console.log(`No se encontraron esquemas relacionados con 'recursoshumanos'`);
    }

    // Verificar si existe exactamente 'recursosHumanos'
    console.log(`\nVerificando existencia exacta del esquema 'recursosHumanos':`);
    const exactSchema = await client.query(`
      SELECT schema_name
      FROM information_schema.schemata
      WHERE schema_name = 'recursosHumanos'
    `);

    if (exactSchema.rows.length > 0) {
      console.log(`SI existe el esquema 'recursosHumanos'`);
    } else {
      console.log(`NO existe el esquema 'recursosHumanos'`);
    }

    // Listar objetos en el esquema recursosHumanos si existe
    if (exactSchema.rows.length > 0) {
      console.log(`\nObjetos en el esquema 'recursosHumanos':`);

      // Tablas
      const tables = await client.query(`
        SELECT table_name
        FROM information_schema.tables
        WHERE table_schema = 'recursosHumanos'
        ORDER BY table_name
      `);
      console.log(`Tablas: ${tables.rows.length}`);
      tables.rows.forEach(row => {
        console.log(`  - ${row.table_name}`);
      });

      // Secuencias
      const sequences = await client.query(`
        SELECT sequence_name
        FROM information_schema.sequences
        WHERE sequence_schema = 'recursosHumanos'
        ORDER BY sequence_name
      `);
      console.log(`Secuencias: ${sequences.rows.length}`);
      sequences.rows.forEach(row => {
        console.log(`  - ${row.sequence_name}`);
      });

      // Funciones
      const functions = await client.query(`
        SELECT routine_name
        FROM information_schema.routines
        WHERE routine_schema = 'recursosHumanos'
        AND routine_type = 'FUNCTION'
        ORDER BY routine_name
      `);
      console.log(`Funciones: ${functions.rows.length}`);
      functions.rows.forEach(row => {
        console.log(`  - ${row.routine_name}`);
      });
    }

    client.release();

  } catch (error) {
    const errorCode = error.code || 'UNKNOWN_ERROR';
    const errorMessage = error.message || 'Error desconocido';

    console.error(`Error al diagnosticar ${databaseName}: [${errorCode}] ${errorMessage}`);

    // No relanzar el error, continuar con la siguiente BD
  } finally {
    if (pool) {
      await pool.end();
      console.log(`Pool de conexiones cerrado para ${databaseName}`);
    }
  }
}

// Función principal
async function main() {
  console.log('🔍 DIAGNOSTICO COMPLETO DE ESQUEMAS');
  console.log('='.repeat(70));
  console.log('Este script diagnosticara los esquemas en las siguientes bases de datos:');
  console.log('- postgres');
  console.log('- produccion');
  console.log('');

  try {
    // Diagnosticar postgres
    await diagnosticarEsquemas('postgres');

    // Diagnosticar produccion
    await diagnosticarEsquemas('produccion');

    console.log('\n🎯 DIAGNOSTICO COMPLETADO');
    console.log('='.repeat(70));

  } catch (error) {
    console.error('\nERROR GENERAL:', error.message);
    process.exit(1);
  }
}

// Ejecutar si se llama directamente
main().catch(console.error);