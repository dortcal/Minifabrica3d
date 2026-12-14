// PequeFábrica 3D. © David 2026. Diseñado por David OZC.
// Licencia CC BY-NC-ND 4.0 (Reconocimiento - NoComercial - SinObraDerivada). Uso gratuito en centros educativos.
/** Autoría y licencia con los logotipos oficiales de Creative Commons (servidos desde el propio sitio). */
import { APLICACION, DERECHOS, DISENADO_POR, LICENCIA, USO } from '../creditos';

const logo = (archivo: string) => `${import.meta.env.BASE_URL}licencia/${archivo}`;

const ELEMENTOS = [
  { icono: 'cc-by.svg', nombre: 'Reconocimiento', texto: 'Cita siempre al autor.' },
  { icono: 'cc-nc.svg', nombre: 'NoComercial', texto: 'No se puede vender ni usar para ganar dinero.' },
  { icono: 'cc-nd.svg', nombre: 'SinObraDerivada', texto: 'No se pueden repartir versiones modificadas.' },
] as const;

export function Creditos({ compacto = false }: { compacto?: boolean }) {
  if (compacto) {
    return (
      <p className="creditos-compactos" data-testid="creditos">
        <a href={LICENCIA.url} target="_blank" rel="license noopener noreferrer">
          <img src={logo('by-nc-nd.svg')} width="88" height="31" alt={`Licencia Creative Commons ${LICENCIA.codigo}`} />
        </a>
        <span>{APLICACION} {DERECHOS}. {DISENADO_POR}. {USO}</span>
      </p>
    );
  }
  return (
    <div className="creditos" data-testid="creditos">
      <div className="creditos__licencia">
        <a href={LICENCIA.url} target="_blank" rel="license noopener noreferrer" className="creditos__insignia">
          <img src={logo('by-nc-nd.svg')} width="120" height="42" alt={`Licencia Creative Commons ${LICENCIA.codigo}`} />
        </a>
        <div>
          <p className="creditos__titulo">{APLICACION} {DERECHOS}. {USO}</p>
          <p className="creditos__autor">{DISENADO_POR}</p>
          <p className="creditos__nombre">
            Licencia <a href={LICENCIA.url} target="_blank" rel="license noopener noreferrer">Creative Commons {LICENCIA.codigo}</a> ({LICENCIA.nombre.replace(' 4.0 Internacional', '')}).
          </p>
        </div>
      </div>
      <ul className="creditos__elementos">
        {ELEMENTOS.map((e) => (
          <li key={e.nombre}>
            <img src={logo(e.icono)} width="30" height="30" alt="" />
            <span><b>{e.nombre}.</b> {e.texto}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
