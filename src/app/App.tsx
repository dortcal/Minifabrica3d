// PequeFábrica 3D. © David 2026. Diseñado por David OZC.
// Licencia CC BY-NC-ND 4.0 (Reconocimiento - NoComercial - SinObraDerivada). Uso gratuito en centros educativos.
import { lazy, Suspense, useEffect } from 'react';
import { APLICACION } from '../creditos';
import { PLANTILLAS } from '../plantillas/registro';
import { Inicio } from './inicio/Inicio';
import { useRuta } from './ruta';

// El editor arrastra Three.js y el motor: se descarga solo cuando hace falta.
const Editor = lazy(() => import('./editor/Editor'));

export function App() {
  const ruta = useRuta();
  const plantilla = ruta.pagina === 'editor' ? PLANTILLAS[ruta.plantilla] : undefined;

  useEffect(() => {
    document.title = plantilla ? `${plantilla.nombre} | ${APLICACION}` : APLICACION;
    window.scrollTo(0, 0);
  }, [plantilla]);

  if (!plantilla) return <Inicio />;
  return (
    <Suspense fallback={<div className="cargando" role="status">Preparando el taller…</div>}>
      <Editor key={plantilla.id} plantillaId={plantilla.id} />
    </Suspense>
  );
}
