// PequeFábrica 3D. © David 2026. Diseñado por David OZC.
// Licencia CC BY-NC-ND 4.0 (Reconocimiento - NoComercial - SinObraDerivada). Uso gratuito en centros educativos.
/** Panel «¿Se puede imprimir?»: semáforo, avisos explicados, medidas, color y descargas. */
import { useState } from 'react';
import { PARTES_POR_DEFECTO, type Aviso, type NombresPartes } from '../../motor/tipos';
import type { Formato } from '../../exportar/formatos';
import { enlaceImprimir } from '../ruta';
import { Creditos } from '../Creditos';
import type { ResultadoMotor } from '../../worker/cliente';
import type { PiezaComprada } from '../../plantillas/tipos';
import { PiezasCompradas } from './PiezasCompradas';
import { mm } from './textos';
import { FILAMENTOS, nombreFilamento } from './filamentos';


const ORDEN: Record<Aviso['gravedad'], number> = { bloqueo: 0, aviso: 1, info: 2 };
const NOMBRE_GRAVEDAD: Record<Aviso['gravedad'], string> = { bloqueo: 'Hay que arreglarlo', aviso: 'Ojo', info: 'Para que lo sepas' };

interface Props {
  /** Piezas que no se imprimen y hacen falta (p. ej. el imán). */
  piezas: PiezaComprada[];
  resultado: ResultadoMotor | null;
  calculando: boolean;
  error: string | null;
  color: string;
  onColor: (hex: string) => void;
  /** Color de la decoración; null = diseño de un solo color. */
  color2: string | null;
  onColor2: (hex: string | null) => void;
  /** Cambia entre uno y dos colores. */
  onDosColores: (dos: boolean) => void;
  /** Nombre de cada parte a dos colores (p. ej. «peana» y «trofeo»). */
  partes?: NombresPartes;
  /** Pieza que se mira de pie: la medida z es el alto, no el grosor. */
  dePie?: boolean;
  /** Alto (mm) una vez montadas las piezas, si el diseño tiene varias. */
  altoMontado?: number;
  /** Qué hacer con las piezas al sacarlas de la impresora. */
  instrucciones?: string[];
  onDescargar: (formato: Formato) => Promise<void>;
  onGuardar: () => void;
}

