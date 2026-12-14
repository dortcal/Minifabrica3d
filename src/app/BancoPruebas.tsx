/**
 * Banco de pruebas del motor (provisional). NO es la interfaz final para el alumnado (tarea 4-5):
 * sirve para comprobar en un navegador real que worker, visor, validación y exportación funcionan.
 */
import { useEffect, useMemo, useRef, useState } from 'react';
import { PLANTILLAS } from '../plantillas/registro';
import type { Campo } from '../plantillas/tipos';
import { crearProyecto, proyectoAJSON } from '../exportar/proyecto';
import { ClienteMotor, type ResultadoMotor } from '../worker/cliente';
import { Visor } from '../visor/Visor';
import { descargar, nombreSeguro } from './descargar';

type Params = Record<string, unknown>;

let motorGlobal: ClienteMotor | null = null;
const obtenerMotor = () => (motorGlobal ??= new ClienteMotor());

export function BancoPruebas() {
  const [plantillaId, setPlantillaId] = useState('llavero');
  const plantilla = PLANTILLAS[plantillaId];
  const [params, setParams] = useState<Params>(() => ({ ...plantilla.valoresIniciales }));
  const [resultado, setResultado] = useState<ResultadoMotor | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [calculando, setCalculando] = useState(false);
  // Un único worker para toda la vida de la página (StrictMode monta los efectos dos veces).
  const motor = useMemo(() => obtenerMotor(), []);
  const visorRef = useRef<Visor | null>(null);
  const lienzoRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    visorRef.current = new Visor(lienzoRef.current!);
    return () => visorRef.current?.destruir();
  }, []);

  useEffect(() => {
    setCalculando(true);
    const t = setTimeout(async () => {
      try {
        const r = await motor.procesar(plantillaId, params);
        if (!r) return;
        setResultado(r);
        setError(null);
        visorRef.current?.setMalla(r.malla);
      } catch (e) {
        setError(e instanceof Error ? e.message : String(e));
      } finally {
        setCalculando(false);
      }
    }, 120);
    return () => clearTimeout(t);
  }, [motor, plantillaId, params]);

  const rangos = plantilla.rangos(params as never) as Record<string, { min: number; max: number } | undefined>;
  const cambiar = (clave: string, valor: unknown) => setParams((p) => ({ ...p, [clave]: valor }));
  const nombre = String(params.texto ?? plantilla.nombre).replace(/\n/g, ' ').trim() || plantilla.nombre;

  const exportar = async (formato: 'stl' | '3mf') => {
    descargar(await motor.exportar(formato, nombre), `${nombreSeguro(`${plantillaId}-${nombre}`)}.${formato}`);
  };
  const exportarProyecto = () => {
    const json = proyectoAJSON(crearProyecto(plantillaId, nombre, resultado?.parametros ?? params));
    descargar(new Blob([json], { type: 'application/json' }), `${nombreSeguro(`${plantillaId}-${nombre}`)}.mf3d.json`);
  };

  const informe = resultado?.informe;
  return (
    <div className="banco">
      <header className="banco__cabecera">
        <h1>Mini Fábrica 3D <small>banco de pruebas del motor</small></h1>
        <label>Proyecto{' '}
          <select value={plantillaId} onChange={(e) => { setPlantillaId(e.target.value); setParams({ ...PLANTILLAS[e.target.value].valoresIniciales }); visorRef.current?.vistaInicial(); }}>
            {Object.values(PLANTILLAS).map((p) => <option key={p.id} value={p.id}>{p.nombre}</option>)}
          </select>
        </label>
      </header>

      <aside className="banco__panel" aria-label="Opciones">
        {(plantilla.campos as Campo<Params>[]).map((c) => (
          <div className="campo" key={c.clave}>
            <label htmlFor={c.clave}>{c.etiqueta}{c.tipo === 'numero' && <output>{Number(params[c.clave]).toFixed(c.paso < 1 ? 1 : 0)} mm</output>}</label>
            {c.tipo === 'numero' && (
              <input id={c.clave} type="range" step={c.paso} min={rangos[c.clave]?.min ?? 0} max={rangos[c.clave]?.max ?? 100}
                value={Number(params[c.clave])} onChange={(e) => cambiar(c.clave, Number(e.target.value))} />
            )}
            {c.tipo === 'texto' && (c.multilinea
              ? <textarea id={c.clave} rows={2} maxLength={c.maxLongitud} value={String(params[c.clave])} onChange={(e) => cambiar(c.clave, e.target.value)} />
              : <input id={c.clave} type="text" maxLength={c.maxLongitud} value={String(params[c.clave])} onChange={(e) => cambiar(c.clave, e.target.value)} />)}
            {c.tipo === 'opcion' && (
              <select id={c.clave} value={String(params[c.clave])} onChange={(e) => cambiar(c.clave, e.target.value)}>
                {c.opciones.map((o) => <option key={o.valor} value={o.valor}>{o.etiqueta}</option>)}
              </select>
            )}
            {c.tipo === 'interruptor' && (
              <input id={c.clave} type="checkbox" checked={Boolean(params[c.clave])} onChange={(e) => cambiar(c.clave, e.target.checked)} />
            )}
          </div>
        ))}
      </aside>

      <main className="banco__visor">
        <div ref={lienzoRef} className="lienzo" data-testid="visor" />
        <div className="banco__vistas">
          <button onClick={() => visorRef.current?.vistaInicial()}>Vista inicial</button>
          <button onClick={() => visorRef.current?.vistaInferior()}>Ver por debajo</button>
        </div>
        {calculando && <div className="banco__estado" role="status" data-testid="fabricando">Fabricando…</div>}
      </main>

      <section className="banco__informe" aria-live="polite">
        {error && <p className="aviso aviso--bloqueo">{error}</p>}
        {informe && (
          <>
            <p className={informe.imprimible ? 'semaforo semaforo--ok' : 'semaforo semaforo--ko'} data-testid="semaforo">
              {informe.imprimible ? '✔ Listo para imprimir' : '✖ Hay que arreglar algo'}
            </p>
            <p data-testid="medidas">Medidas: {informe.dimensiones.x} × {informe.dimensiones.y} × {informe.dimensiones.z} mm
              · {(informe.volumenMm3 / 1000).toFixed(1)} cm³ · {informe.triangulos} triángulos · {informe.piezas} pieza(s)
              · {informe.agujeros} agujero(s) · {resultado!.milisegundos} ms</p>
            <ul>
              {informe.avisos.map((a, i) => <li key={i} className={`aviso aviso--${a.gravedad}`} title={a.detalle}>{a.mensaje}</li>)}
            </ul>
          </>
        )}
        <div className="banco__descargas">
          <button disabled={!informe?.imprimible || calculando} onClick={() => exportar('3mf')}>Descargar 3MF</button>
          <button disabled={!informe?.imprimible || calculando} onClick={() => exportar('stl')}>Descargar STL</button>
          <button disabled={!resultado} onClick={exportarProyecto}>Guardar proyecto (.json)</button>
        </div>
      </section>
    </div>
  );
}
