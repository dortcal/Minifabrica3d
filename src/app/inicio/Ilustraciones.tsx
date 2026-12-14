/**
 * Ilustraciones de los proyectos. Todas llevan las «líneas de capa» de una pieza impresa:
 * así el alumnado reconoce cómo se ve un objeto salido de la impresora.
 */
import type { IdIlustracion } from './catalogo';

const Capas = ({ id }: { id: string }) => (
  <pattern id={id} width="6" height="5" patternUnits="userSpaceOnUse">
    <rect width="6" height="5" fill="transparent" />
    <path d="M0 4.5h6" stroke="#fff" strokeOpacity=".28" strokeWidth="1" />
  </pattern>
);

function Pieza({ d, color, capas }: { d: string; color: string; capas: string }) {
  return (
    <>
      <path d={d} fill={color} />
      <path d={d} fill={`url(#${capas})`} />
    </>
  );
}

export function Ilustracion({ id, color }: { id: IdIlustracion; color: string }) {
  const capas = `capas-${id}`;
  return (
    <svg className="ilustracion" viewBox="0 0 160 110" aria-hidden="true">
      <defs><Capas id={capas} /></defs>
      {id === 'llavero' && (
        <g>
          <circle cx="30" cy="40" r="13" fill="none" stroke="var(--tinta)" strokeWidth="4" />
          <Pieza color={color} capas={capas} d="M38 44a10 10 0 0 1 10-10h82a12 12 0 0 1 12 12v30a12 12 0 0 1-12 12H48a10 10 0 0 1-10-10z" />
          <circle cx="50" cy="56" r="5" fill="var(--fondo)" />
          <text x="98" y="70" textAnchor="middle" className="ilustracion__texto">ANA</text>
        </g>
      )}
      {id === 'iman' && (
        <g>
          <rect x="18" y="8" width="124" height="94" rx="10" fill="#dfe7f1" />
          <path d="M120 8v94" stroke="#c4d0de" strokeWidth="3" />
          <Pieza color={color} capas={capas} d="M70 22a34 34 0 1 1 0 68a34 34 0 1 1 0-68z" />
          <path d="M70 46c-4-8-16-6-16 3 0 9 16 17 16 17s16-8 16-17c0-9-12-11-16-3z" fill="#fff" />
        </g>
      )}
      {id === 'placa' && (
        <g>
          <path d="M80 6 46 34M80 6l34 28" stroke="var(--tinta)" strokeWidth="3" fill="none" />
          <circle cx="80" cy="6" r="4" fill="var(--tinta)" />
          <Pieza color={color} capas={capas} d="M14 40a10 10 0 0 1 10-10h112a10 10 0 0 1 10 10v50a10 10 0 0 1-10 10H24a10 10 0 0 1-10-10z" />
          <rect x="22" y="38" width="116" height="54" rx="5" fill="none" stroke="#fff" strokeOpacity=".6" strokeWidth="3" />
          <text x="80" y="74" textAnchor="middle" className="ilustracion__texto">5ºB</text>
        </g>
      )}
      {id === 'medalla' && (
        <g>
          <path d="M60 4h14l10 34H70zM100 4H86L76 38h14z" fill="var(--rosa)" />
          <Pieza color={color} capas={capas} d="M80 34a34 34 0 1 1 0 68a34 34 0 1 1 0-68z" />
          <path d="m80 50 6 12 13 2-9 9 2 13-12-6-12 6 2-13-9-9 13-2z" fill="#fff" />
        </g>
      )}
      {id === 'figuras' && (
        <g>
          <Pieza color="var(--azul)" capas={capas} d="M18 50h40v46H18z" />
          <path d="M18 50l12-10h40l-12 10z" fill="#9dbcfb" />
          <path d="M58 50l12-10v46l-12 10z" fill="#2a5fd0" />
          <Pieza color={color} capas={capas} d="M84 38a16 6 0 0 1 32 0v52a16 6 0 0 1-32 0z" />
          <ellipse cx="100" cy="38" rx="16" ry="6" fill="#ffc0dc" />
          <circle cx="134" cy="80" r="18" fill="var(--amarillo)" />
          <circle cx="128" cy="74" r="5" fill="#fff" fillOpacity=".55" />
        </g>
      )}
      {id === 'mas' && (
        <g>
          <Pieza color={color} capas={capas} d="M26 12h26v86l-13-10-13 10z" />
          <Pieza color="var(--turquesa)" capas={capas} d="M78 96 98 22h14l20 74h-16l-4-16H98l-4 16zm24-30h12l-6-24z" />
        </g>
      )}
    </svg>
  );
}

/** Escena de la portada: un llavero que se imprime capa a capa (una sola animación). */
export function EscenaImpresion() {
  return (
    <svg className="escena" viewBox="0 0 320 240" role="img" aria-label="Una impresora 3D fabricando un llavero capa a capa">
      <defs>
        <Capas id="capas-escena" />
        <clipPath id="crecer"><rect className="escena__crecer" x="0" y="134" width="320" height="66" /></clipPath>
      </defs>
      {/* Cama de impresión */}
      <path d="M20 196h280l-20 26H40z" fill="#c9d6e6" />
      <path d="M20 196h280" stroke="#a9bbd2" strokeWidth="3" />
      {/* Llavero creciendo */}
      <g clipPath="url(#crecer)">
        <path d="M50 150a14 14 0 0 1 14-14h176a20 20 0 0 1 20 20v20a20 20 0 0 1-20 20H64a14 14 0 0 1-14-14z" fill="var(--naranja)" />
        <path d="M50 150a14 14 0 0 1 14-14h176a20 20 0 0 1 20 20v20a20 20 0 0 1-20 20H64a14 14 0 0 1-14-14z" fill="url(#capas-escena)" />
        <circle cx="72" cy="166" r="8" fill="var(--fondo)" />
        <text x="170" y="180" textAnchor="middle" className="escena__texto">TU NOMBRE</text>
      </g>
      {/* Pórtico y cabezal */}
      <path d="M14 196V28M306 196V28" stroke="#5d6890" strokeWidth="8" strokeLinecap="round" />
      <path d="M14 40h292" stroke="var(--tinta)" strokeWidth="8" strokeLinecap="round" />
      <g className="escena__cabezal">
        <rect x="-22" y="30" width="44" height="40" rx="8" fill="var(--tinta)" />
        <rect x="-14" y="38" width="28" height="6" rx="3" fill="var(--amarillo)" />
        <path d="M-8 70h16l-5 12h-6z" fill="#5d6890" />
        <circle cx="0" cy="88" r="3" fill="var(--naranja)" className="escena__gota" />
      </g>
    </svg>
  );
}
