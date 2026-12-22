// PequeFábrica 3D. © David 2026. Diseñado por David OZC.
// Licencia CC BY-NC-ND 4.0 (Reconocimiento - NoComercial - SinObraDerivada). Uso gratuito en centros educativos.
/**
 * Guía «¡Vamos a imprimirlo!»: qué pasa después de descargar. No da ajustes de impresión
 * (temperatura, capas, soportes…): eso depende de la impresora y lo decide el docente.
 * Atajos y botones comprobados en la documentación oficial de cada programa (ver docs/IMPRIMIR.md).
 */
import './imprimir.css';
import type { CSSProperties, ReactNode } from 'react';
import { Creditos } from '../Creditos';
import { Marca } from '../Marca';
import { enlaceInicio } from '../ruta';
import { IMAN_POR_DEFECTO, IMANES } from '../../plantillas/iman';
import { comparaMoneda } from '../editor/textos';

const IMAN = IMANES[IMAN_POR_DEFECTO];

const T = '#1b2350';

const DIBUJOS: Record<string, ReactNode> = {
  descargar: (
    <>
      <rect x="54" y="18" width="72" height="92" rx="10" fill="#fff" stroke={T} strokeWidth="4" />
      <path d="M104 18v22h22" fill="#e1e8f1" stroke={T} strokeWidth="4" strokeLinejoin="round" />
      <text x="90" y="88" textAnchor="middle" className="dibujo__texto">3MF</text>
      <path d="M90 118v30m-14-14 14 14 14-14" fill="none" stroke="#ff6b2c" strokeWidth="7" strokeLinecap="round" strokeLinejoin="round" />
    </>
  ),
  abrir: (
    <>
      <rect x="20" y="24" width="140" height="96" rx="10" fill="#fff" stroke={T} strokeWidth="4" />
      <path d="M20 44h140" stroke={T} strokeWidth="4" />
      <circle cx="34" cy="34" r="4" fill="#f2559a" /><circle cx="48" cy="34" r="4" fill="#ffc531" /><circle cx="62" cy="34" r="4" fill="#12b5a6" />
      <path d="M48 98l42-14 42 14-42 14z" fill="#e1e8f1" stroke={T} strokeWidth="3" strokeLinejoin="round" />
      <path d="M58 128h64" stroke={T} strokeWidth="6" strokeLinecap="round" />
    </>
  ),
  importar: (
    <>
      <rect x="62" y="30" width="108" height="86" rx="10" fill="#fff" stroke={T} strokeWidth="4" />
      <path d="M82 96l34-11 34 11-34 11z" fill="#e1e8f1" stroke={T} strokeWidth="3" strokeLinejoin="round" />
      <rect x="10" y="64" width="40" height="50" rx="6" fill="#ffc531" stroke={T} strokeWidth="4" transform="rotate(-10 30 89)" />
      <path d="M48 70c18-26 44-30 62-14" fill="none" stroke="#ff6b2c" strokeWidth="5" strokeLinecap="round" strokeDasharray="2 10" />
      <path d="M102 46l10 10-14 4" fill="none" stroke="#ff6b2c" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
    </>
  ),
  elegir: (
    <>
      <rect x="22" y="26" width="92" height="104" rx="10" fill="#fff" stroke={T} strokeWidth="4" />
      <path d="M36 44h64M36 112h64" stroke={T} strokeWidth="4" />
      <rect x="54" y="48" width="28" height="14" rx="3" fill={T} />
      <path d="M68 62v12" stroke={T} strokeWidth="4" />
      <circle cx="140" cy="72" r="26" fill="#12b5a6" stroke={T} strokeWidth="4" />
      <circle cx="140" cy="72" r="8" fill="#fff" stroke={T} strokeWidth="4" />
      <path d="M118 88c-14 10-30 12-44 6" fill="none" stroke="#12b5a6" strokeWidth="5" strokeLinecap="round" />
    </>
  ),
  revisar: (
    <>
      <path d="M18 104l72-24 72 24-72 24z" fill="#e1e8f1" stroke={T} strokeWidth="4" strokeLinejoin="round" />
      <path d="M70 96l20-7 20 7v-14l-20-7-20 7z" fill="#ff6b2c" stroke={T} strokeWidth="3" strokeLinejoin="round" />
      <circle cx="130" cy="46" r="24" fill="#fff" stroke={T} strokeWidth="4" />
      <path d="M147 63l16 16" stroke={T} strokeWidth="7" strokeLinecap="round" />
      <path d="M120 46l7 7 13-14" fill="none" stroke="#1f9d55" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
    </>
  ),
  generar: (
    <>
      <rect x="34" y="20" width="112" height="120" rx="12" fill="#fff" stroke={T} strokeWidth="4" />
      <path d="M54 50l8 8 14-16M54 82l8 8 14-16M54 114l8 8 14-16" fill="none" stroke="#1f9d55" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M88 52h40M88 84h40M88 116h28" stroke={T} strokeWidth="5" strokeLinecap="round" />
    </>
  ),
};

