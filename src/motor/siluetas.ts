// PequeFábrica 3D. © David 2026. Diseñado por David OZC.
// Licencia CC BY-NC-ND 4.0 (Reconocimiento - NoComercial - SinObraDerivada). Uso gratuito en centros educativos.
/**
 * Siluetas de base «con dibujo» (ADR-35). Requisitos de una base: una sola pieza, sin agujeros, sitio
 * ancho en el centro para el nombre y esquinas redondeadas (ni pinchan ni se rompen).
 */
import type { CrossSection } from 'manifold-3d';
import type { FormaDibujada } from './formas';
import type { Kit } from './kit';
import { pinceles } from './trazos';

export function perfilSilueta(kit: Kit, id: FormaDibujada): CrossSection {
  const { une, o, elipse, caja, poli, blando, trazo, par, suaviza } = pinceles(kit);
  switch (id) {
    case 'bocadillo': return suaviza(une(caja(0, 6, 100, 62, 22), poli([[-30, -20], [-2, -20], [-34, -46]])), 2, 3);
    case 'hueso': return suaviza(une(caja(0, 0, 84, 40), ...[-1, 1].flatMap((s) => [o(s * 42, 14, 17), o(s * 42, -14, 17)])), 0.5, 5);
    case 'entrada': return suaviza(caja(0, 0, 100, 56, 5).subtract(par(o(50, 0, 9))), 2, 0.5);
    case 'etiqueta': return suaviza(poli([[-50, -14], [-50, 14], [-32, 30], [50, 30], [50, -30], [-32, -30]]), 4, 0.5);
    case 'octogono': return suaviza(kit.poligonoRegular(8, 50, Math.PI / 8), 4, 0.5);
    case 'flor': return suaviza(une(o(0, 0, 36), ...Array.from({ length: 8 }, (_, i) => {
      const a = ((i + 0.5) * Math.PI) / 4;
      return o(35 * Math.cos(a), 35 * Math.sin(a), 15);
    })), 0.5, 2);
    case 'gato': return suaviza(une(elipse(0, -6, 48, 39), par(poli([[45, 0], [41, 48], [8, 28]]))), 3, 4);
    case 'oso': return suaviza(une(elipse(0, -5, 46, 40), par(o(34, 30, 17))), 1, 4);
    case 'pez': return suaviza(une(elipse(-8, 0, 44, 30), blando([[28, 0], [44, 24], [56, 27], [50, 0], [56, -27], [44, -24]]), poli([[-22, 22], [2, 41], [16, 20]])), 2, 4);
    case 'manzana': return suaviza(une(
      blando([[0, 30], [22, 37], [43, 22], [44, -8], [28, -38], [12, -44], [0, -40], [-12, -44], [-28, -38], [-44, -8], [-43, 22], [-22, 37]]),
      trazo(10, [[0, 28], [1, 40], [4, 48]], true), poli([[0, 30], [4, 48], [14, 44], [14, 32]]), elipse(20, 46, 15, 8, 18)), 1.5, 3);
    case 'mando': return suaviza(une(caja(0, 5, 84, 56, 22), par(blando([[22, 24], [44, 26], [54, -4], [55, -30], [44, -38], [32, -26], [18, -10]]))), 2, 5);
    case 'fantasma': return suaviza(une(o(0, 12, 38), caja(0, -10, 76, 44), ...[-1, 0, 1].map((i) => o(i * 25.4, -32, 12.6))), 1, 3);
  }
}
