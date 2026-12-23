import { expect, test, type Page } from '@playwright/test';
import { readFile } from 'node:fs/promises';

const ruta = (n: string) => new URL(n, new URL('./imagenes/', import.meta.url)).pathname;

async function esperarModelo(page: Page) {
  await page.waitForTimeout(250);
  await expect(page.getByTestId('fabricando')).toHaveCount(0, { timeout: 20_000 });
}
const paso = (page: Page, nombre: string) => page.getByRole('navigation', { name: 'Pasos' }).getByRole('button', { name: nombre }).click();

async function copia(page: Page) {
  const [d] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Descargar una copia de mi diseño' }).click()]);
  return { ruta: (await d.path())!, json: JSON.parse(await readFile((await d.path())!, 'utf8')) as { color: string; parametros: Record<string, unknown> } };
}

test('del dibujo al 3D: subir un SVG, darle volumen, ponerlo de pie y descargar', async ({ page }, info) => {
  const errores: string[] = [];
  page.on('console', (m) => { if (m.type() === 'error') errores.push(m.text()); });
  page.on('pageerror', (e) => errores.push(e.message));
  const fuera: string[] = [];
  page.on('request', (r) => { if (!/^(http:\/\/localhost:4173\/|blob:|data:)/.test(r.url())) fuera.push(r.url()); });

  await page.goto('./');
  await page.getByTestId('proyecto-dibujo').click();
  await expect(page.getByTestId('semaforo')).toHaveText(/Listo para imprimir/, { timeout: 20_000 });
  await expect(page.getByTestId('montaje')).toContainText('2 piezas');
  await page.screenshot({ path: info.outputPath('dibujo-inicio.png') });

  // Un ejemplo cambia la figura y pone el filamento de su color.
  await page.getByRole('radio', { name: 'Dinosaurio' }).check();
  await esperarModelo(page);
  await expect(page.getByTestId('filamento-elegido')).toHaveText('Verde');

  // Un archivo que no es un dibujo no rompe nada.
  await page.getByTestId('subir-dibujo').setInputFiles({ name: 'notas.txt', mimeType: 'text/plain', buffer: Buffer.from('hola') });
  await expect(page.getByRole('alert')).toContainText('no es una imagen');

  // El dibujo propio: colores encontrados, aviso fuera y pieza lista.
  await page.getByTestId('subir-dibujo').setInputFiles(ruta('marciano.svg'));
  await expect(page.getByTestId('previa-dibujo')).toContainText('5 colores');
  await expect(page.getByRole('alert')).toHaveCount(0);
  await esperarModelo(page);
  await expect(page.getByTestId('semaforo')).toHaveText(/Listo para imprimir/);
  await page.screenshot({ path: info.outputPath('dibujo-marciano.png') });

  // Volumen: los tres estilos y las dos mitades.
  await paso(page, 'Volumen');
  for (const estilo of ['Por pisos', 'Liso', 'Inflado']) {
    await page.getByRole('radio', { name: estilo }).check();
    await esperarModelo(page);
    await expect(page.getByTestId('semaforo')).toHaveText(/Listo para imprimir/);
  }
  await page.getByRole('radio', { name: /dos mitades/ }).check();
  await esperarModelo(page);
  await expect(page.getByTestId('montaje')).toContainText('3 piezas');
  await page.getByRole('button', { name: 'En la impresora' }).click();
  await expect(page.getByRole('button', { name: 'Desde arriba' })).toBeVisible();
  await page.screenshot({ path: info.outputPath('dibujo-tres-piezas.png') });
  await page.getByRole('button', { name: 'Montado' }).click();
  await expect(page.getByRole('button', { name: 'De frente' })).toBeVisible();

  // Colores: subir uno y elegir qué va con el segundo filamento.
  await paso(page, 'Colores');
  const antes = (await copia(page)).json.parametros;
  const subir = page.getByTestId('zonas').getByRole('button', { name: /^Subir/ }).first();
  await subir.click();
  await page.getByRole('radio', { name: 'Dos colores' }).check();
  await page.getByTestId('zonas').getByRole('checkbox').nth(1).check();
  await esperarModelo(page);
  const despues = (await copia(page)).json.parametros;
  expect(Number(String(despues.alturas)[0])).toBe(Number(String(antes.alturas)[0]) + 1);
  expect(String(despues.segundo)[1]).toBe('1');
  await expect(page.getByText('Los dos colores se mezclan en muchas capas')).toBeVisible();
  await page.screenshot({ path: info.outputPath('dibujo-dos-colores.png') });

  // De pie, con nombre.
  await paso(page, 'De pie');
  await page.getByRole('textbox', { name: 'Nombre en la peana' }).fill('ZURG 5º');
  await esperarModelo(page);
  await expect(page.getByTestId('semaforo')).toHaveText(/Listo para imprimir/);
  await page.screenshot({ path: info.outputPath('dibujo-nombre.png') });

  const [d] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Descargar 3MF' }).click()]);
  expect(d.suggestedFilename()).toMatch(/^dibujo-zurg.*\.3mf$/);
  await expect(page.locator('.despues')).toContainText('Junta las dos mitades');
  await expect(page.locator('.despues')).toContainText('ranura de la peana');

  // Se recupera desde el archivo guardado, con su dibujo.
  const guardado = await copia(page);
  await page.goto('./');
  await page.locator('input[type="file"]').setInputFiles(guardado.ruta);
  await esperarModelo(page);
  await expect(page.getByTestId('previa-dibujo')).toBeVisible({ timeout: 20_000 });
  expect((await copia(page)).json.parametros).toEqual(guardado.json.parametros);

  expect(errores).toEqual([]);
  expect(fuera).toEqual([]);
});
