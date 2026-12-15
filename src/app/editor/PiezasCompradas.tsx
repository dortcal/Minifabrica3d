// PequeFábrica 3D. © David 2026. Diseñado por David OZC.
// Licencia CC BY-NC-ND 4.0 (Reconocimiento - NoComercial - SinObraDerivada). Uso gratuito en centros educativos.
/** Tarjeta «Lo que necesitas»: piezas que no se imprimen (p. ej. el imán) con su medida exacta. */
import type { PiezaComprada } from '../../plantillas/tipos';
import { comparaMoneda, mm, textoImanDisco } from './textos';

interface Props {
  piezas: PiezaComprada[];
  /** Versión corta para el panel de descarga. */
  compacta?: boolean;
  /** Si se indica, aparece el botón para girar la pieza y ver el hueco. */
  onVerHueco?: () => void;
}

const numero = (v: number) => mm(v, v % 1 ? 1 : 0).replace(' mm', '');

/** Disco visto en perspectiva con sus dos cotas: ancho (diámetro) y grueso. */
function DibujoDisco({ diametro, grosor }: { diametro: number; grosor: number }) {
  return (
    <svg className="pieza-comprada__dibujo" viewBox="0 0 150 92" role="img" aria-label={`Imán redondo: ${numero(diametro)} milímetros de ancho y ${numero(grosor)} de grueso`}>
      <path d="M18 38v14c0 10 19 18 42 18s42-8 42-18V38" fill="#8a93a8" stroke="#1b2350" strokeWidth="3" strokeLinejoin="round" />
      <ellipse cx="60" cy="38" rx="42" ry="18" fill="#c8cfdc" stroke="#1b2350" strokeWidth="3" />
      <path d="M18 12h84M18 6v12M102 6v12" stroke="#ff6b2c" strokeWidth="3" strokeLinecap="round" />
      <text x="60" y="9" textAnchor="middle" className="pieza-comprada__cota">{numero(diametro)} mm</text>
      <path d="M110 38v32M106 38h8M106 70h8" stroke="#12b5a6" strokeWidth="3" strokeLinecap="round" />
      <text x="117" y="59" className="pieza-comprada__cota">{numero(grosor)} mm</text>
    </svg>
  );
}

export function PiezasCompradas({ piezas, compacta, onVerHueco }: Props) {
  if (!piezas.length) return null;
  return (
    <>
      {piezas.map((p, i) => {
        const moneda = comparaMoneda(p.diametro);
        return compacta ? (
          <p key={i} className="pieza-comprada pieza-comprada--compacta" data-testid="iman-necesario">
            <b>No olvides el imán:</b> redondo, de neodimio, de {mm(p.diametro, p.diametro % 1 ? 1 : 0)} × {mm(p.grosor, p.grosor % 1 ? 1 : 0)}, y pegamento epoxi para pegarlo.
          </p>
        ) : (
          <div key={i} className="pieza-comprada" data-testid="iman-necesario">
            <DibujoDisco diametro={p.diametro} grosor={p.grosor} />
            <div>
              <p className="pieza-comprada__titulo">El imán que necesitas</p>
              <p className="pieza-comprada__medida">{textoImanDisco(p.diametro, p.grosor)}</p>
              {moneda && <p>{moneda}</p>}
              <p>Cuando la pieza esté impresa, mete el imán en el hueco de atrás. Pide a un adulto que lo pegue con <b>pegamento epoxi</b> (el de dos tubos que se mezclan).</p>
              <p>La cola blanca, la barra y la silicona caliente no sirven: el imán se soltaría.</p>
              <p className="pieza-comprada__cuidado"><b>Cuidado:</b> los imanes de neodimio son peligrosos si se tragan y pellizcan los dedos. No te los metas en la boca, no los juntes y no los dejes sueltos: guárdalos con un adulto.</p>
              {onVerHueco && <button type="button" className="boton boton--suave pieza-comprada__ver" onClick={onVerHueco}>Ver el hueco por detrás</button>}
            </div>
          </div>
        );
      })}
    </>
  );
}
