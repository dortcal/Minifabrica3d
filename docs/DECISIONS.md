# DECISIONS — Registro de decisiones técnicas (ADR)

Formato: contexto → decisión → alternativas descartadas → consecuencias. Fecha de la auditoría: 14/12/2026.
Versiones comprobadas en el registro npm ese día.

---

## ADR-01. Motor geométrico: `manifold-3d` (WASM)

**Contexto.** Necesitamos uniones y restas (texto en relieve, grabado, agujeros, alojamiento del imán) que produzcan **siempre** sólidos cerrados e imprimibles. Es el punto más crítico del producto.

**Decisión.** `manifold-3d` 4.0.0 (Apache-2.0, publicado el 09/12/2026, mantenimiento muy activo; es el motor booleano que usan OpenSCAD y Blender).

**Evidencia (prueba de concepto, `spike/geom.mjs`).**
- 5 modelos (llaveros en relieve y grabado, nombre largo, letras con huecos «B O A 8», imán con «¡Hola!»): `status = NoError`, 1 sola pieza, entre 17 y 43 ms por modelo en Node.
- Validación independiente: trimesh → estancos y con orientación coherente, 0 triángulos degenerados; lib3mf (modo estricto) → `IsManifoldAndOriented = true`, 0 avisos.
- **PrusaSlicer 2.7.2 los laminó todos sin errores** (`manifold = yes`, `number_of_parts = 1`, volúmenes idénticos a los calculados por nuestro motor).
- WASM: 588 KB (226 KB comprimido), **sin hilos ni SharedArrayBuffer** → funciona en GitHub Pages sin cabeceras especiales.

**Descartadas.**
- `three-bvh-csg` (MIT, 0.0.x): rápido para efectos visuales, pero no garantiza mallas cerradas. Inaceptable para exportar.
- `@jscad/modeling` (MIT): sólido y maduro, pero mucho más lento en booleanos con texto y menos robusto ante coplanaridades.
- CSG propio: descartado por las instrucciones del proyecto y por riesgo.

**Consecuencias.** El motor trabaja en un Web Worker (ver ADR-05). Three.js solo **muestra** la malla que entrega Manifold: lo que se ve es exactamente lo que se exporta.

---

## ADR-02. Plantillas 2,5D: perfiles 2D + extrusión + booleanos

**Decisión.** Todas las plantillas iniciales (llavero, imán, placa, medalla, ficha) se construyen como **perfiles 2D (`CrossSection`) extruidos** y combinados con booleanos 3D. Las «formas 3D» usan primitivas (cubo, cilindro, esfera) también en Manifold.

**Por qué.** Garantiza base plana en z = 0 (orientación correcta para imprimir sin soportes) y permite validar grosores en 2D, que es mucho más fiable que hacerlo sobre la malla 3D (ver ADR-07).

---

## ADR-03. Texto a geometría: `opentype.js` + normalización propia de contornos

**Decisión.** `opentype.js` 2.0.2 (MIT) obtiene los contornos de la fuente; los aplanamos a polígonos y **normalizamos la orientación por profundidad de anidamiento** (par = relleno, impar = hueco) antes de crear el `CrossSection`.

**Por qué la normalización.** El constructor de `CrossSection` usa la regla de relleno *Positive*. Las fuentes TrueType y PostScript orientan sus contornos al revés entre sí; sin normalizar, los huecos de «O», «A», «8» se rellenarían o desaparecerían letras. Probado con Fredoka y Baloo 2: correcto, incluidos «Ñ», «Í», «ú», «¡».

**Fuentes.** Solo fuentes con licencia OFL, **empaquetadas dentro de la web** (Fontsource), nunca cargadas desde Google Fonts (privacidad del alumnado). Candidatas: Fredoka, Baloo 2, Atkinson Hyperlegible (lectura fácil) y una de tipo «stencil/redonda» a evaluar. Cada fuente se valida con el test de grosor antes de ofrecerse.

---

## ADR-04. Exportación: STL binario propio + 3MF propio (núcleo del estándar)

**STL.** Escritor binario propio (≈30 líneas) directamente desde la malla de Manifold: cabecera de 80 bytes con «units=mm», normales calculadas por triángulo. Evita conversiones intermedias. El `STLExporter` de Three.js sería válido, pero obliga a pasar por `BufferGeometry` sin ventaja.

**3MF.** Escritor propio que genera el núcleo del estándar 3MF (Core 2015/02) con `unit="millimeter"`, metadatos y un color base (`basematerials`), empaquetado en ZIP con `fflate` (MIT).
- No es una exportación «ficticia»: se ha validado con **lib3mf 2.5.0 (biblioteca oficial del 3MF Consortium) en modo estricto** y con PrusaSlicer.
- Descartadas: `@jscadui/3mf-export` (sin actualizaciones desde 2023), `manifold-cad` (trae un entorno completo que no necesitamos), `lib3mf` WASM (pesado para el navegador).
- **Pendiente de verificación externa:** apertura en Cura, Bambu Studio y OrcaSlicer (no ejecutables en este entorno). El color puede ignorarse en algunos laminadores; no es un fallo.

**Formato por defecto.** 3MF recomendado (conserva milímetros y la pieza como sólido); STL siempre disponible por compatibilidad universal. La interfaz explica la diferencia en una frase.

---

## ADR-05. Interfaz: React 19 + Vite 8 + TypeScript estricto; Three.js «a mano»

**Decisión.** React + Vite + TypeScript. Visor 3D con **Three.js 0.187 directamente** (clase `Visor` imperativa envuelta en un componente), no React Three Fiber.

**Por qué no R3F.** La malla se genera fuera de React (en el worker) y se sustituye entera en cada cambio; R3F aportaría poco y añadiría capas y dependencias. Un `Visor` aislado se prueba mejor y no mezcla UI con 3D.

**Estado.** `zustand` (MIT, 1 KB) con historial propio para deshacer/rehacer sobre los **parámetros** (no sobre la malla).

**Worker.** Manifold corre en un Web Worker: la interfaz nunca se congela al escribir el nombre. Se regenera con *debounce* (~120 ms) y se descarta el resultado si ya hay uno más nuevo.

---

## ADR-06. Almacenamiento: IndexedDB + archivo de proyecto `.pf3d.json`

**Decisión.** Diseños guardados en IndexedDB (`idb-keyval`, Apache-2.0), con `navigator.storage.persist()`. **La copia de seguridad real es el archivo de proyecto** descargable y reabrible.

**Por qué.** Safari puede borrar los datos de una web si el sitio no se usa durante un tiempo (política de desalojo de WebKit; la persistencia solo se concede por heurística). En iPads de centro esto es un riesgo real. Por eso la interfaz dice claramente «Guardado en este dispositivo» y anima a descargar el proyecto.

