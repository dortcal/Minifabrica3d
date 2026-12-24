import { expect, test, type Locator, type Page } from '@playwright/test';
import { readFile } from 'node:fs/promises';

async function esperarModelo(page: Page) {
  await page.waitForTimeout(250); // el motor empieza a calcular tras una breve pausa
  await expect(page.getByTestId('fabricando')).toHaveCount(0, { timeout: 20_000 });
}

/** Centro en pantalla de un elemento. */
async function centro(l: Locator) {
  const b = (await l.boundingBox())!;
  return { x: b.x + b.width / 2, y: b.y + b.height / 2 };
}

async function parametrosGuardados(page: Page) {
  const [d] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Descargar una copia de mi diseño' }).click()]);
  return JSON.parse(await readFile((await d.path())!, 'utf8')).parametros as Record<string, unknown>;
}

test('llavero: colocar el dibujo a mano arrastrando, con flechas y con el teclado', async ({ page }, info) => {
  const errores: string[] = [];
  page.on('console', (m) => { if (m.type() === 'error') errores.push(m.text()); });
  page.on('pageerror', (e) => errores.push(e.message));

  await page.goto('./#/crear/llavero');
  await expect(page.getByTestId('semaforo')).toHaveText(/Listo para imprimir/, { timeout: 20_000 });
  await page.getByRole('button', { name: 'Dibujo', exact: true }).click();
  // Sin dibujo no hay nada que colocar
  await expect(page.getByTestId('colocador')).toHaveCount(0);
  await page.getByRole('radio', { name: 'Estrella' }).check();
  await esperarModelo(page);
  const tablero = page.getByTestId('colocador');
  const dibujo = page.getByTestId('dibujo-movil');
  await expect(tablero).toBeVisible();
  await expect(page.getByRole('slider', { name: 'Tamaño del dibujo' })).toHaveCount(0); // solo aparece al colocarlo a mano

  // Arrastrar el dibujo (que empieza a la izquierda) hacia la derecha
  await page.locator('.colocador__mando').evaluate((e) => e.scrollIntoView({ block: 'end' }));
  const inicio = await centro(dibujo);
  const anchoPieza = (await page.locator('.colocador__base').boundingBox())!.width;
  await page.mouse.move(inicio.x, inicio.y);
  await page.mouse.down();
  for (let i = 1; i <= 10; i++) await page.mouse.move(inicio.x + (i / 10) * anchoPieza * 0.6, inicio.y, { steps: 2 });
  await page.mouse.up();
  await expect(page.getByRole('radio', { name: 'Donde yo quiera' })).toBeChecked();
  await expect(page.getByRole('slider', { name: 'Tamaño del dibujo' })).toBeVisible();
  await esperarModelo(page);
  const fin = await centro(dibujo);
  expect(fin.x).toBeGreaterThan(inicio.x + anchoPieza * 0.45);
  await expect(page.getByTestId('semaforo')).toHaveText(/Listo para imprimir/);
  await page.screenshot({ path: info.outputPath('dibujo-libre-derecha.png') });

  let p = await parametrosGuardados(page);
  expect(p.posicionIcono).toBe('libre');
  expect(Number(p.iconoX)).toBeGreaterThan(10);

  // Teclado: tres pasos hacia arriba = 3 mm
  // (se espera a que cambie la etiqueta: el motor recalcula un instante después de la pulsación)
  await dibujo.focus();
  for (let i = 0; i < 3; i++) await page.keyboard.press('ArrowUp');
  await expect(dibujo).toHaveAttribute('aria-label', new RegExp(`${Math.round(Math.abs(Number(p.iconoY) + 3))} mm hacia arriba`));
  await esperarModelo(page);
  const q = await parametrosGuardados(page);
  expect(Number(q.iconoY)).toBeCloseTo(Number(p.iconoY) + 3, 5);
  await expect(dibujo).toHaveAttribute('aria-label', /mm hacia arriba/);

  // Flechas en pantalla: 2 mm a la izquierda
  await page.getByRole('button', { name: 'Mover el dibujo a la izquierda' }).click();
  await expect(dibujo).toHaveAttribute('aria-label', new RegExp(`${Math.round(Number(q.iconoX) - 2)} mm a la derecha`));
  await esperarModelo(page);
  p = await parametrosGuardados(page);
  expect([q.iconoX, p.iconoX]).toEqual([q.iconoX, Number(q.iconoX) - 2]);

  // «Al centro»: tapa las letras y se avisa junto al tablero (aviso, no bloqueo)
  await page.getByRole('button', { name: 'Al centro' }).click();
  await esperarModelo(page);
  await expect(page.locator('.colocador__avisos')).toContainText('encima de las letras');
  await expect(page.getByTestId('semaforo')).toHaveText(/Listo para imprimir/);
  await page.screenshot({ path: info.outputPath('dibujo-libre-aviso.png') });

  // Más pequeño y tocando un sitio vacío del tablero (a la derecha del nombre), el dibujo va allí
  await page.getByRole('slider', { name: 'Tamaño del dibujo' }).fill('8');
  await esperarModelo(page);
  // En tableta el visor 3D se queda fijo arriba: el tablero se deja en la parte de abajo de la pantalla.
  await page.locator('.colocador__mando').evaluate((e) => e.scrollIntoView({ block: 'end' }));
  const base = (await page.locator('.colocador__base').boundingBox())!;
  await page.mouse.click(base.x + base.width * 0.9, base.y + base.height * 0.5);
  await esperarModelo(page);
  await expect(page.locator('.colocador__avisos')).not.toContainText('encima de las letras');
  await page.screenshot({ path: info.outputPath('dibujo-libre-pequeno.png') });

  // Volver a una posición automática sigue funcionando
  await page.getByRole('radio', { name: 'Arriba' }).check();
  await esperarModelo(page);
  await expect(page.getByRole('slider', { name: 'Tamaño del dibujo' })).toHaveCount(0);
  await expect(page.getByTestId('semaforo')).toHaveText(/Listo para imprimir/);

  // Descarga real del archivo con el dibujo colocado
  await page.getByRole('radio', { name: 'Donde yo quiera' }).check();
  await esperarModelo(page);
  const [stl] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Descargar STL' }).click()]);
  const bytes = await readFile((await stl.path())!);
  expect(bytes.length).toBe(84 + 50 * bytes.readUInt32LE(80));
  expect(errores).toEqual([]);
});

