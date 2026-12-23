# PRINTABILITY_RULES — Reglas de fabricación

Valores por defecto pensados para impresoras FDM escolares con boquilla de 0,4 mm y PLA. **Todos son configurables** (futuro panel docente). No sustituyen al laminador: la impresora, el material, la temperatura, los soportes y la altura de capa se eligen allí.

## 1. Reglas bloqueantes (no se permite descargar)

| Código | Regla | Cómo se comprueba | Mensaje para el alumno |
|---|---|---|---|
| B1 | Sólido cerrado y válido | `status() == NoError`, volumen > 0 | «Algo ha salido mal al construir tu pieza. Prueba a cambiar el texto.» |
| B2 | Una sola pieza (salvo plantillas multipieza declaradas) | `decompose().length == 1` | «Hay una parte suelta flotando. ¡Se caería al imprimir!» |
| B3 | Cabe en la impresora | Caja envolvente ≤ cama configurada (por defecto 180 × 180 × 180 mm) | «Tu diseño es más grande que la impresora.» |
| B4 | Apoya en la cama | z mínima = 0 y área de contacto > 0 | — (garantizado por construcción) |
| B5 | Sin triángulos degenerados | área de cada triángulo > 1e-10 mm² | — (técnico) |

## 2. Avisos (se permite descargar, con explicación)

| Código | Regla | Valor por defecto | Corrección automática |
|---|---|---|---|
| A1 | Grosor mínimo de detalle (trazos de letras e iconos) | 0,8 mm (2 pasadas de boquilla) | Avisar si > 5 % del área del texto es más fina; sugerir aumentar tamaño o cambiar fuente |
| A2 | Grosor mínimo de la base | 2 mm (llavero), 3 mm (imán/placa) | El deslizador no baja de ese valor |
| A3 | Relieve de letras | 0,6–3 mm | Limitado en el control |
| A4 | Grabado | profundidad ≤ grosor base − 1,2 mm | Limitado en el control |
| A5 | Anilla del llavero | agujero 3–8 mm; anillo de material alrededor ≥ 2,5 mm | Limitado en el control |
| A6 | Tamaño de texto | ≥ 6 mm de altura de mayúscula | Aviso + sugerencia |
| A7 | Alojamiento de imán | diámetro = imán + 2 × holgura (0,3 mm por lado por defecto); profundidad = altura imán + 0,2 mm; suelo restante ≥ 1,2 mm; pared alrededor ≥ 2 mm | El grosor y el tamaño de la pieza se ajustan solos (con el imán de 10 × 3: hueco Ø 10,6 × 3,2 mm, grosor de partida 5 mm) |
| A8 | Pieza muy pequeña | lado menor < 15 mm | «Será difícil de despegar de la cama» |
| C1 | Dos colores sin texto ni dibujo | — | Informativo: no hay nada que pintar del segundo color |
| A9 | Tiempo/material elevado | volumen > 40 cm³ | Informativo (para el docente) |
| DIB_RECORTADO | Dibujo colocado a mano que se sale del borde | > 1 % de su área fuera de la base (base − 1 mm; con marco, dentro del marco) | Se recorta: nunca queda decoración en el aire |
| DIB_FUERA | Dibujo colocado a mano casi entero fuera | queda < 2 % de su área | Se quita; el aviso pide moverlo hacia dentro |
| DIB_AGUJERO | Dibujo encima de un agujero (anilla, cordón, tornillos) | toca el agujero + 2 mm de material alrededor (anilla: anillo + 0,5 mm) | Se recorta ese trozo: el agujero sigue siendo pasante |
| IMG_FALTA | Se eligió «Mi imagen» y aún no hay imagen | — | Informativo: se fabrica sin dibujo |
| IMG_ROTA | La imagen guardada no se puede leer | — | Se fabrica sin dibujo; pide volver a subirla |
| IMG_VACIA / IMG_LLENA | Con el ajuste «Cuánto dibujo» no queda nada, o todo es dibujo (> 97 %) | — | Pide mover el deslizador o usar «Al revés» |
| IMG (limpieza) | Trazos de la imagen de menos de 0,4 mm y motas de menos de 0,5 mm² | — | Se quitan solos; lo demás lo vigila A1 |
| DIB_TAPA_TEXTO | Dibujo encima de las letras | > 3 % del dibujo dentro del texto ensanchado 0,6 mm | Solo aviso (el alumno decide); el tablero lo marca en color |
| ARCO_PEQUENO | Texto en curva que no cabe | las letras se encogen por debajo de lo legible | Se encogen solas; el aviso pide menos letras o una pieza más grande |
| REVES_PEQUENO | Demasiado texto por detrás | letras muy pequeñas | Se encogen solas; el aviso pide escribir menos |
| CARRO_PROBAR / CARRO_REDONDA | Ficha para el carro de la compra | 23 × 2,2 mm, redonda | Informativos: hay que probarla; si la forma no era redonda, se cambia |
| Ranura de la medalla | Paso de la cinta | cinta + 2 mm de ancho, 4 mm de alto, 3,5 mm de material alrededor | La calcula el motor |
| Trofeo sin soportes | Voladizos del remate, las asas y la peana | 45° como mucho | Lo garantiza la geometría y se comprueba capa a capa en las pruebas |
| Figura de un dibujo | Soportes | Ninguno | Se imprime tumbada, con la cara plana en la cama; cada piso de color se apoya en el de debajo |
| Encaje de la peana | Holgura de la ranura | 0,2 mm por lado | Fija; pestaña de 3 mm (2 mm en cada mitad si son dos) |
| Colores que no se rozan | Partes de color que se tocan en una arista | Ninguna | El motor mueve el corte hasta 0,15 mm si hace falta |
| Trofeo estable | Que no vuelque | más de 20° de inclinación | La peana crece con la altura |
| Muñeco y figuras sin soportes | Brazos, orejas, gorros, objetos y uniones entre pisos | 45° como mucho | Lo garantiza la geometría (apoyos en diagonal por dentro) y se comprueba capa a capa en las pruebas |

## 3. Reglas de construcción (las garantiza el motor)

- Todo en milímetros; base plana sobre z = 0; sin voladizos en las plantillas 2,5D y de 45° como mucho en el trofeo, el muñeco y las figuras.
- El texto en relieve se solapa 0,01 mm con la base para que la unión sea un único sólido.
- Los agujeros atraviesan la pieza con 1 mm de margen arriba y abajo (evita caras coplanares).
- El alojamiento del imán es un **hueco** abierto por la cara inferior; el programa **nunca** genera la geometría del imán.
- A dos colores, base y «letras y dibujos» son dos sólidos estancos que no se solapan; el grabado se rellena a ras con el segundo color.
- Imanes de referencia del mercado: discos de neodimio 5 × 2, 5 × 3, 8 × 2, 8 × 3, 10 × 2, **10 × 3 (por defecto)**, 12 × 3, 15 × 3, 20 × 3, 25 × 3 y 25 × 5 mm, seleccionables. El editor dice siempre la medida del imán que hay que tener.

## 4. Información que conserva cada formato

| Formato | Unidades | Color | Uso recomendado |
|---|---|---|---|
| 3MF | Sí (milímetros) | Un color, o dos partes con su color y extrusor (ADR-24) | Recomendado |
| STL | No (se asume mm) | No | Compatibilidad universal |
| OBJ | No (se escribe en mm) | No | Seguir la pieza en otros programas de 3D (ADR-32) |
| `.pf3d.json` | Parámetros del diseño | Sí | Seguir editando más tarde |
