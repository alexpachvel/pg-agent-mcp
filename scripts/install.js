#!/usr/bin/env node

import { execSync } from 'child_process';

console.log('📦 PG-Agent MCP - Instalador Universal');
console.log('======================================');

const packageManagers = [
  {
    name: 'bun',
    command: 'bun install',
    check: 'bun --version'
  },
  {
    name: 'pnpm',
    command: 'pnpm install',
    check: 'pnpm --version'
  },
  {
    name: 'yarn',
    command: 'yarn install',
    check: 'yarn --version'
  },
  {
    name: 'npm',
    command: 'npm install',
    check: 'npm --version'
  }
];

function checkCommand(command) {
  try {
    execSync(command, { stdio: 'pipe' });
    return true;
  } catch {
    return false;
  }
}

function install(manager) {
  console.log(`\n🔧 Instalando con ${manager.name}...`);
  console.log(`💡 Comando: ${manager.command}`);
  console.log('⏳ Instalando dependencias...\n');

  try {
    execSync(manager.command, {
      stdio: 'inherit',
      cwd: process.cwd()
    });

    console.log('\n✅ Instalación completada exitosamente!');
    console.log('🎯 PG-Agent MCP está listo para usar');
    console.log('\n📚 Comandos disponibles:');
    console.log('   npm run dev        - Ejecutar pruebas integrales');
    console.log('   npm run test       - Ejecutar tests');
    console.log('   npm run diagnostico - Diagnosticar esquemas');
    console.log('   npm run limpieza   - Limpiar esquemas');

  } catch (error) {
    console.error(`\n❌ Error instalando con ${manager.name}:`, error.message);
    console.log('\n🔄 Intentando con el siguiente package manager...');
    return false;
  }
  return true;
}

async function main() {
  console.log('🔍 Detectando package manager disponible...\n');

  for (const manager of packageManagers) {
    if (checkCommand(manager.check)) {
      console.log(`✅ ${manager.name} está disponible`);
      if (install(manager)) {
        return;
      }
    } else {
      console.log(`❌ ${manager.name} no está disponible`);
    }
  }

  console.error('\n❌ No se pudo instalar con ningún package manager');
  console.log('💡 Asegúrate de tener instalado Node.js y al menos uno de: npm, yarn, pnpm, bun');
  process.exit(1);
}

main();