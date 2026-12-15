// PequeFábrica 3D. © David 2026. Diseñado por David OZC.
// Licencia CC BY-NC-ND 4.0 (Reconocimiento - NoComercial - SinObraDerivada). Uso gratuito en centros educativos.
/**
 * Tablero para colocar el dibujo a mano: la pieza vista desde arriba, con el dibujo que se
 * arrastra con el dedo o el ratón. Para quien no puede arrastrar: flechas en pantalla y teclado.
 *
 * Lo que se dibuja sale del motor (`Pieza.plano`): es la misma geometría que se fabrica.
 * Mientras el motor recalcula, el dibujo se desplaza aquí al momento para que la respuesta sea inmediata.
 */
import { useId, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react';
import type { Plano } from '../../motor/procesar';
import type { Poligonos } from '../../motor/poligonos';
import type { Aviso } from '../../motor/tipos';
import type { Rango } from '../../plantillas/tipos';

export type Punto = { x: number; y: number };

interface Props {
  etiqueta: string;
  plano?: Plano;
  /** Centro guardado del dibujo (solo cuenta si `activo`). */
  centro: Punto;
  /** true si el dibujo ya está «Donde yo quiera»; si no, está donde lo puso el programa (`plano.movil.ancla`). */
  activo: boolean;
  rangoX?: Rango;
  rangoY?: Rango;
  /** Avisos del dibujo (se enseñan junto al tablero, en el momento). */
  avisos: Aviso[];
  /** Recibe el centro actual (ya en modo libre) y devuelve el nuevo. */
  onColocar: (mover: (actual: Punto) => Punto) => void;
}

const PASO_BOTON = 2;
const PASO_TECLA = 1;
const PASO_TECLA_GRANDE = 5;

const aRuta = (pol: Poligonos) => pol.map((c) => `M${c.map(([x, y]) => `${x},${y}`).join('L')}Z`).join('');

function caja(pol: Poligonos) {
  let [x0, y0, x1, y1] = [Infinity, Infinity, -Infinity, -Infinity];
  for (const c of pol) for (const [x, y] of c) {
    x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y);
  }
  return Number.isFinite(x0) ? { x0, y0, x1, y1 } : null;
}

/** Media unidad de milímetro: suficiente precisión y valores «redondos» para el alumnado. */
const redondear = (n: number) => Math.round(n * 2) / 2;

function describir({ x, y }: Punto): string {
  const h = Math.abs(x) < 0.5 ? 'en el centro' : `${Math.round(Math.abs(x))} mm a la ${x < 0 ? 'izquierda' : 'derecha'}`;
  const v = Math.abs(y) < 0.5 ? 'a media altura' : `${Math.round(Math.abs(y))} mm hacia ${y < 0 ? 'abajo' : 'arriba'}`;
  return `${h}, ${v}`;
}