test('placa e imán también permiten colocar el dibujo', async ({ page }, info) => {
  for (const id of ['placa', 'iman']) {
    await page.goto(`./#/crear/${id}`);
    await expect(page.getByTestId('semaforo')).toHaveText(/Listo para imprimir/, { timeout: 20_000 });
    await page.getByRole('button', { name: 'Dibujo', exact: true }).click();
    await page.getByRole('radio', { name: 'Corazón' }).check();
    await page.getByRole('radio', { name: 'Donde yo quiera' }).check();
    await esperarModelo(page);
    await page.getByRole('button', { name: 'Bajar el dibujo' }).click();
    await esperarModelo(page);
    await expect(page.getByTestId('colocador')).toBeVisible();
    await expect(page.getByTestId('semaforo')).toHaveText(/Listo para imprimir/);
    await page.screenshot({ path: info.outputPath(`dibujo-libre-${id}.png`) });
  }
});

test('tableta: el dibujo se arrastra con el dedo', async ({ page }, info) => {
  test.skip(info.project.name !== 'tablet', 'solo en tableta (pantalla táctil)');
  await page.goto('./#/crear/llavero');
  await expect(page.getByTestId('semaforo')).toHaveText(/Listo para imprimir/, { timeout: 20_000 });
  await page.getByRole('button', { name: 'Dibujo', exact: true }).click();
  await page.getByRole('button', { name: 'Naturaleza' }).click();
  await page.getByRole('radio', { name: 'Flor' }).check();
  await esperarModelo(page);
  await page.locator('.colocador__mando').evaluate((e) => e.scrollIntoView({ block: 'end' }));
  const dibujo = page.getByTestId('dibujo-movil');
  const inicio = await centro(dibujo);
  const ancho = (await page.locator('.colocador__base').boundingBox())!.width;
  // Toques reales (no ratón) mediante el protocolo de Chrome
  const cdp = await page.context().newCDPSession(page);
  const tocar = (type: string, x: number, y: number) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y }] });
  await tocar('touchStart', inicio.x, inicio.y);
  for (let i = 1; i <= 8; i++) await tocar('touchMove', inicio.x + (i / 8) * ancho * 0.5, inicio.y - (i / 8) * 10);
  await tocar('touchEnd', 0, 0);
  await esperarModelo(page);
  await expect(page.getByRole('radio', { name: 'Donde yo quiera' })).toBeChecked();
  expect((await centro(dibujo)).x).toBeGreaterThan(inicio.x + ancho * 0.4);
  // La página no se ha desplazado con el gesto (el tablero no deja que el dedo mueva la página)
  await page.screenshot({ path: info.outputPath('dibujo-libre-dedo.png') });
});