export function Comprobar({ piezas, resultado, calculando, error, color, onColor, color2, onColor2, onDosColores, partes, dePie, altoMontado, instrucciones, onDescargar, onGuardar }: Props) {
  const [descargado, setDescargado] = useState(false);
  const informe = resultado?.informe;
  const nombres = partes ?? PARTES_POR_DEFECTO;
  const listo = Boolean(informe?.imprimible) && !calculando && !error;
  const estado = error || (informe && !informe.imprimible) ? 'ko' : calculando || !informe ? 'calculando' : 'ok';

  const descargar = async (f: Formato) => {
    await onDescargar(f);
    setDescargado(true);
  };

  return (
    <section className="comprobar" id="comprobar" aria-labelledby="titulo-comprobar" tabIndex={-1}>
      <h2 id="titulo-comprobar" className="visualmente-oculto">Comprobar y descargar</h2>

      <div className={`semaforo semaforo--${estado}`} aria-live="polite" data-testid="semaforo">
        <span className="semaforo__luz" aria-hidden="true" />
        <span>
          {estado === 'ok' && '¡Listo para imprimir!'}
          {estado === 'ko' && 'Hay que arreglar algo'}
          {estado === 'calculando' && 'Fabricando tu diseño…'}
        </span>
      </div>
      {calculando && <span className="visualmente-oculto" data-testid="fabricando">Fabricando</span>}

      {error && <p className="aviso aviso--bloqueo">{error}</p>}
      {informe && informe.avisos.length > 0 && (
        <ul className="avisos">
          {[...informe.avisos].sort((a, b) => ORDEN[a.gravedad] - ORDEN[b.gravedad]).map((a, i) => (
            <li key={`${a.codigo}-${i}`} className={`aviso aviso--${a.gravedad}`}>
              <span className="visualmente-oculto">{NOMBRE_GRAVEDAD[a.gravedad]}: </span>{a.mensaje}
            </li>
          ))}
        </ul>
      )}

      {informe && (
        <div>
        <p className="medidas__titulo">{altoMontado ? 'Lo que ocupa en la impresora' : 'Medidas de la pieza entera'}</p>
        <dl className="medidas" data-testid="medidas">
          <div><dt>{dePie ? 'Ancho' : 'Largo'}</dt><dd>{mm(informe.dimensiones.x, informe.dimensiones.x % 1 ? 1 : 0)}</dd></div>
          <div><dt>{dePie ? 'Fondo' : 'Alto'}</dt><dd>{mm(informe.dimensiones.y, informe.dimensiones.y % 1 ? 1 : 0)}</dd></div>
          <div><dt>{dePie ? 'Alto' : 'Grosor'}</dt><dd>{mm(informe.dimensiones.z, informe.dimensiones.z % 1 ? 1 : 0)}</dd></div>
        </dl>
        {altoMontado && (
          <p className="medidas__montaje" data-testid="montaje">Son <b>{informe.piezas} piezas</b> que se montan después. De pie mide <b>{mm(altoMontado, 0)}</b> de alto.</p>
        )}
        </div>
      )}

      <PiezasCompradas piezas={piezas} compacta />

      <fieldset className="colores">
        <legend>Colores</legend>
        <div className="numero-colores" role="radiogroup" aria-label="¿Cuántos colores?">
          <label className="numero-colores__opcion">
            <input type="radio" name="numero-colores" checked={color2 === null} onChange={() => onDosColores(false)} />
            <span>Un color</span>
          </label>
          <label className="numero-colores__opcion">
            <input type="radio" name="numero-colores" checked={color2 !== null} onChange={() => onDosColores(true)} />
            <span>Dos colores</span>
          </label>
        </div>
        <Paleta nombre="filamento" titulo={color2 === null ? 'Color de la pieza' : `Color de la ${nombres.base}`} valor={color} onCambio={onColor} />
        {color2 !== null && (
          <>
            <Paleta nombre="filamento2" titulo={partes ? `Color ${partes.repartido ? 'de los' : 'del'} ${partes.detalle}` : 'Color de las letras y dibujos'} valor={color2} onCambio={onColor2} />
            <ConsejoDosColores informe={informe} igual={color2 === color} partes={partes} />
          </>
        )}
        <p className="colores__nota">El color real depende del filamento que tenga la impresora.</p>
      </fieldset>

      <div className="descargas" id="descargas" data-testid="descargas">
        <button type="button" className="boton boton--principal" disabled={!listo} onClick={() => descargar('3mf')}>
          Descargar 3MF
        </button>
        <div className="descargas__otros">
          <button type="button" className="boton" disabled={!listo} onClick={() => descargar('stl')}>
            Descargar STL
          </button>
          <button type="button" className="boton" disabled={!listo} onClick={() => descargar('obj')}>
            Descargar OBJ
          </button>
        </div>
        <p className="descargas__nota">
          {color2 === null
            ? <><b>3MF</b> guarda las medidas en milímetros y el color. <b>STL</b> lo abren todos los programas de impresión, pero sin color. <b>OBJ</b> sirve para seguir en otros programas de 3D, también sin color.</>
            : <><b>3MF</b> guarda las dos partes, cada una con su color. <b>STL</b> y <b>OBJ</b> {altoMontado ? 'guardan todo sin colores' : 'son una sola pieza, sin colores'}.</>}
        </p>
        <button type="button" className="boton boton--suave" disabled={!resultado} onClick={onGuardar}>
          Descargar una copia de mi diseño
        </button>
        <p className="descargas__nota">
          Tu diseño se guarda solo en <b>Mis diseños</b>, pero únicamente en este navegador. Con la copia puedes seguir en otro ordenador.
        </p>
      </div>

      {descargado && (
        <div className="despues" role="status">
          <h3>¿Y ahora?</h3>
          <ol>
            <li>Abre el archivo en el programa de impresión de tu clase (Cura, PrusaSlicer, Bambu Studio u OrcaSlicer).</li>
            <li>Elige la impresora y el material que te diga tu profe.</li>
            {color2 !== null && <li>Dos colores: la {nombres.base} va con el filamento 1 y {partes ? `${partes.repartido ? 'los' : 'el'} ${partes.detalle}` : 'las letras y dibujos'} con el 2. Si el programa pregunta si es un objeto con varias partes, contesta que sí.</li>}
            {color2 !== null && <li>El programa no sabe qué colores hay en la impresora: pulsa el cuadradito de color del filamento 1 y del 2 y elige los de verdad.</li>}
            <li>Pide que lo revisen antes de imprimir.</li>
            {instrucciones?.map((t) => <li key={t}>{t}</li>)}
            {piezas.map((p, i) => <li key={i}>Al terminar, mete en el hueco de atrás un imán redondo de {mm(p.diametro, p.diametro % 1 ? 1 : 0)} × {mm(p.grosor, p.grosor % 1 ? 1 : 0)}.</li>)}
          </ol>
          <a className="despues__guia" href={enlaceImprimir}>Ver la guía «¡Vamos a imprimirlo!»</a>
        </div>
      )}

      {informe && resultado && (
        <details className="tecnico">
          <summary>Datos técnicos</summary>
          <p>
            Volumen: {(informe.volumenMm3 / 1000).toFixed(1).replace('.', ',')} cm³. Triángulos: {informe.triangulos}.
            Piezas: {informe.piezas}. Agujeros: {informe.agujeros}. Calculado en {resultado.milisegundos} ms.
          </p>
        </details>
      )}
      <Creditos compacto />
    </section>
  );
}

