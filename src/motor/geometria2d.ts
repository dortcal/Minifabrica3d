// PequeFábrica 3D. © David 2026. Diseñado por David OZC.
// Licencia CC BY-NC-ND 4.0 (Reconocimiento - NoComercial - SinObraDerivada). Uso gratuito en centros educativos.
/** Utilidades de polígonos 2D puras (sin WASM): fáciles de probar. */
import type { Contorno, Vec2 } from './tipos';

export function areaConSigno(p: Contorno): number {
  let s = 0;
  for (let i = 0; i < p.length; i++) {
    const [x1, y1] = p[i];
    const [x2, y2] = p[(i + 1) % p.length];
    s += x1 * y2 - x2 * y1;
  }
  return s / 2;
}

export function puntoDentro(pt: Vec2, poly: Contorno): boolean {
  let dentro = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, yi] = poly[i];
    const [xj, yj] = poly[j];
    if (yi > pt[1] !== yj > pt[1] && pt[0] < ((xj - xi) * (pt[1] - yi)) / (yj - yi) + xi) dentro = !dentro;
  }
  return dentro;
}

/**
 * Normaliza la orientación de contornos de forma independiente de la fuente:
 * profundidad de anidamiento par → antihorario (relleno), impar → horario (hueco).
 * Necesario porque CrossSection usa la regla de relleno «Positive» y las fuentes TrueType y
 * PostScript orientan sus contornos de forma opuesta.
 */
export function normalizarOrientacion(contornos: Contorno[]): Contorno[] {
  const areas = contornos.map((c) => Math.abs(areaConSigno(c)));
  return contornos.map((p, i) => {
    let profundidad = 0;
    for (let j = 0; j < contornos.length; j++) {
      if (j !== i && areas[j] > areas[i] && puntoDentro(p[0], contornos[j])) profundidad++;
    }
    const antihorario = areaConSigno(p) > 0;
    return antihorario === (profundidad % 2 === 0) ? p : [...p].reverse();
  });
}

export interface ComandoTrazado {
  type: 'M' | 'L' | 'Q' | 'C' | 'Z';
  x?: number; y?: number; x1?: number; y1?: number; x2?: number; y2?: number;
}

/**
 * Convierte comandos de trazado (coordenadas de pantalla, y hacia abajo) en contornos
 * poligonales con y hacia arriba. Las curvas se subdividen según su longitud aproximada.
 */
export function aplanarTrazado(cmds: ComandoTrazado[], segmentoMm = 0.25): Contorno[] {
  const contornos: Contorno[] = [];
  let actual: Contorno = [];
  let x = 0, y = 0;
  const punto = (px: number, py: number) => actual.push([px, -py]);
  const cerrar = () => {
    if (actual.length > 2) {
      const a = actual[0], b = actual[actual.length - 1];
      if (Math.hypot(a[0] - b[0], a[1] - b[1]) < 1e-9) actual.pop();
      if (actual.length > 2) contornos.push(actual);
    }
    actual = [];
  };
  for (const c of cmds) {
    switch (c.type) {
      case 'M': cerrar(); x = c.x!; y = c.y!; punto(x, y); break;
      case 'L': x = c.x!; y = c.y!; punto(x, y); break;
      case 'Q':
      case 'C': {
        const largo = Math.hypot(c.x1! - x, c.y1! - y) + Math.hypot(c.x! - (c.x2 ?? c.x1!), c.y! - (c.y2 ?? c.y1!)) +
          (c.type === 'C' ? Math.hypot(c.x2! - c.x1!, c.y2! - c.y1!) : 0);
        const n = Math.min(24, Math.max(3, Math.ceil(largo / segmentoMm)));
        for (let i = 1; i <= n; i++) {
          const t = i / n, mt = 1 - t;
          if (c.type === 'Q') {
            punto(mt * mt * x + 2 * mt * t * c.x1! + t * t * c.x!, mt * mt * y + 2 * mt * t * c.y1! + t * t * c.y!);
          } else {
            punto(
              mt ** 3 * x + 3 * mt * mt * t * c.x1! + 3 * mt * t * t * c.x2! + t ** 3 * c.x!,
              mt ** 3 * y + 3 * mt * mt * t * c.y1! + 3 * mt * t * t * c.y2! + t ** 3 * c.y!,
            );
          }
        }
        x = c.x!; y = c.y!;
        break;
      }
      case 'Z': cerrar(); break;
    }
  }
  cerrar();
  return contornos;
}
