# ARCHITECTURE — PequeFábrica 3D

## 1. Visión general

Aplicación web **100 % estática** que se ejecuta en el navegador. No hay servidor, cuentas ni base de datos.

```
┌──────────────────────── Hilo principal (React) ────────────────────────┐
│  Pantallas: Inicio · Editor · ¡Vamos a imprimirlo! · Mis diseños        │
│        │ parámetros (JSON)                       ▲ malla + informe       │
│        ▼                                          │                       │
│  Store (zustand + historial deshacer/rehacer)     │                       │
│        │                                          │                       │
│        ▼                                          │                       │
│  Visor (Three.js) ◄────── malla (Float32/Uint32) ─┘                       │
└──────────────┬──────────────────────────────────────────────────────────┘
               │ postMessage({plantilla, params, version})
┌──────────────▼──────────── Web Worker de geometría ─────────────────────┐
│  Motor (manifold-3d WASM) ← Plantilla.build(params, kit)                 │
│  Texto (opentype.js) · Iconos (SVG → polígonos)                          │
│  Validador → InformeImprimible                                           │
│  Exportadores → STL binario · 3MF · OBJ                                  │
└──────────────────────────────────────────────────────────────────────────┘
               │
         Almacenamiento: IndexedDB (diseños) · descarga/carga .pf3d.json
```

## 2. Módulos (carpetas en `src/`)

| Carpeta | Responsabilidad | No debe saber nada de… |
|---|---|---|
| `app/` | Rutas (hash), layout, tema, i18n (es) | geometría |
| `ui/` | Componentes reutilizables: tarjetas, deslizadores, selector de color/forma, avisos | plantillas concretas |
| `plantillas/<id>/` | **Una carpeta por proyecto**: `definicion.ts` (metadatos + controles), `build.ts` (geometría), `ayuda.ts` (consejos y retos), `miniatura.svg` | React, Three.js |
| `motor/` | Inicialización de Manifold, *kit* de construcción (formas base, texto, iconos, agujeros, alojamientos), utilidades 2D | UI |
| `validacion/` | Reglas de fabricabilidad, informe con mensajes para niños | UI |
| `exportar/` | `stl.ts`, `tresmf.ts`, `obj.ts`, `proyecto.ts` (JSON) | UI |
| `visor/` | Clase `Visor` (escena, luces, cámara, controles de órbita, cotas, vista inicial) | plantillas |
| `almacen/` | IndexedDB, migraciones de esquema | geometría |
| `educacion/` | Guía de laminadores, glosario, retos | geometría |
| `worker/` | Puente hilo principal ↔ motor (mensajes tipados, cancelación) | React |

## 3. Contrato de plantilla (punto clave de ampliación)

Añadir un proyecto = añadir una carpeta en `plantillas/` y registrarla. El editor no cambia.

```ts
export interface Plantilla<P extends object> {
  id: string;                         // 'llavero'
  version: number;                    // para migrar proyectos guardados
  nombre: string;                     // 'Mi llavero'
  descripcion: string;
  miniatura: string;                  // SVG ilustrado para la portada
  valoresIniciales: P;
  controles: GrupoControles<P>[];     // describe la UI de forma declarativa
  limites: (p: P) => Partial<Record<keyof P, {min: number; max: number}>>; // dependientes entre sí
  build: (p: P, kit: KitGeometria) => Pieza;   // se ejecuta en el worker
  reglas?: ReglaExtra<P>[];           // validaciones propias (p. ej. imán: hueco < grosor)
  consejos?: Consejo<P>[];            // mensajes educativos contextuales
}
```

> Contrato real implementado: ver `src/plantillas/tipos.ts`. El campo `imagen` (ADR-27) sube una imagen propia; la interfaz la lee en `app/editor/leerImagen.ts` y la dibuja `ImportarImagen.tsx`. Además de número, texto, opción e interruptor existe el campo `colocar` (tablero 2D para mover la capa móvil de `Pieza.plano`, ADR-22) y cualquier campo admite `visible(p)`.

Los controles son **declarativos** (`deslizador`, `texto`, `opciones`, `forma`, `icono`, `posicion`, `interruptor`). El editor los dibuja; así cada plantilla tiene sus herramientas sin tocar el núcleo.

`KitGeometria` expone operaciones de alto nivel en milímetros: `baseConForma(forma, ancho, alto, grosor)`, `texto(cadena, fuente, tamaño)`, `icono(id, tamaño)`, `relieve(pieza, perfil, altura)`, `grabado(pieza, perfil, profundidad)`, `agujero(pieza, x, y, diametro)`, `alojamiento(pieza, diametro, profundidad)`, `anillaColgar(...)`.