function Paleta({ nombre, titulo, valor, onCambio }: { nombre: string; titulo: string; valor: string; onCambio: (hex: string) => void }) {
  // Con 15 colores, algunos parecidos (violeta y morado), el nombre del elegido se ve escrito.
  const elegido = nombreFilamento(valor);
  return (
    <div className="paleta" role="radiogroup" aria-label={titulo}>
      <p className="paleta__titulo" aria-hidden="true">
        {titulo}{elegido && <>: <span className="paleta__elegido" data-testid={`${nombre}-elegido`}>{elegido}</span></>}
      </p>
      <div className="colores__lista">
        {FILAMENTOS.map((f) => (
          <label key={f.hex} className="color" title={f.nombre}>
            <input type="radio" name={nombre} value={f.hex} checked={valor.toLowerCase() === f.hex} onChange={() => onCambio(f.hex)} />
            <span className="color__muestra" style={{ background: f.hex }} />
            <span className="visualmente-oculto">{f.nombre}</span>
          </label>
        ))}
      </div>
    </div>
  );
}

/** Segundo color inicial: negro, o blanco si la base ya es negra (como en una camiseta de equipo). */
export function segundoPorDefecto(base: string): string {
  const negro = FILAMENTOS.find((f) => f.nombre === 'Negro')!.hex;
  const blanco = FILAMENTOS.find((f) => f.nombre === 'Blanco')!.hex;
  return base === negro ? blanco : negro;
}

/** Explica cómo se imprime a dos colores según la impresora que haya en clase. */
function ConsejoDosColores({ informe, igual, partes }: { informe: ResultadoMotor['informe'] | undefined; igual: boolean; partes?: NombresPartes }) {
  const cambio = informe?.dosColores?.alturaCambio;
  return (
    <div className="dos-colores" data-testid="dos-colores">
      {igual && <p>Has elegido el mismo color dos veces: elige otro para que se note la diferencia.</p>}
      {informe?.dosColores && (
        <>
          <p><b>Impresora de varios colores:</b> descarga el 3MF y cada parte saldrá con su filamento.</p>
          {cambio != null
            ? <p><b>Impresora de un color:</b> también se puede. Pide a tu profe que pause la impresión para cambiar el filamento a los <b>{mm(cambio, cambio % 1 ? 1 : 0)}</b>, {partes ? `donde empieza el ${partes.detalle}` : 'donde empiezan las letras'}.</p>
            : partes
              ? <p>Los dos colores se mezclan en muchas capas: hace falta una impresora de varios colores. Con una de un color, imprime la pieza entera y pinta los detalles con rotulador o pintura acrílica.</p>
              : <p>Las letras hundidas se rellenan con el segundo color y quedan lisas. Para esto hace falta una impresora de varios colores.</p>}
        </>
      )}
    </div>
  );
}
