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

test('portada: once proyectos, diez disponibles', async ({ page }, info) => {
  const errores = vigilarConsola(page);
  await page.goto('./');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('¿Qué fabricamos hoy?');
  await expect(page.locator('.proyectos__lista > li')).toHaveCount(11);
  await expect(page.locator('.proyectos__lista a')).toHaveCount(10);
  await expect(page.getByText('Muy pronto')).toHaveCount(1);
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
  await page.getByRole('button', { name: 'Con carácter', exact: true }).click();
  await page.screenshot({ path: info.outputPath('editor-formas-temas.png') });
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
  for (const formato of ['3MF', 'STL', 'OBJ'] as const) {
    const [descarga] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: `Descargar ${formato}` }).click()]);
    expect(descarga.suggestedFilename()).toBe(`llavero-mateo.${formato.toLowerCase()}`);
    const bytes = await readFile((await descarga.path())!);
    if (formato === 'STL') expect(bytes.length).toBe(84 + 50 * bytes.readUInt32LE(80));
    else if (formato === 'OBJ') expect(bytes.toString('utf8')).toMatch(/^# Mateo - PequeFabrica 3D - unidades: mm\no Mateo\nv [\s\S]+\nf \d+ \d+ \d+\n$/);
    else expect(bytes.subarray(0, 2).toString()).toBe('PK');
  }
  await expect(page.getByRole('heading', { name: '¿Y ahora?' })).toBeVisible();
  const [proyecto] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Descargar una copia de mi diseño' }).click()]);
  const json = JSON.parse(await readFile((await proyecto.path())!, 'utf8'));
  expect(json.parametros).toMatchObject({ texto: 'Mateo', forma: 'corazon', fuente: 'divertida', ancho: 50 });
  await page.screenshot({ path: info.outputPath('editor-final.png'), fullPage: true });

  await expect(page.getByRole('link', { name: 'Ver la guía «¡Vamos a imprimirlo!»' })).toBeVisible();

  // Se guarda solo en «Mis diseños» y se puede reabrir desde la portada
  await expect(page.getByTestId('guardado')).toHaveText('Guardado en Mis diseños', { timeout: 10_000 });
  await page.getByRole('link', { name: 'Proyectos' }).click();
  const mis = page.getByTestId('mis-disenos');
  await expect(mis.getByRole('link', { name: /Llavero: Mateo/ })).toBeVisible();
  await expect(mis.locator('img')).toHaveCount(1);
  await page.screenshot({ path: info.outputPath('portada-mis-disenos.png'), fullPage: true });
  await mis.getByRole('link', { name: /Llavero: Mateo/ }).click();
  await expect(page).toHaveURL(/#\/diseno\//);
  await page.getByRole('button', { name: 'Texto', exact: true }).click();
  await expect(page.getByLabel('Tu nombre o palabra')).toHaveValue('Mateo');
  await expect(page.getByTestId('guardado')).toHaveText('Guardado en Mis diseños');
  // Un proyecto nuevo de llavero empieza en blanco, no con el diseño anterior
  await page.goto('./#/crear/llavero');
  await page.getByRole('button', { name: 'Texto', exact: true }).click();
  await expect(page.getByLabel('Tu nombre o palabra')).not.toHaveValue('Mateo');
  expect(errores).toEqual([]);
});

test('llavero: la anilla se puede poner en los cuatro lados', async ({ page }, info) => {
  const errores = vigilarConsola(page);
  await page.goto('./#/crear/llavero');
  await expect(page.getByTestId('semaforo')).toHaveText(/Listo para imprimir/, { timeout: 20_000 });
  await page.getByRole('button', { name: 'Tamaño', exact: true }).click();
  const anilla = page.getByRole('group', { name: 'Dónde va la anilla' });
  await expect(anilla.getByRole('radio')).toHaveCount(4);
  await expect(anilla.getByRole('radio', { name: 'Izquierda' })).toBeChecked();
  // 60 × 22 mm de base: a los lados el llavero mide 68 de largo; arriba o abajo, 30 de alto.
  for (const [lado, cota] of [['Derecha', '68 mm'], ['Abajo', '30 mm'], ['Arriba', '30 mm']] as const) {
    await anilla.getByRole('radio', { name: lado }).check();
    await esperarModelo(page);
    await expect(medidas(page)).toContainText(cota);
    await expect(page.getByTestId('semaforo')).toHaveText(/Listo para imprimir/);
    await page.screenshot({ path: info.outputPath(`anilla-${lado.toLowerCase()}.png`) });
  }
  expect(errores).toEqual([]);
});

