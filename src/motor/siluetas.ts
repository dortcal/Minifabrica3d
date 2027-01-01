// PequeFábrica 3D. © David 2026. Diseñado por David OZC.
// Licencia CC BY-NC-ND 4.0 (Reconocimiento - NoComercial - SinObraDerivada). Uso gratuito en centros educativos.
/**
 * Siluetas de base «con dibujo» (ADR-35). Requisitos de una base: una sola pieza, sin agujeros, sitio
 * ancho en el centro para el nombre y esquinas redondeadas (ni pinchan ni se rompen).
 */
import type { CrossSection } from 'manifold-3d';
import type { FormaDibujada } from './formas';
import type { Kit } from './kit';
import type { Vec2 } from './tipos';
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
    // ---- ADR-37 ----
    case 'cinta': return suaviza(une(caja(0, 5, 78, 50), par(poli([[30, -32], [62, -32], [50, -12], [62, 8], [30, 8]]))), 1.5, 1);
    case 'explosion': {
      // Puntas largas y cortas alternadas, como el «¡BUM!» de los tebeos.
      const largo = [50, 44, 49, 43, 50, 45, 48, 43, 50, 44, 48, 45];
      const pts = largo.flatMap((r, i): Vec2[] => {
        const a = ((i + 0.3) * Math.PI) / 6, b = a + Math.PI / 12;
        return [[1.35 * r * Math.cos(a), r * Math.sin(a)], [1.35 * 34 * Math.cos(b), 34 * Math.sin(b)]];
      });
      return suaviza(poli(pts), 1.2, 1);
    }
    case 'corona': return suaviza(une(
      poli([[-42, -36], [42, -36], [51, 24], [43, 27], [26, 8], [5, 38], [-5, 38], [-26, 8], [-43, 27], [-51, 24]]), o(0, 38, 8), par(o(48, 26, 8))), 1.5, 2);
    case 'diamante': return suaviza(poli([[-28, 36], [28, 36], [50, 10], [0, -44], [-50, 10]]), 3, 0.5);
    case 'trebol': return suaviza(une(...[[1, 1], [1, -1], [-1, 1], [-1, -1]].map(([x, y]) => o(21 * x, 21 * y + 6, 23)), o(0, 6, 15),
      trazo(9, [[0, 0], [3, -28], [12, -48]], true)), 1, 3);
    case 'sol': return suaviza(une(o(0, 0, 35), ...Array.from({ length: 12 }, (_, i) => poli([[28, -9], [51, 0], [28, 9]]).rotate(i * 30))), 1.5, 1.5);
    case 'seta': return suaviza(une(
      blando([[-50, -4], [-45, 24], [-24, 42], [0, 47], [24, 42], [45, 24], [50, -4], [36, -14], [0, -16], [-36, -14]]),
      blando([[-20, 0], [-19, -26], [-24, -42], [0, -47], [24, -42], [19, -26], [20, 0]])), 2, 3);
    case 'libro': return suaviza(par(poli([[-1, -28], [12, -32], [28, -33], [52, -29], [52, 33], [28, 37], [12, 36], [-1, 30]])), 1.5, 0.5);
    case 'mochila': return suaviza(une(caja(0, -6, 72, 82, 22), caja(0, 36, 30, 22, 9), par(caja(37, -22, 16, 36, 7))), 1.5, 2);
    case 'magdalena': return suaviza(une(
      poli([[-35, -4], [35, -4], [26, -46], [-26, -46]]), par(o(27, 2, 17)), caja(0, 2, 54, 30), par(o(14, 20, 17)), o(0, 30, 13), o(4, 46, 7)), 1.5, 2.5);
    case 'coche': return suaviza(une(
      caja(0, -6, 104, 30, 11), blando([[-36, 4], [-27, 27], [-14, 32], [8, 32], [20, 27], [36, 4]]), par(o(29, -20, 13))), 2, 3);
    case 'autobus': return suaviza(une(caja(0, 6, 104, 52, 10), par(o(30, -20, 11)), caja(53, 10, 7, 15, 3)), 1.5, 2);
    case 'cohete': return suaviza(une(
      blando([[-34, 17], [-10, 21], [18, 18], [40, 9], [54, 0], [40, -9], [18, -18], [-10, -21], [-34, -17], [-36, 0]]),
      poli([[-38, 13], [-14, 17], [-26, 34], [-46, 36]]), poli([[-38, -13], [-14, -17], [-26, -34], [-46, -36]]),
      poli([[-30, 11], [-48, 10], [-42, 5], [-58, 0], [-42, -5], [-48, -10], [-30, -11]])), 1.5, 2);
    case 'conejo': return suaviza(une(elipse(0, -10, 44, 36), par(elipse(20, 30, 12, 26, -10))), 1.5, 4);
    case 'perro': return suaviza(une(elipse(0, 0, 37, 40), caja(0, 26, 66, 20, 8), par(elipse(42, 6, 12, 32, 10))), 1.5, 3);
    case 'rana': return suaviza(une(elipse(0, -8, 50, 34), par(o(27, 24, 16))), 1.5, 4);
    case 'ballena': return suaviza(une(
      blando([[-52, -4], [-46, 20], [-22, 32], [6, 28], [28, 10], [40, 4], [42, -12], [28, -26], [0, -33], [-32, -30], [-48, -20]]),
      blando([[28, 6], [40, 14], [36, 28], [40, 38], [51, 31], [62, 36], [62, 24], [55, 14], [50, -6], [36, -14]])), 1.5, 4);
    case 'mariposa': return suaviza(une(
      par(blando([[4, 8], [22, 38], [44, 42], [54, 26], [46, 4], [30, -8], [4, -8]])), par(elipse(24, -18, 23, 20, -20)), caja(0, 0, 15, 76, 7.5),
      par(trazo(7, [[3, 32], [8, 44], [16, 50]], true))), 1, 3);
    case 'tortuga': return suaviza(une(
      blando([[-36, -14], [-34, 8], [-20, 26], [0, 32], [20, 26], [34, 8], [36, -14]]), caja(0, -14, 84, 12, 6), elipse(48, 2, 14, 12), caja(40, -8, 18, 14, 5),
      par(caja(22, -24, 17, 20, 7)), poli([[-38, -18], [-38, -6], [-54, -16]])), 1.5, 3);
    case 'dinosaurio': return suaviza(une(
      blando([[-36, -12], [-28, 16], [-4, 25], [20, 18], [33, -4], [28, -22], [0, -26], [-28, -24]]),
      trazo(18, [[18, 4], [33, 18], [35, 34]], true), elipse(41, 38, 16, 10.5, -8),
      blando([[-22, 10], [-42, -4], [-62, -2], [-46, -18], [-24, -24]]), caja(-18, -29, 18, 22, 6), caja(16, -29, 18, 22, 6)), 1.5, 4);
  }
}
