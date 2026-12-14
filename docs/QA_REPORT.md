# Informe de calidad (tarea 10) — 14/12/2026

Rama `calidad-v1`. Revisión de geometría, accesibilidad, rendimiento, robustez, seguridad y navegadores.

## Resumen

| Área | Resultado | Errores graves |
|---|---|---|
| Geometría y exportación | 13/13 modelos de referencia válidos (trimesh + lib3mf) y laminados en PrusaSlicer 2.7.2 | 0 |
| Estrés del motor | 450 diseños al azar (150 por plantilla, valores extremos, NaN, emojis, textos raros): sin fallos, sin fugas de memoria WASM, todas las piezas «listas» cerradas y de una pieza | 0 |
| Accesibilidad (axe-core, WCAG 2.1 A/AA) | Portada, Mis diseños, cada paso de las 3 plantillas, estado con errores, guía, diseño inexistente, modo sin 3D: 0 incidencias | 0 |
| Teclado | Se crea y descarga un llavero solo con el teclado; foco visible; todos los controles tienen nombre | 0 |
| Zonas táctiles (tableta) | Todos los botones y opciones ≥ 44 × 44 px (antes las muestras de color medían 40 px: corregido) | 0 |
| Rendimiento | Portada 0,14 s; primer modelo 1,7 s (gráficos por software); cada cambio de texto 0,19 s de mediana; memoria estable tras 20 cambios | 0 |
| Seguridad y privacidad | Política de seguridad (CSP) en la versión publicada; ninguna petición a servidores externos (comprobado en e2e); archivos `.pf3d.json` hostiles neutralizados | 0 |
| Navegadores | Chromium (ordenador y tableta) automatizado. Firefox y Safari: no disponibles en este entorno | — (pendiente manual) |

## Problemas encontrados y corregidos

1. **Sin WebGL la página quedaba en blanco** (ordenadores antiguos o con gráficos bloqueados). Ahora el editor avisa «Este ordenador no puede enseñar el 3D», y se puede diseñar, comprobar y descargar igual (prueba e2e simulando un navegador sin WebGL).
2. **Cualquier error inesperado dejaba la pantalla en blanco.** Nueva red de seguridad (`src/app/Fallo.tsx`) con mensaje en español y vuelta a la portada; también cubre la descarga fallida del editor (p. ej. sin conexión).
3. **Archivo `.pf3d.json` con `__proto__`** podía cambiar el prototipo de los parámetros. Ahora solo se aceptan claves propias de la plantilla (prueba unitaria).
4. **Miniaturas**: solo se aceptan imágenes WebP/PNG/JPEG en base64 de menos de 1 MB.
5. **Muestras de color de 40 px** en tableta → 44 px.
6. **`[hidden]` no ocultaba** elementos con `display: flex` → regla global.
7. **Mapas de código fuente publicados** (5 MB) → desactivados en producción: el sitio pasa de 7,6 MB a 2,3 MB.
8. **Sin mensaje si JavaScript está desactivado** → aviso `<noscript>`.

## Seguridad añadida

- Política de seguridad en `index.html` publicado (`vite.config.ts`): solo recursos del propio sitio; `wasm-unsafe-eval` (lo mínimo para el WebAssembly de Manifold); sin formularios, sin objetos incrustados; `referrer` desactivado. La prueba e2e falla si algo la incumple o si se hace alguna petición fuera del sitio.

## Compatibilidad prevista (sin probar aún en real)

Requisitos: WebAssembly, workers de tipo módulo, WebGL (opcional desde esta tarea), IndexedDB (opcional: sin él se avisa) y `color-mix()` (solo estética).
Versiones mínimas estimadas: Chrome/Edge 111, Firefox 114, Safari 16.4 (iPadOS 16.4). En navegadores más antiguos algunos fondos de color salen blancos, pero la aplicación funciona.

## Pendiente (no bloquea la publicación, pero conviene antes de usarla con alumnado)

- Probar a mano en Firefox, Safari de iPad y un Chromebook del centro (lista en `docs/TEST_PLAN.md`).
- Abrir los 3MF/STL en Cura, Bambu Studio y OrcaSlicer reales e imprimir un llavero y un imán.
- Prueba con 2-3 alumnos de 10-12 años (criterio de éxito final).
- Medir el primer modelo en un ordenador escolar modesto (aquí 1,7 s con gráficos por software).
