# ROADMAP — Fases y prioridades

Esfuerzo recomendado por tarea (Opus): **ALTO** = geometría, exportación, validación, auditorías. **MEDIO** = UI, documentación, plantillas ordinarias, despliegue.

| # | Tarea | Esfuerzo | Criterio de «terminado» | Estado |
|---|---|---|---|---|
| 1 | Auditoría de viabilidad y arquitectura | ALTO | Decisiones justificadas + prueba de concepto validada en laminador | ✅ 14/12/2026 |
| 2 | Andamiaje del repositorio: Vite + React + TS estricto, oxlint, Vitest, Playwright, CI, Pages (sin publicar) | MEDIO | `npm run build/test` en verde en CI | ✅ 14/12/2026 |
| 3 | **Motor geométrico v1** en worker: kit (formas, texto, agujero, alojamiento), STL, 3MF, validador, tests con modelos de referencia | ALTO | Tests geométricos + archivos de prueba que abren en PrusaSlicer | ✅ 14/12/2026 (geometría de llavero, imán y placa incluida) |
| 4 | Propuesta visual: identidad, portada con 6 tarjetas ilustradas, maqueta del editor (ordenador y tablet) | MEDIO | Prototipo navegable revisado por el docente | ✅ 14/12/2026 (pendiente de revisión docente) — `docs/DESIGN.md` |
| 5 | Editor genérico + Visor 3D (órbita, zoom, vista inicial, cotas, cara inferior) | MEDIO | Controles declarativos funcionando con 1 plantilla | ✅ 14/12/2026 (funciona con las 3 plantillas) |
| 6 | **Plantilla piloto: Llavero** (formas, texto, fuente, tamaño, icono, posiciones, anilla, grosor, relieve/grabado) | ALTO (geometría) / MEDIO (UI) | Criterio de éxito final con un niño real | ⏳ |
| 7 | Imán (alojamiento posterior, vista trasera) y Placa con nombre (colgar/fijar) | MEDIO (+ALTO si hay problemas) | Batería de pruebas superada | ⏳ |
| 8 | «¡Vamos a imprimirlo!»: guía visual Cura / PrusaSlicer / Bambu Studio / OrcaSlicer | MEDIO | Revisada contra versiones actuales de cada laminador | ✅ 14/12/2026 (atajos y botones según la documentación oficial; falta comprobarla con los programas instalados) — `#/imprimir` |
| 9 | Guardar/recuperar: IndexedDB + `.pf3d.json` + «Mis diseños» | MEDIO | Pruebas de ida y vuelta | ✅ 14/12/2026 |
| 10 | QA integral, accesibilidad, rendimiento, navegadores, tablet | ALTO (auditoría) | Informe QA sin errores graves | ✅ 14/12/2026 — `docs/QA_REPORT.md` (falta prueba manual en Firefox/Safari) |
| 11 | Publicación en GitHub Pages con dominio propio pequefabrica3d.educadozc.es (autorizado) y ficha en educadozc.es | MEDIO | Web pública funcionando | 🔧 preparada; falta activar Pages y el DNS |
| 12 | Medallas y fichas | ALTO (geometría) | Modelos validados y laminados | ✅ 22/12/2026 (ADR-29; falta imprimirlas) |
| 12b | Trofeos | ALTO (geometría) | Modelos validados y laminados | ✅ 22/12/2026 (ADR-30; falta imprimir uno) |
| 12c | Muñecos y figuras | ALTO (geometría) | Modelos validados y laminados | ✅ 22/12/2026 (ADR-33; falta imprimir uno) |
| 12d | Del dibujo al 3D | ALTO (geometría) | Modelos validados y laminados | ✅ 22/12/2026 (ADR-34; falta imprimir una figura y probar el encaje) |
| 13 | Panel docente (impresora del centro) | MEDIO | — | Futuro |

Orden recomendado: 2 → 3 → 4 (puede ir en paralelo con 3) → 5 → 6 → 7 → 9 → 8 → 10 → 11.

## Pendientes detectados en la tarea 3 (para las tareas 5-7)

- ~~Proporciones al cambiar de forma~~: resuelto en la tarea 5 (`alCambiar` + `proporciones.ts`).
- Icono «arriba» en formas estrechas (corazón) sale pequeño: revisar la zona útil por forma.
- ~~Tamaño del paquete principal~~: la portada pesa 76 KB comprimidos; el editor (Three.js) se descarga aparte (144 KB).
- ~~Banco de pruebas provisional~~: sustituido por la portada y el editor.

## Pendientes detectados en las tareas 4-5

- Revisión del diseño por el docente y prueba con alumnado (criterio de éxito final).
- Cotas dibujadas dentro del visor 3D (ahora las medidas se muestran en el panel «Comprobar»).
- ~~Guardar el diseño en el navegador y abrir un `.pf3d.json`~~: resuelto en la tarea 9.
- Los avisos del motor pueden ser varios a la vez (p. ej. imán + letras finas); valorar agruparlos y ofrecer «Arreglarlo por mí» cuando la corrección sea automática.

## Pendientes detectados en las tareas 8-9

- Probar la guía con Cura, PrusaSlicer, Bambu Studio y OrcaSlicer instalados (en español) y, si se quiere, añadir capturas reales de cada programa. Los nombres de botones en español no se han dado por seguros: la guía usa iconos, posiciones y atajos de teclado comprobados.
- Safari puede borrar los datos de una web que no se visita en 7 días: la copia `.pf3d.json` es la garantía. Explicarlo al profesorado.
- «Mis diseños» guarda como máximo 60 diseños por navegador (se borran los más antiguos). En ordenadores compartidos todos los alumnos ven los mismos diseños.
