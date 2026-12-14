// PequeFábrica 3D. © David 2026. Diseñado por David OZC.
// Licencia CC BY-NC-ND 4.0 (Reconocimiento - NoComercial - SinObraDerivada). Uso gratuito en centros educativos.
/** Logotipo: un bloque impreso capa a capa. */
export function Marca({ pequena = false }: { pequena?: boolean }) {
  return (
    <span className={pequena ? 'marca marca--pequena' : 'marca'} aria-label="PequeFábrica 3D">
      <svg className="marca__icono" viewBox="0 0 40 40" aria-hidden="true">
        <rect x="6" y="9" width="28" height="25" rx="6" fill="var(--naranja)" />
        <path d="M6 16h28M6 22h28M6 28h28" stroke="#fff" strokeOpacity=".35" strokeWidth="1.6" />
        <path d="M15 3h10l-2 6h-6z" fill="var(--tinta)" />
      </svg>
      <span className="marca__texto">Peque<span className="marca__fabrica">Fábrica</span> <b className="marca__3d">3D</b></span>
    </span>
  );
}