const PASOS: { id: keyof typeof DIBUJOS; titulo: string; texto: ReactNode; color: string }[] = [
  {
    id: 'descargar', color: 'var(--naranja)', titulo: 'Descarga tu modelo',
    texto: <>En PequeFábrica 3D pulsa <b>Descargar 3MF</b> (o <b>STL</b> si tu profe lo pide). El archivo aparece en la carpeta <b>Descargas</b>.</>,
  },
  {
    id: 'abrir', color: 'var(--amarillo)', titulo: 'Abre el programa laminador',
    texto: <>Es el programa que convierte tu modelo en instrucciones para la impresora. Tu clase usará uno de estos: Cura, PrusaSlicer, Bambu Studio u OrcaSlicer.</>,
  },
  {
    id: 'importar', color: 'var(--rosa)', titulo: 'Mete tu archivo en el programa',
    texto: <>Lo más fácil: <b>arrastra el archivo</b> desde la carpeta hasta la ventana del programa. Tu pieza aparecerá sobre la base de la impresora.</>,
  },
  {
    id: 'elegir', color: 'var(--turquesa)', titulo: 'Elige la impresora y el material',
    texto: <>Arriba o a un lado verás la impresora y el filamento. Deja los que te diga tu profe: cada impresora es distinta.</>,
  },
  {
    id: 'revisar', color: 'var(--azul)', titulo: 'Revisa cómo está colocada',
    texto: <>La parte plana de tu pieza debe tocar la base. Mira que cabe y que no está torcida. Si algo se ve raro, pregunta antes de cambiarlo.</>,
  },
  {
    id: 'generar', color: 'var(--violeta)', titulo: 'Prepara la impresión con tu profe',
    texto: <>Cuando todo esté bien, el programa la «lamina» (botón <b>Laminar</b> o <b>Slice</b>). Sigue las instrucciones de tu profe para enviarla a la impresora.</>,
  },
];

const PROGRAMAS: { nombre: string; pistas: ReactNode[] }[] = [
  {
    nombre: 'Ultimaker Cura',
    pistas: [
      <>Abre tu archivo con el <b>icono de la carpeta</b> o con el menú <b>Archivo</b>.</>,
      <>El botón para laminar está <b>abajo a la derecha</b>.</>,
    ],
  },
  {
    nombre: 'PrusaSlicer',
    pistas: [
      <>Importa tu archivo con <span className="atajo"><kbd>Ctrl</kbd> + <kbd>I</kbd></span> (en Mac, <span className="atajo"><kbd>⌘</kbd> + <kbd>I</kbd></span>).</>,
      <>Para laminar: <span className="atajo"><kbd>Ctrl</kbd> + <kbd>R</kbd></span> o el botón grande de abajo a la derecha.</>,
    ],
  },
  {
    nombre: 'Bambu Studio',
    pistas: [
      <>Importa con el <b>cubo con un «+»</b> de la barra de arriba.</>,
      <>El botón para laminar está <b>arriba a la derecha</b>.</>,
    ],
  },
  {
    nombre: 'OrcaSlicer',
    pistas: [
      <>Importa tu archivo con <span className="atajo"><kbd>Ctrl</kbd> + <kbd>I</kbd></span>.</>,
      <>Para laminar la base: <span className="atajo"><kbd>Ctrl</kbd> + <kbd>R</kbd></span>.</>,
    ],
  },
];