El proyecto guarda **parámetros, no mallas**: pesa pocos KB, incluye `version` de esquema y `plantilla`, y se migra si cambia el formato.

---

## ADR-07. Validación de fabricabilidad en dos capas

1. **Topológica (malla final):** `status()`, nº de piezas (`decompose()`), volumen > 0, caja envolvente vs. límites de la impresora, z mínima = 0, triángulos degenerados.
2. **Geométrica (perfiles 2D):** detección de zonas finas por **apertura morfológica** (erosionar t/2 y dilatar t/2; lo que desaparece es más fino que t). Probado: texto de 4 mm → 79 % del área por debajo de 0,8 mm (se avisa); 6 mm → 2,6 %; 12 mm → 0 %.
   Además: distancia mínima entre agujero y borde (anillo), profundidad de grabado vs. grosor de base, relieve mínimo.

Siempre que se pueda, **se corrige automáticamente** (limitar valores en los controles) en vez de avisar después.

---

## ADR-08. Publicación: sitio estático en GitHub Pages con GitHub Actions

- `vite build` con `base` configurable (subruta `/<repo>/` o raíz si hay dominio propio).
- Despliegue con las acciones oficiales `actions/upload-pages-artifact` + `actions/deploy-pages`.
- Sin enrutador con historial del navegador (usaremos rutas con `#`) para evitar errores 404 al recargar en Pages.
- **GitHub Pages gratuito exige repositorio público** (el plan Free solo incluye Pages en repos públicos). El dominio propio solo se configura con autorización explícita.

---

## ADR-09. Privacidad y dependencias

Sin cuentas, sin analítica, sin CDNs externos en tiempo de ejecución (fuentes, iconos y WASM servidos desde el propio sitio), sin IA externa. Iconos decorativos: diseño propio o Phosphor Icons (MIT, variante «fill»). Dependabot + `npm audit` en CI. Licencias permitidas: MIT, Apache-2.0, BSD, ISC, OFL (fuentes).

---

## ADR-10. Memoria WASM: «Arena» con instrumentación automática (tarea 3)

**Contexto.** Los objetos de Manifold viven en memoria WASM y el recolector de basura de JavaScript no los libera. El modelo se regenera con cada pulsación: cualquier fuga acabaría bloqueando la pestaña tras unos minutos de uso en clase.

**Decisión.** `src/motor/memoria.ts` envuelve una sola vez los métodos de `CrossSection` y `Manifold` para registrar todo objeto creado en el «Arena» activo; `conArena()` los libera todos al terminar. Una prueba comprueba que se liberan exactamente tantos objetos como se crean.

## ADR-11. Lint con oxlint (tarea 3)

La plantilla oficial de Vite 8 ya usa oxlint (MIT): mucho más rápido que ESLint y sin configuración. Se mantiene.

## ADR-12. Iconos procedurales en v1 (tarea 3)

Los dibujos (corazón, estrella, rayo, luna, flor, balón) se generan por código: sin licencias externas y con grosores controlados. Phosphor Icons (MIT) queda como ampliación cuando haga falta un catálogo mayor (requiere un analizador de trazados SVG).

## ADR-13. Publicación solo manual (tarea 3)

El flujo `pages.yml` solo se ejecuta a mano (`workflow_dispatch`). Así nunca se publica nada sin decisión explícita del docente, y el repositorio puede seguir siendo privado mientras se desarrolla.

## ADR-14. Editor por pasos generado desde la plantilla (tarea 5)

**Decisión.** El editor no conoce ninguna plantilla. Los pasos son los `grupo` de sus campos, y los controles salen del tipo de cada campo. Las reglas propias de un proyecto, como mantener la proporción del corazón, viven en la plantilla con el gancho opcional `alCambiar`. `aplicarCambio()` une ese ajuste con la normalización de rangos, y la interfaz solo guarda parámetros válidos.

**Motivo.** Así se puede añadir un proyecto sin tocar el editor (principio de la sección 13 de las instrucciones). Además, la lógica que decide la forma de la pieza se puede probar sin navegador (`tests/proporciones.test.ts`).

## ADR-15. Miniaturas calculadas por el motor (tarea 5)

Las tarjetas de formas y dibujos se dibujan con los contornos que devuelve el propio kit en el worker, no con SVG hechos a mano. Lo que el alumno elige es exactamente lo que se fabrica, y una forma nueva aparece en el selector sin dibujarla dos veces.

## ADR-16. Portada ligera y editor bajo demanda (tarea 5)

El editor (Three.js, worker y WASM) se carga con `React.lazy` al abrir un proyecto. La portada ocupa unos 76 KB comprimidos y abre rápido en los ordenadores del centro. Una prueba e2e comprueba que la portada no descarga el `.wasm`.

## ADR-17. Nombre PequeFábrica 3D y licencia CC BY-NC-ND 4.0 (decisión del autor, 14/12/2026)

**Decisión del autor.** La aplicación se llama PequeFábrica 3D, se publica como «© David 2026. Diseñado por David OZC» y tiene licencia CC BY-NC-ND 4.0, con uso gratuito en centros educativos.

**Dónde aparece la autoría:**
- Fuente única: `src/creditos.ts`.
- Cabecera en cada archivo de `src/`; una prueba lo exige.
- Comentario al principio de cada JS y CSS publicado (complemento `aviso-licencia` en `vite.config.ts`).
- Comentario y metadatos en `index.html` (`author`, `copyright`, `rel=license`).
- Mensaje en la consola del navegador.
- Bloque de créditos en la portada y versión compacta en el editor.
- `LICENSE`, `TERCEROS.md` y `package.json`.
- Metadato `Application` del 3MF y cabecera del STL.

**Límites:**
- Los avisos dejan clara la autoría, pero no impiden técnicamente copiar el código.
- Creative Commons desaconseja sus licencias para software. Además, ND impide distribuir versiones adaptadas, también entre docentes.
- La licencia no se aplica a los componentes de terceros (MIT, Apache-2.0, OFL), que conservan la suya.
- Los objetos que diseña cada alumno son suyos. Por eso los archivos exportados solo nombran la aplicación, no reclaman la autoría del diseño.

El formato de proyecto pasa a `pequefabrica3d-proyecto` (`.pf3d.json`) y se siguen aceptando los archivos `minifabrica3d-proyecto`.

## ADR-18. «Mis diseños» en IndexedDB con guardado automático (tarea 9)

