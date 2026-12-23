// PequeFábrica 3D. © David 2026. Diseñado por David OZC.
// Licencia CC BY-NC-ND 4.0 (Reconocimiento - NoComercial - SinObraDerivada). Uso gratuito en centros educativos.
/** Editor por pasos: controles de la plantilla a un lado, visor 3D y comprobación al otro. */
import '@fontsource/baloo-2/800.css';
import './editor.css';
import { useEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import { PLANTILLAS } from '../../plantillas/registro';
import { proporcionFija } from '../../plantillas/proporciones';
import { aplicarCambio, normalizarParametros, sorprender, type Campo, type GrupoId, type Plantilla, type Rango } from '../../plantillas/tipos';
import { cabeceraFigura, digito } from '../../motor/figura';
import type { Forma } from '../../motor/formas';
import { medidasMontado } from '../../motor/montaje';
import type { Miniaturas } from '../../motor/miniaturas';
import type { Formato } from '../../exportar/formatos';
import { proyectoAJSON } from '../../exportar/proyecto';
import { Disenos, nuevoId, type Diseno } from '../../almacen/disenos';
import { misDisenos } from '../../almacen/navegador';
import { ClienteMotor, type ResultadoMotor } from '../../worker/cliente';
import { Visor } from '../../visor/Visor';
import { descargar, nombreSeguro } from '../descargar';
import { Marca } from '../Marca';
import { enlaceInicio } from '../ruta';
import { Comprobar, segundoPorDefecto } from './Comprobar';
import { COLOR_POR_DEFECTO, filamentoParecido } from './filamentos';
import { Colocador, type Punto } from './Colocador';
import { Control } from './Controles';
import { ImportarFigura } from './ImportarFigura';
import { ImportarImagen } from './ImportarImagen';
import type { FiguraParaGuardar } from './leerFigura';
import { PiezasCompradas } from './PiezasCompradas';
import { ZonasColor } from './ZonasColor';
import { comparaTamano, consejoPaso, NOMBRE_PASO } from './textos';

type Params = Record<string, unknown>;

// Un único worker para toda la visita (StrictMode monta los efectos dos veces).
let motorGlobal: ClienteMotor | null = null;
const obtenerMotor = () => (motorGlobal ??= new ClienteMotor());
type EstadoGuardado = 'nuevo' | 'pendiente' | 'guardando' | 'guardado' | 'error';
const ESPERA_GUARDADO = 800;

/**
 * Página del editor. Con `plantillaId` empieza un diseño nuevo; con `disenoId` abre uno de
 * «Mis diseños». En los dos casos, cada cambio se guarda solo en este navegador.
 */
export default function PaginaEditor(props: { plantillaId: string } | { disenoId: string }) {
  const disenoId = 'disenoId' in props ? props.disenoId : null;
  const [abierto, setAbierto] = useState<Diseno | null | 'cargando'>(disenoId ? 'cargando' : null);
  useEffect(() => {
    if (!disenoId) return;
    misDisenos().obtener(disenoId).then(setAbierto, () => setAbierto(null));
  }, [disenoId]);

  if (disenoId) {
    if (abierto === 'cargando') return <div className="cargando" role="status">Abriendo tu diseño…</div>;
    if (!abierto || !PLANTILLAS[abierto.plantilla]) {
      return (
        <div className="cargando">
          <div className="no-encontrado">
            <h1>No encontramos este diseño</h1>
            <p>Puede que se haya borrado o que esté guardado en otro navegador.</p>
            <a className="boton boton--principal" href={enlaceInicio}>Ir a la portada</a>
          </div>
        </div>
      );
    }
    return <Editor key={abierto.id} plantillaId={abierto.plantilla} diseno={abierto} />;
  }
  const plantillaId = (props as { plantillaId: string }).plantillaId;
  return <Editor key={plantillaId} plantillaId={plantillaId} diseno={null} />;
}

/** El filamento que más se parece al primer color marcado como «segundo» (y que no sea igual que el principal). */
function segundoDelDibujo(p: Params, principal: string): string {
  const colores = cabeceraFigura(String(p.figura ?? ''))?.colores ?? [];
  const zona = colores.find((_, i) => digito(String(p.segundo ?? ''), i, 1) === 1);
  const parecido = zona && filamentoParecido(zona).hex;
  return parecido && parecido !== principal ? parecido : segundoPorDefecto(principal);
}

function Editor({ plantillaId, diseno }: { plantillaId: string; diseno: Diseno | null }) {
  const plantilla = PLANTILLAS[plantillaId] as Plantilla<Params>;
  const motor = useMemo(obtenerMotor, []);
  const id = useMemo(() => diseno?.id ?? nuevoId(), [diseno]);
  const [params, setParams] = useState<Params>(() => diseno?.parametros ?? normalizarParametros(plantilla, {}));
  const [color, setColor] = useState<string>(() => diseno?.color ?? COLOR_POR_DEFECTO);
  // Color de la decoración; null = un solo color.
  const [color2, setColor2] = useState<string | null>(() => diseno?.color2 ?? null);
  const [guardado, setGuardado] = useState<EstadoGuardado>(diseno ? 'guardado' : 'nuevo');
  const creado = useRef(diseno?.creado);
  const [pasoElegido, setPaso] = useState(0);
  const [resultado, setResultado] = useState<ResultadoMotor | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [calculando, setCalculando] = useState(true);
  const [miniaturas, setMiniaturas] = useState<Miniaturas | null>(null);
  const visorRef = useRef<Visor | null>(null);
  const lienzoRef = useRef<HTMLDivElement>(null);

  // Un paso sin ningún control visible (p. ej. «Letras» en la ficha del carro) no se enseña.
  const grupos = [...new Set((plantilla.campos as Campo<Params>[]).filter((c) => c.visible?.(params) ?? true).map((c) => c.grupo))];
  const paso = Math.min(pasoElegido, grupos.length - 1);
  const grupo: GrupoId = grupos[paso];

  const [sin3D, setSin3D] = useState(false);
  useEffect(() => {
    try {
      visorRef.current = new Visor(lienzoRef.current!, color, plantilla.dePie, plantilla.anguloArista);
    } catch {
      // Sin WebGL (ordenador antiguo o gráficos bloqueados) no hay vista 3D, pero el motor
      // sigue calculando la pieza: se puede comprobar y descargar igual.
      setSin3D(true);
      return;
    }
    return () => { visorRef.current?.destruir(); visorRef.current = null; };
    // El color inicial se aplica al crear el visor; los cambios llegan por setColor.
  }, []);
  useEffect(() => { visorRef.current?.setColor(color); }, [color]);
  useEffect(() => { if (color2) visorRef.current?.setColor2(color2); }, [color2]);
  useEffect(() => { motor.miniaturas().then(setMiniaturas, () => setMiniaturas(null)); }, [motor]);

  // Guardado automático en «Mis diseños» (solo cuando el alumno ha cambiado algo).
  const cambiarColor = (c: string) => { setColor(c); setGuardado('pendiente'); };
  const cambiarColor2 = (c: string | null) => { setColor2(c); setGuardado('pendiente'); };
  const cambiarNumeroColores = (dos: boolean) => {
    if (plantilla.partesColor?.repartido) return cambiarColor2(dos ? segundoDelDibujo(params, color) : null);
    if (!plantilla.partesColor || plantilla.colorPrincipal === 'base') return cambiarColor2(dos ? segundoPorDefecto(color) : null);
    // La parte de arriba es la protagonista: conserva el color elegido y la peana pasa a negro.
    if (dos) { cambiarColor2(color); cambiarColor(segundoPorDefecto(color)); }
    else { if (color2) cambiarColor(color2); cambiarColor2(null); }
  };
  const dosColores = color2 !== null;
  useEffect(() => {
    if (guardado !== 'pendiente' || calculando || !resultado || error) return;
    const t = setTimeout(async () => {
      setGuardado('guardando');
      try {
        const g = await misDisenos().guardar({
          id, plantilla: plantillaId, nombre: nombreDiseno, parametros: resultado.parametros, color, color2: color2 ?? undefined,
          miniatura: visorRef.current?.captura() ?? undefined, creado: creado.current,
        });
        creado.current = g.creado;
        setGuardado((e) => (e === 'guardando' ? 'guardado' : e));
      } catch {
        setGuardado('error');
      }
    }, ESPERA_GUARDADO);
    return () => clearTimeout(t);
  });

  // Un diseño de varias piezas se ve montado; con el botón, tal como sale de la impresora.
  const [montado, setMontado] = useState(true);
  const verMontado = useRef(true);
  const cambiarMontado = (m: boolean) => {
    setMontado(m);
    verMontado.current = m;
    if (resultado) visorRef.current?.setMalla(resultado.malla, true, resultado.partes, m ? resultado.montaje : undefined);
  };

  /** Pide al visor la vista inicial con la próxima malla (lo marca un campo con `recolocarVista`). */
  const recolocar = useRef(false);
  useEffect(() => {
    setCalculando(true);
    const t = setTimeout(async () => {
      try {
        const r = await motor.procesar(plantillaId, params, dosColores);
        if (!r) return; // llegó una petición más reciente
        setResultado(r);
        setError(null);
        visorRef.current?.setMalla(r.malla, recolocar.current, r.partes, verMontado.current ? r.montaje : undefined);
        recolocar.current = false;
        setCalculando(false);
      } catch (e) {
        setError(e instanceof Error ? e.message : String(e));
        setCalculando(false);
      }
    }, 120);
    return () => clearTimeout(t);
  }, [motor, plantillaId, params, dosColores]);

  const rangos = plantilla.rangos(params) as Record<string, Rango | undefined>;
  const cambiar = (clave: string, valor: unknown) => {
    if (plantilla.campos.some((c) => c.clave === clave && c.recolocarVista) && params[clave] !== valor) recolocar.current = true;
    setParams((p) => aplicarCambio(plantilla, p, clave, valor, resultado?.efectivos));
    setAntesDeSorpresa(null);
    setGuardado('pendiente');
  };
  // «¡Sorpréndeme!» cambia muchas cosas a la vez: se guarda lo anterior para poder volver.
  const [antesDeSorpresa, setAntesDeSorpresa] = useState<Params | null>(null);
  const sorpresa = () => {
    recolocar.current = true;
    setAntesDeSorpresa(params);
    setParams(sorprender(plantilla, params));
    setGuardado('pendiente');
  };
  const deshacerSorpresa = () => {
    if (!antesDeSorpresa) return;
    recolocar.current = true;
    setParams(antesDeSorpresa);
    setAntesDeSorpresa(null);
    setGuardado('pendiente');
  };
  /** Dibujo nuevo: llega con sus alturas y su color, y el filamento se pone del color que más ocupa. */
  const elegirFigura = (campo: Extract<Campo<Params>, { tipo: 'figura' }>, f: FiguraParaGuardar) => {
    recolocar.current = true;
    const nuevos: Params = { [campo.clave]: f.codigo, [campo.claveAlturas]: f.alturas, [campo.claveSegundo]: f.segundo, [campo.claveRellenar]: f.rellenar };
    setParams((p) => normalizarParametros(plantilla, { ...p, ...nuevos }));
    const principal = cabeceraFigura(f.codigo)?.colores[0];
    if (principal) {
      const parecido = filamentoParecido(principal).hex;
      setColor(parecido);
      if (color2) setColor2(segundoDelDibujo({ figura: f.codigo, segundo: f.segundo }, parecido));
    }
    setGuardado('pendiente');
  };
  /** Mueve la capa móvil del plano: primero activa el modo a mano (si hace falta) y luego coloca. */
  const colocar = (campo: Extract<Campo<Params>, { tipo: 'colocar' }>, mover: (actual: Punto) => Punto) => {
    setParams((p) => {
      let q = p;
      if (campo.activar && q[campo.activar.clave] !== campo.activar.valor) {
        q = aplicarCambio(plantilla, q, campo.activar.clave, campo.activar.valor, resultado?.efectivos);
      }
      const n = mover({ x: Number(q[campo.clave]), y: Number(q[campo.claveY]) });
      q = aplicarCambio(plantilla, q, campo.clave, n.x);
      q = aplicarCambio(plantilla, q, campo.claveY, n.y);
      return q;
    });
    setGuardado('pendiente');
  };
  const nombre = String(params.texto ?? '').split('\n')[0].trim() || (plantilla.nombreSinTexto?.(params) ?? plantilla.nombre);
  const nombreDiseno = `${plantilla.nombreCorto}: ${nombre}`;
  const archivo = nombreSeguro(`${plantillaId}-${nombre}`);

  const onDescargar = async (formato: Formato) => {
    descargar(await motor.exportar(formato, nombre, color, color2 ?? undefined), `${archivo}.${formato}`);
    // Lo que se descarga también queda en «Mis diseños», aunque no se haya cambiado nada.
    setGuardado((e) => (e === 'nuevo' ? 'pendiente' : e));
  };
  const onGuardar = () => {
    const json = proyectoAJSON(Disenos.aProyecto({
      id, plantilla: plantillaId, nombre: nombreDiseno, parametros: resultado?.parametros ?? params, color, color2: color2 ?? undefined,
      creado: creado.current ?? new Date().toISOString(), modificado: new Date().toISOString(),
    }));
    descargar(new Blob([json], { type: 'application/json' }), `${archivo}.pf3d.json`);
  };
  // En pantallas grandes el panel de descarga ya está a la vista: además de llevar hasta los botones
  // (que pueden estar más abajo dentro del panel), se resaltan un momento para que se note el salto.
  const irADescargar = () => {
    const zona = document.getElementById('descargas');
    const boton = zona?.querySelector<HTMLButtonElement>('button:not(:disabled)');
    const destino = boton ? zona! : document.getElementById('comprobar');
    if (!destino) return;
    const suave = !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    destino.scrollIntoView({ behavior: suave ? 'smooth' : 'auto', block: boton ? 'center' : 'start' });
    (boton ?? destino).focus({ preventScroll: true });
    destino.classList.remove('resaltar');
    void destino.offsetWidth; // reinicia la animación si se pulsa dos veces seguidas
    destino.classList.add('resaltar');
    window.setTimeout(() => destino.classList.remove('resaltar'), 1600);
  };

  const informe = resultado?.informe;
  const campos = (plantilla.campos as Campo<Params>[]).filter((c) => c.grupo === grupo && (c.visible?.(params) ?? true));
  const avisosDibujo = (informe?.avisos ?? []).filter((a) => a.codigo.startsWith('DIB_'));
  const ultimo = paso === grupos.length - 1;
  // Lo que hay que comprar (el imán) se enseña en el paso donde se elige y al descargar.
  const piezas = plantilla.piezasCompradas?.(params) ?? [];
  /** Con texto por detrás, la vista de abajo se gira para que se lea del derecho. */
  const tieneReves = plantilla.campos.some((c) => c.grupo === 'reves');
  const varias = Boolean(resultado?.montaje);
  const altoMontado = useMemo(() => (resultado?.montaje ? medidasMontado(resultado.malla.posiciones, resultado.montaje).alto : undefined), [resultado]);
  const pasoDelIman = grupo === 'iman' || grupo === 'uso';

  return (
    <div className="editor" style={{ '--pieza': color } as CSSProperties}>
      <header className="editor__barra">
        <a className="volver" href={enlaceInicio}>
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" /></svg>
          Proyectos
        </a>
        <p className={`guardado guardado--${guardado}`} role="status" data-testid="guardado">
          {guardado === 'nuevo' && 'Se guardará solo cuando cambies algo'}
          {(guardado === 'pendiente' || guardado === 'guardando') && 'Guardando…'}
          {guardado === 'guardado' && 'Guardado en Mis diseños'}
          {guardado === 'error' && 'No se ha podido guardar: descarga una copia'}
        </p>
        <Marca pequena />
      </header>

      <section className="panel" aria-labelledby="titulo-editor">
        <h1 id="titulo-editor" className="panel__titulo">{plantilla.nombre}</h1>
        {plantilla.alAzar && (
          <div className="sorpresa">
            <button type="button" className="boton boton--suave" onClick={sorpresa}>
              <svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="5" fill="none" stroke="currentColor" strokeWidth="2.5" /><g fill="currentColor"><circle cx="8.2" cy="8.2" r="1.7" /><circle cx="15.8" cy="8.2" r="1.7" /><circle cx="12" cy="12" r="1.7" /><circle cx="8.2" cy="15.8" r="1.7" /><circle cx="15.8" cy="15.8" r="1.7" /></g></svg>
              ¡Sorpréndeme!
            </button>
            {antesDeSorpresa && <button type="button" className="boton boton--suave" onClick={deshacerSorpresa}>Volver al de antes</button>}
          </div>
        )}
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
          {campos.map((c) => (c.tipo === 'imagen'
            ? <ImportarImagen key={c.clave} codigo={String(params[c.clave] ?? '')} nivel={Number(params[c.claveNivel])} invertir={Boolean(params[c.claveInvertir])}
                rangoNivel={rangos[c.claveNivel]}
                onImagen={(codigo, nivel) => { cambiar(c.clave, codigo); cambiar(c.claveNivel, nivel); cambiar(c.claveInvertir, false); }}
                onNivel={(n) => cambiar(c.claveNivel, n)} onInvertir={(v) => cambiar(c.claveInvertir, v)} />
            : c.tipo === 'figura'
            ? <ImportarFigura key={c.clave} codigo={String(params[c.clave] ?? '')} rellenar={Boolean(params[c.claveRellenar])} onFigura={(f) => elegirFigura(c, f)} />
            : c.tipo === 'zonas'
            ? <ZonasColor key={c.clave} etiqueta={c.etiqueta} figura={String(params[c.claveFigura] ?? '')} alturas={String(params[c.clave])} segundo={String(params[c.claveSegundo])}
                conAlturas={c.conAlturas(params)} dosColores={dosColores} onAlturas={(v) => cambiar(c.clave, v)} onSegundo={(v) => cambiar(c.claveSegundo, v)} />
            : c.tipo === 'colocar'
            ? <Colocador key={c.clave} etiqueta={c.etiqueta} plano={resultado?.plano}
                centro={{ x: Number(params[c.clave]), y: Number(params[c.claveY]) }}
                activo={!c.activar || params[c.activar.clave] === c.activar.valor}
                rangoX={rangos[c.clave]} rangoY={rangos[c.claveY]} avisos={avisosDibujo} onColocar={(m) => colocar(c, m)} />
            : <Control key={c.clave} campo={c} valor={params[c.clave]} rango={rangos[c.clave]} miniaturas={miniaturas} onCambio={(v) => cambiar(c.clave, v)} />
          ))}
          {grupo === 'reves' && !sin3D && (
            <button type="button" className="boton boton--suave" onClick={() => visorRef.current?.vistaTrasera()}>Ver por detrás</button>
          )}
          {pasoDelIman && <PiezasCompradas piezas={piezas} onVerHueco={sin3D ? undefined : () => visorRef.current?.vistaInferior()} />}
          <p className="consejo">
            {grupo === 'medidas' && altoMontado
              ? `De pie mide ${Math.round(altoMontado)} mm de alto: ${comparaTamano(altoMontado)}. Cuanto más grande, más horas de impresora.`
              : grupo === 'medidas' && informe && plantilla.dePie
              ? `Mide ${Math.round(informe.dimensiones.z)} mm de alto: ${comparaTamano(informe.dimensiones.z)}. Cuanto más grande, más horas de impresora.`
              : grupo === 'medidas' && informe
              ? `Mide ${Math.round(Math.max(informe.dimensiones.x, informe.dimensiones.y))} mm en su lado más largo: ${comparaTamano(Math.max(informe.dimensiones.x, informe.dimensiones.y))}.`
              : consejoPaso(plantillaId, grupo)}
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
        {sin3D && (
          <div className="escenario__sin3d" role="status" data-testid="sin-3d">
            <p><b>Este ordenador no puede enseñar el 3D.</b></p>
            <p>No pasa nada: tu pieza se fabrica igual. Mira las medidas y descárgala.</p>
          </div>
        )}
        <div className="escenario__vistas" role="group" aria-label="Cambiar la vista" hidden={sin3D}>
          <button type="button" className="boton-vista" onClick={() => visorRef.current?.vistaInicial()}>Vista inicial</button>
          {plantilla.dePie || (varias && montado) ? (
            <>
              <button type="button" className="boton-vista" onClick={() => visorRef.current?.vistaFrontal()}>De frente</button>
              <button type="button" className="boton-vista" onClick={() => visorRef.current?.vistaTrasera()}>Desde detrás</button>
            </>
          ) : (
            <>
              <button type="button" className="boton-vista" onClick={() => visorRef.current?.vistaSuperior()}>Desde arriba</button>
              <button type="button" className="boton-vista" onClick={() => (tieneReves ? visorRef.current?.vistaTrasera() : visorRef.current?.vistaInferior())}>Ver por debajo</button>
            </>
          )}
        </div>
        {varias && !sin3D && (
          <div className="escenario__montaje" role="group" aria-label="Cómo ver las piezas">
            <button type="button" className="boton-vista" aria-pressed={montado} onClick={() => cambiarMontado(true)}>Montado</button>
            <button type="button" className="boton-vista" aria-pressed={!montado} onClick={() => cambiarMontado(false)}>En la impresora</button>
          </div>
        )}
        <p className="escenario__ayuda" hidden={sin3D}>Arrastra para girar. Usa la rueda o dos dedos para acercar.</p>
      </section>

      <Comprobar piezas={piezas} resultado={resultado} calculando={calculando} error={error} color={color} onColor={cambiarColor} color2={color2} onColor2={cambiarColor2} onDosColores={cambiarNumeroColores} partes={plantilla.partesColor} dePie={plantilla.dePie} altoMontado={altoMontado} instrucciones={plantilla.instrucciones?.(params)} onDescargar={onDescargar} onGuardar={onGuardar} />
    </div>
  );
}
