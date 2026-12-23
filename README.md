# PequeFábrica 3D

Taller digital para que alumnado de 10 a 12 años diseñe objetos sencillos (llaveros, imanes, placas, camisetas, medallas, fichas, trofeos, muñecos, figuras, dibujos con volumen…) y los descargue listos para imprimir en 3D. Funciona en el navegador, sin cuentas ni servidores; nada sale del dispositivo.

> Estado: **portada y editor por pasos funcionando** para llavero, imán, placa, camiseta, medalla, fichas, trofeo, muñeco, figuras y «Del dibujo al 3D», con visor 3D, comprobación de fabricabilidad y descarga 3MF/STL/OBJ validada en PrusaSlicer. Identidad visual en `docs/DESIGN.md`.

## Cómo funciona (para el alumnado)
1. Elige qué quieres fabricar. 2. Personalízalo (forma, nombre, decoración, medidas). 3. Míralo en 3D desde todos los lados. 4. Comprueba que se puede imprimir. 5. Descárgalo (3MF, STL u OBJ). 6. Ábrelo en el laminador del centro (Cura, PrusaSlicer, Bambu Studio, OrcaSlicer…).

## Tecnología
React + Vite + TypeScript · Three.js (visor) · manifold-3d (sólidos y booleanos garantizados) · opentype.js (texto a geometría) · fflate (3MF) · IndexedDB. Sitio estático publicado en GitHub Pages.

## Documentación
- [Producto](docs/PRODUCT_BRIEF.md) · [Arquitectura](docs/ARCHITECTURE.md) · [Decisiones](docs/DECISIONS.md)
- [Reglas de impresión](docs/PRINTABILITY_RULES.md) · [Plan de pruebas](docs/TEST_PLAN.md) · [Hoja de ruta](docs/ROADMAP.md) · [Agentes y herramientas](docs/AGENTS.md)

## Desarrollo

```bash
npm install
npm run dev          # aplicación en http://localhost:5173
npm test             # pruebas del motor (Vitest)
npm run e2e          # pruebas en navegador (Playwright)
npm run muestras     # rehace las fotos 3D de las tarjetas de muñecos y figuras
npm run validar      # genera los modelos de referencia y los valida con trimesh + lib3mf
```

Web pública: **https://pequefabrica3d.educadozc.es/** (GitHub Pages con dominio propio; ficha en https://educadozc.es/recursos/pequefabrica3d/). Se publica sola al fusionar en `main` (workflow «Publicar en GitHub Pages», también lanzable a mano). Configuración única: Settings → Pages → Source = «GitHub Actions», Custom domain = `pequefabrica3d.educadozc.es`, «Enforce HTTPS»; y en el DNS un registro CNAME `pequefabrica3d` → `dortcal.github.io`.

## Prueba de concepto (fase 1)
`spike/geom.mjs` genera llaveros e imanes reales y los exporta a STL y 3MF. Los modelos de `spike/modelos-prueba/` han sido validados con trimesh, lib3mf (modo estricto) y laminados con PrusaSlicer 2.7.2.

```bash
cd spike && npm i manifold-3d@4.0.0 opentype.js@2.0.2 fflate@0.8.4 @fontsource/fredoka @fontsource/baloo-2
mkdir -p out && node geom.mjs   # genera los modelos en spike/out/
```

## Licencias
Código: por decidir (recomendado MIT). Fuentes: SIL OFL 1.1. Dependencias: MIT / Apache-2.0.
