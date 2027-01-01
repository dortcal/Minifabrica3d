# TEST_PLAN — Plan de pruebas

## 1. Niveles

| Nivel | Herramienta | Qué cubre | Cuándo |
|---|---|---|---|
| Unitarias | Vitest (Node; Manifold WASM funciona en Node) | Kit geométrico, texto, normalización de contornos, reglas, exportadores, migraciones de proyecto | Cada commit (CI) |
| Geometría de referencia | Vitest + modelos «dorados» | Volumen, caja envolvente, nº de piezas, género (nº de agujeros), nº de triángulos dentro de márgenes | Cada commit |
| Validación independiente | Python: trimesh + lib3mf (estricto) | STL estanco y orientado; 3MF válido según la biblioteca oficial | CI |
| Laminador | PrusaSlicer CLI (`--export-gcode --info`) | El laminador acepta el archivo: `manifold = yes`, 1 pieza | CI (Ubuntu) o local |
| E2E | Playwright (Chromium, WebKit, Firefox; viewport tablet 1024×768 y 820×1180) | Navegación, controles → modelo actualizado, descarga real de STL/3MF, guardar/recuperar, errores de consola | PR y antes de publicar |
| Accesibilidad | axe-core en Playwright + revisión manual de teclado | Contraste, etiquetas, foco, objetivos táctiles ≥ 44 px | PR |
| Rendimiento | Playwright + `performance.now` | Tiempo de regeneración, carga inicial | Antes de publicar |
| Usuarios | Sesión con alumnado 10–12 años | Criterio de éxito del producto | Antes de la v1.0 |

## 2. Batería de modelos de prueba (inicial, en `spike/modelos-prueba/`)

| Caso | Riesgo que cubre |
|---|---|
| Llavero relieve «LUCÍA» (Fredoka) | Tildes, unión texto-base |
| Llavero grabado «Ñandú» (Baloo 2) | Resta, Ñ y diacríticos |
| Llavero «Maximiliano» | Texto largo → escalado automático |
| Llavero «BOA 8» | Letras con huecos internos (orientación de contornos) |
| Imán «¡Hola!» con hueco 10 × 2 mm | Alojamiento abierto, signos de apertura |

Por añadir: texto vacío, solo espacios, emojis/caracteres no soportados (deben filtrarse con aviso), 1 letra, 30 letras, texto de 4 mm (aviso de grosor), icono + texto solapados, agujero máximo, todas las formas de base.

## 3. Resultado de la auditoría (14/12/2026)

- Manifold: 5/5 `NoError`, 1 pieza, 17–43 ms.
- trimesh: 5/5 estancos, orientación coherente, 0 degenerados.
- lib3mf 2.5.0 estricto: 5/5 `manifold y orientado`, 0 avisos, unidad = milímetros.
- PrusaSlicer 2.7.2 CLI: 7/7 archivos laminados (5 STL + 2 3MF), `manifold = yes`, `number_of_parts = 1`, tiempos estimados 19–28 min.
- **Pendiente (externo):** abrir los archivos en Cura, Bambu Studio y OrcaSlicer, e **imprimir físicamente** al menos el llavero y el imán (comprobar ajuste de la anilla e imán real).

## 4. Resultado de la tarea 3 (motor v1, 14/12/2026)

- Vitest: **60 pruebas** (geometría 2D, las 3 plantillas con todas las formas, iconos, imanes y fijaciones, límites de parámetros, fugas de memoria WASM, STL, 3MF, archivo de proyecto, rendimiento).
- Batería de **13 modelos de referencia** (`npm run modelos`): 13/13 válidos con trimesh y lib3mf estricto y **laminados con PrusaSlicer 2.7.2** (STL y 3MF).
- Playwright (Chrome 160, ordenador 1366×800 y tablet 820×1180): **6/6**. Genera, actualiza al escribir, descarga STL/3MF/JSON reales y los verifica, vista inferior del imán, bloqueo si el imán no cabe, placa de dos líneas, sin errores de consola.
- Tiempo de regeneración medido en navegador: 30–110 ms.

## 4a. Medallas y fichas (22/12/2026)

- Vitest (`tests/redondas.test.ts`): contornos, bordes, adornos, letras, ranuras, texto por detrás y ficha de carro; una sola pieza y medidas exactas.
- Batería ampliada a 61 archivos, todos válidos con trimesh y lib3mf y laminados con PrusaSlicer (también a dos colores).
- Playwright: medalla (personalizar, ver por detrás y descargar) y ficha (la del carro oculta los pasos que no necesita); accesibilidad con axe en los dos editores.

## 4a bis. Trofeos y memoria (22/12/2026)

- Vitest (`tests/trofeo.test.ts`): medidas, una sola pieza, estabilidad, voladizos capa a capa, copa hueca, texto legible por delante y por detrás, corte de color y nombres del 3MF. `tests/memoria.test.ts`: el Arena libera todos los objetos (ADR-31).
- Batería ampliada a 68 archivos, todos válidos con trimesh y lib3mf y laminados con PrusaSlicer (también a dos colores).
- Playwright: trofeo (varios remates, una peana, dos colores, por detrás y descarga) y accesibilidad con axe.

## 4a ter. Muñecos y figuras (22/12/2026)

