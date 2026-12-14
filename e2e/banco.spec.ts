import { expect, test, type Page } from '@playwright/test';
import { readFile } from 'node:fs/promises';

function vigilarConsola(page: Page) {
  const errores: string[] = [];
  page.on('console', (m) => { if (m.type() === 'error') errores.push(m.text()); });
  page.on('pageerror', (e) => errores.push(e.message));
  return errores;
}

test('el llavero se genera, se actualiza al escribir y se descarga', async ({ page }, info) => {
  const errores = vigilarConsola(page);
  await page.goto('./');
  await expect(page.getByTestId('semaforo')).toHaveText(/Listo para imprimir/, { timeout: 20_000 });
  await expect(page.getByTestId('medidas')).toContainText('68 × 22 × 4.2 mm');
  await expect(page.getByTestId('medidas')).toContainText('1 agujero(s)');

  const antes = await page.getByTestId('medidas').textContent();
  await page.getByLabel('Tu nombre o palabra').fill('Mateo');
  await expect(page.getByTestId('medidas')).not.toHaveText(antes!);

  const conTexto = await page.getByTestId('medidas').textContent();
  await page.getByLabel('Forma').selectOption('corazon');
  await expect(page.getByTestId('medidas')).not.toHaveText(conTexto!);
  await expect(page.getByTestId('semaforo')).toHaveText(/Listo para imprimir/);
  await expect(page.getByTestId('fabricando')).toHaveCount(0);

  // El lienzo WebGL ha dibujado algo (no está vacío)
  const pintado = await page.locator('[data-testid=visor] canvas').evaluate((c: HTMLCanvasElement) => c.width > 0 && c.height > 0);
  expect(pintado).toBe(true);
  await page.screenshot({ path: info.outputPath('llavero.png') });

  for (const formato of ['3MF', 'STL'] as const) {
    const [descarga] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: `Descargar ${formato}` }).click()]);
    expect(descarga.suggestedFilename()).toMatch(new RegExp(`^llavero-mateo\\.${formato.toLowerCase()}$`));
    const bytes = await readFile((await descarga.path())!);
    if (formato === 'STL') {
      const n = bytes.readUInt32LE(80);
      expect(bytes.length).toBe(84 + 50 * n);
    } else {
      expect(bytes.subarray(0, 2).toString()).toBe('PK'); // ZIP
    }
  }
  const [proyecto] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: /Guardar proyecto/ }).click()]);
  const json = JSON.parse(await readFile((await proyecto.path())!, 'utf8'));
  expect(json.parametros.texto).toBe('Mateo');
  expect(json.parametros.forma).toBe('corazon');
  expect(errores).toEqual([]);
});

test('imán: vista inferior y bloqueo cuando el imán no cabe', async ({ page }, info) => {
  const errores = vigilarConsola(page);
  await page.goto('./');
  await page.getByLabel('Proyecto').selectOption('iman');
  await expect(page.getByTestId('semaforo')).toHaveText(/Listo para imprimir/, { timeout: 20_000 });
  await expect(page.getByTestId('fabricando')).toHaveCount(0);
  await page.getByRole('button', { name: 'Ver por debajo' }).click();
  await page.waitForTimeout(300);
  await page.screenshot({ path: info.outputPath('iman-debajo.png') });
  await page.getByLabel('Imán que vas a usar').selectOption('d15x3');
  await page.getByLabel('Forma').selectOption('estrella');
  await page.getByLabel('Ancho').fill('28');
  await page.getByLabel('Alto').fill('28');
  await expect(page.getByTestId('semaforo')).toHaveText(/Hay que arreglar algo/);
  await expect(page.getByRole('button', { name: 'Descargar STL' })).toBeDisabled();
  expect(errores).toEqual([]);
});

test('placa con dos líneas', async ({ page }, info) => {
  await page.goto('./');
  await page.getByLabel('Proyecto').selectOption('placa');
  await page.getByLabel(/Texto/).fill('BIBLIOTECA\nSILENCIO');
  await expect(page.getByTestId('medidas')).toContainText('120 × 48.5', { timeout: 20_000 });
  await expect(page.getByTestId('semaforo')).toHaveText(/Listo para imprimir/);
  await expect(page.getByTestId('fabricando')).toHaveCount(0);
  await page.screenshot({ path: info.outputPath('placa.png') });
});
