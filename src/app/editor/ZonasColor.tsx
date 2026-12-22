// PequeFábrica 3D. © David 2026. Diseñado por David OZC.
// Licencia CC BY-NC-ND 4.0 (Reconocimiento - NoComercial - SinObraDerivada). Uso gratuito en centros educativos.
/** Los colores del dibujo, uno por fila: cuánto sube cada uno y, a dos colores, cuáles van con el segundo. */
import { cabeceraFigura, digito, NIVEL_MAXIMO } from '../../motor/figura';
import { filamentoParecido } from './filamentos';

interface Props {
  etiqueta: string;
  figura: string;
  alturas: string;
  segundo: string;
  /** Con «Liso» todo queda a la misma altura. */
  conAlturas: boolean;
  dosColores: boolean;
  onAlturas: (alturas: string) => void;
  onSegundo: (segundo: string) => void;
}

/** Nombre de cada color; si dos se llaman igual, llevan número. */
export function nombresZonas(colores: string[]): string[] {
  const nombres = colores.map((c) => filamentoParecido(c).nombre);
  return nombres.map((n, i) => {
    if (nombres.filter((x) => x === n).length === 1) return n;
    return `${n} ${nombres.slice(0, i + 1).filter((x) => x === n).length}`;
  });
}

export function ZonasColor({ etiqueta, figura, alturas, segundo, conAlturas, dosColores, onAlturas, onSegundo }: Props) {
  const colores = cabeceraFigura(figura)?.colores ?? [];
  const nombres = nombresZonas(colores);
  const cambiar = (texto: string, maximo: number, zona: number, valor: number) =>
    colores.map((_, i) => (i === zona ? valor : digito(texto, i, maximo))).join('');

  return (
    <fieldset className="control zonas" data-testid="zonas">
      <legend className="control__etiqueta">{etiqueta}</legend>
      {conAlturas
        ? <p className="control__ayuda">Sube los colores que quieras que sobresalgan más.</p>
        : <p className="control__ayuda">Has elegido «Liso»: todos los colores quedan a la misma altura.{!dosColores && ' Con dos filamentos puedes pintar los detalles.'}</p>}
      {(conAlturas || dosColores) && (
        <ul className="zonas__lista">
          {colores.map((c, i) => {
            const altura = digito(alturas, i, NIVEL_MAXIMO);
            return (
              <li key={`${c}-${i}`} className="zona">
                <span className="zona__muestra" style={{ background: c }} aria-hidden="true" />
                <span className="zona__nombre">{nombres[i]}</span>
                {conAlturas && (
                  <span className="zona__altura" role="group" aria-label={`Altura del color ${nombres[i]}`}>
                    <button type="button" className="boton-redondo" aria-label={`Bajar ${nombres[i]}`} disabled={altura <= 0} onClick={() => onAlturas(cambiar(alturas, NIVEL_MAXIMO, i, altura - 1))}>−</button>
                    <output className="zona__escalones" aria-label={`Escalón ${altura} de ${NIVEL_MAXIMO}`}>
                      {Array.from({ length: NIVEL_MAXIMO }, (_, n) => <i key={n} className={n < altura ? 'lleno' : undefined} style={{ height: `${28 + n * 24}%` }} />)}
                    </output>
                    <button type="button" className="boton-redondo" aria-label={`Subir ${nombres[i]}`} disabled={altura >= NIVEL_MAXIMO} onClick={() => onAlturas(cambiar(alturas, NIVEL_MAXIMO, i, altura + 1))}>+</button>
                  </span>
                )}
                {dosColores && (
                  <label className="zona__segundo">
                    <input type="checkbox" checked={digito(segundo, i, 1) === 1} onChange={(e) => onSegundo(cambiar(segundo, 1, i, e.target.checked ? 1 : 0))} />
                    <span>Con el segundo filamento<span className="visualmente-oculto">: {nombres[i]}</span></span>
                  </label>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </fieldset>
  );
}
