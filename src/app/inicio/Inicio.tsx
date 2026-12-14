// PequeFábrica 3D. © David 2026. Diseñado por David OZC.
// Licencia CC BY-NC-ND 4.0 (Reconocimiento - NoComercial - SinObraDerivada). Uso gratuito en centros educativos.
import type { CSSProperties } from 'react';
import { Creditos } from '../Creditos';
import { Marca } from '../Marca';
import { enlaceEditor, enlaceImprimir } from '../ruta';
import { PROYECTOS } from './catalogo';
import { MisDisenos, SinDisenos, useMisDisenos } from './MisDisenos';
import { EscenaImpresion, Ilustracion } from './Ilustraciones';

export function Inicio() {
  const [lista, setLista] = useMisDisenos();
  return (
    <div className="inicio">
      <header className="inicio__barra">
        <Marca />
        <p className="inicio__lema">Taller de diseño 3D para la escuela</p>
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
          <div className="portada__escenario">
            <EscenaImpresion />
          </div>
        </section>

        {lista && lista.length > 0 && (
          <MisDisenos lista={lista} alBorrar={(id) => setLista((l) => l?.filter((d) => d.id !== id) ?? null)} />
        )}

        <section className="proyectos" aria-labelledby="titulo-proyectos">
          <h2 id="titulo-proyectos">Proyectos</h2>
          <ul className="proyectos__lista">
            {PROYECTOS.map((p) => {
              const contenido = (
                <>
                  <Ilustracion id={p.id} color={p.color} />
                  <span className="tarjeta__titulo">{p.titulo}</span>
                  <span className="tarjeta__frase">{p.frase}</span>
                  {p.plantilla
                    ? <span className="tarjeta__accion" aria-hidden="true">Crear</span>
                    : <span className="tarjeta__pronto">Muy pronto</span>}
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

        {lista && lista.length === 0 && <SinDisenos />}

        <a className="aviso-guia" href={enlaceImprimir} data-testid="enlace-guia">
          <span className="aviso-guia__titulo">¡Vamos a imprimirlo!</span>
          <span>Qué hacer con tu archivo cuando lo descargues: la guía paso a paso.</span>
        </a>
      </main>

      <footer className="pie">
        <p className="pie__privacidad">Todo se hace en tu navegador: no pedimos tu nombre real ni enviamos tus diseños a internet.</p>
        <Creditos />
      </footer>
    </div>
  );
}