test('abrir una copia guardada, archivo erróneo y borrar en dos pasos', async ({ page }) => {
  const errores = vigilarConsola(page);
  await page.goto('./');
  await expect(page.getByText('¿Tienes una copia de un diseño en un archivo?')).toBeVisible();
  const entrada = page.getByTestId('abrir-archivo');

  await entrada.setInputFiles({ name: 'nota.json', mimeType: 'application/json', buffer: Buffer.from('{"hola":1}') });
  await expect(page.getByRole('alert')).toHaveText(/no es un diseño de PequeFábrica 3D/);

  const copia = {
    formato: 'pequefabrica3d-proyecto', version: 1, plantilla: 'iman', versionPlantilla: 1,
    nombre: 'Imán: Lola', fecha: '2026-12-01T10:00:00.000Z', color: '#12b5a6', parametros: { texto: 'Lola' },
  };
  await entrada.setInputFiles({ name: 'iman-lola.pf3d.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(copia)) });
  await expect(page).toHaveURL(/#\/diseno\//);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Mi imán para la nevera');
  await esperarModelo(page);
  await page.getByRole('link', { name: 'Proyectos' }).click();

  const mis = page.getByTestId('mis-disenos');
  await expect(mis.getByRole('link', { name: /Imán: Lola/ })).toBeVisible();
  await mis.getByRole('button', { name: 'Borrar Imán: Lola' }).click();
  await mis.getByRole('button', { name: 'No' }).click();
  await expect(mis.getByRole('link', { name: /Imán: Lola/ })).toBeVisible();
  await mis.getByRole('button', { name: 'Borrar Imán: Lola' }).click();
  await mis.getByRole('button', { name: 'Sí, borrar' }).click();
  await expect(page.getByTestId('mis-disenos')).toHaveCount(0);
  await expect(page.getByText('¿Tienes una copia de un diseño en un archivo?')).toBeVisible();

  await page.goto('./#/diseno/no-existe');
  await expect(page.getByRole('heading', { name: 'No encontramos este diseño' })).toBeVisible();
  expect(errores).toEqual([]);
});

test('guía «¡Vamos a imprimirlo!»', async ({ page }, info) => {
  const errores = vigilarConsola(page);
  await page.goto('./');
  await page.getByTestId('enlace-guia').click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('¡Vamos a imprimirlo!');
  await expect(page.getByTestId('pasos-impresion').locator(':scope > li')).toHaveCount(6);
  for (const p of ['Ultimaker Cura', 'PrusaSlicer', 'Bambu Studio', 'OrcaSlicer']) {
    await expect(page.getByRole('heading', { name: p, level: 3 })).toBeVisible();
  }
  await expect(page).toHaveTitle(/¡Vamos a imprimirlo!/);
  await expect(page.getByTestId('guia-iman')).toContainText('redondo de neodimio de 10 mm de ancho y 3 mm de grueso');
  await expect(page.getByTestId('guia-iman')).toContainText('Pegamento epoxi');
  await page.screenshot({ path: info.outputPath('guia.png'), fullPage: true });
  await page.getByRole('link', { name: 'Portada' }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('¿Qué fabricamos hoy?');
  expect(errores).toEqual([]);
});

test('imán: dice qué imán comprar, enseña el hueco y crece si el imán no cabe', async ({ page }, info) => {
  const errores = vigilarConsola(page);
  await page.goto('./#/crear/iman');
  await expect(page.getByTestId('semaforo')).toHaveText(/Listo para imprimir/, { timeout: 20_000 });
  // Al descargar también se recuerda el imán.
  await expect(page.locator('.comprobar').getByTestId('iman-necesario')).toContainText('10 mm × 3 mm');

  await page.getByRole('button', { name: 'Imán', exact: true }).click();
  const tarjeta = page.locator('.panel').getByTestId('iman-necesario');
  await expect(tarjeta).toContainText('Necesitas un imán redondo de neodimio de 10 mm de ancho y 3 mm de grueso.');
  await expect(tarjeta).toContainText('peligrosos si se tragan');
  await expect(tarjeta).toContainText('pegamento epoxi');
  await expect(page.getByRole('radio', { name: 'Disco 10 × 3 mm' })).toBeChecked();
  await tarjeta.getByRole('button', { name: 'Ver el hueco por detrás' }).click();
  await page.waitForTimeout(300);
  await page.screenshot({ path: info.outputPath('iman-debajo.png') });

  await page.getByRole('radio', { name: 'Disco 10 × 2 mm' }).check();
  await expect(tarjeta).toContainText('10 mm de ancho y 2 mm de grueso');
  await page.getByRole('radio', { name: 'Disco 20 × 3 mm' }).check();
  await expect(tarjeta).toContainText('20 mm de ancho y 3 mm de grueso');
  await expect(tarjeta).toContainText('un poco más pequeño que una moneda de 5 céntimos');
  await page.getByRole('radio', { name: 'Disco 5 × 2 mm' }).check();
  await expect(tarjeta).toContainText('5 mm de ancho y 2 mm de grueso');

  // Estrella pequeña con el imán grande: la pieza crece sola hasta que el hueco cabe.
  await page.getByRole('radio', { name: 'Disco 25 × 3 mm' }).check();
  await page.getByRole('button', { name: 'Forma', exact: true }).click();
  await page.getByRole('button', { name: 'Con carácter', exact: true }).click();
  await page.getByRole('radio', { name: 'Estrella' }).check();
  await page.getByRole('button', { name: 'Tamaño', exact: true }).click();
  await page.getByLabel('Ancho', { exact: true }).fill('28');
  await page.getByLabel('Ancho', { exact: true }).blur();
  await esperarModelo(page);
  expect(Number(await page.getByLabel('Ancho', { exact: true }).inputValue())).toBeGreaterThanOrEqual(59);
  await expect(page.getByTestId('semaforo')).toHaveText(/Listo para imprimir/);
  await expect(page.getByRole('button', { name: 'Descargar STL' })).toBeEnabled();
  await page.screenshot({ path: info.outputPath('iman-crece.png') });
  expect(errores).toEqual([]);
});

test('camiseta de equipo: dorsal, estilo y para qué sirve', async ({ page }, info) => {
  const errores = vigilarConsola(page);
  await page.goto('./');
  await page.getByTestId('proyecto-camiseta').click();
  await expect(page).toHaveURL(/#\/crear\/camiseta$/);
  await expect(page.getByTestId('semaforo')).toHaveText(/Listo para imprimir/, { timeout: 20_000 });
  await expect(medidas(page)).toContainText('80 mm');
  await expect(medidas(page)).toContainText('79 mm');
  await expect(page.getByRole('radio', { name: 'Deportiva' })).toBeChecked();

  await page.getByLabel('Nombre (arriba)').fill('DOZC');
  await page.getByLabel('Número', { exact: true }).fill('1');
  await page.getByLabel('Frase debajo del número').fill('V HOMENAJE');
  await esperarModelo(page);
  await expect(page.getByTestId('semaforo')).toHaveText(/Listo para imprimir/);
  await page.waitForTimeout(300);
  await page.screenshot({ path: info.outputPath('camiseta-texto.png') });

  await page.getByRole('button', { name: 'Siguiente: Estilo' }).click();
  // Franjas de las mangas y de abajo, por separado
  await expect(page.getByLabel('Franjas en las mangas')).toBeChecked();
  await expect(page.getByLabel('Franja abajo')).toBeChecked();
  await page.getByText('Franja abajo').click();
  await expect(page.getByLabel('Franja abajo')).not.toBeChecked();
  await esperarModelo(page);
  await expect(page.getByTestId('semaforo')).toHaveText(/Listo para imprimir/);
  await page.waitForTimeout(300);
  await page.screenshot({ path: info.outputPath('camiseta-solo-mangas.png') });
  await page.getByText('Franja abajo').click();
  await expect(page.getByLabel('Franja abajo')).toBeChecked();

  // El selector del imán solo aparece si la camiseta es un imán
  await page.getByRole('button', { name: 'Siguiente: Para qué' }).click();
  await expect(page.getByRole('radio', { name: 'Disco 10 × 2 mm' })).toBeVisible();
  await page.getByRole('radio', { name: 'Para colgar o llavero' }).check();
  await expect(page.getByRole('radio', { name: 'Disco 10 × 2 mm' })).toHaveCount(0);
  await esperarModelo(page);
  await expect(page.getByTestId('semaforo')).toHaveText(/Listo para imprimir/);
  await page.waitForTimeout(300);
  await page.screenshot({ path: info.outputPath('camiseta-colgar.png') });

  // Guarda su forma: el ancho arrastra el alto
  await page.getByRole('button', { name: 'Tamaño', exact: true }).click();
  await page.getByLabel('Ancho', { exact: true }).fill('101');
  await expect(page.getByLabel('Alto', { exact: true })).toHaveValue('100');
  await esperarModelo(page);

  const [descarga] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Descargar STL' }).click()]);
  const bytes = await readFile((await descarga.path())!);
  expect(bytes.length).toBe(84 + 50 * bytes.readUInt32LE(80));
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

test('llavero a dos colores: elegir colores, aviso de cambio de filamento y 3MF con dos partes', async ({ page }, info) => {
  const errores = vigilarConsola(page);
  await page.goto('./#/crear/llavero');
  await expect(page.getByTestId('semaforo')).toHaveText(/Listo para imprimir/, { timeout: 20_000 });
  await page.getByRole('radio', { name: 'Dos colores' }).check();
  await esperarModelo(page);
  const letras = page.getByRole('radiogroup', { name: 'Color de las letras y dibujos' });
  await expect(letras.getByRole('radio', { name: 'Negro' })).toBeChecked();
  await page.getByRole('radiogroup', { name: 'Color de la base' }).getByRole('radio', { name: 'Amarillo' }).check();
  // Paleta de 15 filamentos; el nombre del color elegido se ve escrito
  await expect(letras.getByRole('radio')).toHaveCount(15);
  await letras.getByRole('radio', { name: 'Morado' }).check();
  await expect(page.getByTestId('filamento2-elegido')).toHaveText('Morado');
  await expect(page.getByTestId('filamento-elegido')).toHaveText('Amarillo');
  await expect(page.getByTestId('dos-colores')).toContainText('a los 3 mm');
  await expect(page.getByTestId('semaforo')).toHaveText(/Listo para imprimir/);
  await page.screenshot({ path: info.outputPath('dos-colores.png'), fullPage: true });

  // Sin texto ni dibujo no hay nada que pintar del segundo color
  await page.getByRole('button', { name: 'Texto', exact: true }).click();
  const texto = await page.getByLabel('Tu nombre o palabra').inputValue();
  await page.getByLabel('Tu nombre o palabra').fill('');
  await esperarModelo(page);
  await expect(page.locator('.avisos')).toContainText('Para usar el segundo color');
  await page.getByLabel('Tu nombre o palabra').fill(texto || 'Ana');
  await esperarModelo(page);

  const [descarga] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Descargar 3MF' }).click()]);
  const zip = await readFile((await descarga.path())!);
  expect(zip.subarray(0, 2).toString()).toBe('PK');
  expect(zip.includes('Metadata/model_settings.config')).toBe(true);
  // Un STL no guarda colores: sigue siendo una sola pieza
  const [stl] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Descargar STL' }).click()]);
  const bytes = await readFile((await stl.path())!);
  expect(bytes.length).toBe(84 + 50 * bytes.readUInt32LE(80));

  // El diseño guardado recuerda los dos colores
  await expect(page.getByTestId('guardado')).toHaveText('Guardado en Mis diseños', { timeout: 10_000 });
  await page.reload();
  await page.goto('./');
  await page.getByTestId('mis-disenos').getByRole('link').first().click();
  await expect(page.getByRole('radio', { name: 'Dos colores' })).toBeChecked({ timeout: 20_000 });
  await expect(page.getByRole('radiogroup', { name: 'Color de la base' }).getByRole('radio', { name: 'Amarillo' })).toBeChecked();
  await expect(page.getByRole('radiogroup', { name: 'Color de las letras y dibujos' }).getByRole('radio', { name: 'Morado' })).toBeChecked();
  expect(errores).toEqual([]);
});

test('una ruta desconocida lleva a la portada', async ({ page }) => {
  await page.goto('./#/crear/no-existe');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('¿Qué fabricamos hoy?');
});

// «Ir a descargar» (último paso) debe llevar a los botones de descarga en todos los proyectos,
// también en pantalla grande, donde el panel ya está a la vista y antes no pasaba nada visible.
for (const [id, ancho] of [['llavero', 1366], ['iman', 1366], ['placa', 1366], ['camiseta', 1366], ['camiseta', 820]] as const) {
  test(`«Ir a descargar» lleva a los botones (${id}, ${ancho} px)`, async ({ page }) => {
    await page.setViewportSize({ width: ancho, height: ancho > 900 ? 768 : 1180 });
    await page.goto(`./#/crear/${id}`);
    await expect(page.getByTestId('semaforo')).toHaveText(/Listo para imprimir/, { timeout: 20_000 });
    // Salta al último paso con la lista de pasos.
    const pasos = page.locator('.paso');
    await pasos.last().click();
    const ir = page.getByRole('button', { name: 'Ir a descargar' });
    await expect(ir).toBeVisible();
    await ir.click();
    const boton = page.getByRole('button', { name: 'Descargar 3MF' });
    await expect(boton).toBeFocused();
    await expect(boton).toBeInViewport();
    await expect(page.getByTestId('descargas')).toHaveClass(/resaltar/);
  });
}

test('tipos de letra nuevos: Cursiva y Videojuego se ven en el selector y en la pieza', async ({ page }, info) => {
  const errores = vigilarConsola(page);
  await page.goto('./#/crear/llavero');
  await esperarModelo(page);
  await page.getByRole('button', { name: 'Siguiente: Texto' }).click();
  await expect(page.getByRole('group', { name: 'Tipo de letra' }).getByRole('radio')).toHaveCount(6);
  // Las muestras «Abc» usan la fuente de verdad (servida por el propio sitio), no una de sustitución.
  await page.evaluate(() => document.fonts.ready);
  expect(await page.evaluate(() => [document.fonts.check("400 20px 'Pacifico'"), document.fonts.check("700 20px 'Pixelify Sans'")])).toEqual([true, true]);
  await page.getByLabel('Tu nombre o palabra').fill('Lucía');
  for (const [nombre, archivo] of [['Cursiva', 'cursiva'], ['Videojuego', 'videojuego']] as const) {
    const antes = await medidas(page).textContent();
    await page.getByRole('radio', { name: nombre }).check();
    await esperarModelo(page);
    await expect(page.getByRole('radio', { name: nombre })).toBeChecked();
    await expect(page.getByTestId('fabricando')).toHaveCount(0);
    expect(await medidas(page).textContent()).toBe(antes); // la pieza mide lo mismo: solo cambian las letras
    await page.waitForTimeout(400);
    await page.screenshot({ path: info.outputPath(`letra-${archivo}.png`) });
  }
  expect(errores).toEqual([]);
});

test('medalla: personalizar, ver por detrás y descargar', async ({ page }, info) => {
  const errores = vigilarConsola(page);
  await page.goto('./');
  await page.getByTestId('proyecto-medalla').click();
  await expect(page.getByTestId('semaforo')).toHaveText(/Listo para imprimir/, { timeout: 20_000 });
  await expect(medidas(page)).toContainText('70 mm');
  await page.screenshot({ path: info.outputPath('medalla-inicio.png') });
  await page.locator('.opcion', { hasText: 'Engranaje' }).click();
  await page.getByRole('button', { name: 'Texto', exact: true }).click();
  await page.getByLabel('Texto de arriba').fill('RETO ROBÓTICO');
  await page.getByLabel('Texto de abajo').fill('5º B');
  await page.getByRole('button', { name: 'Dibujo', exact: true }).click();
  await expect(page.getByLabel('Número o palabra del centro')).toHaveValue('1º');
  await page.locator('.opcion', { hasText: 'Un dibujo' }).click();
  await expect(page.getByLabel('Número o palabra del centro')).toHaveCount(0);
  await page.getByRole('group', { name: 'Temas' }).getByRole('button', { name: 'Cole y ciencia' }).click();
  await page.locator('.opcion', { hasText: 'Robot' }).click();
  await page.locator('.opcion', { hasText: 'Estrellas' }).click();
  await page.locator('.numero-colores__opcion', { hasText: 'Dos colores' }).click();
  await esperarModelo(page);
  await page.waitForTimeout(400);
  await page.screenshot({ path: info.outputPath('medalla-robot.png') });
  await page.getByRole('button', { name: 'Colgar', exact: true }).click();
  await expect(page.getByRole('radio', { name: '20 mm' })).toBeChecked();
  await page.getByRole('button', { name: 'Por detrás', exact: true }).click();
  await page.getByLabel(/Texto por detrás/).fill('LUCÍA\n2026');
  await esperarModelo(page);
  await page.getByRole('button', { name: 'Ver por detrás' }).click();
  await page.waitForTimeout(400);
  await page.screenshot({ path: info.outputPath('medalla-detras.png') });
  await expect(page.getByTestId('semaforo')).toHaveText(/Listo para imprimir/);
  const [descarga] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Descargar 3MF' }).click()]);
  expect(descarga.suggestedFilename()).toBe('medalla-reto-robotico.3mf');
  expect(errores).toEqual([]);
});

test('ficha: la del carro se queda sin los pasos que no necesita', async ({ page }, info) => {
  const errores = vigilarConsola(page);
  await page.goto('./#/crear/ficha');
  await expect(page.getByTestId('semaforo')).toHaveText(/Listo para imprimir/, { timeout: 20_000 });
  await expect(medidas(page)).toContainText('40 mm');
  await page.screenshot({ path: info.outputPath('ficha-inicio.png') });
  const letras = page.getByRole('navigation', { name: 'Pasos' }).getByRole('button', { name: 'Letras' });
  await expect(letras).toHaveCount(1);
  await page.getByRole('button', { name: 'Tamaño', exact: true }).click();
  await page.locator('.opcion', { hasText: 'Carro de la compra' }).click();
  await esperarModelo(page);
  await expect(letras).toHaveCount(0);
  await expect(medidas(page)).toContainText('2,2 mm');
  await expect(page.getByText(/tamaño de una moneda de 1 euro/)).toBeVisible();
  await page.waitForTimeout(400);
  await page.screenshot({ path: info.outputPath('ficha-carro.png') });
  await page.locator('.opcion', { hasText: 'Juego o premio' }).click();
  await esperarModelo(page);
  await expect(medidas(page)).toContainText('40 mm');
  await expect(letras).toHaveCount(1);
  expect(errores).toEqual([]);
});

test('trofeo: elegir remate, dos colores, por detrás y descargar', async ({ page }, info) => {
  const errores = vigilarConsola(page);
  await page.goto('./');
  await page.getByTestId('proyecto-trofeo').click();
  await expect(page.getByTestId('semaforo')).toHaveText(/Listo para imprimir/, { timeout: 20_000 });
  await expect(medidas(page)).toContainText('100 mm');
  await page.waitForTimeout(400);
  await page.screenshot({ path: info.outputPath('trofeo-inicio.png') });
  const pasos = page.getByRole('navigation', { name: 'Pasos' });
  for (const nombre of ['Cohete', 'Corona', 'Balón']) {
    await page.locator('.opcion', { hasText: nombre }).click();
    await page.waitForTimeout(250); // el cálculo empieza con un pequeño retardo
    await esperarModelo(page);
    await page.waitForTimeout(400);
    await page.screenshot({ path: info.outputPath(`trofeo-${nombre}.png`) });
  }
  // El balón no lleva número ni dibujo: ese paso desaparece.
  await expect(pasos.getByRole('button', { name: 'Dibujo' })).toHaveCount(0);
  await page.locator('.opcion', { hasText: /^Copa$/ }).click();
  await expect(pasos.getByRole('button', { name: 'Dibujo' })).toHaveCount(1);
  await page.getByRole('button', { name: 'Siguiente: Peana' }).click();
  await page.locator('.opcion', { hasText: 'Podio' }).click();
  await page.waitForTimeout(250);
  await esperarModelo(page);
  await page.waitForTimeout(400);
  await page.screenshot({ path: info.outputPath('trofeo-podio.png') });
  await page.getByRole('button', { name: 'Texto', exact: true }).click();
  await page.getByLabel(/Texto de la peana/).fill('LIGA ESCOLAR\n6º A');
  // A dos colores, la copa conserva el suyo y la peana pasa a negro.
  await page.locator('.numero-colores__opcion', { hasText: 'Dos colores' }).click();
  await esperarModelo(page);
  await expect(page.getByTestId('filamento-elegido')).toHaveText('Negro');
  await expect(page.getByTestId('dos-colores')).toContainText('donde empieza el trofeo');
  await page.waitForTimeout(400);
  await page.screenshot({ path: info.outputPath('trofeo-dos-colores.png') });
  await page.getByRole('button', { name: 'Por detrás', exact: true }).click();
  await page.getByLabel(/Texto por detrás/).fill('CEIP\n2026');
  await esperarModelo(page);
  await page.getByRole('button', { name: 'Ver por detrás' }).click();
  await page.waitForTimeout(400);
  await page.screenshot({ path: info.outputPath('trofeo-detras.png') });
  const [descarga] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Descargar 3MF' }).click()]);
  expect(descarga.suggestedFilename()).toBe('trofeo-liga-escolar.3mf');
  await page.locator('.numero-colores__opcion', { hasText: 'Un color' }).click();
  await expect(page.getByTestId('filamento-elegido')).not.toHaveText('Negro');
  expect(errores).toEqual([]);
});

test('dibujos por temas: cambiar de tema, elegir y volver a encontrar el elegido', async ({ page }, info) => {
  const errores = vigilarConsola(page);
  await page.goto('./#/crear/placa');
  await expect(page.getByTestId('semaforo')).toHaveText(/Listo para imprimir/, { timeout: 20_000 });
  const pasos = page.getByRole('navigation', { name: 'Pasos' });
  await pasos.getByRole('button', { name: 'Dibujo' }).click();
  const temas = page.getByRole('group', { name: 'Temas' });
  const dibujos = page.getByRole('group', { name: 'Dibujo', exact: true });
  await expect(temas.getByRole('button')).toHaveCount(12);
  await expect(temas.getByRole('button', { name: 'Favoritos' })).toHaveAttribute('aria-pressed', 'true');
  // Los 12 temas suman todos los dibujos; «Sin dibujo» y «Mi imagen» están siempre.
  let total = 0;
  for (const tema of await temas.getByRole('button').all()) {
    await tema.click();
    await expect(dibujos.getByRole('radio', { name: 'Mi imagen' })).toBeVisible();
    total += (await dibujos.getByRole('radio').count()) - 2;
  }
  expect(total).toBe(143);
  await temas.getByRole('button', { name: 'Animales' }).click();
  await dibujos.getByRole('radio', { name: 'Elefante' }).check();
  await esperarModelo(page);
  await expect(page.getByTestId('semaforo')).toHaveText(/Listo para imprimir/);
  await page.screenshot({ path: info.outputPath('dibujos-por-temas.png') });
  // Al volver al paso se abre el tema del dibujo elegido
  await pasos.getByRole('button', { name: 'Forma' }).click();
  await pasos.getByRole('button', { name: 'Dibujo' }).click();
  await expect(dibujos.getByRole('radio', { name: 'Elefante' })).toBeChecked();
  expect(errores).toEqual([]);
});

test('muñeco: elegir personaje, cambiar piezas, sorpresa, dos colores y descargar', async ({ page }, info) => {
  const errores = vigilarConsola(page);
  await page.goto('./');
  await page.getByTestId('proyecto-muneco').click();
  await expect(page.getByTestId('semaforo')).toHaveText(/Listo para imprimir/, { timeout: 20_000 });
  // Todas las fotos de las tarjetas se cargan
  const fotos = page.locator('.opcion__foto');
  await expect(fotos).toHaveCount(31);
  for (const f of await fotos.all()) {
    await f.scrollIntoViewIfNeeded();
    await expect.poll(() => f.evaluate((i: HTMLImageElement) => i.naturalWidth)).toBeGreaterThan(0);
  }
  await page.getByRole('radio', { name: 'Gato', exact: true }).check();
  await esperarModelo(page);
  await page.screenshot({ path: info.outputPath('muneco-personaje.png') });

  // Una pieza distinta: al gato se le pone corona
  const pasos = page.getByRole('navigation', { name: 'Pasos' });
  await pasos.getByRole('button', { name: 'Pelo y gorro' }).click();
  await page.getByRole('group', { name: 'En la cabeza' }).getByRole('radio', { name: 'Corona' }).check();
  await esperarModelo(page);

  // La sorpresa se puede deshacer
  await page.getByRole('button', { name: '¡Sorpréndeme!' }).click();
  await esperarModelo(page);
  await expect(page.getByTestId('semaforo')).toHaveText(/Listo para imprimir/);
  await page.getByRole('button', { name: 'Volver al de antes' }).click();
  await esperarModelo(page);
  await expect(page.getByRole('group', { name: 'En la cabeza' }).getByRole('radio', { name: 'Corona' })).toBeChecked();
  await expect(page.getByRole('button', { name: 'Volver al de antes' })).toHaveCount(0);

  // Con dos colores, la figura conserva el suyo
  const antes = await page.getByTestId('filamento-elegido').textContent();
  await page.getByRole('radio', { name: 'Dos colores' }).check();
  await esperarModelo(page);
  await expect(page.getByTestId('filamento-elegido')).toHaveText(antes!);
  await expect(page.getByTestId('dos-colores')).toContainText('impresora de varios colores');
  const [descarga] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Descargar 3MF' }).click()]);
  expect(descarga.suggestedFilename()).toBe('muneco-mi-muneco.3mf');
  expect((await readFile((await descarga.path())!)).subarray(0, 2).toString()).toBe('PK');
  expect(errores).toEqual([]);
});

test('figura: elegir idea, cambiar pisos y ponerle cara', async ({ page }) => {
  const errores = vigilarConsola(page);
  await page.goto('./#/crear/figura');
  await esperarModelo(page);
  await expect(medidas(page)).toContainText('84,0 mm');
  await page.getByRole('radio', { name: 'Empezar con un cubo' }).check();
  await esperarModelo(page);
  await expect(medidas(page)).toContainText('40 mm');
  const pasos = page.getByRole('navigation', { name: 'Pasos' });
  await expect(pasos.getByRole('button', { name: 'Arriba' })).toHaveCount(0); // con una sola figura no hay más pisos
  await pasos.getByRole('button', { name: 'Efectos' }).click();
  await page.getByText('Ponerle cara a la figura de arriba').click();
  await expect(page.getByRole('group', { name: 'Ojos' })).toBeVisible();
  await esperarModelo(page);
  await expect(page.getByTestId('semaforo')).toHaveText(/Listo para imprimir/);
  expect(errores).toEqual([]);
});
