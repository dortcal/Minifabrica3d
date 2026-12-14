import type { CSSProperties } from 'react';
import { Marca } from '../Marca';
import { enlaceEditor } from '../ruta';
import { PROYECTOS } from './catalogo';
import { EscenaImpresion, Ilustracion } from './Ilustraciones';

export function Inicio() {
  return (
    <div className="inicio">
      <header className="inicio__barra">
        <Marca />
      </header>

      <main>
        <section className="portada" aria-labelledby="titulo-portada">
          <div className="portada__texto">
            <h1 id="titulo-portada">¿Qué fabricamos hoy?</h1>
            <p className="portada__entrada">
              Elige un proyecto, ponle tu nombre y tus dibujos, y descarga un archivo listo para la impresora 3D de tu clase.
            </p>
            <ol className="pasos-portada" aria-label="Cómo funciona">
              <li><span className="pasos-portada__num">1</span>Elige qué quieres hacer</li>
              <li><span className="pasos-portada__num">2</span>Personalízalo y míralo en 3D</li>
              <li><span className="pasos-portada__num">3</span>Descárgalo para imprimir</li>
            </ol>
          </div>
          <EscenaImpresion />
        </section>

        <section className="proyectos" aria-labelledby="titulo-proyectos">
          <h2 id="titulo-proyectos">Proyectos</h2>
          <ul className="proyectos__lista">
            {PROYECTOS.map((p) => {
              const contenido = (
                <>
                  <Ilustracion id={p.id} color={p.color} />
                  <span className="tarjeta__titulo">{p.titulo}</span>
                  <span className="tarjeta__frase">{p.frase}</span>
                  {!p.plantilla && <span className="tarjeta__pronto">Muy pronto</span>}
                </>
              );
              return (
                <li key={p.id} className={p.plantilla ? 'tarjeta' : 'tarjeta tarjeta--pronto'} style={{ '--color': p.color } as CSSProperties}>
                  {p.plantilla
                    ? <a className="tarjeta__enlace" href={enlaceEditor(p.plantilla)} data-testid={`proyecto-${p.id}`}>{contenido}</a>
                    : <div className="tarjeta__enlace" aria-disabled="true">{contenido}</div>}
                </li>
              );
            })}
          </ul>
        </section>
      </main>

      <footer className="pie">
        <p>Todo se hace en tu navegador: no pedimos tu nombre real ni enviamos tus diseños a internet.</p>
      </footer>
    </div>
  );
}
