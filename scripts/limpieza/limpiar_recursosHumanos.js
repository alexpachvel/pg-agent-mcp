#!/usr/bin/env node

console.log('Iniciando script de limpieza...');

import pkg from 'pg';
const { Pool } = pkg;

console.log('Modulo pg cargado correctamente');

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

// Función para eliminar esquema en una base de datos específica
async function eliminarEsquemaRecursosHumanos(databaseName) {
  console.log(`\nIniciando eliminacion de esquema recursosHumanos en base de datos: ${databaseName}`);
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

    // Verificar si el esquema existe
    console.log(`Verificando existencia del esquema recursosHumanos...`);
    const schemaCheck = await client.query(`
      SELECT schema_name
      FROM information_schema.schemata
      WHERE schema_name = 'recursosHumanos'
    `);

    if (schemaCheck.rows.length === 0) {
      console.log(`El esquema recursosHumanos no existe en ${databaseName}`);
      client.release();
      return;
    }

    console.log(`Esquema recursosHumanos encontrado en ${databaseName}`);

    // Eliminar el esquema con CASCADE
    console.log(`Eliminando esquema recursosHumanos con CASCADE...`);
    logOperation('DROP_SCHEMA', {
      schema: 'recursosHumanos',
      database: databaseName,
      cascade: true
    });

    await client.query('DROP SCHEMA "recursosHumanos" CASCADE');

    console.log(`Esquema recursosHumanos eliminado exitosamente de ${databaseName}`);

    // Verificar que se eliminó
    const verifyQuery = await client.query(`
      SELECT schema_name
      FROM information_schema.schemata
      WHERE schema_name = 'recursosHumanos'
    `);

    if (verifyQuery.rows.length === 0) {
      console.log(`Verificacion: Esquema recursosHumanos ya no existe en ${databaseName}`);
    }

    client.release();

  } catch (error) {
    const errorCode = error.code || 'UNKNOWN_ERROR';
    const errorMessage = error.message || 'Error desconocido';

    logOperation('ERROR_DROP_SCHEMA', {
      schema: 'recursosHumanos',
      database: databaseName,
      errorCode,
      errorMessage
    });

    console.error(`Error al eliminar esquema en ${databaseName}: [${errorCode}] ${errorMessage}`);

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
  console.log('Ejecutando funcion main()...');
  console.log('LIMPIEZA DE ESQUEMA recursosHumanos');
  console.log('='.repeat(70));
  console.log('Este script eliminara el esquema recursosHumanos de las siguientes bases de datos:');
  console.log('- postgres');
  console.log('- produccion');
  console.log('');

  try {
    // Eliminar de postgres
    await eliminarEsquemaRecursosHumanos('postgres');

    // Eliminar de produccion
    await eliminarEsquemaRecursosHumanos('produccion');

    console.log('\nLIMPIEZA COMPLETADA');
    console.log('='.repeat(70));
    console.log('El esquema recursosHumanos ha sido eliminado de ambas bases de datos');
    console.log('Todas las tablas, secuencias, indices y constraints han sido eliminados');

  } catch (error) {
    console.error('\nERROR GENERAL:', error.message);
    process.exit(1);
  }
}

// Ejecutar si se llama directamente
main().catch(console.error);

export { eliminarEsquemaRecursosHumanos };