export default function Imprimir() {
  return (
    <div className="guia">
      <header className="guia__barra">
        <a className="volver" href={enlaceInicio}>
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" /></svg>
          Portada
        </a>
        <Marca pequena />
      </header>

      <main>
        <section className="guia__portada" aria-labelledby="titulo-guia">
          <h1 id="titulo-guia">¡Vamos a imprimirlo!</h1>
          <p>Ya tienes tu diseño. Ahora lo llevamos a un <b>programa laminador</b>, que corta la pieza en capas finitas y le explica a la impresora cómo fabricarla, capa a capa.</p>
        </section>

        <ol className="guia__pasos" data-testid="pasos-impresion">
          {PASOS.map((p, i) => (
            <li key={p.id} className="paso-guia" style={{ '--color': p.color } as CSSProperties}>
              <svg className="paso-guia__dibujo" viewBox="0 0 180 160" role="img" aria-hidden="true">{DIBUJOS[p.id]}</svg>
              <div className="paso-guia__texto">
                <span className="paso-guia__num" aria-hidden="true">{i + 1}</span>
                <h2>{p.titulo}</h2>
                <p>{p.texto}</p>
              </div>
            </li>
          ))}
        </ol>

        <section className="guia__programas" aria-labelledby="titulo-programas">
          <h2 id="titulo-programas">Pistas para cada programa</h2>
          <p className="guia__nota">Todos aceptan los archivos 3MF, STL y OBJ de PequeFábrica 3D. Y en todos puedes arrastrar el archivo a la ventana.</p>
          <ul className="programas">
            {PROGRAMAS.map((p) => (
              <li key={p.nombre} className="programa">
                <h3>{p.nombre}</h3>
                <ul>{p.pistas.map((t, i) => <li key={i}>{t}</li>)}</ul>
              </li>
            ))}
          </ul>
        </section>

        <section className="guia__formatos" aria-labelledby="titulo-formatos">
          <h2 id="titulo-formatos">¿3MF, STL u OBJ?</h2>
          <dl>
            <div><dt>3MF</dt><dd>Guarda las medidas en milímetros, el nombre y el color. Es la mejor opción si tu programa lo abre.</dd></div>
            <div><dt>STL</dt><dd>Lo abren todos los programas de impresión, pero solo guarda la forma: ni color ni unidades. PequeFábrica 3D lo hace siempre en milímetros.</dd></div>
            <div><dt>OBJ</dt><dd>Sirve para seguir trabajando la pieza en otros programas de 3D, como Blender. También se puede imprimir. Guarda solo la forma, en milímetros y sin color.</dd></div>
          </dl>
        </section>

        <section className="guia__formatos" aria-labelledby="titulo-dos-colores">
          <h2 id="titulo-dos-colores">¿Y a dos colores?</h2>
          <dl>
            <div><dt>Impresora de varios colores</dt><dd>Descarga el 3MF. La base va con el filamento 1 y las letras y dibujos con el 2. Si PrusaSlicer pregunta si es «un objeto con varias partes», contesta que sí. Después elige en el programa el color real de cada filamento: el archivo no puede cambiar los filamentos de tu impresora.</dd></div>
            <div><dt>Impresora de un color</dt><dd>Con letras que sobresalen, tu profe puede pausar la impresión y cambiar el filamento a la altura que te indica PequeFábrica 3D. Con letras hundidas no se puede.</dd></div>
          </dl>
        </section>

        <section className="guia__formatos" aria-labelledby="titulo-iman" data-testid="guia-iman">
          <h2 id="titulo-iman">¿Has hecho un imán?</h2>
          <dl>
            <div><dt>Qué imán comprar</dt><dd>Un imán <b>redondo de neodimio de {IMAN.diametro} mm de ancho y {IMAN.altura} mm de grueso</b> (los de neodimio son plateados y brillantes, y muy fuertes para su tamaño). {comparaMoneda(IMAN.diametro)} Si eliges otro imán en el editor, mira su medida en el paso «Imán».</dd></div>
            <div><dt>Cómo se pone</dt><dd>Cuando la pieza esté impresa, mete el imán en el hueco de atrás. Pide a un adulto que lo pegue. Cuidado: los imanes de neodimio son peligrosos si se tragan y pellizcan los dedos; los guarda un adulto y no se dejan sueltos.</dd></div>
            <div><dt>Qué pegamento usar</dt><dd><b>Pegamento epoxi de dos componentes</b> (de secado rápido, unos 5 minutos): rellena el hueco y aguanta el tirón al despegarlo de la nevera. Si no hay, sirve <b>cianoacrilato en gel</b> («superglue» en gel). La cola blanca, la barra y la silicona caliente no sirven. Lo pone un adulto, con guantes y la ventana abierta; espera al menos 30 minutos antes de usarlo.</dd></div>
          </dl>
        </section>

        <aside className="guia__docente" aria-labelledby="titulo-docente">
          <h2 id="titulo-docente">Para el profesorado</h2>
          <p>
            PequeFábrica 3D no crea el archivo de impresión (G-code) ni decide temperatura, altura de capa, relleno o soportes:
            eso depende de cada impresora y filamento. Recomendamos tener un perfil de clase ya preparado en el laminador
            y revisar cada pieza antes de enviarla.
          </p>
          <p>
            Si abres un OBJ en Blender y la pieza sale tumbada, elige al importar «Y» como eje hacia delante y «Z» como eje hacia arriba.
          </p>
        </aside>
      </main>

      <footer className="pie">
        <Creditos compacto />
      </footer>
    </div>
  );
}
