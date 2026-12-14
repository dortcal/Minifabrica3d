# Mini Fábrica 3D

Taller digital para que alumnado de 10 a 12 años diseñe objetos sencillos (llaveros, imanes, placas…) y los descargue listos para imprimir en 3D. Funciona en el navegador, sin cuentas ni servidores; nada sale del dispositivo.

> Estado: **Fase 1 completada (auditoría y arquitectura)**. La aplicación aún no está implementada.

## Cómo funciona (para el alumnado)
1. Elige qué quieres fabricar. 2. Personalízalo (forma, nombre, decoración, medidas). 3. Míralo en 3D desde todos los lados. 4. Comprueba que se puede imprimir. 5. Descárgalo (3MF o STL). 6. Ábrelo en el laminador del centro (Cura, PrusaSlicer, Bambu Studio, OrcaSlicer…).

## Tecnología
React + Vite + TypeScript · Three.js (visor) · manifold-3d (sólidos y booleanos garantizados) · opentype.js (texto a geometría) · fflate (3MF) · IndexedDB. Sitio estático publicado en GitHub Pages.

## Documentación
- [Producto](docs/PRODUCT_BRIEF.md) · [Arquitectura](docs/ARCHITECTURE.md) · [Decisiones](docs/DECISIONS.md)
- [Reglas de impresión](docs/PRINTABILITY_RULES.md) · [Plan de pruebas](docs/TEST_PLAN.md) · [Hoja de ruta](docs/ROADMAP.md) · [Agentes y herramientas](docs/AGENTS.md)

## Prueba de concepto
`spike/geom.mjs` genera llaveros e imanes reales y los exporta a STL y 3MF. Los modelos de `spike/modelos-prueba/` han sido validados con trimesh, lib3mf (modo estricto) y laminados con PrusaSlicer 2.7.2.

```bash
cd spike && npm i manifold-3d@4.0.0 opentype.js@2.0.2 fflate@0.8.4 @fontsource/fredoka @fontsource/baloo-2
mkdir -p out && node geom.mjs   # genera los modelos en spike/out/
```

## Licencias
Código: por decidir (recomendado MIT). Fuentes: SIL OFL 1.1. Dependencias: MIT / Apache-2.0.
