import { lazy, Suspense, useEffect } from 'react';
import { PLANTILLAS } from '../plantillas/registro';
import { Inicio } from './inicio/Inicio';
import { useRuta } from './ruta';

// El editor arrastra Three.js y el motor: se descarga solo cuando hace falta.
const Editor = lazy(() => import('./editor/Editor'));

export function App() {
  const ruta = useRuta();
  const plantilla = ruta.pagina === 'editor' ? PLANTILLAS[ruta.plantilla] : undefined;

  useEffect(() => {
    document.title = plantilla ? `${plantilla.nombre} · Mini Fábrica 3D` : 'Mini Fábrica 3D';
    window.scrollTo(0, 0);
  }, [plantilla]);

  if (!plantilla) return <Inicio />;
  return (
    <Suspense fallback={<div className="cargando" role="status">Preparando el taller…</div>}>
      <Editor key={plantilla.id} plantillaId={plantilla.id} />
    </Suspense>
  );
}
