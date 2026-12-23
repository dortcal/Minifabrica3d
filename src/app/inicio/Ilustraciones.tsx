// PequeFábrica 3D. © David 2026. Diseñado por David OZC.
// Licencia CC BY-NC-ND 4.0 (Reconocimiento - NoComercial - SinObraDerivada). Uso gratuito en centros educativos.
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
      {id === 'camiseta' && (
        <g>
          <Pieza color={color} capas={capas} d="M50.6 103H109.4V37.7L111.5 45.8 128.8 39.3 120 16.9 99.8 6.8Q80 18.5 60.2 6.8L40 16.9 31.2 39.3 48.5 45.8 50.6 37.7z" />
          <path d="M112 41 125.5 36M48 41 34.5 36M54 92h52" stroke="var(--tinta)" strokeWidth="4" />
          <text x="80" y="76" textAnchor="middle" className="ilustracion__texto" style={{ fill: 'var(--tinta)' }}>10</text>
        </g>
      )}
      {id === 'medalla' && (
        <g>
          <path d="M60 4h14l10 34H70zM100 4H86L76 38h14z" fill="var(--rosa)" />
          <Pieza color={color} capas={capas} d="M80 34a34 34 0 1 1 0 68a34 34 0 1 1 0-68z" />
          <path d="m80 50 6 12 13 2-9 9 2 13-12-6-12 6 2-13-9-9 13-2z" fill="#fff" />
        </g>
      )}
      {id === 'ficha' && (
        <g>
          <Pieza color="var(--rosa)" capas={capas} d="M112 22a22 22 0 1 1 0 44a22 22 0 1 1 0-44z" />
          <path d="M112 53c-3-3-11-7-11-13 0-7 9-8 11-2 2-6 11-5 11 2 0 6-8 10-11 13z" fill="#fff" />
          <circle cx="64" cy="58" r="40" fill="var(--papel)" />
          <Pieza color={color} capas={capas} d="M64 22a36 36 0 1 1 0 72a36 36 0 1 1 0-72z" />
          <circle cx="64" cy="58" r="31" fill="none" stroke="#fff" strokeWidth="7" strokeDasharray="13.6 10.75" strokeDashoffset="6.8" />
          <text x="64" y="69" textAnchor="middle" className="ilustracion__texto">5</text>
        </g>
      )}
      {id === 'trofeo' && (
        <g>
          <path d="M58 20H42v10a18 18 0 0 0 18 18M102 20h16v10a18 18 0 0 1-18 18" fill="none" stroke={color} strokeWidth="6" />
          <Pieza color={color} capas={capas} d="M54 8h52v28c0 18-12 26-21 30v10h11v8H64v-8h11V66c-9-4-21-12-21-30z" />
          <Pieza color="var(--tinta)" capas={capas} d="M52 82h56v16h6v8H46v-8h6z" />
          <path d="m80 20 4.6 9.2 10.2 1.5-7.4 7.2 1.8 10.1-9.2-4.8-9.2 4.8 1.8-10.1-7.4-7.2 10.2-1.5z" fill="#fff" />
        </g>
      )}
      {id === 'dibujo' && (
        <g>
          <path d="M10 22h52v66H10z" fill="#fff" stroke="var(--tinta)" strokeWidth="3" transform="rotate(-6 36 55)" />
          <g fill="none" stroke="var(--tinta)" strokeWidth="3" strokeLinejoin="round" strokeLinecap="round" transform="rotate(-6 36 55)">
            <path d="m22 48 1-13 9 6h8l9-6 1 13c0 9-6 14-14 14s-14-5-14-14z" />
            <path d="M25 62c-3 5-4 10-4 17h30c0-7-1-12-4-17M31 48v1M41 48v1" />
          </g>
          <path d="M68 55h14m-6-7 7 7-7 7" fill="none" stroke="var(--turquesa)" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" />
          <Pieza color="var(--tinta)" capas={capas} d="M90 94h60v10H90z" />
          <Pieza color={color} capas={capas} d="M106 58c-6 8-9 20-7 36h42c2-16-1-28-7-36z" />
          <Pieza color={color} capas={capas} d="m96 38 2-26c0-4 4-5 7-3l10 8h10l10-8c3-2 7-1 7 3l2 26c0 15-10 24-24 24S96 53 96 38z" />
          <ellipse cx="120" cy="79" rx="12" ry="14" fill="#ffd9b8" />
          <circle cx="110" cy="36" r="4.5" fill="var(--tinta)" /><circle cx="130" cy="36" r="4.5" fill="var(--tinta)" />
          <path d="m116 45 4 4 4-4z" fill="var(--tinta)" />
          <path d="M104 24c3-4 6-5 9-5" fill="none" stroke="#fff" strokeOpacity=".7" strokeWidth="4" strokeLinecap="round" />
        </g>
      )}
      {id === 'muneco' && (
        <g>
          <path d="M53 74 34 58M107 74l19-16" stroke={color} strokeWidth="11" strokeLinecap="round" />
          <Pieza color={color} capas={capas} d="M62 62h36l6 34a6 6 0 0 1-6 7H62a6 6 0 0 1-6-7z" />
          <Pieza color="var(--tinta)" capas={capas} d="M56 104a11 8 0 0 1 22 0zM82 104a11 8 0 0 1 22 0z" />
          <Pieza color={color} capas={capas} d="M46 26 48 4l17 9a40 34 0 0 1 30 0l17-9 2 22a36 30 0 0 1 2 11c0 17-16 29-36 29S44 54 44 37a36 30 0 0 1 2-11z" />
          <ellipse cx="66" cy="36" rx="6" ry="8" fill="var(--tinta)" /><circle cx="68" cy="33" r="2.4" fill="#fff" />
          <ellipse cx="94" cy="36" rx="6" ry="8" fill="var(--tinta)" /><circle cx="96" cy="33" r="2.4" fill="#fff" />
          <path d="M71 50q9 8 18 0" fill="none" stroke="var(--tinta)" strokeWidth="3.5" strokeLinecap="round" />
          <path d="M80 91c-3-3-11-7-11-12 0-6 9-7 11-2 2-5 11-4 11 2 0 5-8 9-11 12z" fill="#fff" />
        </g>
      )}
      {id === 'figuras' && (
        <g>
          <Pieza color={color} capas={capas} d="M18 50h40v46H18z" />
          <path d="M18 50l12-10h40l-12 10z" fill="#9dbcfb" />
          <path d="M58 50l12-10v46l-12 10z" fill="#2a5fd0" />
          <Pieza color="var(--rosa)" capas={capas} d="M84 38a16 6 0 0 1 32 0v52a16 6 0 0 1-32 0z" />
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
  const estrella = 'm0-14 4.1 8.4 9.2 1.3-6.6 6.5 1.6 9.2L0 7.1l-8.3 4.3 1.6-9.2-6.6-6.5 9.2-1.3z';
  const corazon = 'M0 12C-4 9-13 3-13-4c0-5 4-8 8-8 2.4 0 4 1.2 5 3 1-1.8 2.6-3 5-3 4 0 8 3 8 8 0 7-9 13-13 16z';
  return (
    <svg className="escena" viewBox="0 0 360 280" role="img" aria-label="Una impresora 3D fabricando un llavero capa a capa">
      <defs>
        <Capas id="capas-escena" />
        <clipPath id="crecer"><rect className="escena__crecer" x="0" y="164" width="360" height="66" /></clipPath>
      </defs>
      {/* Piezas ya impresas alrededor */}
      <g transform="translate(46 58) rotate(-14)"><path d={estrella} fill="var(--amarillo)" /><path d={estrella} fill="url(#capas-escena)" /></g>
      <g transform="translate(318 74) rotate(12)"><path d={corazon} fill="var(--rosa)" /><path d={corazon} fill="url(#capas-escena)" /></g>
      <g transform="translate(316 238)"><circle r="15" fill="var(--turquesa)" /><circle r="15" fill="url(#capas-escena)" /><circle r="5" fill="var(--tinta)" /></g>
      <g transform="translate(36 236) rotate(8)"><rect x="-12" y="-12" width="24" height="24" rx="5" fill="var(--azul)" /><rect x="-12" y="-12" width="24" height="24" rx="5" fill="url(#capas-escena)" /></g>
      {/* Marco de la impresora y cama */}
      <path d="M64 226V52M296 226V52" stroke="#8792c9" strokeWidth="8" strokeLinecap="round" />
      <path d="M58 64h244" stroke="#c9d0f2" strokeWidth="8" strokeLinecap="round" />
      <path d="M70 226h220l-16 22H86z" fill="#4b578f" />
      <path d="M70 226h220" stroke="#aab6e8" strokeWidth="3" />
      {/* Llavero creciendo */}
      <g clipPath="url(#crecer)">
        <path d="M92 180a14 14 0 0 1 14-14h150a20 20 0 0 1 20 20v20a20 20 0 0 1-20 20H106a14 14 0 0 1-14-14z" fill="var(--naranja)" />
        <path d="M92 180a14 14 0 0 1 14-14h150a20 20 0 0 1 20 20v20a20 20 0 0 1-20 20H106a14 14 0 0 1-14-14z" fill="url(#capas-escena)" />
        <circle cx="113" cy="196" r="8" fill="#4b578f" />
        <text x="198" y="210" textAnchor="middle" className="escena__texto">TU NOMBRE</text>
      </g>
      {/* Cabezal */}
      <g className="escena__cabezal">
        <rect x="-22" y="52" width="44" height="40" rx="8" fill="#eef1ff" />
        <rect x="-14" y="60" width="28" height="6" rx="3" fill="var(--naranja)" />
        <path d="M-8 92h16l-5 12h-6z" fill="#c9d0f2" />
        <circle cx="0" cy="110" r="3" fill="var(--naranja)" className="escena__gota" />
      </g>
    </svg>
  );
}
