#!/usr/bin/env node

import { execSync } from 'child_process';
import { existsSync } from 'fs';
import { join } from 'path';

console.log('🚀 PG-Agent MCP - Instalación Inteligente');
console.log('==========================================');

// Detectar package manager disponible
function detectPackageManager() {
  const managers = [
    { name: 'bun', lockfile: 'bun.lockb', command: 'bun install' },
    { name: 'pnpm', lockfile: 'pnpm-lock.yaml', command: 'pnpm install' },
    { name: 'yarn', lockfile: 'yarn.lock', command: 'yarn install' },
    { name: 'npm', lockfile: 'package-lock.json', command: 'npm install' }
  ];

  // Verificar si ya existe un lockfile
  for (const manager of managers) {
    if (existsSync(join(process.cwd(), manager.lockfile))) {
      console.log(`📦 Detectado ${manager.name} (lockfile existente)`);
      return manager;
    }
  }

  // Verificar comandos disponibles
  for (const manager of managers) {
    try {
      execSync(`${manager.name} --version`, { stdio: 'pipe' });
      console.log(`📦 Usando ${manager.name} (disponible en el sistema)`);
      return manager;
    } catch (error) {
      // Continuar con el siguiente
    }
  }

  // Fallback a npm
  console.log('📦 Usando npm (por defecto)');
  return managers.find(m => m.name === 'npm');
}

async function setup() {
  try {
    const manager = detectPackageManager();

    console.log(`\n🔧 Ejecutando: ${manager.command}`);
    console.log('⏳ Esto puede tomar unos minutos...\n');

    execSync(manager.command, {
      stdio: 'inherit',
      cwd: process.cwd()
    });

    console.log('\n✅ Instalación completada exitosamente!');
    console.log('🎯 PG-Agent MCP está listo para usar');
    console.log('\n💡 Comandos disponibles:');
    console.log('   npm run dev     - Ejecutar pruebas integrales');
    console.log('   npm run test    - Ejecutar tests');
    console.log('   npm run diagnostico - Diagnosticar esquemas');
    console.log('   npm run limpieza    - Limpiar esquemas');

  } catch (error) {
    console.error('\n❌ Error durante la instalación:', error.message);
    console.log('\n🔧 Soluciones alternativas:');
    console.log('   npm install');
    console.log('   pnpm install');
    console.log('   bun install');
    console.log('   yarn install');
    process.exit(1);
  }
}

setup();