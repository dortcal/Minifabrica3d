# AGENTS — Organización por roles, Skills y herramientas

## 1. Organización recomendada

Un **agente principal (arquitecto y responsable técnico)** mantiene la coherencia, toma las decisiones finales y es el único que integra cambios en `main`. Los especialistas se usan **solo donde aportan una mirada independiente**, no para cada tarea (cada subagente arranca sin contexto y multiplica el coste).

| Rol | Fusión propuesta | Cuándo se activa | Archivos que puede tocar |
|---|---|---|---|
| 1. Arquitecto de software | **Agente principal** | Siempre | Todos (integra) |
| 2. Modelado e impresión 3D | Lo asume el principal en tareas ALTO; subagente revisor independiente al cerrar el motor y cada plantilla | Tareas 3, 6, 7 | `motor/`, `validacion/`, `exportar/`, `plantillas/*/build.ts` |
| 3. UX/UI educativo | Subagente en la tarea 4 (propuesta visual) y revisión de cada pantalla | Tareas 4, 5, 8 | `ui/`, `app/`, `educacion/`, estilos |
| 4. QA y validación | **Subagente independiente** (no participa en el desarrollo para no autoevaluarse) | Cierre de cada fase y tarea 10 | Solo `tests/` e informes |
| 5. Accesibilidad y seguridad | Fusionado con QA como lente de auditoría (skills de auditoría), más revisión de dependencias en CI | Tareas 10, 11 | Solo informes |

**Regla de coordinación:** los subagentes trabajan en ramas o *worktrees* separados y con carpetas asignadas; nunca dos a la vez sobre el mismo archivo. El principal revisa, resuelve discrepancias y fusiona.

## 2. Skills ya disponibles que se usarán (no requieren instalación)

| Skill | Para qué |
|---|---|
| `frontend-design` | Dirección estética y tipografía de la propuesta visual (tarea 4) |
| `audit-suite:*` (frontend, UX, a11y, perf, prod-readiness, design-engineering) | Auditorías independientes en cierre de fase |
| `html5-educational-games` | Criterios de accesibilidad y responsive para alumnado |
| `code-review` / `security-review` | Revisión de cambios antes de fusionar |
| `run` | Arrancar la app y comprobarla en navegador |

## 3. Herramientas disponibles

- **Playwright (MCP en tu ordenador)**: ya está conectado; sirve para pruebas visuales y de interacción en navegador real. No requiere instalación.
- **GitHub (`gh` + Actions)**: repositorio, CI y Pages.
- **PrusaSlicer CLI + trimesh + lib3mf** en el entorno de desarrollo: validación de archivos exportados (ya probado).

## 4. Instalaciones propuestas

**Ninguna por ahora.** Valoré un MCP de documentación técnica (tipo Context7), pero las definiciones de tipos que publican Manifold y Three.js en npm y su documentación oficial son suficientes y más fiables. Si más adelante hace falta algo, se pedirá permiso explicando para qué sirve, qué permisos requiere y si hay alternativa más sencilla.
