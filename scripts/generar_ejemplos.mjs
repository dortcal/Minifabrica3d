/**
 * Convierte los dibujos de src/plantillas/dibujo/ejemplos/*.svg en src/plantillas/dibujo/ejemplos.ts,
 * con la misma lectura que usa la app (leerFigura) dentro de un navegador real.
 * Uso, después de cambiar un SVG: node scripts/generar_ejemplos.mjs
 */
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createServer } from 'vite';
import { chromium } from '@playwright/test';

const carpeta = new URL('../src/plantillas/dibujo/ejemplos/', import.meta.url);
const servidor = await createServer({ server: { port: 5199 }, logLevel: 'error' });
await servidor.listen();
const navegador = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined });
const pagina = await navegador.newPage();
await pagina.goto('http://localhost:5199/');
const lineas = [];
for (const archivo of readdirSync(carpeta).filter((f) => f.endsWith('.svg')).sort()) {
  const r = await pagina.evaluate(async ([texto, nombre]) => {
    const { leerFigura } = await import('/src/app/editor/leerFigura.ts');
    return leerFigura(new File([texto], nombre, { type: 'image/svg+xml' }));
  }, [readFileSync(new URL(archivo, carpeta), 'utf8'), archivo]);
  console.log(archivo, r.codigo.length, 'caracteres', r.codigo.split(':').slice(1, 4).join(' '), r.alturas, r.segundo, r.rellenar);
  lineas.push(`  ${archivo.replace('.svg', '')}: ${JSON.stringify(r).replace(/"(\w+)":/g, ' $1: ').replace(/"/g, "'").replace(/}$/, ' }')},`);
}
await navegador.close();
await servidor.close();
writeFileSync(new URL('../ejemplos.ts', carpeta), `// PequeFábrica 3D. © David 2026. Diseñado por David OZC.
// Licencia CC BY-NC-ND 4.0 (Reconocimiento - NoComercial - SinObraDerivada). Uso gratuito en centros educativos.
/** GENERADO por scripts/generar_ejemplos.mjs a partir de ejemplos/*.svg (dibujos propios). No editar a mano. */
export const EJEMPLOS = {
${lineas.join('\n')}
} as const;
export type EjemploId = keyof typeof EJEMPLOS;
`);