## 4. Flujo de una modificación

1. El alumno mueve un control → el store actualiza parámetros (se limitan a valores válidos).
2. *Debounce* ~120 ms → mensaje al worker con un número de versión.
3. El worker construye la pieza, valida y devuelve `{malla, informe, dimensiones}`; se descartan respuestas antiguas.
4. El visor sustituye la malla; el panel muestra medidas y semáforo de impresión.
5. Exportar reutiliza la **misma malla** que se está viendo.

## 5. Unidades y coordenadas

Milímetros en todo el sistema. Z hacia arriba, base sobre z = 0, pieza centrada en XY. Three.js usa Y arriba: el visor rota la escena, nunca la geometría exportada.

## 6. Rendimiento (objetivo)

- Regeneración < 100 ms en portátil escolar medio para llavero/imán/placa (medido: 17–43 ms en Node).
- Carga inicial < 1,5 MB comprimido (Three ≈ 170 KB, Manifold ≈ 226 KB, fuentes ≈ 30–60 KB cada una cargadas bajo demanda).
- Mallas < 30.000 triángulos en plantillas estándar.

## 7. Estado de la implementación (tareas 3-9)

| Módulo | Archivos |
|---|---|
| Motor | `src/motor/{manifold,memoria,kit,formas,geometria2d,fuentes,procesar,miniaturas,tipos,imagen}.ts` (`imagen.ts`: rejilla de la imagen propia y contornos, ADR-27); dibujos y siluetas del ADR-35 en `dibujos.ts` y `siluetas.ts`, con los pinceles de `trazos.ts`; los cien del ADR-36, por temas, en `catalogo/` |
| Plantillas | `src/plantillas/{tipos,comun,proporciones,registro}.ts`, `llavero/`, `iman/`, `placa/`, `camiseta/` (silueta en `src/motor/camiseta.ts`), `medalla/` y `ficha/` (cara común en `redondas.ts`, siluetas y adornos en `src/motor/medallas.ts`), `trofeo/` (volúmenes en `src/motor/trofeos.ts`, ADR-30), `muneco/` (piezas en `src/motor/munecos/`: catálogo, cabeza, tocados, cuerpo) y `figura/` (`src/motor/figuras.ts`), ADR-33, `dibujo/` (lectura en `src/app/editor/leerFigura.ts`; zonas en `src/motor/figura.ts`, volumen en `inflar.ts` y `dibujo3d.ts`, colocación de pie en `montaje.ts`, ADR-34; los ejemplos se regeneran con `scripts/generar_ejemplos.mjs`) |
| Fotos de las piezas | `herramientas/muestras.*` y `scripts/muestras.mjs` (`npm run muestras`): el mismo motor y visor dibujan cada opción y la guardan en `src/app/muestras/<campo>-<valor>.webp`. No forman parte de la web publicada; las imágenes sí. Hay que repetirlo si cambia la geometría de una pieza |
| Validación | `src/validacion/{config,inspeccionar}.ts` |
| Exportadores | `src/exportar/{malla,stl,tresmf,obj,formatos,numeros,proyecto}.ts` |
| Worker | `src/worker/{motor.worker,cliente,mensajes}.ts` |
| Visor | `src/visor/Visor.ts` (contorno de aristas de la malla, solo visual; incluye `captura()` para las miniaturas de «Mis diseños») |
| Almacén | `src/almacen/disenos.ts` (lógica pura: validar, guardar, listar, importar, límite de 60) y `navegador.ts` (IndexedDB con idb-keyval, respaldo en memoria) |
| Interfaz | `src/app/App.tsx` (rutas con hash), `inicio/` (portada), `inicio/` incluye «Mis diseños»; `editor/` (editor por pasos con guardado automático, se carga aparte con Three.js y el worker); `imprimir/` (guía «¡Vamos a imprimirlo!»). Rutas: `#/`, `#/crear/<plantilla>`, `#/diseno/<id>`, `#/imprimir`. Ver `docs/DESIGN.md` |
| Pruebas | `tests/` (Vitest), `e2e/` (Playwright), `scripts/validar_modelos.py` |

## 8. Despliegue

`vite build` → `dist/` → GitHub Actions (Pages oficial). `base` por variable de entorno. Rutas con hash. Ver ADR-08.
