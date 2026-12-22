// PequeFábrica 3D. © David 2026. Diseñado por David OZC.
// Licencia CC BY-NC-ND 4.0 (Reconocimiento - NoComercial - SinObraDerivada). Uso gratuito en centros educativos.
/**
 * Retrata cada pieza con el motor y el visor de verdad y guarda las tarjetas en src/app/muestras/.
 * Uso: npm run muestras [-- prefijo]   (CHROMIUM_PATH si no hay navegador de Playwright)
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { chromium } from '@playwright/test';
import { createServer } from 'vite';

const DESTINO = new URL('../src/app/muestras/', import.meta.url);
const prefijo = process.argv[2] ?? '';
mkdirSync(DESTINO, { recursive: true });

const servidor = await createServer({ server: { port: 5198, strictPort: false }, logLevel: 'error' });
await servidor.listen();
const navegador = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined });
try {
  const pagina = await navegador.newPage();
  await pagina.goto(`${servidor.resolvedUrls.local[0]}herramientas/muestras.html`);
  await pagina.waitForFunction(() => window.dibujar, null, { timeout: 60_000 });
  const lista = (await pagina.evaluate(() => window.MUESTRAS)).filter((m) => m.archivo.startsWith(prefijo));
  let bytes = 0;
  for (const m of lista) {
    const { imagen, informe } = await pagina.evaluate((x) => window.dibujar(x), m);
    if (!imagen || !informe.imprimible) throw new Error(`${m.archivo}: ${informe.avisos.map((a) => a.codigo).join(', ')}`);
    const datos = Buffer.from(imagen.split(',')[1], 'base64');
    writeFileSync(new URL(`${m.archivo}.webp`, DESTINO), datos);
    bytes += datos.length;
  }
  console.log(`${lista.length} tarjetas, ${Math.round(bytes / 1024)} KB en src/app/muestras/`);
} finally {
  await navegador.close();
  await servidor.close();
}