export function Colocador({ etiqueta, plano, centro, activo, rangoX, rangoY, avisos, onColocar }: Props) {
  const idAyuda = useId();
  const idEstado = useId();
  const capa = useRef<SVGGElement>(null);
  const agarre = useRef<{ dx: number; dy: number; puntero: number } | null>(null);
  const [arrastrando, setArrastrando] = useState(false);

  const movil = plano?.movil;
  const limites = plano && caja(plano.base);
  if (!plano || !movil || !limites) {
    return (
      <div className="control">
        <p className="control__etiqueta">{etiqueta}</p>
        <div className="colocador colocador--cargando" aria-hidden="true" />
      </div>
    );
  }

  // Dónde está ahora el dibujo y cuánto hay que desplazar el que calculó el motor.
  const [ax, ay] = movil.ancla;
  const actual: Punto = activo ? centro : { x: ax, y: ay };
  const dx = actual.x - ax, dy = actual.y - ay;
  const cajaDibujo = caja(movil.perfil);

  const margen = Math.max(limites.x1 - limites.x0, limites.y1 - limites.y0) * 0.06;
  const vista = [limites.x0 - margen, -limites.y1 - margen, limites.x1 - limites.x0 + 2 * margen, limites.y1 - limites.y0 + 2 * margen];

  /** Punto del puntero en milímetros de la pieza (y hacia arriba). */
  const enMm = (e: PointerEvent): Punto | null => {
    const m = capa.current?.getScreenCTM();
    if (!m) return null;
    const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(m.inverse());
    return { x: p.x, y: p.y };
  };

  const alPulsar = (e: PointerEvent<SVGSVGElement>) => {
    if (e.button !== 0) return;
    const p = enMm(e);
    if (!p) return;
    e.preventDefault();
    const sobreDibujo = (e.target as Element).closest('[data-movil]') !== null;
    // Si se pulsa sobre el dibujo se agarra por ese punto; si se pulsa fuera, el dibujo salta allí.
    agarre.current = sobreDibujo ? { dx: p.x - actual.x, dy: p.y - actual.y, puntero: e.pointerId } : { dx: 0, dy: 0, puntero: e.pointerId };
    e.currentTarget.setPointerCapture(e.pointerId);
    setArrastrando(true);
    if (!sobreDibujo) onColocar(() => ({ x: redondear(p.x), y: redondear(p.y) }));
    else if (!activo) onColocar((a) => a); // pasa a «Donde yo quiera» sin mover
    (e.currentTarget.querySelector('[data-movil]') as SVGGElement | null)?.focus({ preventScroll: true });
  };
  const alMover = (e: PointerEvent<SVGSVGElement>) => {
    const g = agarre.current;
    if (!g || g.puntero !== e.pointerId) return;
    const p = enMm(e);
    if (!p) return;
    onColocar(() => ({ x: redondear(p.x - g.dx), y: redondear(p.y - g.dy) }));
  };
  const alSoltar = (e: PointerEvent<SVGSVGElement>) => {
    if (agarre.current?.puntero !== e.pointerId) return;
    agarre.current = null;
    setArrastrando(false);
  };

  const mover = (mx: number, my: number) => onColocar((a) => ({ x: redondear(a.x + mx), y: redondear(a.y + my) }));
  const alTeclear = (e: KeyboardEvent) => {
    const paso = e.shiftKey ? PASO_TECLA_GRANDE : PASO_TECLA;
    const teclas: Record<string, [number, number]> = { ArrowLeft: [-paso, 0], ArrowRight: [paso, 0], ArrowUp: [0, paso], ArrowDown: [0, -paso] };
    if (e.key in teclas) {
      e.preventDefault();
      mover(...teclas[e.key]);
    } else if (e.key === 'Home') {
      e.preventDefault();
      onColocar(() => ({ x: 0, y: 0 }));
    }
  };

  const alerta = avisos.length > 0;
  // Solo se desactiva una flecha cuando el dibujo ya está pegado a ese lado.
  const tope = { arriba: activo && !!rangoY && actual.y >= rangoY.max - 0.01, abajo: activo && !!rangoY && actual.y <= rangoY.min + 0.01,
    izquierda: activo && !!rangoX && actual.x <= rangoX.min + 0.01, derecha: activo && !!rangoX && actual.x >= rangoX.max - 0.01 };

  return (
    <div className="control">
      <p className="control__etiqueta" id={`${idAyuda}-t`}>{etiqueta}</p>
      <svg
        className={`colocador${arrastrando ? ' colocador--arrastrando' : ''}`}
        viewBox={vista.join(' ')}
        role="group"
        aria-labelledby={`${idAyuda}-t`}
        aria-describedby={idAyuda}
        onPointerDown={alPulsar}
        onPointerMove={alMover}
        onPointerUp={alSoltar}
        onPointerCancel={alSoltar}
        data-testid="colocador"
      >
        <g ref={capa} transform="scale(1,-1)">
          <path className="colocador__base" d={aRuta(plano.base)} fillRule="evenodd" />
          {plano.capas.map((c) => <path key={c.nombre} className="colocador__capa" d={aRuta(c.perfil)} fillRule="evenodd" />)}
          <g
            data-movil=""
            className={`colocador__movil${alerta ? ' colocador__movil--alerta' : ''}`}
            transform={`translate(${dx} ${dy})`}
            tabIndex={0}
            role="button"
            aria-roledescription="dibujo que se puede mover"
            aria-label={`Dibujo: ${describir(actual)}. Muévelo con las flechas del teclado.`}
            onKeyDown={alTeclear}
            data-testid="dibujo-movil"
          >
            {cajaDibujo && (
              <rect className="colocador__marco" x={cajaDibujo.x0 - 1} y={cajaDibujo.y0 - 1}
                width={cajaDibujo.x1 - cajaDibujo.x0 + 2} height={cajaDibujo.y1 - cajaDibujo.y0 + 2} rx="1.5" />
            )}
            <path d={aRuta(movil.perfil)} fillRule="evenodd" />
          </g>
        </g>
      </svg>
      <p className="control__ayuda" id={idAyuda}>Arrastra el dibujo o toca donde lo quieras poner.</p>

      <div className="colocador__mando" role="group" aria-label="Mover el dibujo poco a poco">
        <button type="button" className="boton-redondo colocador__arriba" aria-label="Subir el dibujo" disabled={tope.arriba} onClick={() => mover(0, PASO_BOTON)}>
          <Flecha giro={0} />
        </button>
        <button type="button" className="boton-redondo colocador__izquierda" aria-label="Mover el dibujo a la izquierda" disabled={tope.izquierda} onClick={() => mover(-PASO_BOTON, 0)}>
          <Flecha giro={-90} />
        </button>
        <button type="button" className="boton colocador__centro" onClick={() => onColocar(() => ({ x: 0, y: 0 }))}>Al centro</button>
        <button type="button" className="boton-redondo colocador__derecha" aria-label="Mover el dibujo a la derecha" disabled={tope.derecha} onClick={() => mover(PASO_BOTON, 0)}>
          <Flecha giro={90} />
        </button>
        <button type="button" className="boton-redondo colocador__abajo" aria-label="Bajar el dibujo" disabled={tope.abajo} onClick={() => mover(0, -PASO_BOTON)}>
          <Flecha giro={180} />
        </button>
      </div>

      <div id={idEstado} aria-live="polite" className="colocador__avisos">
        {avisos.map((a) => <p key={a.codigo} className={`aviso aviso--${a.gravedad}`}>{a.mensaje}</p>)}
      </div>
    </div>
  );
}

function Flecha({ giro }: { giro: number }) {
  return (
    <svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true" style={{ transform: `rotate(${giro}deg)` }}>
      <path d="M12 5v14M5 12l7-7 7 7" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
