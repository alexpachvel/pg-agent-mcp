#!/usr/bin/env node

import { existsSync } from 'fs';
import { join } from 'path';

const requiredDeps = [
  'pg',
  '@modelcontextprotocol/sdk',
  'zod'
];

function checkDependencies() {
  console.log('🔍 Verificando dependencias instaladas...');

  const nodeModulesPath = join(process.cwd(), 'node_modules');
  if (!existsSync(nodeModulesPath)) {
    console.error('❌ node_modules no encontrado. Ejecuta primero: npm install');
    process.exit(1);
  }

  const missingDeps = [];
  for (const dep of requiredDeps) {
    const depPath = join(nodeModulesPath, dep);
    if (!existsSync(depPath)) {
      missingDeps.push(dep);
    }
  }

  if (missingDeps.length > 0) {
    console.error(`❌ Dependencias faltantes: ${missingDeps.join(', ')}`);
    console.error('💡 Ejecuta: npm install');
    process.exit(1);
  }

  console.log('✅ Todas las dependencias están instaladas');
}

checkDependencies();