- Vitest (`tests/muneco.test.ts`, `tests/figura.test.ts`): cada personaje y cada pieza da un solo sólido válido, en varios tamaños; voladizos capa a capa (`zonasSinApoyo`); dos colores; sorpresa siempre imprimible; todas las tarjetas tienen su foto.
- Batería ampliada con 24 archivos (12 personajes, casos límite, figuras y dos colores), todos válidos con trimesh y lib3mf y laminados con PrusaSlicer.
- Playwright: muñeco (fotos, piezas, sorpresa y deshacer, dos colores, descarga), figura (idea, pisos, cara) y accesibilidad con axe en los dos editores.

## 4a quater. Del dibujo al 3D (22/12/2026)

- Vitest (`tests/dibujo.test.ts`): lectura de colores y silueta, inflado, estilos con todos los ejemplos, voladizos, piezas esperadas, encaje de pestaña y ranura, montaje, dos colores sin roces y tiempo de regeneración. `tests/estres.test.ts`: 60 diseños al azar.
- Modelos de referencia `dibujo-*`: el nombre dice cuántas piezas lleva (`-2p`, `-3p`) y `scripts/validar_modelos.py` lo comprueba.
- Playwright (`e2e/dibujo-3d.spec.ts`, ordenador y tablet): subir un SVG propio, archivo que no es un dibujo, tres estilos, dos mitades, alturas y segundo color, nombre, descarga y recuperación; sin peticiones externas ni errores de consola. Accesibilidad con axe en todos los pasos.

## 4a quinquies. Más variedad (23/12/2026)

- Vitest: 865 pruebas. Nuevas: todos los dibujos en las manos del muñeco, cada figura encima de cualquier otra (14 × 14), contornos de los dibujos sin puntos de roce y personajes a dos colores sin partes que se rocen.
- Batería de 154 modelos, todos válidos con trimesh y lib3mf y laminados con PrusaSlicer. El laminado externo encontró dos muñecos no estancos (las dos mitades del bigote se tocaban en una línea), ya corregidos.
- Playwright: 84 pruebas en ordenador y tablet.

## 4b. Resultado de las tareas 4-5 (portada y editor, 14/12/2026)

- Vitest: proporciones de cada forma comparadas con su perfil real, `aplicarCambio` (forma fija, forma libre, rangos) y miniaturas sin fugas de memoria WASM.
- Playwright (`e2e/app.spec.ts`, ordenador 1366×800 y tableta 820×1180):
  - Portada: 6 tarjetas, 3 disponibles, sin cargar WASM.
  - Llavero completo: forma, texto, tipo de letra, tamaño proporcional, color, descargas 3MF/STL/proyecto y vuelta a la portada sin perder el diseño.
  - Imán: vista inferior y bloqueo cuando el imán no cabe.
  - Placa con dos líneas.
  - Ruta desconocida.
- Capturas revisadas a mano en las dos resoluciones.

## 4c. Resultado de las tareas 8-9 (guardar y guía, 14/12/2026)

- Vitest (`tests/disenos.test.ts`): guardar normaliza los parámetros, conserva la fecha de creación, ordena por fecha, límite de 60, importar crea un id nuevo y rechaza archivos ajenos o miniaturas que no son imágenes.
- Playwright: el llavero se guarda solo, aparece en «Mis diseños» con miniatura, se reabre con «Mateo» y un llavero nuevo empieza en blanco; abrir un `.pf3d.json` válido y uno erróneo (aviso en español); borrar en dos pasos («No» lo conserva); diseño inexistente; guía con 6 pasos y 4 programas.
- 14/14 pruebas e2e en ordenador y tableta; capturas revisadas.

## 4d. Resultado de la tarea 10 (QA, 14/12/2026)

- `tests/estres.test.ts`: 450 diseños al azar con comprobación independiente de malla cerrada y orientada.
- `e2e/accesibilidad.spec.ts`: axe-core en todas las pantallas, recorrido solo con teclado, zonas táctiles ≥ 44 px, modo sin WebGL, política de seguridad y ausencia de peticiones externas.
- Totales: Vitest 133/133; Playwright 33/33 (ordenador y tableta); modelos 13/13 con laminado. Detalle en `docs/QA_REPORT.md`.

## 4e. Cien dibujos más por temas (ADR-36, 24/12/2026)

- `tests/dibujos.test.ts`: 143 dibujos con nombre y tema, sin parejas casi iguales, trazos imprimibles a 14 mm y placa correcta en relieve y grabado a dos colores. `tests/muneco-dibujos.test.ts`: los dibujos en las manos del muñeco.
- Validación externa y laminado de los 100 nuevos, a uno y dos colores: 200/200. Diecinueve modelos se quedan en la batería permanente (`iman-solo-*`).
- Vitest: 1.189 pruebas. La batería encontró dos dibujos cuyo contorno se tocaba en un punto (trébol y astronauta); corregidos y repetidas las pruebas afectadas.
- Playwright: 88 casos en ordenador y tableta (2 omitidos), con uno nuevo que recorre los 12 temas.

### Prueba manual pendiente (Firefox, Safari iPad, Chromebook)
1. Portada: se ven las tarjetas, la escena y los créditos.
2. Crear un llavero, cambiar forma, texto y color; girar la pieza con el dedo o el ratón.
3. Descargar 3MF y STL; abrirlos en el laminador de clase.
4. Volver a la portada: el diseño aparece en «Mis diseños» y se reabre.
5. Descargar la copia `.pf3d.json`, borrarlo y volver a abrirlo con «Abrir un archivo guardado».

## 5. Criterios para dar una funcionalidad por terminada

No basta con que aparezca en pantalla: debe tener prueba automática (o justificación de por qué no), funcionar en Chromium y WebKit, y no producir errores en consola.
