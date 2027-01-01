// Auditoría automática de accesibilidad (axe-core, WCAG 2.1 A y AA) de cada pantalla.
import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';

async function auditar(page: Page) {
  const r = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze();
  const resumen = r.violations.map((v) => `${v.id} (${v.impact}): ${v.nodes.map((n) => n.target.join(' ')).slice(0, 4).join(' | ')}`);
  expect(resumen, resumen.join('\n')).toEqual([]);
}
// Sin animaciones: axe mide el contraste en el instante y una transición de opacidad daría falsos fallos.
test.beforeEach(async ({ page }) => { await page.emulateMedia({ reducedMotion: 'reduce' }); });

async function esperarModelo(page: Page) {
  await expect(page.getByTestId('semaforo')).toBeVisible({ timeout: 20_000 });
  await expect(page.getByTestId('fabricando')).toHaveCount(0, { timeout: 20_000 });
}

test('portada sin diseños', async ({ page }) => {
  await page.goto('./');
  await expect(page.getByText('¿Tienes una copia')).toBeVisible();
  await auditar(page);
});

for (const plantilla of ['llavero', 'iman', 'placa', 'medalla', 'ficha', 'trofeo', 'muneco', 'figura', 'dibujo']) {
  test(`editor: ${plantilla}, todos los pasos`, async ({ page }) => {
    await page.goto(`./#/crear/${plantilla}`);
    await esperarModelo(page);
    const pasos = page.getByRole('navigation', { name: 'Pasos' }).getByRole('button');
    const n = await pasos.count();
    expect(n).toBeGreaterThan(2);
    for (let i = 0; i < n; i++) {
      await pasos.nth(i).click();
      await auditar(page);
    }
    // También con el modo de dos colores abierto (dos paletas y consejos)
    await page.getByRole('radio', { name: 'Dos colores' }).check();
    await esperarModelo(page);
    await auditar(page);
  });
}

test('portada con Mis diseños, borrar y guía', async ({ page }) => {
  await page.goto('./#/crear/llavero');
  await esperarModelo(page);
  await page.getByRole('button', { name: 'Descargar STL' }).click();
  await expect(page.getByTestId('guardado')).toHaveText('Guardado en Mis diseños', { timeout: 10_000 });
  await auditar(page);
  await page.goto('./');
  await expect(page.getByTestId('mis-disenos')).toBeVisible();
  await auditar(page);
  await page.getByTestId('mis-disenos').getByRole('button', { name: /^Borrar/ }).click();
  await auditar(page);
  await page.goto('./#/imprimir');
  await auditar(page);
  await page.goto('./#/diseno/no-existe');
  await expect(page.getByRole('heading', { name: 'No encontramos este diseño' })).toBeVisible();
  await auditar(page);
});

test('semáforo con avisos y tarjeta del imán', async ({ page }) => {
  // El imán que no cabe ya no bloquea (la pieza crece sola): se audita el semáforo con avisos.
  await page.goto('./#/crear/iman');
  await esperarModelo(page);
  await page.getByRole('button', { name: 'Con carácter', exact: true }).click();
  await page.getByRole('radio', { name: 'Estrella' }).check();
  await esperarModelo(page);
  await page.getByRole('button', { name: 'Imán', exact: true }).click();
  await expect(page.locator('.panel').getByTestId('iman-necesario')).toBeVisible();
  await expect(page.locator('.avisos')).toBeVisible();
  await auditar(page);
});

test('solo con teclado: crear un llavero y descargarlo', async ({ page }) => {
  await page.goto('./');
  // El primer proyecto disponible se alcanza tabulando y se abre con Intro.
  let enlace = '';
  for (let i = 0; i < 15 && !enlace.includes('crear/llavero'); i++) {
    await page.keyboard.press('Tab');
    enlace = await page.evaluate(() => (document.activeElement as HTMLAnchorElement | null)?.getAttribute('href') ?? '');
  }
  expect(enlace).toContain('crear/llavero');
  await page.keyboard.press('Enter');
  await esperarModelo(page);
  // Todo control interactivo debe verse con foco (anillo visible) y tener nombre accesible.
  const sinNombre = await page.evaluate(() =>
    [...document.querySelectorAll('button, a[href], input, select, textarea')]
      .filter((e) => !(e as HTMLElement).closest('[hidden]'))
      .filter((e) => {
        const el = e as HTMLInputElement;
        const etiqueta = el.labels?.length || el.getAttribute('aria-label') || el.getAttribute('aria-labelledby') || el.textContent?.trim() || el.querySelector('img[alt]:not([alt=""])');
        return !etiqueta;
      }).map((e) => e.outerHTML.slice(0, 80)));
  expect(sinNombre).toEqual([]);
  // Llegar a «Descargar STL» solo tabulando.
  let texto = '';
  for (let i = 0; i < 120 && texto !== 'Descargar STL'; i++) {
    await page.keyboard.press('Tab');
    texto = await page.evaluate(() => document.activeElement?.textContent?.trim() ?? '');
  }
  expect(texto).toBe('Descargar STL');
  const anillo = await page.evaluate(() => getComputedStyle(document.activeElement!).outlineStyle);
  expect(anillo).not.toBe('none');
  const [descarga] = await Promise.all([page.waitForEvent('download'), page.keyboard.press('Enter')]);
  expect(descarga.suggestedFilename()).toMatch(/\.stl$/);
});

