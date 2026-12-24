// PequeFábrica 3D. © David 2026. Diseñado por David OZC.
// Licencia CC BY-NC-ND 4.0 (Reconocimiento - NoComercial - SinObraDerivada). Uso gratuito en centros educativos.
/** Controles grandes y táctiles generados a partir de los `campos` de cada plantilla. */
import '@fontsource/oswald/700.css';
import '@fontsource/pacifico/400.css';
import '@fontsource/pixelify-sans/700.css';
import { Fragment, useId, useState, type ReactNode } from 'react';
import type { Miniaturas, Poligonos } from '../../motor/miniaturas';
import type { Campo, Rango } from '../../plantillas/tipos';
import { decimalesDePaso, mm } from './textos';

type Params = Record<string, unknown>;

/** Fotos en 3D de cada pieza (`npm run muestras`): son archivos aparte, el navegador solo pide las que se ven. */
const MUESTRAS = import.meta.glob<string>('../muestras/*.webp', { query: '?no-inline', import: 'default', eager: true });


export function Miniatura({ poligonos, etiqueta }: { poligonos?: Poligonos; etiqueta?: string }) {
  if (!poligonos) return <span className="miniatura miniatura--cargando" aria-hidden="true" />;
  if (poligonos.length === 0) {
    return <svg className="miniatura" viewBox="0 0 10 10" aria-hidden="true"><path d="M2 2l6 6M8 2 2 8" stroke="currentColor" strokeWidth="1" opacity=".4" /></svg>;
  }
  const xs = poligonos.flat().map((p) => p[0]);
  const ys = poligonos.flat().map((p) => p[1]);
  const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
  const m = Math.max(x1 - x0, y1 - y0) * 0.06;
  const d = poligonos.map((pol) => `M${pol.map(([x, y]) => `${x},${-y}`).join('L')}Z`).join('');
  return (
    <svg className="miniatura" viewBox={`${x0 - m} ${-y1 - m} ${x1 - x0 + 2 * m} ${y1 - y0 + 2 * m}`} aria-hidden={etiqueta ? undefined : true} role={etiqueta ? 'img' : undefined} aria-label={etiqueta}>
      <path d={d} fillRule="evenodd" fill="currentColor" />
    </svg>
  );
}

const FAMILIA_FUENTE: Record<string, string> = {
  redonda: "'Fredoka', sans-serif",
  divertida: "'Baloo 2', sans-serif",
  clara: "'Atkinson Hyperlegible', sans-serif",
  deportiva: "'Oswald', sans-serif",
  cursiva: "'Pacifico', cursive",
  videojuego: "'Pixelify Sans', monospace",
};
/** Peso de la muestra: el mismo que se imprime (Pacifico solo existe en 400; sin esto el navegador inventa una negrita). */
const PESO_FUENTE: Record<string, number> = { cursiva: 400, videojuego: 700 };

function DibujoAcabado({ valor }: { valor: string }) {
  // Corte de la pieza visto de lado: letras por encima o metidas dentro.
  return (
    <svg className="miniatura miniatura--ancha" viewBox="0 0 60 30" aria-hidden="true">
      {valor === 'relieve'
        ? <><rect x="4" y="16" width="52" height="10" rx="2" fill="currentColor" opacity=".45" /><rect x="16" y="8" width="8" height="9" fill="currentColor" /><rect x="30" y="8" width="8" height="9" fill="currentColor" /></>
        : <path d="M4 12h12v6h8v-6h6v6h8v-6h18v14H4z" fill="currentColor" />}
    </svg>
  );
}

/** Corte de la figura visto de lado, apoyada en la cama: cómo coge volumen y cómo queda por detrás. */
const PERFIL: Record<string, ReactNode> = {
  inflado: <path d="M4 26v-3C8 8 18 4 30 4s22 4 26 19v3z" />,
  pisos: <><path d="M4 18h52v8H4z" opacity=".5" /><path d="M12 11h36v7H12z" opacity=".75" /><path d="M22 4h16v7H22z" /></>,
  liso: <path d="M4 15h52v11H4z" />,
  una: <><path d="M4 22C8 9 18 5 30 5s22 4 26 17z" /><path d="M2 26h56" stroke="currentColor" strokeWidth="2.5" strokeDasharray="4 3" /></>,
  dos: <><path d="M6 14C10 5 19 2 30 2s20 3 24 12z" /><path d="M6 17c4 9 13 12 24 12s20-3 24-12z" opacity=".6" /></>,
};
const DibujoPerfil = ({ valor }: { valor: string }) => (
  <svg className="miniatura miniatura--ancha" viewBox="0 0 60 30" aria-hidden="true" fill="currentColor">{PERFIL[valor]}</svg>
);

