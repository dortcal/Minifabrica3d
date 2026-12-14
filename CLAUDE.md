# Mini Fábrica 3D — guía para agentes

Lee primero `docs/ARCHITECTURE.md`, `docs/DECISIONS.md` y `docs/PRINTABILITY_RULES.md`.

## Reglas
- Todo en milímetros; z hacia arriba; base sobre z = 0.
- Las plantillas (`src/plantillas/<id>/`) solo usan `Kit` (`src/motor/kit.ts`); nunca Manifold directamente, ni React, ni Three.js.
- Memoria WASM: todo se procesa dentro de `conArena` (`src/motor/memoria.ts`). Objetos creados con `new CrossSection(...)` deben pasar por `seguir()`.
- El visor solo muestra la malla del motor; la exportación usa la misma malla (`worker/motor.worker.ts`).
- Textos de la interfaz en español, frases cortas para 10-12 años.
- Sin servicios externos en tiempo de ejecución (fuentes, WASM e iconos se sirven desde el propio sitio).

## Comandos
- `npm test` (Vitest, Node) · `npm run modelos` (genera `salida/modelos/`) · `npm run e2e` (Playwright)
- `python3 -I scripts/validar_modelos.py salida/modelos [--laminar]` (trimesh + lib3mf + PrusaSlicer)
- Sin Playwright descargable: `CHROMIUM_PATH=/ruta/chrome-headless-shell npm run e2e`

## Antes de dar algo por terminado
Tipos + lint + pruebas + build en verde; si toca geometría, validación externa de modelos; si toca UI, e2e y capturas revisadas.