- Cada cambio se guarda solo (800 ms después del último cambio, cuando el motor ha terminado) en IndexedDB mediante idb-keyval (Apache-2.0, ~600 B). Lo que se guarda pasa por el mismo validador que un archivo `.pf3d.json`, así que un dato corrupto no puede romper el editor.
- Se guarda también al descargar, aunque el alumno no haya cambiado nada. Miniatura WebP de 240×180 hecha con el propio visor.
- Límite de 60 diseños por navegador; se pide almacenamiento persistente (`navigator.storage.persist`), que el navegador puede negar.
- Limitación conocida: los datos viven en un solo navegador y Safari puede borrarlos tras 7 días sin visitar la web. Por eso se mantiene «Descargar una copia de mi diseño» y la portada ofrece «Abrir un archivo guardado».
- Sin cuentas ni servidor: nada sale del equipo.

## ADR-19. Guía de impresión sin ajustes ni nombres de menú inventados (tarea 8)

- La guía explica el proceso con 6 pasos ilustrados y da pistas por programa solo con lo comprobado en documentación oficial o guías contrastadas: PrusaSlicer y OrcaSlicer `Ctrl+I` (importar) y `Ctrl+R` (laminar); Bambu Studio, icono del cubo con «+» y botón de laminar arriba a la derecha; Cura, icono de carpeta o menú Archivo y botón de laminar abajo a la derecha. Arrastrar el archivo a la ventana funciona en los cuatro.
- No se dan temperaturas, alturas de capa ni soportes (los decide el docente según su impresora).

## ADR-20. Robustez y seguridad de la versión publicada (tarea 10)

- Política de seguridad (CSP) por `<meta>` porque GitHub Pages no permite cabeceras propias. Se inyecta solo al compilar.
- Sin mapas de código en producción.
- El editor funciona sin WebGL (sin vista 3D) y hay una red de seguridad ante errores. Ningún error se envía fuera: solo a la consola local.
- Dependencia de desarrollo nueva: `@axe-core/playwright` 4.14.1 (MPL-2.0), solo para las pruebas; no llega al sitio publicado.

## ADR-21. Publicación en pequefabrica3d.educadozc.es (tarea 11)
- **Decisión**: GitHub Pages con dominio propio `pequefabrica3d.educadozc.es`, igual que el resto de programas de educadozc.es (un subdominio por programa). Base `/`. `public/CNAME` y `.nojekyll` se incluyen por coherencia con los otros repositorios.
- **Despliegue**: el workflow `pages.yml` compila (con pruebas) y publica al fusionar en `main`; también se puede lanzar a mano. A diferencia de los otros programas (HTML sin compilar, «Deploy from a branch»), aquí hay que compilar con Vite, así que la fuente de Pages es «GitHub Actions» y el dominio se escribe en Settings → Pages (con Actions, el archivo CNAME no basta).
- **Ficha y portada del portal**: entrada `pequefabrica3d` en `catalogo.json` de `dortcal/educadozc`, área Pensamiento computacional, con 13 capturas reales para el escaparate. La ficha solo se fusiona cuando el subdominio responde, porque fusionar el portal lo publica.
- **Compartir**: etiquetas Open Graph con `vista-previa.jpg` (1200 × 630, recorte real de la portada).

## ADR-22. Dibujo colocado a mano con un tablero 2D (15/12/2026)

**Petición del autor:** poder colocar el dibujo del llavero donde se quiera. **Decisión:** nueva opción «Donde yo quiera» en «Dónde va el dibujo» (llavero, imán y placa) con un **tablero 2D** (vista superior real de la pieza, en SVG) donde el dibujo se arrastra con ratón o dedo, se toca un sitio para llevarlo allí, o se mueve con flechas en pantalla (2 mm) y teclado (1 mm; Mayús 5 mm; Inicio = centro). Parámetros nuevos `iconoX`, `iconoY`, `tamanoIcono` (mm, centro respecto al centro de la base).

- **Por qué no arrastrar sobre el visor 3D:** chocaría con el giro de cámara (el mismo gesto), la precisión en tableta es peor y exige *raycasting* y estados extra. El tablero es más claro para 10-12 años y accesible; el 3D se actualiza igualmente.
- **Una sola geometría:** el tablero dibuja `Pieza.plano` (silueta con agujeros, texto y capa móvil), calculado por el mismo motor que exporta. Mientras el motor recalcula, el dibujo se desplaza en el tablero al instante.
- **Imprimible siempre:** el centro se limita para que la caja del dibujo no salga de la base; lo que aun así se salga (formas redondeadas) se recorta a la zona fabricable y a los agujeros, con avisos `DIB_*` junto al tablero y en el semáforo. Recortar en vez de bloquear: el resultado sigue siendo una sola pieza (probado en una rejilla de posiciones × 8 formas × relieve/grabado) y el alumno entiende el porqué.
- **Sin saltos al cambiar de modo:** al pasar a «Donde yo quiera», el texto ocupa toda la zona; para que no crezca de golpe se fija `alturaLetra` a su altura real (`Pieza.efectivos`) y el dibujo empieza, si cabe, al lado del nombre sin taparlo (posición buscada con la geometría real en el motor). Si no cabe, empieza donde estaba.
- Las posiciones automáticas no cambian: la batería de referencia da volúmenes idénticos a los de antes. Los diseños guardados antiguos se abren igual (los valores nuevos toman sus valores iniciales).

## ADR-23. Camiseta de equipo: forma y plantilla propia (15/12/2026)

- **Forma `camiseta`** en el catálogo común (llavero, imán y placa la pueden usar). Su silueta son datos puros en `src/motor/camiseta.ts`, medidos sobre el diseño de referencia del autor; el kit la redondea (0,8–1,2 mm) para que no haya picos frágiles. Proporción fija 1,01.
- **Plantilla `camiseta`** («Mi camiseta de equipo») para el diseño tipo dorsal: nombre, número, dos frases, franjas paralelas al puño (recortadas a la manga: no entran en el cuerpo) y franja abajo, con interruptores independientes (versión 2 de la plantilla; `migrar` traduce el antiguo `franjas`), borde, y uso imán / colgar (anilla en el cuello) / adorno. Se eligió plantilla propia y no ampliar imán o llavero porque el dorsal necesita su propia composición; así el resto de plantillas no cambia.
- **Composición automática**: el número ocupa el alto que dejan los demás textos; si una frase no cabe a lo ancho, primero se juntan las letras y luego se reduce. Por debajo de la letra mínima de cada tipo de letra (`LETRA_MINIMA`: deportiva 5,5 mm, clara 5, redonda y divertida 4,5; medido con la regla A1) se avisa sin bloquear.
- **Tipo de letra «Deportiva»** (Oswald 700, SIL OFL 1.1, `@fontsource/oswald`) para parecerse a los dorsales. Es estrecha: necesita letras más altas para imprimirse bien.
- **Dos colores**: toda la decoración (letras, número, franjas, borde) pasa por `kit.relieve`/`kit.grabado` y la base por `kit.extruir`, para que el trabajo de dos colores la separe sin cambios en la plantilla.
- Los campos admiten `visible(p)`: el selector de imán solo aparece si la camiseta es un imán.

