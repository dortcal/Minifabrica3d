// PequeFábrica 3D. © David 2026. Diseñado por David OZC.
// Licencia CC BY-NC-ND 4.0 (Reconocimiento - NoComercial - SinObraDerivada). Uso gratuito en centros educativos.
import { lazy, Suspense, useEffect } from 'react';
import { APLICACION } from '../creditos';
import { PLANTILLAS } from '../plantillas/registro';
import { Fallo } from './Fallo';
import { Inicio } from './inicio/Inicio';
import { useRuta, type Ruta } from './ruta';

// El editor arrastra Three.js y el motor: se descarga solo cuando hace falta.
const Editor = lazy(() => import('./editor/Editor'));
const Imprimir = lazy(() => import('./imprimir/Imprimir'));

function titulo(ruta: Ruta): string {
  if (ruta.pagina === 'editor' && PLANTILLAS[ruta.plantilla]) return `${PLANTILLAS[ruta.plantilla].nombre} | ${APLICACION}`;
  if (ruta.pagina === 'diseno') return `Mi diseño | ${APLICACION}`;
  if (ruta.pagina === 'imprimir') return `¡Vamos a imprimirlo! | ${APLICACION}`;
  return APLICACION;
}

export function App() {
  const ruta = useRuta();
  const clave = ruta.pagina === 'editor' ? `p-${ruta.plantilla}` : ruta.pagina === 'diseno' ? `d-${ruta.id}` : ruta.pagina;

  useEffect(() => {
    document.title = titulo(ruta);
    window.scrollTo(0, 0);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [clave]);

  let pagina;
  if (ruta.pagina === 'editor' && PLANTILLAS[ruta.plantilla]) pagina = <Editor key={clave} plantillaId={ruta.plantilla} />;
  else if (ruta.pagina === 'diseno') pagina = <Editor key={clave} disenoId={ruta.id} />;
  else if (ruta.pagina === 'imprimir') pagina = <Imprimir />;
  else pagina = <Inicio />;

  return (
    <Fallo key={clave}>
      <Suspense fallback={<div className="cargando" role="status">Preparando el taller…</div>}>{pagina}</Suspense>
    </Fallo>
  );
}