test('zonas táctiles de al menos 44 × 44 px en tableta', async ({ page }, info) => {
  test.skip(info.project.name !== 'tablet', 'solo en tableta');
  const medir = () => page.evaluate(() =>
    [...document.querySelectorAll('button, a[href], input[type=radio], input[type=checkbox], input[type=range], select')]
      .map((e) => {
        // Para radios y casillas cuenta la etiqueta que los envuelve (es la zona que se toca).
        const zona = (e.matches('input[type=radio], input[type=checkbox]') ? e.closest('label') : null) ?? e;
        const r = zona.getBoundingClientRect();
        return { html: zona.outerHTML.slice(0, 90), w: Math.round(r.width), h: Math.round(r.height), visible: r.width > 0 && getComputedStyle(zona).visibility !== 'hidden' };
      })
      // Los enlaces dentro de un párrafo (licencia, guía) quedan fuera: WCAG 2.5.8 los exceptúa.
      .filter((z) => z.visible && (z.w < 44 || z.h < 44) && !/^<a (?!class="(volver|marca|tarjeta|diseno|aviso))/.test(z.html)));
  for (const ruta of ['./', './#/imprimir']) {
    await page.goto(ruta);
    expect(await medir(), ruta).toEqual([]);
  }
  for (const plantilla of ['llavero', 'iman', 'placa', 'medalla', 'ficha', 'trofeo', 'muneco', 'figura', 'dibujo']) {
    await page.goto(`./#/crear/${plantilla}`);
    await esperarModelo(page);
    const pasos = page.getByRole('navigation', { name: 'Pasos' }).getByRole('button');
    for (let i = 0; i < await pasos.count(); i++) {
      await pasos.nth(i).click();
      const pequenos = await medir();
      expect(pequenos, `${plantilla} paso ${i + 1}\n${JSON.stringify(pequenos, null, 1)}`).toEqual([]);
    }
  }
});

test('sin WebGL: se puede diseñar y descargar igual', async ({ page }) => {
  await page.addInitScript(() => {
    const original = HTMLCanvasElement.prototype.getContext;
    // @ts-expect-error simulamos un ordenador sin gráficos 3D
    HTMLCanvasElement.prototype.getContext = function (tipo: string, ...resto: unknown[]) {
      return /webgl/.test(tipo) ? null : original.call(this, tipo, ...resto);
    };
  });
  const errores: string[] = [];
  page.on('pageerror', (e) => errores.push(e.message));
  await page.goto('./#/crear/llavero');
  await expect(page.getByTestId('sin-3d')).toBeVisible({ timeout: 20_000 });
  await expect(page.getByRole('button', { name: 'Vista inicial' })).toBeHidden();
  await esperarModelo(page);
  await expect(page.getByTestId('semaforo')).toHaveText(/Listo para imprimir/);
  const [d] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Descargar STL' }).click()]);
  expect(d.suggestedFilename()).toMatch(/\.stl$/);
  await expect(page.getByTestId('guardado')).toHaveText('Guardado en Mis diseños', { timeout: 10_000 });
  await auditar(page);
  expect(errores).toEqual([]);
});

test('la versión publicada tiene política de seguridad y no la incumple', async ({ page }) => {
  const violaciones: string[] = [];
  page.on('console', (m) => { if (/Content.Security.Policy|Refused to/i.test(m.text())) violaciones.push(m.text()); });
  const peticiones: string[] = [];
  // Mismo origen que la web probada (sirve también con la ruta /minifabrica3d/ de GitHub Pages).
  const origen = new URL(test.info().project.use.baseURL ?? 'http://localhost:4173/').origin;
  page.on('request', (r) => { const u = new URL(r.url()); if (u.origin !== origen && u.protocol !== 'data:' && u.protocol !== 'blob:') peticiones.push(r.url()); });
  await page.goto('./');
  expect(await page.locator('meta[http-equiv="Content-Security-Policy"]').count()).toBe(1);
  await page.goto('./#/crear/iman');
  await esperarModelo(page);
  await expect(page.getByTestId('semaforo')).toHaveText(/Listo para imprimir/);
  await page.getByRole('button', { name: 'Descargar 3MF' }).click();
  await expect(page.getByTestId('guardado')).toHaveText('Guardado en Mis diseños', { timeout: 10_000 });
  await page.goto('./');
  await expect(page.getByTestId('mis-disenos').locator('img')).toHaveCount(1);
  await page.goto('./#/imprimir');
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  expect(violaciones).toEqual([]);
  // Ninguna petición a servidores de fuera (privacidad del alumnado).
  expect(peticiones).toEqual([]);
});

test('editor: imagen propia subida', async ({ page }) => {
  await page.goto('./#/crear/iman');
  await esperarModelo(page);
  await page.getByRole('button', { name: 'Dibujo', exact: true }).click();
  await page.getByRole('radio', { name: 'Mi imagen' }).check();
  await auditar(page);
  await page.getByTestId('subir-imagen').setInputFiles(new URL('./imagenes/gato.png', import.meta.url).pathname);
  await expect(page.getByTestId('previa-imagen')).toBeVisible();
  await esperarModelo(page);
  await page.getByText('¿Qué imagen sale mejor?').click();
  await auditar(page);
});