## ADR-24. Diseños a dos colores (15/12/2026)
- **Decisión**: el alumno elige «Un color» o «Dos colores» (color de la base + color de las letras y dibujos). Las plantillas no cambian: el `Kit` anota todo lo que pasa por `kit.relieve()` y `kit.grabado()` como segundo color, y `procesar` separa `detalle = unión(anotado) ∩ pieza` y `base = pieza − detalle`. Las dos partes no se solapan y juntas son exactamente la pieza de un color (pruebas de volumen).
- **Relieve**: igual que a un color. Si toda la base queda por debajo del detalle, se informa de la altura de **cambio de filamento** (p. ej. 3 mm) para impresoras de un solo extrusor (pausa en el laminador).
- **Grabado**: a dos colores no se vacía; el hueco se rellena con el segundo color a ras («incrustado»). Sin altura de cambio: necesita impresora de varios colores.
- **3MF**: `basematerials` con los dos colores, dos objetos malla (`Base`, `Letras y dibujos`) agrupados en un objeto de componentes, más `Metadata/model_settings.config` (formato Bambu/Orca) que asigna los extrusores 1 y 2. Comportamiento comprobado en el código fuente de cada laminador: Bambu Studio y OrcaSlicer lo abren como un objeto de dos partes con su extrusor; PrusaSlicer (interfaz) pregunta «¿objeto de varias partes?» y al responder «Sí» asigna extrusores 1 y 2; Cura lo abre como grupo de dos piezas y el extrusor se elige a mano. **STL** sigue siendo una sola pieza sin color.
- **Verificación**: lib3mf estricto, trimesh (sin solapes), PrusaSlicer CLI y laminado real a 2 extrusores con torre de purga (`scripts/validar_modelos.py --laminar`). Bambu Studio y OrcaSlicer no se pueden ejecutar en el contenedor: falta prueba manual.
- **Alternativa descartada**: un único objeto con triángulos coloreados (`pid` por triángulo): no garantiza que cada color vaya a un extrusor distinto y no permite el cambio de filamento por altura de forma tan clara.

## ADR-25. Imán de 25 × 5 mm por defecto (15/12/2026)

**Petición del autor:** que el imán para la nevera venga preparado para el imán estándar que usa (disco de 25 × 5 mm) y que la app diga qué imán hay que tener. Antes el valor por defecto era un disco de 10 × 2 mm (hueco Ø 10,6 × 2,2 mm), también en la camiseta.

- **Nuevo imán `d25x5`** en `IMANES` y valor por defecto (`IMAN_POR_DEFECTO`) del imán y de la camiseta. Los demás discos siguen disponibles (10 × 2, 10 × 3, 12 × 3, 15 × 3 y, desde el 15/12, 20 × 3 mm) y los diseños guardados con 10 × 2 se abren igual.
- **Holgura 0,3 mm por lado** (hueco Ø 25,6 mm): en FDM los agujeros salen algo más estrechos; con menos holgura el imán puede no entrar, y forzar un imán fuerte puede romper la pieza. Se recomienda fijarlo con pegamento epoxi de dos componentes (rellena la holgura y aguanta el tirón; alternativa: cianoacrilato en gel; no sirven cola blanca, barra ni silicona caliente; lo aplica un adulto). La app lo dice en la tarjeta, en la descarga y en la guía (un 25 × 5 de neodimio sujeta tanto que, sin pegar, puede quedarse en la nevera al despegar la pieza). La holgura sigue siendo configurable (0,1–0,6 mm).
- **Profundidad 5,2 mm** (altura + 0,2) y **grosor de partida 7 mm**: quedan 1,8 mm de material encima del hueco (mínimo 1,2 mm, regla A7). El techo del hueco es un puente de unos 25 mm que la impresora hace sin soportes; más material encima disimula si cuelga un poco.
- **Camiseta:** con imán, grosor 7 mm; al cambiar a «colgar» o «adorno» vuelve a 4 mm (no tiene sentido una pieza tan gruesa sin hueco).
- **La pieza crece sola si el imán no cabe** (antes se bloqueaba la descarga): `RADIO_CENTRO` guarda, por forma, el mayor círculo centrado que cabe (medido; una prueba lo comprueba) y los rangos de ancho/alto suben, respetando la proporción de las formas fijas. Ejemplo: estrella ≥ 62 × 59 mm, corazón ≥ 64 × 57 mm con el imán de 25. La comprobación `IMAN_PARED` sigue como red de seguridad.
- **Interfaz:** `Plantilla.piezasCompradas(p)` declara las piezas que no se imprimen; el editor muestra una tarjeta con dibujo acotado («Necesitas un imán redondo de 25 mm de ancho y 5 mm de grueso»), comparación con una moneda y botón «Ver el hueco por detrás», un recordatorio junto a la descarga y un apartado en la guía «¡Vamos a imprimirlo!».
- **Moneda:** un imán de 25 mm **no** es «del tamaño de un euro» (la moneda de 1 € mide 23,25 mm; la de 2 €, 25,75 mm; Reglamento (CE) n.º 975/98). La app dice «un poco más pequeño que una moneda de 2 euros».

**Actualización (15/12/2026, a petición del autor):** el imán de serie pasa a ser el **disco de neodimio de 20 × 3 mm** (hueco Ø 20,6 × 3,2 mm) y el grosor de partida a **5 mm** (1,8 mm encima del hueco), en imán y camiseta. Motivos: de los más fáciles de encontrar en packs, sujeta de sobra unos papeles (≈ 3–4 kg de tirón, frente a ≈ 8 kg del 25 × 5, que cuesta despegar y pellizca más), pieza más fina y cabe en formas pequeñas (estrella y corazón desde unos 50 mm). La app lo compara con la moneda de 5 céntimos (21,25 mm). Se añaden los discos de 20 × 3 y 25 × 3 mm; el de 25 × 5 sigue disponible (al elegirlo, el grosor sube solo a 6,4 mm o más).

