#!/usr/bin/env node
// Hook PreToolUse de los agentes: solo deja escribir dentro de las rutas pasadas como argumento.
// Sale con 2 para bloquear, tambien ante cualquier error.
import { readFileSync, realpathSync } from 'node:fs';
import path from 'node:path';

const bloquear = (motivo) => {
  process.stderr.write(`Escritura bloqueada: ${motivo}\n`);
  process.exit(2);
};

// Resuelve enlaces simbolicos del tramo que ya existe; lo que todavia no existe se agrega tal cual.
function real(ruta) {
  try {
    return realpathSync(ruta);
  } catch (error) {
    if (error.code !== 'ENOENT') throw error;
    const padre = path.dirname(ruta);
    if (padre === ruta) throw error;
    return path.join(real(padre), path.basename(ruta));
  }
}

try {
  const permitidas = process.argv.slice(2);
  if (permitidas.length === 0) bloquear('el hook no recibio rutas permitidas');

  const evento = JSON.parse(readFileSync(0, 'utf8'));
  const destino = evento?.tool_input?.file_path ?? evento?.tool_input?.notebook_path;
  if (typeof destino !== 'string' || destino === '') bloquear('no se pudo saber que archivo se escribe');

  const raiz = real(process.env.CLAUDE_PROJECT_DIR || evento.cwd || process.cwd());
  const objetivo = real(path.resolve(raiz, destino));

  const dentro = permitidas.some((permitida) => {
    const rel = path.relative(path.resolve(raiz, permitida), objetivo);
    return rel === '' || (!rel.startsWith('..') && !path.isAbsolute(rel));
  });
  if (!dentro) bloquear(`${destino} esta fuera de: ${permitidas.join(', ')}`);

  process.exit(0);
} catch (error) {
  bloquear(`error en el hook (${error.message})`);
}
