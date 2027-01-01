# Identidad visual y experiencia de uso — PequeFábrica 3D

Propuesta de la tarea 4 (14/12/2026). Sirve de referencia para cualquier pantalla nueva.

## Idea

**La mesa del taller.** El fondo reproduce la rejilla de la cama de una impresora 3D. Las piezas de las ilustraciones llevan *líneas de capa*, como las que se ven en un objeto impreso. Las tarjetas y los botones son bloques con una sombra sólida debajo: parece que se pueden pulsar. Los proyectos que aún no existen tienen un contorno discontinuo, como una pieza que todavía no se ha impreso.

El elemento memorable es la escena de la portada: un llavero que se imprime capa a capa. Es la única animación que no provoca el alumno, y se ejecuta una sola vez (con `prefers-reduced-motion` aparece terminada). El resto de la interfaz es tranquila y ordenada.

## Color

| Nombre | Hex | Uso |
|---|---|---|
| Fondo (cama) | `#f2f6fb` + rejilla `#e1e8f1` | Fondo general |
| Tinta | `#1b2350` | Texto, bordes y sombras de bloque |
| Tinta suave | `#4a5480` | Texto secundario |
| Naranja | `#ff6b2c` | Acción principal (con texto en tinta: contraste 5,3:1) y color de pieza por defecto |
| Turquesa · Amarillo · Rosa · Azul · Violeta | `#12b5a6` · `#ffc531` · `#f2559a` · `#3d7bf7` · `#8b5cf6` | Colores de la interfaz: ilustraciones y números de paso |
| Verde / Rojo | `#1f9d55` / `#d83a3a` | Solo para el semáforo de fabricabilidad |

El naranja solo marca la acción principal de cada pantalla. Los colores de filamento no se usan para texto.

**Selector de color de la pieza** (`src/app/editor/filamentos.ts`): 15 filamentos habituales en orden de arcoíris y después marrón y neutros: rojo, naranja, amarillo, lima, verde, turquesa, celeste, azul, violeta, morado, rosa, marrón, blanco, gris y negro. Los diseños guardan el hex, así que los 8 colores originales no cambian de valor. Una prueba exige que dos colores cualesquiera se diferencien al menos ΔE2000 = 18 (violeta y morado incluidos). El nombre del color elegido se escribe junto al título porque algunos se parecen; el borde de las muestras tiene contraste 3:1 sobre el papel (WCAG 1.4.11).

## Marca y créditos

- Nombre: **PequeFábrica 3D**. «Fábrica» va en naranja y «3D» en una pastilla con líneas de capa.
- La portada termina con un bloque de créditos: insignia oficial CC BY-NC-ND, «© David 2026. Uso gratuito en centros educativos.», «Diseñado por David OZC» y los tres elementos de la licencia explicados para niños. El editor muestra una versión compacta al final del panel «Comprobar».
- Los logotipos son los oficiales del paquete `@creativecommons/cc-assets`. Se sirven desde `public/licencia/`, sin llamadas a servidores externos.

## Tipografía

- **Fredoka** (600/700) para títulos, botones y valores. Es redondeada y cercana, como una pieza impresa.
- **Atkinson Hyperlegible** (400/700) para textos y ayudas. Está diseñada para que se lea bien, y eso pesa más que el estilo con lectores de 10 a 12 años.
- Tamaño base de 18 px. El título de la portada lleva las líneas de capa dentro de las letras.

Las seis letras que se pueden imprimir (Redonda = Fredoka, Divertida = Baloo 2, Clara = Atkinson, Deportiva = Oswald, Cursiva = Pacifico, Videojuego = Pixelify Sans) se muestran en su propia fuente en el selector.

## Pantallas

**Portada** (`#/`): pregunta «¿Qué fabricamos hoy?», tres pasos (elige, personaliza, descarga) y once tarjetas. Hay diez proyectos disponibles (llavero, imán, placa, camiseta, medalla, fichas, trofeo, muñeco, figuras y «Del dibujo al 3D») y una «Muy pronto». La portada no carga Three.js ni el motor: se descargan al abrir un proyecto.

**Editor** (`#/crear/<plantilla>`):

```
Ordenador (≥ 1180 px)
┌────────────┬──────────────────────┬────────────┐
│ Pasos 1-5  │                      │ Semáforo   │
│ Controles  │   Visor 3D (cama)    │ Avisos     │
│ Consejo    │                      │ Medidas    │
│ Ant. / Sig.│                      │ Color      │
│            │                      │ Descargas  │
└────────────┴──────────────────────┴────────────┘
Portátil (900–1180 px): «Comprobar» pasa debajo del visor.
Tableta vertical y móvil (< 900 px): visor fijo arriba (42 % de la altura),
debajo los pasos, los controles y «Comprobar».
```

- Los pasos salen de los `grupo` de los campos de cada plantilla: si una plantilla añade un grupo, aparece un paso nuevo sin tocar el editor. Si un paso se queda sin controles visibles, se oculta (ficha de carro, trofeos sin sitio para decorar).
- El trofeo, el muñeco y las figuras se miran de pie: el visor empieza de frente y ofrece «De frente» y «Desde detrás».
- Las piezas del muñeco y las ideas de figuras se eligen con **fotos 3D reales** (84 px, a dos colores para que la pieza destaque), no con iconos: lo que se ve en la tarjeta es lo que sale.
- **¡Sorpréndeme!** mezcla piezas al azar. Siempre se puede deshacer con «Volver al de antes», para que nadie pierda su diseño por probar.
- «Del dibujo al 3D» se ve «Montado» (de pie en su peana) o «En la impresora» (las piezas tumbadas, tal como se descargan). Es la misma malla en los dos casos: el visor solo cambia de sitio cada pieza.
- Las formas y los dibujos se eligen con tarjetas que muestran el contorno real que calcula el motor (`src/motor/miniaturas.ts`).
- Si una lista de tarjetas es larga (dibujos, formas, personajes), va partida en temas con un título corto. El título lo pone cada opción (`tema`), no el editor. Con más de 40 opciones (los dibujos y las formas) se ve un tema cada vez, con botones que llevan un dibujo de ejemplo (ADR-36 y ADR-37).
- Las medidas se cambian con deslizadores y botones − y + de 48 px (pensados para usar con el dedo).
- Las formas con dibujo (corazón, estrella, nube, escudo, hexágono, círculo, camiseta, triángulo, casa las doce del ADR-35 y las veinte del ADR-37) guardan su proporción. El rectángulo, la cápsula y el óvalo admiten cualquier proporción. Al elegirlas, el editor propone medidas proporcionadas (`src/plantillas/proporciones.ts`).
- El consejo del paso «Tamaño» compara la pieza con objetos conocidos (una moneda, una goma de borrar, una tarjeta).
- Al descargar aparece «¿Y ahora?», con los tres pasos en el laminador. La guía completa se hará en la tarea 8.

## Accesibilidad

- Opciones como botones de radio reales, tarjetas con foco visible de 4 px y navegación con teclado.
- Zonas táctiles de 44–52 px.
- El semáforo usa color, icono y texto, y se anuncia con `aria-live`.
- Se respeta `prefers-reduced-motion`.
- Pendiente de la auditoría (tarea 10): medir el contraste de todos los estados, probar con lector de pantalla y comprobar en Safari para iPad.