**Actualización 2 (15/12/2026, a petición del autor):** de serie, **disco de neodimio de 10 × 3 mm** (hueco Ø 10,6 × 3,2 mm, grosor 5 mm, 1,8 mm sobre el hueco). Se añaden 5 × 2, 5 × 3, 8 × 2 y 8 × 3 mm (lista completa: 5 × 2 a 25 × 5). La app recomienda neodimio (selector «Imán de neodimio que vas a usar», consejo del paso, tarjeta y guía) y **avisa de que son peligrosos si se tragan**: dos imanes de neodimio tragados se atraen a través del intestino y pueden perforarlo; los imanes de 5 y 8 mm son del tamaño de una pastilla. El aviso pide que no se dejen sueltos y que los guarde un adulto. Sin comparación con moneda para 10 mm (ninguna se parece).

## ADR-26. Tres formas nuevas: triángulo, óvalo y casa (18/12/2026)

**Petición del autor:** añadir el triángulo y otras dos formas que faltaran.

- **Triángulo** (equilátero con la punta arriba y esquinas redondeadas de 4 unidades): forma geométrica básica de Primaria. Guarda su proporción (1,14). El texto va en la franja ancha de abajo; la anilla «arriba» queda en la punta.
- **Óvalo** (elipse): la forma clásica de placas de puerta, medallas y etiquetas. Como el rectángulo y la cápsula, admite cualquier proporción (con el mismo largo y alto sale un círculo).
- **Casa** (tejado a dos aguas con aleros, esquinas suavizadas también bajo los aleros): pensada para el llavero de las llaves de casa y para imanes. Guarda su proporción (1,04); el texto va en la fachada.
- Descartados por ahora: rombo y pentágono (geométricamente sencillos, pero dejan poco sitio para el texto) y gota (se confunde con el corazón invertido). Añadir una forma es tocar solo `formas.ts`, `kit.perfilForma`, `ZONA_UTIL`, `RADIO_CENTRO` y `OPCIONES_FORMA`; las pruebas recorren `FORMAS` y cubren las nuevas sin cambios.
- `PROPORCION_NATURAL` y `RADIO_CENTRO` medidos sobre el perfil (triángulo: radio centrado 0,27 del lado menor, se usa 0,26; casa: 0,365, se usa 0,355). Con el imán de serie (10 × 3) el triángulo necesita al menos unos 28 mm de alto.

## ADR-27. Imagen propia en vez de un dibujo del catálogo (18/12/2026)

**Petición del autor:** poder poner en los proyectos una imagen descargada de internet en lugar de los dibujos predefinidos, y explicar qué formato es mejor.

- **Dónde:** nueva tarjeta «Mi imagen» en el paso «Dibujo» del llavero, el imán y la placa (la camiseta no tiene dibujo). Funciona con todo lo que ya tenía el dibujo: izquierda, derecha, arriba, «Donde yo quiera», relieve, grabado y dos colores.
- **Formatos:** cualquier imagen que abra el navegador: PNG, JPG, WebP, GIF, SVG, BMP y AVIF. Se recomienda **siempre SVG** (petición del autor, 18/12): un consejo visible bajo el botón lo dice y la ayuda explica que al buscar se añada «svg». Si no hay SVG, **PNG con fondo transparente** o un **dibujo oscuro sobre fondo blanco** (siluetas e iconos de trazo grueso). Las fotos se pueden subir, pero salen como manchas: la pieza tiene un solo relieve y no hay grises. HEIC (fotos de iPhone) no lo abre Chrome: la app pide guardarla como PNG o JPG.
- **Cómo se convierte:** en el hilo principal se pinta la imagen en un lienzo local (como mucho 480 px), se calcula la «tinta» de cada píxel (con transparencia: lo opaco es dibujo; sin transparencia: lo oscuro es dibujo), se recortan los bordes vacíos y se reduce a una rejilla de 160 px como máximo. El motor (worker) la convierte en contornos con *marching squares* interpolado (bordes suaves, exterior antihorario y huecos horarios, listos para la regla «Positive» de Manifold) y el kit la encaja en el cuadro del dibujo **sin deformarla**. SVG se rasteriza igual: así no hace falta un intérprete de SVG (que en un worker no existe) y un SVG con scripts nunca se ejecuta (un `<img>` no ejecuta scripts ni carga recursos).
- **Ajustes para el alumno:** deslizador «Cuánto dibujo» (umbral; empieza en el valor de Otsu) e interruptor «Al revés» (el fondo pasa a ser el dibujo). Vista previa en blanco y negro junto a los controles. Se puede elegir archivo, arrastrarlo o pegarlo con Ctrl + V.
- **Imprimible siempre:** se quitan trazos de menos de 0,4 mm (apertura morfológica de 0,2 mm) y motas de menos de 0,5 mm²; los trazos finos que quedan los vigila la regla A1 como cualquier dibujo. Avisos nuevos `IMG_FALTA` (info), `IMG_ROTA`, `IMG_VACIA` e `IMG_LLENA`. Sin imagen, el texto usa toda la zona (no se reserva sitio para un dibujo vacío).
- **Guardado y privacidad:** la rejilla se guarda como texto en los parámetros (`imagen: "pf3dimg1:ancho:alto:base64"`, unos 35 KB como mucho), así viaja al motor, a «Mis diseños» y al `.pf3d.json`. La imagen original no se guarda ni sale del equipo (la prueba e2e comprueba que no hay peticiones externas). Al abrir un archivo se valida el texto y, si no cuadra, se descarta la imagen.
- **Derechos de autor:** la ayuda pide usar dibujos propios o imágenes que se puedan compartir (por ejemplo, con licencia libre). La app no comprueba licencias.
- **Descartado:** vectorizar el SVG directamente (más fiel, pero exige un intérprete de rutas, transformaciones y estilos, y no funciona en el worker) y relieve por grises tipo litofanía (no se entiende a 10-12 años y no encaja en la pieza 2,5D de dos alturas).

## ADR-28. Dos tipos de letra nuevos: Cursiva y Videojuego (18/12/2026)

**Petición del autor:** pensar dos tipos de letra interesantes y añadirlos.