function visualOpcion(clave: string, valor: string, miniaturas: Miniaturas | null): ReactNode {
  if (clave === 'forma') return <Miniatura poligonos={miniaturas?.formas[valor as keyof Miniaturas['formas']]} />;
  if (clave === 'icono') return <Miniatura poligonos={miniaturas?.iconos[valor as keyof Miniaturas['iconos']]} />;
  if (clave === 'contorno') return <Miniatura poligonos={miniaturas?.contornos[valor as keyof Miniaturas['contornos']]} />;
  if (clave === 'orilla') return <Miniatura poligonos={miniaturas?.orillas[valor as keyof Miniaturas['orillas']]} />;
  if (clave === 'adorno') return <Miniatura poligonos={miniaturas?.adornos[valor as keyof Miniaturas['adornos']]} />;
  if (clave === 'remate') return <Miniatura poligonos={miniaturas?.remates[valor as keyof Miniaturas['remates']]} />;
  if (clave === 'peana') return <Miniatura poligonos={miniaturas?.peanas[valor as keyof Miniaturas['peanas']]} />;
  if (clave === 'fuente') return <span className="muestra-fuente" style={{ fontFamily: FAMILIA_FUENTE[valor], fontWeight: PESO_FUENTE[valor] }} aria-hidden="true">Abc</span>;
  if (clave === 'estilo' || clave === 'caras') return <DibujoPerfil valor={valor} />;
  if (clave === 'acabado') return <DibujoAcabado valor={valor} />;
  return null;
}

interface PropsCampo {
  campo: Campo<Params>;
  valor: unknown;
  rango?: Rango;
  miniaturas: Miniaturas | null;
  onCambio: (valor: unknown) => void;
}

type CampoOpcion = Extract<Campo<Params>, { tipo: 'opcion' }>;
type PropsOpciones = Omit<PropsCampo, 'campo' | 'rango'> & { campo: CampoOpcion };

/** Con más opciones que estas, se ve un tema cada vez: una lista seguida sería demasiado larga. */
const MUCHAS_OPCIONES = 60;

/** Tarjetas para elegir. Las opciones sin tema (como «Sin dibujo») están siempre a la vista. */
function ControlOpciones({ campo, valor, miniaturas, onCambio }: PropsOpciones) {
  const id = useId();
  const { opciones } = campo;
  const temas = opciones.length > MUCHAS_OPCIONES ? [...new Set(opciones.flatMap((o) => o.tema ?? []))] : [];
  const temaElegido = opciones.find((o) => o.valor === valor)?.tema;
  const [abierto, setAbierto] = useState(temaElegido ?? temas[0]);
  // Si la elección cambia desde fuera («Deshacer», «¡Sorpréndeme!»), se abre su tema para que se vea.
  const [visto, setVisto] = useState(valor);
  if (visto !== valor) {
    setVisto(valor);
    if (temaElegido) setAbierto(temaElegido);
  }
  const filtrar = temas.length > 0;
  const visibles = filtrar ? opciones.filter((o) => !o.tema || o.tema === abierto) : opciones;
  const muestra = (v: string) => (campo.muestras ? MUESTRAS[`../muestras/${campo.muestras}-${v}.webp`] : undefined);
  const conDibujo = ['forma', 'icono', 'contorno', 'orilla', 'adorno', 'remate', 'peana', 'fuente', 'acabado', 'estilo', 'caras'].includes(campo.clave);
  return (
    <fieldset className="control">
      <legend className="control__etiqueta">{campo.etiqueta}</legend>
      {temas.length > 0 && (
        <div className="temas" role="group" aria-label="Temas">
          {temas.map((t) => (
            <button key={t} type="button" className="tema" aria-pressed={t === abierto} onClick={() => setAbierto(t)}>
              {visualOpcion(campo.clave, t === temaElegido ? String(valor) : opciones.find((o) => o.tema === t)!.valor, miniaturas)}
              <span>{t}</span>
            </button>
          ))}
        </div>
      )}
      <div className={campo.muestras ? 'opciones opciones--dibujo opciones--foto' : conDibujo ? 'opciones opciones--dibujo' : 'opciones'}>
        {visibles.map((o, i) => (
          <Fragment key={o.valor}>
            {!filtrar && o.tema && o.tema !== visibles[i - 1]?.tema && <p className="opciones__tema">{o.tema}</p>}
            <label className="opcion">
              <input type="radio" name={id} value={o.valor} checked={valor === o.valor} onChange={() => onCambio(o.valor)} />
              <span className="opcion__caja">
                {campo.muestras
                  ? <img className="opcion__foto" src={muestra(o.valor)} alt="" width={84} height={84} loading="lazy" decoding="async" />
                  : visualOpcion(campo.clave, o.valor, miniaturas)}
                <span className="opcion__nombre">{o.etiqueta}</span>
              </span>
            </label>
          </Fragment>
        ))}
      </div>
    </fieldset>
  );
}

