// PequeFábrica 3D. © David 2026. Diseñado por David OZC.
// Licencia CC BY-NC-ND 4.0 (Reconocimiento - NoComercial - SinObraDerivada). Uso gratuito en centros educativos.
/** Editor por pasos: controles de la plantilla a un lado, visor 3D y comprobación al otro. */
import '@fontsource/baloo-2/800.css';
import './editor.css';
import { useEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import { PLANTILLAS } from '../../plantillas/registro';
import { proporcionFija } from '../../plantillas/proporciones';
import { aplicarCambio, normalizarParametros, type Campo, type GrupoId, type Plantilla, type Rango } from '../../plantillas/tipos';
import type { Forma } from '../../motor/formas';
import type { Miniaturas } from '../../motor/miniaturas';
import { crearProyecto, proyectoAJSON } from '../../exportar/proyecto';
import { ClienteMotor, type ResultadoMotor } from '../../worker/cliente';
import { Visor } from '../../visor/Visor';
import { descargar, nombreSeguro } from '../descargar';
import { Marca } from '../Marca';
import { enlaceInicio } from '../ruta';
import { Comprobar, FILAMENTOS } from './Comprobar';
import { Control } from './Controles';
import { comparaTamano, CONSEJO, NOMBRE_PASO } from './textos';

type Params = Record<string, unknown>;

// Un único worker para toda la visita (StrictMode monta los efectos dos veces).
let motorGlobal: ClienteMotor | null = null;
const obtenerMotor = () => (motorGlobal ??= new ClienteMotor());
// Lo que el alumno lleva hecho en cada proyecto se conserva mientras no cierre la pestaña.
const borradores = new Map<string, { params: Params; color: string }>();

export default function Editor({ plantillaId }: { plantillaId: string }) {
  const plantilla = PLANTILLAS[plantillaId] as Plantilla<Params>;
  const motor = useMemo(obtenerMotor, []);
  const [params, setParams] = useState<Params>(() => borradores.get(plantillaId)?.params ?? normalizarParametros(plantilla, {}));
  const [color, setColor] = useState<string>(() => borradores.get(plantillaId)?.color ?? FILAMENTOS[0].hex);
  const [paso, setPaso] = useState(0);
  const [resultado, setResultado] = useState<ResultadoMotor | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [calculando, setCalculando] = useState(true);
  const [miniaturas, setMiniaturas] = useState<Miniaturas | null>(null);
  const visorRef = useRef<Visor | null>(null);
  const lienzoRef = useRef<HTMLDivElement>(null);

  const grupos = useMemo(() => [...new Set(plantilla.campos.map((c) => c.grupo))], [plantilla]);
  const grupo: GrupoId = grupos[paso];

  useEffect(() => {
    visorRef.current = new Visor(lienzoRef.current!, color);
    return () => visorRef.current?.destruir();
    // El color inicial se aplica al crear el visor; los cambios llegan por setColor.
  }, []);
  useEffect(() => { visorRef.current?.setColor(color); }, [color]);
  useEffect(() => { motor.miniaturas().then(setMiniaturas, () => setMiniaturas(null)); }, [motor]);
  useEffect(() => { borradores.set(plantillaId, { params, color }); }, [plantillaId, params, color]);

  useEffect(() => {
    setCalculando(true);
    const t = setTimeout(async () => {
      try {
        const r = await motor.procesar(plantillaId, params);
        if (!r) return; // llegó una petición más reciente
        setResultado(r);
        setError(null);
        visorRef.current?.setMalla(r.malla);
        setCalculando(false);
      } catch (e) {
        setError(e instanceof Error ? e.message : String(e));
        setCalculando(false);
      }
    }, 120);
    return () => clearTimeout(t);
  }, [motor, plantillaId, params]);

  const rangos = plantilla.rangos(params) as Record<string, Rango | undefined>;
  const cambiar = (clave: string, valor: unknown) => setParams((p) => aplicarCambio(plantilla, p, clave, valor));
  const nombre = String(params.texto ?? plantilla.nombre).split('\n')[0].trim() || plantilla.nombre;
  const archivo = nombreSeguro(`${plantillaId}-${nombre}`);

  const onDescargar = async (formato: 'stl' | '3mf') => {
    descargar(await motor.exportar(formato, nombre, color), `${archivo}.${formato}`);
  };
  const onGuardar = () => {
    const json = proyectoAJSON(crearProyecto(plantillaId, nombre, resultado?.parametros ?? params));
    descargar(new Blob([json], { type: 'application/json' }), `${archivo}.pf3d.json`);
  };
  const irADescargar = () => {
    const panel = document.getElementById('comprobar');
    panel?.scrollIntoView({ behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' });
    panel?.focus({ preventScroll: true });
  };

  const informe = resultado?.informe;
  const campos = (plantilla.campos as Campo<Params>[]).filter((c) => c.grupo === grupo);
  const ultimo = paso === grupos.length - 1;

  return (
    <div className="editor" style={{ '--pieza': color } as CSSProperties}>
      <header className="editor__barra">
        <a className="volver" href={enlaceInicio}>
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" /></svg>
          Proyectos
        </a>
        <Marca pequena />
      </header>

      <section className="panel" aria-labelledby="titulo-editor">
        <h1 id="titulo-editor" className="panel__titulo">{plantilla.nombre}</h1>
        <nav aria-label="Pasos">
          <ol className="pasos">
            {grupos.map((g, i) => (
              <li key={g}>
                <button type="button" className="paso" aria-current={i === paso ? 'step' : undefined} onClick={() => setPaso(i)}>
                  <span className="paso__num" aria-hidden="true">{i + 1}</span>{NOMBRE_PASO[g]}
                </button>
              </li>
            ))}
          </ol>
        </nav>

        <div className="panel__controles" key={grupo}>
          {campos.map((c) => (
            <Control key={c.clave} campo={c} valor={params[c.clave]} rango={rangos[c.clave]} miniaturas={miniaturas} onCambio={(v) => cambiar(c.clave, v)} />
          ))}
          <p className="consejo">
            {grupo === 'medidas' && informe
              ? `Mide ${Math.round(Math.max(informe.dimensiones.x, informe.dimensiones.y))} mm en su lado más largo: ${comparaTamano(Math.max(informe.dimensiones.x, informe.dimensiones.y))}.`
              : CONSEJO[grupo]}
            {grupo === 'medidas' && typeof params.forma === 'string' && proporcionFija(params.forma as Forma) && ' Esta forma guarda su proporción: el largo y el alto cambian juntos.'}
          </p>
        </div>

        <div className="panel__navegacion">
          <button type="button" className="boton boton--suave" disabled={paso === 0} onClick={() => setPaso(paso - 1)}>Anterior</button>
          {ultimo
            ? <button type="button" className="boton boton--principal" onClick={irADescargar}>Ir a descargar</button>
            : <button type="button" className="boton boton--principal" onClick={() => setPaso(paso + 1)}>Siguiente: {NOMBRE_PASO[grupos[paso + 1]]}</button>}
        </div>
      </section>

      <section className="escenario" aria-label="Vista 3D">
        <div ref={lienzoRef} className="escenario__lienzo" data-testid="visor" />
        <div className="escenario__vistas" role="group" aria-label="Cambiar la vista">
          <button type="button" className="boton-vista" onClick={() => visorRef.current?.vistaInicial()}>Vista inicial</button>
          <button type="button" className="boton-vista" onClick={() => visorRef.current?.vistaSuperior()}>Desde arriba</button>
          <button type="button" className="boton-vista" onClick={() => visorRef.current?.vistaInferior()}>Ver por debajo</button>
        </div>
        <p className="escenario__ayuda">Arrastra para girar. Usa la rueda o dos dedos para acercar.</p>
      </section>

      <Comprobar resultado={resultado} calculando={calculando} error={error} color={color} onColor={setColor} onDescargar={onDescargar} onGuardar={onGuardar} />
    </div>
  );
}
