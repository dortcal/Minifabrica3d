import { expect, test, type Page } from '@playwright/test';
import { readFile } from 'node:fs/promises';

function vigilarConsola(page: Page) {
  const errores: string[] = [];
  page.on('console', (m) => { if (m.type() === 'error') errores.push(m.text()); });
  page.on('pageerror', (e) => errores.push(e.message));
  return errores;
}

const medidas = (page: Page) => page.getByTestId('medidas');
async function esperarModelo(page: Page) {
  await expect(page.getByTestId('fabricando')).toHaveCount(0, { timeout: 20_000 });
}

test('portada: seis proyectos, tres disponibles', async ({ page }, info) => {
  const errores = vigilarConsola(page);
  await page.goto('./');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('¿Qué fabricamos hoy?');
  await expect(page.locator('.proyectos__lista > li')).toHaveCount(6);
  await expect(page.locator('.proyectos__lista a')).toHaveCount(3);
  await expect(page.getByText('Muy pronto')).toHaveCount(3);
  await page.waitForTimeout(4800); // fin de la animación de impresión
  await page.screenshot({ path: info.outputPath('portada.png'), fullPage: true });
  // Autoría y licencia con los logotipos oficiales de Creative Commons
  const creditos = page.getByTestId('creditos');
  await expect(creditos).toContainText('Diseñado por David OZC');
  await expect(creditos).toContainText('© David 2026');
  await expect(creditos).toContainText('Uso gratuito en centros educativos');
  await expect(creditos.getByRole('link', { name: /Creative Commons CC BY-NC-ND 4.0/ }).first()).toHaveAttribute('href', 'https://creativecommons.org/licenses/by-nc-nd/4.0/deed.es');
  const logos = await creditos.locator('img').evaluateAll((imgs: HTMLImageElement[]) => imgs.map((i) => i.complete && i.naturalWidth > 0));
  expect(logos).toEqual([true, true, true, true]);
  await expect(page).toHaveTitle('PequeFábrica 3D');
  // El código publicado lleva el aviso de licencia
  const js = await page.evaluate(async () => {
    const src = (document.querySelector('script[type=module][src]') as HTMLScriptElement).src;
    return (await fetch(src)).text();
  });
  expect(js.slice(0, 400)).toContain('Diseñado por David OZC');
  // La portada no descarga el motor 3D (se carga al abrir un proyecto).
  const recursos = await page.evaluate(() => performance.getEntriesByType('resource').map((r) => r.name));
  expect(recursos.some((r) => r.endsWith('.wasm'))).toBe(false);
  expect(errores).toEqual([]);
});