export function Control({ campo, valor, rango, miniaturas, onCambio }: PropsCampo) {
  const id = useId();
  switch (campo.tipo) {
    case 'opcion': return <ControlOpciones campo={campo} valor={valor} miniaturas={miniaturas} onCambio={onCambio} />;
    case 'numero': {
      const n = Number(valor);
      const min = rango?.min ?? 0;
      const max = rango?.max ?? 100;
      const dec = decimalesDePaso(campo.paso);
      const redondear = (v: number) => Number((Math.round(v / campo.paso) * campo.paso).toFixed(dec + 1));
      return (
        <div className="control">
          <div className="control__cabecera">
            <label className="control__etiqueta" htmlFor={id}>{campo.etiqueta}</label>
            <output className="control__valor" htmlFor={id}>{campo.unidad ? mm(n, dec) : n}</output>
          </div>
          <div className="deslizador">
            <button type="button" className="boton-redondo" aria-label={`Menos: ${campo.etiqueta}`} disabled={n <= min} onClick={() => onCambio(Math.max(min, redondear(n - campo.paso)))}>−</button>
            <input id={id} type="range" min={min} max={max} step={campo.paso} value={n} onChange={(e) => onCambio(Number(e.target.value))} />
            <button type="button" className="boton-redondo" aria-label={`Más: ${campo.etiqueta}`} disabled={n >= max} onClick={() => onCambio(Math.min(max, redondear(n + campo.paso)))}>+</button>
          </div>
        </div>
      );
    }
    case 'texto': {
      const s = String(valor);
      return (
        <div className="control">
          <div className="control__cabecera">
            <label className="control__etiqueta" htmlFor={id}>{campo.etiqueta}</label>
            <span className="control__contador">{s.length} de {campo.maxLongitud}</span>
          </div>
          {campo.multilinea
            ? <textarea id={id} className="entrada-texto" rows={2} maxLength={campo.maxLongitud} value={s} onChange={(e) => onCambio(e.target.value)} spellCheck={false} />
            : <input id={id} className="entrada-texto" type="text" maxLength={campo.maxLongitud} value={s} onChange={(e) => onCambio(e.target.value)} spellCheck={false} autoComplete="off" />}
          {campo.multilinea && <p className="control__ayuda">Pulsa Intro para escribir en otra línea.</p>}
        </div>
      );
    }
    case 'interruptor':
      return (
        <label className="control interruptor">
          <input type="checkbox" role="switch" checked={Boolean(valor)} onChange={(e) => onCambio(e.target.checked)} />
          <span className="interruptor__pista" aria-hidden="true" />
          <span className="control__etiqueta">{campo.etiqueta}</span>
        </label>
      );
    case 'colocar':
    case 'imagen':
    case 'figura':
    case 'zonas':
      return null; // Los dibuja el editor: necesitan la vista de la pieza o varios valores a la vez.
  }
}
