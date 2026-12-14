// PequeFábrica 3D. © David 2026. Diseñado por David OZC.
// Licencia CC BY-NC-ND 4.0 (Reconocimiento - NoComercial - SinObraDerivada). Uso gratuito en centros educativos.
import { describe, expect, it } from 'vitest';
import { almacenEnMemoria, Disenos, MAXIMO_DISENOS } from '../src/almacen/disenos';
import { ErrorProyecto, leerProyecto, proyectoAJSON } from '../src/exportar/proyecto';

const base = { plantilla: 'llavero', nombre: 'Llavero de Sara', parametros: { texto: 'Sara', forma: 'corazon', grosor: 4 }, color: '#12B5A6' };

describe('Mis diseños', () => {
  it('guarda, lee y actualiza conservando la fecha de creación', async () => {
    const d = new Disenos(almacenEnMemoria());
    const a = await d.guardar({ id: 'a', ...base }, new Date('2026-12-01T10:00:00Z'));
    const b = await d.guardar({ id: 'a', ...base, nombre: 'Nuevo' }, new Date('2026-12-02T10:00:00Z'));
    expect(b.creado).toBe(a.creado);
    expect(b.modificado).toBe('2026-12-02T10:00:00.000Z');
    const leido = await d.obtener('a');
    expect(leido?.nombre).toBe('Nuevo');
    expect(leido?.parametros.texto).toBe('Sara');
    expect(leido?.color).toBe('#12b5a6');
  });

  it('lista del más reciente al más antiguo y borra', async () => {
    const d = new Disenos(almacenEnMemoria());
    await d.guardar({ id: 'viejo', ...base }, new Date('2026-01-01'));
    await d.guardar({ id: 'nuevo', ...base }, new Date('2026-06-01'));
    expect((await d.listar()).map((x) => x.id)).toEqual(['nuevo', 'viejo']);
    await d.borrar('viejo');
    expect((await d.listar()).map((x) => x.id)).toEqual(['nuevo']);
  });

  it('no deja pasar datos manipulados del almacén', async () => {
    const almacen = almacenEnMemoria();
    await almacen.set('x', { id: 'x', plantilla: 'llavero', nombre: 'X', parametros: { grosor: 999, forma: '<img>' }, miniatura: 'javascript:alert(1)' });
    await almacen.set('y', { id: 'y', plantilla: 'no-existe', parametros: {} });
    await almacen.set('z', 'basura');
    const lista = await new Disenos(almacen).listar();
    expect(lista).toHaveLength(1);
    expect(lista[0].parametros.grosor).toBe(6);
    expect(lista[0].parametros.forma).toBe('rectangulo');
    expect(lista[0].miniatura).toBeUndefined();
  });

  it('no supera el máximo: borra los más antiguos', async () => {
    const d = new Disenos(almacenEnMemoria());
    for (let i = 0; i < MAXIMO_DISENOS + 3; i++) await d.guardar({ id: `d${i}`, ...base }, new Date(Date.UTC(2026, 0, 1, 0, i)));
    const lista = await d.listar();
    expect(lista).toHaveLength(MAXIMO_DISENOS);
    expect(lista.some((x) => x.id === 'd0')).toBe(false);
  });

  it('ida y vuelta con el archivo .pf3d.json, color incluido', async () => {
    const d = new Disenos(almacenEnMemoria());
    const g = await d.guardar({ id: 'a', ...base });
    const texto = proyectoAJSON(Disenos.aProyecto(g));
    expect(leerProyecto(texto).color).toBe('#12b5a6');
    const importado = await d.importar(texto);
    expect(importado.id).not.toBe('a');
    expect(importado.parametros).toEqual(g.parametros);
    await expect(d.importar('{"hola":1}')).rejects.toBeInstanceOf(ErrorProyecto);
  });
});

describe('archivos hostiles', () => {
  it('ignora __proto__, constructor y claves desconocidas', async () => {
    const texto = '{"formato":"pequefabrica3d-proyecto","version":1,"plantilla":"llavero","nombre":"X","parametros":{"__proto__":{"texto":"HACK","grosor":1},"constructor":{"x":1},"toString":5,"texto":"Ana"}}';
    const d = await new Disenos(almacenEnMemoria()).importar(texto);
    expect(Object.getPrototypeOf(d.parametros)).toBe(Object.prototype);
    expect(d.parametros.texto).toBe('Ana');
    expect(Object.keys(d.parametros)).not.toContain('constructor');
    expect(({} as Record<string, unknown>).texto).toBeUndefined();
  });
  it('rechaza miniaturas que no son imágenes rasterizadas', async () => {
    const almacen = almacenEnMemoria();
    for (const miniatura of ['data:image/svg+xml;base64,PHN2Zz4=', 'data:image/png;base64,AAA" onerror="x', 'data:image/png;base64,' + 'A'.repeat(1_100_000)]) {
      await almacen.set('m', { id: 'm', plantilla: 'llavero', nombre: 'M', parametros: {}, miniatura });
      expect((await new Disenos(almacen).obtener('m'))?.miniatura).toBeUndefined();
    }
  });
});
