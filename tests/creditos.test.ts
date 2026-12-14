import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { a3MF } from '../src/exportar/tresmf';
import { aSTLBinario } from '../src/exportar/stl';
import { AVISO_LICENCIA, LICENCIA } from '../src/creditos';

function archivos(dir: string): string[] {
  return readdirSync(dir).flatMap((n) => {
    const p = join(dir, n);
    return statSync(p).isDirectory() ? archivos(p) : /\.(ts|tsx|css)$/.test(n) ? [p] : [];
  });
}

const malla = { posiciones: new Float32Array([0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1]), indices: new Uint32Array([0, 2, 1, 0, 1, 3, 1, 2, 3, 0, 3, 2]) };

describe('autoría y licencia', () => {
  it.each(archivos('src'))('%s lleva la cabecera de autoría y licencia', (archivo) => {
    const inicio = readFileSync(archivo, 'utf8').slice(0, 300);
    expect(inicio).toContain('PequeFábrica 3D. © David 2026. Diseñado por David OZC.');
    expect(inicio).toContain('CC BY-NC-ND 4.0');
  });

  it('el aviso nombra autor, licencia y uso educativo', () => {
    expect(AVISO_LICENCIA).toMatch(/David OZC/);
    expect(AVISO_LICENCIA).toMatch(/CC BY-NC-ND 4\.0/);
    expect(AVISO_LICENCIA).toMatch(/centros educativos/);
    expect(LICENCIA.url).toBe('https://creativecommons.org/licenses/by-nc-nd/4.0/deed.es');
  });

  it('los archivos exportados indican la aplicación sin apropiarse del diseño del alumno', () => {
    expect(new TextDecoder().decode(aSTLBinario(malla, 'Sara').slice(0, 80))).toContain('PequeFabrica 3D');
    expect(a3MF(malla, { nombre: 'Sara' }).length).toBeGreaterThan(0);
  });

  it('LICENSE y package.json declaran la misma licencia', () => {
    expect(readFileSync('LICENSE', 'utf8')).toContain('CC BY-NC-ND 4.0');
    expect(JSON.parse(readFileSync('package.json', 'utf8')).license).toBe(LICENCIA.spdx);
  });
});