- **Cursiva** (Pacifico 400, SIL OFL 1.1, `@fontsource/pacifico`): letra de mano enlazada, la que más se pide para nombres. Ninguna de las cuatro anteriores era manuscrita. Las letras de una palabra salen unidas en un solo trozo.
- **Videojuego** (Pixelify Sans 700, SIL OFL 1.1, `@fontsource/pixelify-sans`): letra de píxeles, como en los juegos clásicos y en Scratch. Enlaza con el pensamiento computacional y con el tablero de píxeles de «Mi imagen». Tiene minúsculas de verdad (Press Start 2P y Silkscreen no, o son el doble de anchas).
- **Cómo se eligieron:** 15 candidatas libres medidas con la regla A1 (porcentaje del trazo por debajo de 0,8 mm) con «Ñandú LUCÍA ¡Hola! 2026» a 5, 6 y 8 mm, más la comprobación de Ñ, tildes, ü, ¡¿ y cifras. Descartadas: Lobster (trazos finos incluso a 8 mm: 7,9 %), Press Start 2P (24 % a 6 mm), Silkscreen (solo mayúsculas y muy ancha), y Lilita One, Titan One, Bungee, Luckiest Guy y Chewy (imprimen muy bien, pero se parecen demasiado a Redonda y Divertida).
- **Limitación conocida:** las dos necesitan letras más grandes que las demás. Cursiva cumple A1 desde 7 mm de mayúscula y Videojuego desde 7,5 mm (en la de píxeles lo que penaliza son sobre todo las esquinas en ángulo recto). Con el tamaño de serie del llavero (10 mm) no hay avisos; por debajo avisa A1 como siempre. `LETRA_MINIMA` de la camiseta: cursiva 7, videojuego 7,5.
- **Selector:** la muestra «Abc» usa el peso real que se imprime (Pacifico solo existe en 400; sin indicarlo, el navegador inventaba una negrita). Las tarjetas del selector pasan de 84 a 92 px de ancho mínimo para que «Videojuego» quepa en tableta; la disposición en columnas no cambia.
- **Pruebas:** cada tipo de letra del selector se comprueba con todas las letras del español, un llavero sin avisos y sin piezas sueltas, y la camiseta en todas sus combinaciones. Modelos de referencia nuevos validados con trimesh, lib3mf y PrusaSlicer (también a dos colores).

## ADR-29. Medallas, fichas y monedas (22/12/2026)

**Petición del autor:** añadir medallas y fichas, mirando antes qué ideas atractivas hay en la web.