test('llavero completo: personalizar, comprobar proporciones y descargar', async ({ page }, info) => {
  const errores = vigilarConsola(page);
  await page.goto('./');
  await page.getByTestId('proyecto-llavero').click();
  await expect(page).toHaveURL(/#\/crear\/llavero$/);
  await expect(page.getByTestId('semaforo')).toHaveText(/Listo para imprimir/, { timeout: 20_000 });
  await expect(medidas(page)).toContainText('68 mm');
  await expect(medidas(page)).toContainText('22 mm');
  await expect(medidas(page)).toContainText('4,2 mm');
  await expect(page.getByTestId('creditos')).toContainText('Diseñado por David OZC');
  await page.screenshot({ path: info.outputPath('editor-forma.png') });

  // Paso 1: forma con proporción propia
  await page.getByRole('radio', { name: 'Corazón' }).check();
  await esperarModelo(page);
  await expect(medidas(page)).not.toContainText('22 mm');

  // Paso 2: texto y tipo de letra
  await page.getByRole('button', { name: 'Siguiente: Texto' }).click();
  const antes = await medidas(page).textContent();
  await page.getByLabel('Tu nombre o palabra').fill('Mateo');
  await page.getByRole('radio', { name: 'Divertida' }).check();
  await esperarModelo(page);
  await expect(page.getByTestId('semaforo')).toHaveText(/Listo para imprimir/);
  await page.screenshot({ path: info.outputPath('editor-texto.png') });

  // Paso de tamaño: en el corazón largo y alto van juntos
  await page.getByRole('button', { name: 'Tamaño', exact: true }).click();
  await page.getByLabel('Largo', { exact: true }).fill('50');
  await esperarModelo(page);
  await expect(page.locator('.consejo')).toContainText('guarda su proporción');
  await expect(medidas(page)).not.toHaveText(antes!);

  // El lienzo WebGL tiene tamaño
  const pintado = await page.locator('[data-testid=visor] canvas').evaluate((c: HTMLCanvasElement) => c.width > 0 && c.height > 0);
  expect(pintado).toBe(true);

  await page.getByRole('radio', { name: 'Turquesa' }).check();
  for (const formato of ['3MF', 'STL'] as const) {
    const [descarga] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: `Descargar ${formato}` }).click()]);
    expect(descarga.suggestedFilename()).toBe(`llavero-mateo.${formato.toLowerCase()}`);
    const bytes = await readFile((await descarga.path())!);
    if (formato === 'STL') expect(bytes.length).toBe(84 + 50 * bytes.readUInt32LE(80));
    else expect(bytes.subarray(0, 2).toString()).toBe('PK');
  }
  await expect(page.getByRole('heading', { name: '¿Y ahora?' })).toBeVisible();
  const [proyecto] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: /Guardar mi diseño/ }).click()]);
  const json = JSON.parse(await readFile((await proyecto.path())!, 'utf8'));
  expect(json.parametros).toMatchObject({ texto: 'Mateo', forma: 'corazon', fuente: 'divertida', ancho: 50 });
  await page.screenshot({ path: info.outputPath('editor-final.png'), fullPage: true });

  // Volver a la portada y regresar conserva el diseño
  await page.getByRole('link', { name: 'Proyectos' }).click();
  await page.getByTestId('proyecto-llavero').click();
  await page.getByRole('button', { name: 'Texto', exact: true }).click();
  await expect(page.getByLabel('Tu nombre o palabra')).toHaveValue('Mateo');
  expect(errores).toEqual([]);
});

test('imán: vista inferior y bloqueo cuando el imán no cabe', async ({ page }, info) => {
  const errores = vigilarConsola(page);
  await page.goto('./#/crear/iman');
  await expect(page.getByTestId('semaforo')).toHaveText(/Listo para imprimir/, { timeout: 20_000 });
  await page.getByRole('button', { name: 'Ver por debajo' }).click();
  await page.waitForTimeout(300);
  await page.screenshot({ path: info.outputPath('iman-debajo.png') });

  await page.getByRole('radio', { name: 'Estrella' }).check();
  await page.getByRole('button', { name: 'Imán', exact: true }).click();
  await page.getByRole('radio', { name: 'Disco 15 × 3 mm' }).check();
  await page.getByRole('button', { name: 'Tamaño', exact: true }).click();
  await page.getByLabel('Ancho', { exact: true }).fill('28');
  await esperarModelo(page);
  await expect(page.getByTestId('semaforo')).toHaveText(/Hay que arreglar algo/);
  await expect(page.getByRole('button', { name: 'Descargar STL' })).toBeDisabled();
  await page.screenshot({ path: info.outputPath('iman-bloqueo.png') });
  expect(errores).toEqual([]);
});

test('placa con dos líneas', async ({ page }, info) => {
  await page.goto('./#/crear/placa');
  await page.getByRole('button', { name: 'Texto', exact: true }).click();
  await page.getByLabel(/Texto/).fill('BIBLIOTECA\nSILENCIO');
  await expect(medidas(page)).toContainText('48,5 mm', { timeout: 20_000 });
  await expect(page.getByTestId('semaforo')).toHaveText(/Listo para imprimir/);
  await esperarModelo(page);
  await page.screenshot({ path: info.outputPath('placa.png') });
});

test('una ruta desconocida lleva a la portada', async ({ page }) => {
  await page.goto('./#/crear/no-existe');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('¿Qué fabricamos hoy?');
});
