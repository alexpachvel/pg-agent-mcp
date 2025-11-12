#!/usr/bin/env node
import { Pool } from 'pg';

// Configuración de la base de datos
const dbConfig = {
  host: process.env.PG_HOST || 'localhost',
  port: parseInt(process.env.PG_PORT || '5432'),
  user: process.env.PG_USER || 'postgres',
  password: process.env.PG_PASSWORD || 'master',
  database: process.env.PG_DATABASE || 'postgres',
};

// Crear pool de conexiones
const pool = new Pool({
  ...dbConfig,
  max: 5,
  min: 1,
  idleTimeoutMillis: 10000,
});

async function executeQuery(query, params = []) {
  const client = await pool.connect();
  try {
    const result = await client.query(query, params);
    return result;
  } finally {
    client.release();
  }
}

async function buscarEsquemasDemo() {
  console.log('🔍 Buscando esquemas que comiencen con "demo_mcp_schema*"...\n');

  try {
    const result = await executeQuery(`
      SELECT schema_name
      FROM information_schema.schemata
      WHERE schema_name LIKE 'demo_mcp_schema%'
      ORDER BY schema_name
    `);

    const esquemas = result.rows.map(row => row.schema_name);

    if (esquemas.length === 0) {
      console.log('ℹ️ No se encontraron esquemas que comiencen con "demo_mcp_schema*"\n');
      return [];
    }

    console.log(`📋 Esquemas encontrados (${esquemas.length}):`);
    esquemas.forEach((esquema, index) => {
      console.log(`   ${index + 1}. ${esquema}`);
    });
    console.log('');

    return esquemas;
  } catch (error) {
    console.error('❌ Error al buscar esquemas:', error.message);
    return [];
  }
}

async function eliminarEsquemas(esquemas) {
  console.log('🗑️ Eliminando esquemas...\n');

  let eliminados = 0;
  let errores = 0;

  for (const esquema of esquemas) {
    try {
      console.log(`Eliminando esquema: ${esquema}...`);
      await executeQuery(`DROP SCHEMA ${esquema} CASCADE`);

      console.log(`✅ Esquema ${esquema} eliminado correctamente`);
      eliminados++;
    } catch (error) {
      console.error(`❌ Error al eliminar ${esquema}: ${error.message}`);
      errores++;
    }
  }

  console.log(`\n📊 Resumen de eliminacion:`);
  console.log(`   ✅ Esquemas eliminados: ${eliminados}`);
  console.log(`   ❌ Errores: ${errores}`);
  console.log(`   📈 Tasa de exito: ${((eliminados / esquemas.length) * 100).toFixed(1)}%`);
}

async function verificarLimpieza() {
  console.log('\n🔍 Verificando que los esquemas fueron eliminados...\n');

  try {
    const result = await executeQuery(`
      SELECT schema_name
      FROM information_schema.schemata
      WHERE schema_name LIKE 'demo_mcp_schema%'
    `);

    const esquemasRestantes = result.rows.length;

    if (esquemasRestantes === 0) {
      console.log('✅ VERIFICACION EXITOSA: Todos los esquemas demo_mcp_schema* han sido eliminados');
    } else {
      console.log(`⚠️ VERIFICACION PARCIAL: Quedan ${esquemasRestantes} esquemas sin eliminar`);
      result.rows.forEach(row => {
        console.log(`   - ${row.schema_name}`);
      });
    }
  } catch (error) {
    console.error('❌ Error en verificacion:', error.message);
  }
}

async function main() {
  console.log('🚀 INICIANDO LIMPIEZA DE ESQUEMAS DEMO_MCP_SCHEMA*\n');
  console.log('='.repeat(60));

  try {
    // 1. Buscar esquemas
    const esquemas = await buscarEsquemasDemo();

    if (esquemas.length === 0) {
      console.log('ℹ️ No hay esquemas que limpiar. Operacion completada.');
      return;
    }

    // 2. Confirmar eliminacion
    console.log('⚠️ ATENCION: Se eliminaran los siguientes esquemas con CASCADE:');
    esquemas.forEach(esquema => console.log(`   - ${esquema}`));
    console.log('\n¿Continuar con la eliminacion? (Esta operacion no se puede deshacer)\n');

    // 3. Eliminar esquemas
    await eliminarEsquemas(esquemas);

    // 4. Verificar limpieza
    await verificarLimpieza();

  } catch (error) {
    console.error('❌ Error general:', error.message);
  } finally {
    await pool.end();
    console.log('\n🏁 Operacion de limpieza completada.');
  }
}

// Ejecutar limpieza
main().catch(console.error);