- **Qué se vio:** generador de medallas de Morcano (redonda, hexágono, roseta y escudo; laurel o estrellas; 40-110 mm; cintas de 20-25 mm, https://morcano.app/guides/generators/medals/); medalla deportiva personalizable de MakerWorld (75 × 4 mm, https://makerworld.com/en/models/122413-customizable-sports-medal-customize-in-slicer); creador de fichas con dos caras distintas (https://makerworld.com/en/models/989209-chip-maker-design-custom-chips-coins); generador de fichas de carro y de juego con canto estriado (https://makerworld.com/en/models/2138076-shopping-token-board-game-piece-generator); ficha de carro de 23,2 × 2,3 mm (https://www.printables.com/model/380843-seat-einkaufschip). Solo se tomaron ideas y medidas: toda la geometría es propia.
- **Dos proyectos, no uno:** «Medalla» (cuelga, 70 × 3 mm, premio) y «Fichas y monedas» (40 × 3 mm, juego, o carro). Comparten la composición de la cara en `src/plantillas/redondas.ts`; las siluetas, bordes y adornos están en `src/motor/medallas.ts`.
- **Composición guiada:** texto en curva arriba y abajo, centro (número, palabra, dibujo o imagen propia) y adorno. El alumno no coloca nada a mano: el motor reparte el sitio y encoge las letras si no caben. En Cursiva no se separan las letras, porque van enlazadas.
- **Cinta:** ranura = ancho de la cinta (10, 15, 20 o 25 mm) + 2 mm, por 4 mm de alto, con 3,5 mm de material alrededor. También cordón (agujero de 5 mm) o sin colgar.
- **Texto por detrás:** hundido 0,6 mm y en espejo. En relieve la pieza no apoyaría en la cama. No lleva segundo color. La vista «Ver por detrás» le da la vuelta como a una medalla colgada.
- **Ficha de carro:** 23 × 2,2 mm, siempre redonda y con letras hundidas para que no se atasque; los pasos que no hacen falta desaparecen. No hay una medida única para todos los carros: se avisa de que hay que probarla.
- **Dibujos nuevos:** copa, corona y robot, disponibles también en llavero, imán y placa.
- **Contorno en el visor:** un relieve del mismo color casi no se leía desde arriba (el «1º» no se distinguía). El visor dibuja ahora las aristas de más de 40° de la propia malla. Es solo visual, vale para todos los proyectos y no cambia los archivos.
- **Descartado por ahora:** imprimir las dos caras en relieve (exige soportes o pegar dos mitades), medallas de varias piezas y podio automático de tres medallas.
- **Pendiente:** imprimir una medalla y una ficha de carro reales (paso de la cinta y ajuste en el carro).

## ADR-30. Trofeos (22/12/2026)

**Petición del autor:** un apartado para hacer pequeños trofeos para las competiciones del centro.

- **Proyecto propio, no una opción de «Medalla»:** la medalla es plana y cuelga; el trofeo se imprime y se mira de pie. Primera plantilla con volumen de verdad (revoluciones), así que el kit gana `revolucion`, `placaDePie`, `relieveDePie` y `grabadoDePie`. Geometría en `src/motor/trofeos.ts`.
- **Cuatro remates:** copa hueca con asas, estrella, balón (costuras y pentágonos hundidos) y medallón (laurel o estrellas). **Tres peanas:** con escalón, lisa y redonda. (Ampliado en el ADR-37.)
- **Una sola pieza y sin soportes:** ningún voladizo pasa de 45° (las asas, la estrella y el balón llevan apoyos cónicos). Se comprueba capa a capa en `tests/trofeo.test.ts`. Descartado imprimir remate y peana por separado: obliga a pegar y a ajustar holguras.
- **Tamaño:** 100 mm de alto por defecto, de 70 a 150. La peana es el 27 % de la altura (mínimo 20 mm) para que quepan dos líneas legibles y no vuelque (aguanta más de 20° de inclinación).
- **Texto:** en relieve de 1,2 mm delante y hundido 0,8 mm detrás. Los pasos sin sentido desaparecen (el balón no lleva número ni dibujo).
- **Dos colores = corte plano** encima de la peana. Con una impresora de un solo cabezal basta un cambio de filamento a la altura que indica la app. Por eso las letras de la peana son del color de la peana. En el 3MF las partes se llaman «Peana» y «Trofeo».
- **Visor:** vista inicial de frente, botones «De frente» y «Desde detrás». Sobre filamento negro el contorno de las aristas es claro, porque uno oscuro no se veía (vale para todos los proyectos; solo cambia lo que se ve, no los archivos).
- **Tiempo de impresión:** PrusaSlicer con su perfil genérico (capa 0,3 mm, relleno 20 %, sin soportes) estima 2 h 35 min para la copa de 100 mm, 1 h 42 min para una de 70 mm y 7 h para el balón de 150 mm. La impresora real puede tardar otra cosa.
- **Limitación conocida:** Cursiva y Videojuego necesitan palabras muy cortas en la peana; con palabras largas la app avisa de letra fina.
- **Pendiente:** imprimir un trofeo real (asas de la copa y apoyo del balón) y podio automático de tres alturas.

## ADR-31. Fuga de memoria del motor (22/12/2026)

- **Síntoma:** la prueba de estrés del trofeo abortaba. Medido: cada cambio dejaba sin liberar unos 9 MB en la medalla y entre 13 y 25 MB en el trofeo, hasta agotar la memoria del motor. Afectaba a **todos** los proyectos ya publicados.
- **Causa:** en manifold-3d 4 `Manifold` es una función envoltorio y los métodos reales están en la clase interna, un nivel más arriba en la cadena de prototipos. `instrumentarManifold` solo miraba el primer nivel, así que los sólidos creados con `extrude`, `translate`, `subtract`… nunca entraban en el Arena. Los contadores no lo veían porque solo cuentan lo registrado.
- **Arreglo:** se recorre toda la cadena de prototipos. `tests/memoria.test.ts` pregunta a cada objeto si está borrado de verdad (falla con el código anterior).

## ADR-32. Descarga también en OBJ (22/12/2026)

**Petición del autor:** poder guardar las creaciones también en OBJ.

- **Para qué:** llevar la pieza a otros programas de 3D (Blender, por ejemplo). Para imprimir se sigue recomendando 3MF, que es el botón principal; STL y OBJ quedan debajo, a la misma altura.
- **Cómo:** escritor propio en `src/exportar/obj.ts`, con la misma malla validada que el STL: milímetros, z hacia arriba, vértices compartidos y una sola pieza.
- **Sin colores:** en OBJ los colores van en un segundo archivo (`.mtl`) que se pierde al copiar solo el `.obj`. La variante con color por vértice no es parte del formato original y no todos los programas la leen. A dos colores, el OBJ es la pieza entera, como el STL.
- **Ejes:** OBJ no dice qué eje va hacia arriba. Se usa z, como en el STL, para que en el laminador salga apoyada. En programas que esperan y hacia arriba saldrá tumbada; la guía explica cómo importarla en Blender.
- **Verificación:** `scripts/validar_modelos.py --laminar` comprueba cada OBJ con trimesh (y que mide lo mismo que el STL) y lo lamina con PrusaSlicer. Cura, OrcaSlicer y Bambu Studio lo admiten según su documentación; falta probarlo en ellos.

## ADR-33. Muñecos y figuras (22/12/2026)

**Petición del autor:** un apartado de figuras y muñecos, lo más espectacular y práctico posible.

- **Dos proyectos, no uno:** «Muñeco» (un personaje que se monta por piezas) y «Figuras» (de uno a tres cuerpos geométricos apilados, sección 6.E del encargo). Mezclarlos obligaba a esconder la mitad de los controles.
- **Empezar por un personaje entero:** 12 personajes y 8 ideas de figuras. Después se cambia cualquier pieza. Así hay un resultado bueno desde el primer clic.
- **Una pieza y sin soportes:** nada de encajar ni pegar. Los brazos levantados, las orejas y los objetos llevan apoyos en diagonal por dentro; los bordes de gorros y pelo salen en cono de 45°. Descartadas las articulaciones: necesitan holguras que dependen de cada impresora.
- **Tarjetas con fotos del motor:** 103 imágenes WebP (unos 360 KB en total, se cargan solo las que se ven) hechas con `npm run muestras`. Generarlas en el navegador costaba un modelo 3D completo por tarjeta, demasiado para un equipo de clase.
- **Un color de serie; dos si se quiere.** A dos colores el segundo pinta pelo, ojos, ropa y dibujos, repartidos por todo el muñeco: hace falta una impresora de varios colores (no sirve el cambio de filamento a una altura, como en el trofeo). La app lo avisa.
- **¡Sorpréndeme!** elige al azar solo entre combinaciones que se pueden imprimir, y se puede deshacer.
- **Tamaño:** muñeco de 80 mm hasta la cabeza por defecto, de 50 a 110 (orejas, gorro y peana suman).
- **Tiempo de impresión:** PrusaSlicer con su perfil genérico (capa 0,3 mm, relleno 20 %, sin soportes) estima 38 min para un gato de 50 mm con aro, 1 h 32 min para «Peque» de 80 mm, 5 h 15 min para uno de 110 mm con peana y cartel y 1 h para el cohete. La impresora real puede tardar otra cosa.
- **Limitación conocida:** a 50 mm algunos dibujos del pecho salen finos y la app avisa.
- **Pendiente:** imprimir un muñeco real y mirar bigotes, objetos de la mano y brazos levantados.

## ADR-34. Del dibujo al 3D (22/12/2026)

**Petición del autor:** diseñar un muñeco o figura a partir de un SVG plano, dándole volumen y altura.

- **Límite de partida:** un dibujo plano no dice cómo son el perfil ni la espalda. La app no los inventa: ofrece tres volúmenes (inflado, por pisos y liso) y deja elegir la altura de cada color. La espalda queda plana, o lisa e inflada con «dos mitades». Descartado usar IA para adivinar la forma: exige un servicio externo.
- **Lectura en el navegador:** el SVG (o PNG, JPG…) se pinta en un lienzo y se reduce a una silueta y hasta 6 zonas de color, en una rejilla de 240 puntos como mucho. Admite cualquier SVG sin interpretar sus trazados, pero los detalles más finos que esa rejilla se pierden. El diseño guarda la rejilla, no el archivo.
- **Inflado:** se resuelve la ecuación de Poisson en la silueta y se toma la raíz: las partes anchas suben más y las estrechas menos, sin costuras.
- **Se imprime tumbada y sin soportes**, valga el dibujo que valga. Para ponerla de pie lleva una pestaña que encaja en la ranura de una peana aparte. Descartado imprimirla de pie: brazos y orejas necesitarían soportes.
- **Varias piezas en un archivo:** primer proyecto que las tiene. La pieza declara su `montaje` (qué caja de la cama va dónde) y el visor la enseña montada con la misma malla que se descarga.
- **Dos colores:** el segundo es una piel de 1,3 mm en las zonas elegidas. Como sigue el relieve, está a distintas alturas y hace falta una impresora de varios colores; la app lo dice.
- **Partes que se rozan:** una parte de color puede tocarse a sí misma en una arista. PrusaSlicer lo acepta, pero los programas que sueldan vértices iguales (trimesh, en nuestra validación) la ven defectuosa. El motor cuenta esos roces (`src/motor/roces.ts`) y, si hay, mueve el corte unas centésimas. Medido en 288 combinaciones de ejemplos, tamaños y escalones: ninguno.
- **Tiempo de impresión:** PrusaSlicer con perfil genérico (capa 0,2 mm, sin soportes) estima 1 h 25 min para el gato de 70 mm con peana y 3 h 13 min para el dinosaurio de 80 mm en dos mitades.
- **Pendiente:** imprimir una figura real (encaje de la peana, pegado de las dos mitades).

## ADR-35. Más formas, dibujos, muñecos, figuras y ejemplos (23/12/2026)

**Petición del autor:** «pon más formas posibles para elegir, más dibujos posibles, más muñecos…».

| Catálogo | Antes | Ahora |
|---|---|---|
| Formas de llavero, imán y placa | 12 | 24 |
| Dibujos | 9 | 43 |
| Bordes de medallas y fichas | sin estrella ni octógono | con los dos |
| Personajes de «Muñeco» | 12 | 31 (y 34 piezas nuevas) |
| Cuerpos e ideas de «Figuras» | 8 y 8 | 14 y 15 |
| Ejemplos de «Del dibujo al 3D» | 4 | 12 |

- **Por temas:** con 43 dibujos, una lista seguida no se puede recorrer. Cada opción puede llevar un `tema` y el editor pone un título cuando cambia. Los temas van en el orden de la lista, sin filtros ni buscador.
- **Dibujos propios:** todos están hechos a mano con el kit (`src/motor/dibujos.ts` y `siluetas.ts`, con los pinceles de `trazos.ts`). Sin bibliotecas de iconos ni licencias ajenas.
- **Pensados para una boquilla de 0,4:** de los dibujos se midió qué parte queda por debajo de 0,8 mm con 14 mm de lado: 5 % como mucho. Los que no llegaban se simplificaron.
- **Formas con sitio para el nombre:** cada una tiene su zona de texto medida. Las que dejaban poco sitio (mando, hueso) se hicieron más altas, y la manzana perdió el hueco del rabo. Siguen descartados rombo, pentágono y gota (ADR-26).
- **Un personaje es una combinación de piezas**, como en el ADR-33; ahora puede traer también su dibujo (`icono`). Los nuevos van al final de la lista del catálogo, y la app los ordena por tema.
- **Sin soportes:** la regla de los 45° se mantiene. La zanahoria apunta hacia arriba, el disco del ovni sale de un embudo, y los dibujos que lleva en las manos suben un poco si su diagonal no llegaría a la barriga. Una prueba recorre todos los dibujos en las manos.
- **Coste:** las fotos de las tarjetas pasan a 169 (unos 620 KB; el navegador solo pide las que se ven).
- **Límite conocido, anterior a este cambio:** a dos colores, algunas figuras con un cono o una cúpula encima dejan en la parte del primer color de 2 a 10 aristas que se rozan. La pieza entera es correcta; hay que revisarlo aparte.
- **Pendiente:** imprimir alguno de los nuevos. Los más delicados son las astas del reno, el cuerno del unicornio y las orejas de elfo a 50 mm.

## ADR-36. Cien dibujos más y selector por temas (24/12/2026)

**Petición del autor:** «Añade más dibujos ordenados por temas, intenta hacer 100 más que no sean iguales».

- **De 43 a 143 dibujos, en 12 temas:** Favoritos, Naturaleza, Espacio, Animales, Mar y playa, Deporte, Juegos, Cole y ciencia, Música, Comida, Transportes, y Fiestas y fantasía. Los 43 de antes conservan su identificador (los diseños guardados se abren igual); solo cambian de tema.
- **Selector con botones de tema:** con 143 tarjetas ya no basta con poner títulos en una lista seguida (ADR-35). Si un campo tiene más de 60 opciones, el editor enseña un tema cada vez. Cada botón lleva un dibujo de ejemplo, y si el elegido es de ese tema, el elegido. Al volver al paso o deshacer se abre el tema del dibujo elegido. Sin buscador: escribir bien el nombre es más difícil a esta edad que reconocer un dibujo.
- **Código:** cada tema es una tabla de `src/motor/catalogo/`; el tipo obliga a que estén todos los identificadores de `formas.ts`. Siguen siendo propios, hechos con los pinceles de `trazos.ts`.
- **Que no se repitan:** una prueba superpone todas las parejas y falla si dos coinciden en más de un 85 %.
- **Que se impriman:** a 14 mm, como mucho un 5,6 % del dibujo baja de 0,8 mm. Todos se han probado en placa (relieve y grabado, dos colores, sin roces) y en las manos del muñeco.
- **Coste:** calcular las miniaturas de todas las tarjetas pasa a medio segundo, una sola vez y en el worker.
- **Límite:** los dibujos con muchas líneas (raqueta, piña, microscopio) necesitan unos 14 mm; más pequeños, la app avisa.

## ADR-37. Más trofeos, peanas y formas de llavero (01/01/2027)

**Petición del autor:** «Añade más formas de trofeo y más tipos de peana a elegir. Añade más formas de llavero».

| Catálogo | Antes | Ahora |
|---|---|---|
| Remates de trofeo | 4 | 16: copa alta, copa ancha, corona, escudo, corazón, número 1, diamante, antorcha, baloncesto, ajedrez (peón), lápiz y cohete |
| Peanas de trofeo | 3 | 10: dos escalones, con marco, inclinada, hexagonal, podio, ovalada y con aros |
| Formas de llavero, imán y placa | 24 | 44 |

- **Mismas reglas del ADR-30:** una pieza, sin soportes y corte de color plano sobre la peana. Lo que se ensancha lo hace a 45°: el escudo y el corazón bajan en cuña hasta el pie, las bolas de la corona acaban en cono y las aletas del cohete son sus patas.
- **Sitio para decorar:** `REMATES_CON_CARA` (en `formas.ts`) dice qué remates llevan número, palabra o dibujo. En los demás, el paso «Dibujo» desaparece.
- **Peana en su propio paso:** con 16 remates, las peanas quedaban fuera de la vista al final de la lista.
- **Podio:** el trofeo va sobre el cajón del centro y el texto, en la franja que comparten los tres.
- **Las formas nuevas son comunes** a llavero, imán y placa, como las demás. Con 44, el selector enseña un tema cada vez: el límite del ADR-36 baja de 60 a 40 opciones. Seta, flor, nube y manzana pasan a «Naturaleza», y el fantasma, a «Con carácter». Los identificadores no cambian: los diseños guardados se abren igual.
- **Descartada:** la silueta de copa para llavero. Sin los huecos de las asas no se reconocía.
- **Límites conocidos:** en trofeos de 70 mm, dos líneas de texto salen pequeñas y la app avisa. Con el imán de 25 mm, las formas estrechas en el centro (mariposa, dinosaurio, conejo) crecen hasta unos 70 mm.
- **Pendiente:** imprimir alguno real (bolas de la corona, punta del lápiz y de la llama).
