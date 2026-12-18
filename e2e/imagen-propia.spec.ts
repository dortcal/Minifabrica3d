import { expect, test, type Page } from '@playwright/test';
import { readFile } from 'node:fs/promises';

const IMAGENES = new URL('./imagenes/', import.meta.url);
const ruta = (n: string) => new URL(n, IMAGENES).pathname;

async function esperarModelo(page: Page) {
  await page.waitForTimeout(250);
  await expect(page.getByTestId('fabricando')).toHaveCount(0, { timeout: 20_000 });
}

async function parametrosGuardados(page: Page) {
  const [d] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Descargar una copia de mi diseño' }).click()]);
  return JSON.parse(await readFile((await d.path())!, 'utf8')).parametros as Record<string, unknown>;
}

test('llavero con imagen propia: PNG transparente, SVG y JPG, ajustes y descarga', async ({ page }, info) => {
  const errores: string[] = [];
  page.on('console', (m) => { if (m.type() === 'error') errores.push(m.text()); });
  page.on('pageerror', (e) => errores.push(e.message));
  const peticiones: string[] = [];
  page.on('request', (r) => { if (!r.url().startsWith('http://localhost:4173/') && !r.url().startsWith('blob:') && !r.url().startsWith('data:')) peticiones.push(r.url()); });

  await page.goto('./#/crear/llavero');
  await expect(page.getByTestId('semaforo')).toHaveText(/Listo para imprimir/, { timeout: 20_000 });
  await page.getByRole('button', { name: 'Dibujo', exact: true }).click();
  await page.getByRole('radio', { name: 'Mi imagen' }).check();
  await esperarModelo(page);
  // Antes de subir nada: botón grande, ayuda de formatos y aviso tranquilo (se puede descargar igual).
  await expect(page.getByText('Elegir una imagen')).toBeVisible();
  await expect(page.getByTestId('consejo-svg')).toContainText('SVG');
  await expect(page.getByText('Sube una imagen para ponerla en tu pieza.').first()).toBeVisible();
  await page.getByText('¿Qué imagen sale mejor?').click();
  await expect(page.getByText(/PNG con fondo transparente/)).toBeVisible();
  await expect(page.getByText(/La mejor: SVG/)).toBeVisible();
  await page.screenshot({ path: info.outputPath('imagen-sin-subir.png') });

  // PNG con fondo transparente
  await page.getByTestId('subir-imagen').setInputFiles(ruta('gato.png'));
  await expect(page.getByTestId('previa-imagen')).toBeVisible();
  await esperarModelo(page);
  await expect(page.getByTestId('semaforo')).toHaveText(/Listo para imprimir/);
  await expect(page.getByText('Sube una imagen para ponerla en tu pieza.')).toHaveCount(0);
  await page.screenshot({ path: info.outputPath('imagen-gato.png') });
  const p1 = await parametrosGuardados(page);
  expect(p1.icono).toBe('imagen');
  expect(String(p1.imagen)).toMatch(/^pf3dimg1:\d+:\d+:/);

  // «Al revés» y el deslizador cambian lo que se fabrica
  const nivel = page.getByRole('slider', { name: 'Cuánto dibujo' });
  const antes = Number(await nivel.inputValue());
  await page.getByRole('button', { name: 'Más dibujo' }).click();
  await expect(nivel).toHaveValue(String(Math.min(95, antes + 5)));
  await page.getByText('Al revés (el fondo pasa a ser el dibujo)').click();
  await esperarModelo(page);
  await page.screenshot({ path: info.outputPath('imagen-gato-al-reves.png') });
  const p2 = await parametrosGuardados(page);
  expect(p2.imagenAlReves).toBe(true);
  await page.getByText('Al revés (el fondo pasa a ser el dibujo)').click();

  // SVG (solo viewBox) y JPG sin transparencia
  await page.getByTestId('subir-imagen').setInputFiles(ruta('cohete.svg'));
  await esperarModelo(page);
  await expect(page.getByTestId('semaforo')).toHaveText(/Listo para imprimir/);
  const p3 = await parametrosGuardados(page);
  expect(p3.imagen).not.toBe(p1.imagen);
  const [, w3, h3] = String(p3.imagen).split(':').map(Number);
  expect(h3 / w3).toBeGreaterThan(1.3); // el cohete es alto: no se deforma
  await page.screenshot({ path: info.outputPath('imagen-cohete-svg.png') });

  await page.getByTestId('subir-imagen').setInputFiles(ruta('arbol.jpg'));
  await esperarModelo(page);
  await expect(page.getByTestId('semaforo')).toHaveText(/Listo para imprimir/);
  await page.getByRole('radio', { name: 'Donde yo quiera' }).check();
  await esperarModelo(page);
  await expect(page.getByTestId('dibujo-movil')).toBeVisible();
  await page.screenshot({ path: info.outputPath('imagen-arbol-jpg.png') });

  // Un archivo que no es imagen se explica sin romper nada
  await page.getByTestId('subir-imagen').setInputFiles({ name: 'notas.txt', mimeType: 'text/plain', buffer: Buffer.from('hola') });
  await expect(page.getByRole('alert')).toHaveText(/no es una imagen/);

  // Descarga del 3MF con la imagen
  const [d] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: /Descargar 3MF/ }).click()]);
  expect(d.suggestedFilename()).toMatch(/\.3mf$/);

  // Se reabre igual desde «Mis diseños»
  await expect(page.getByTestId('guardado')).toHaveText('Guardado en Mis diseños', { timeout: 10_000 });
  await page.goto('./#/');
  await page.getByRole('link', { name: /Llavero: LUCÍA/ }).first().click();
  await page.getByRole('button', { name: 'Dibujo', exact: true }).click();
  await expect(page.getByTestId('previa-imagen')).toBeVisible();
  await expect(page.getByText('Cambiar la imagen')).toBeVisible();

  expect(peticiones).toEqual([]); // nada sale del equipo
  expect(errores).toEqual([]);
});
