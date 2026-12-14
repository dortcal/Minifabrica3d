// PequeFábrica 3D. © David 2026. Diseñado por David OZC.
// Licencia CC BY-NC-ND 4.0 (Reconocimiento - NoComercial - SinObraDerivada). Uso gratuito en centros educativos.
/** Panel «¿Se puede imprimir?»: semáforo, avisos explicados, medidas, color y descargas. */
import { useState } from 'react';
import type { Aviso } from '../../motor/tipos';
import { enlaceImprimir } from '../ruta';
import { Creditos } from '../Creditos';
import type { ResultadoMotor } from '../../worker/cliente';
import { mm } from './textos';

export const FILAMENTOS = [
  { nombre: 'Naranja', hex: '#ff6b2c' },
  { nombre: 'Turquesa', hex: '#12b5a6' },
  { nombre: 'Amarillo', hex: '#ffc531' },
  { nombre: 'Rosa', hex: '#f2559a' },
  { nombre: 'Azul', hex: '#3d7bf7' },
  { nombre: 'Verde', hex: '#43b049' },
  { nombre: 'Blanco', hex: '#f3f2ee' },
  { nombre: 'Negro', hex: '#2e3038' },
] as const;

const ORDEN: Record<Aviso['gravedad'], number> = { bloqueo: 0, aviso: 1, info: 2 };
const NOMBRE_GRAVEDAD: Record<Aviso['gravedad'], string> = { bloqueo: 'Hay que arreglarlo', aviso: 'Ojo', info: 'Para que lo sepas' };

interface Props {
  resultado: ResultadoMotor | null;
  calculando: boolean;
  error: string | null;
  color: string;
  onColor: (hex: string) => void;
  onDescargar: (formato: 'stl' | '3mf') => Promise<void>;
  onGuardar: () => void;
}

export function Comprobar({ resultado, calculando, error, color, onColor, onDescargar, onGuardar }: Props) {
  const [descargado, setDescargado] = useState(false);
  const informe = resultado?.informe;
  const listo = Boolean(informe?.imprimible) && !calculando && !error;
  const estado = error || (informe && !informe.imprimible) ? 'ko' : calculando || !informe ? 'calculando' : 'ok';

  const descargar = async (f: 'stl' | '3mf') => {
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
        <p className="medidas__titulo">Medidas de la pieza entera</p>
        <dl className="medidas" data-testid="medidas">
          <div><dt>Largo</dt><dd>{mm(informe.dimensiones.x, informe.dimensiones.x % 1 ? 1 : 0)}</dd></div>
          <div><dt>Alto</dt><dd>{mm(informe.dimensiones.y, informe.dimensiones.y % 1 ? 1 : 0)}</dd></div>
          <div><dt>Grosor</dt><dd>{mm(informe.dimensiones.z, informe.dimensiones.z % 1 ? 1 : 0)}</dd></div>
        </dl>
        </div>
      )}

      <fieldset className="colores">
        <legend>Color del filamento</legend>
        <div className="colores__lista">
          {FILAMENTOS.map((f) => (
            <label key={f.hex} className="color" title={f.nombre}>
              <input type="radio" name="filamento" value={f.hex} checked={color === f.hex} onChange={() => onColor(f.hex)} />
              <span className="color__muestra" style={{ background: f.hex }} />
              <span className="visualmente-oculto">{f.nombre}</span>
            </label>
          ))}
        </div>
        <p className="colores__nota">El color real depende del filamento que tenga la impresora.</p>
      </fieldset>

      <div className="descargas">
        <button type="button" className="boton boton--principal" disabled={!listo} onClick={() => descargar('3mf')}>
          Descargar 3MF
        </button>
        <button type="button" className="boton" disabled={!listo} onClick={() => descargar('stl')}>
          Descargar STL
        </button>
        <p className="descargas__nota">
          <b>3MF</b> guarda las medidas en milímetros y el color. <b>STL</b> lo abren todos los programas, pero sin color.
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
            <li>Pide que lo revisen antes de imprimir.</li>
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
