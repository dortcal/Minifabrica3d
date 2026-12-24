// PequeFábrica 3D. © David 2026. Diseñado por David OZC.
// Licencia CC BY-NC-ND 4.0 (Reconocimiento - NoComercial - SinObraDerivada). Uso gratuito en centros educativos.
/**
 * Dibujos para decorar (ADR-35): propios, hechos con código, en un cuadro de unas 100 unidades.
 *
 * Se imprimen a unos 14 mm, así que 1 unidad son 0,14 mm. Por eso ningún trazo ni hueco baja de 7
 * unidades, y las partes sueltas están a menos de 12: el muñeco que lleva el dibujo en las manos las une
 * con su borde.
 */
import type { CrossSection } from 'manifold-3d';
import type { IconoCatalogo, IconoDibujado } from './formas';
import type { Kit } from './kit';
import { pinceles } from './trazos';
import { mesa, polar, veces, type Dibujo } from './catalogo/base';
import { ANIMALES, MAR } from './catalogo/animales';
import { NATURALEZA, TIEMPO_LIBRE } from './catalogo/naturaleza';
import { COLE, COMIDA, FANTASIA } from './catalogo/objetos';

/** Los demás dibujos, por temas. El tipo obliga a que estén todos los de motor/formas.ts. */
const CATALOGO: Record<IconoCatalogo, Dibujo> = { ...NATURALEZA, ...ANIMALES, ...MAR, ...TIEMPO_LIBRE, ...COLE, ...COMIDA, ...FANTASIA };

export function perfilDibujado(kit: Kit, id: IconoDibujado): CrossSection {
  const { une, o, elipse, caja, poli, blando, trazo, par } = pinceles(kit);
  switch (id) {
    // ---------- Cielo y naturaleza ----------
    case 'diamante': return poli([[-28, 38], [28, 38], [50, 12], [0, -46], [-50, 12]])
      .subtract(une(trazo(7, [[-50, 12], [50, 12]]), trazo(7, [[-17, 12], [0, -46]]), trazo(7, [[17, 12], [0, -46]]), trazo(7, [[-17, 12], [0, 40], [17, 12]])));
    case 'fuego': return blando([[4, 50], [10, 30], [28, 14], [36, -12], [26, -38], [0, -48], [-26, -38], [-36, -14], [-28, 8], [-18, 0], [-10, 24]])
      .subtract(blando([[2, 4], [10, -10], [16, -24], [10, -36], [0, -39], [-10, -36], [-16, -24], [-8, -12]]));
    case 'sol': return une(o(0, 0, 25), ...veces(8, (i) => trazo(9, [polar(36, i * 45), polar(46, i * 45)])));
    case 'nube': return une(o(-26, -6, 20), o(2, 8, 27), o(29, -5, 19), caja(1, -16, 76, 20, 10));
    case 'arcoiris': {
      const arcos = une(...[46, 31, 16].map((r) => o(0, -14, r + 4.5).subtract(o(0, -14, r - 4.5)))).subtract(caja(0, -64, 120, 100));
      return une(arcos, ...[-1, 1].flatMap((s) => [o(s * 41, -20, 10), o(s * 27, -20, 12), o(s * 15, -21, 8)]));
    }
    case 'planeta': {
      const aro = elipse(0, 0, 52, 17, 20).subtract(elipse(0, 0, 40, 8, 20));
      const delante = aro.subtract(poli([[-60, -18], [60, 26], [60, 60], [-60, 60]]));
      const bola = o(0, 0, 30);
      return une(bola.subtract(delante.offset(5, 'Round', 2, 32)), aro.subtract(o(0, 0, 35)), delante);
    }
    case 'copo': return une(...veces(6, (i) => une(
      trazo(8, [[0, 0], [0, 46]]), trazo(8, [[-14, 40], [0, 26], [14, 40]]),
    ).rotate(i * 60)), o(0, 0, 10));
    // ---------- Animales ----------
    case 'gato': return une(elipse(0, -8, 44, 36), par(poli([[43, 0], [40, 46], [8, 26]]).offset(2, 'Round', 2, 24))).subtract(une(
      par(elipse(18, -3, 6, 8)), poli([[-7, -17], [7, -17], [0, -25]]).offset(1, 'Round', 2, 16),
      par(trazo(4.5, [[30, -18], [50, -14]])), par(trazo(4.5, [[30, -26], [47, -30]])),
    ));
    case 'perro': {
      const cara = blando([[0, 40], [24, 34], [30, 6], [27, -24], [14, -44], [0, -47], [-14, -44], [-27, -24], [-30, 6], [-24, 34]]);
      const oreja = blando([[22, 40], [38, 38], [50, 14], [48, -14], [38, -18], [32, 0], [28, 20]]);
      return une(cara.subtract(par(oreja.offset(5, 'Round', 2, 32))), par(oreja))
        .subtract(une(par(o(11, 8, 6)), elipse(0, -14, 11, 7.5), trazo(5, [[0, -16], [0, -29]]), trazo(5, [[-10, -31], [0, -29], [10, -31]], true)));
    }
    case 'conejo': return une(elipse(0, -20, 34, 28), par(elipse(16, 24, 11, 29, -10))).subtract(une(
      par(elipse(17, 26, 4, 17, -10)), par(elipse(13, -14, 5, 7)), elipse(0, -25, 6, 4.5), trazo(4.5, [[-9, -35], [0, -31], [9, -35]], true),
    ));
    case 'huella': return une(blando([[0, 6], [17, -4], [30, -24], [22, -40], [0, -36], [-22, -40], [-30, -24], [-17, -4]]),
      par(elipse(14, 32, 10.5, 15, -6)), par(elipse(38, 10, 9.5, 14, -24)));
    case 'pez': return une(elipse(-8, 0, 38, 26), blando([[26, 0], [40, 20], [52, 24], [46, 0], [52, -24], [40, -20]]), poli([[-20, 20], [2, 38], [12, 18]]))
      .subtract(une(o(-28, 7, 6), trazo(6, [[-14, 20], [-8, 0], [-14, -20]], true), trazo(6, [[6, 12], [11, 0], [6, -12]], true)));
    case 'mariposa': return une(
      par(blando([[6, 6], [18, 34], [40, 42], [50, 28], [42, 8], [22, -2]]).subtract(o(33, 25, 8))),
      par(blando([[6, 0], [26, -4], [38, -18], [32, -38], [18, -40], [8, -20]]).subtract(o(23, -22, 7))),
      elipse(0, -4, 7, 30), par(trazo(6, [[2, 22], [8, 38], [15, 46]], true)));
    case 'tortuga': {
      const concha = o(-4, 2, 30);
      const placas = kit.poligonoRegular(6, 13, 0).translate([-4, 2]);
      const juntas = une(placas.offset(3, 'Round', 2, 24).subtract(placas.offset(-3, 'Round', 2, 24)),
        ...veces(6, (i) => { const [a, b] = [polar(14, i * 60), polar(34, i * 60)]; return trazo(6, [[a[0] - 4, a[1] + 2], [b[0] - 4, b[1] + 2]]); }));
      return une(concha.subtract(juntas.intersect(o(-4, 2, 25.5))), elipse(38, 2, 14, 11).subtract(o(42, 6, 3.6)), poli([[-30, 6], [-48, 2], [-30, -4]]).offset(1, 'Round', 2, 16),
        elipse(18, 30, 9, 13, -35), elipse(18, -26, 9, 13, 35), elipse(-26, 28, 8, 12, 35), elipse(-26, -24, 8, 12, -35));
    }
    case 'dinosaurio': return une(
      blando([[-50, -22], [-30, -14], [-16, 6], [2, 12], [10, 26], [14, 42], [30, 47], [47, 40], [48, 27], [34, 23], [28, 12], [28, -8], [20, -24], [-4, -30], [-26, -28]]),
      caja(-9, -34, 13, 24, 4), caja(13, -34, 13, 24, 4), trazo(7, [[26, 6], [38, 2]]),
      poli([[-36, -14], [-38, 4], [-22, 0]]), poli([[-25, -3], [-20, 20], [-4, 10]]), poli([[-8, 7], [-4, 34], [12, 30]]),
    ).subtract(o(28, 37, 4));
    case 'pulpo': return une(elipse(0, 16, 31, 31), ...[-1, 1].flatMap((s) => [
      trazo(11, [[s * 24, 0], [s * 30, -16], [s * 44, -18]], true), trazo(11, [[s * 17, -6], [s * 20, -30], [s * 36, -38]], true), trazo(11, [[s * 6, -8], [s * 6, -30], [s * 12, -44]], true),
    ])).subtract(une(par(o(12, 16, 7)), trazo(5, [[-10, 0], [0, -4], [10, 0]], true)));
    case 'buho': return une(blando([[0, 32], [18, 34], [34, 46], [36, 10], [32, -28], [16, -45], [0, -48], [-16, -45], [-32, -28], [-36, 10], [-34, 46], [-18, 34]]))
      .subtract(une(par(o(15, 14, 13.5)), poli([[-6, 2], [6, 2], [0, -9]]), par(trazo(5, [[6, -22], [13, -28], [20, -22]], true)), trazo(5, [[-7, -33], [0, -39], [7, -33]], true)))
      .add(par(o(15, 14, 6.5)));
    // ---------- Deporte y juegos ----------
    case 'baloncesto': return o(0, 0, 48).subtract(une(trazo(6.5, [[-50, 0], [50, 0]]), trazo(6.5, [[0, -50], [0, 50]]),
      par(trazo(6.5, [[38, 44], [21, 22], [16, 0], [21, -22], [38, -44]], true))));
    case 'medalla': return une(poli([[-30, 50], [-10, 50], [4, 16], [-14, 16]]), poli([[30, 50], [10, 50], [-4, 16], [14, 16]]),
      o(0, -18, 31).subtract(o(0, -18, 24)), kit.perfilEstrella(5, 0.5, 17).translate([0, -18]));
    case 'mando': return une(caja(0, 6, 80, 42, 20), par(blando([[20, 20], [42, 22], [50, -4], [50, -28], [40, -34], [30, -22], [16, -10]])))
      .subtract(une(caja(-21, 7, 22, 7.5, 1), caja(-21, 7, 7.5, 22, 1), o(16, 1, 5.5), o(28, 13, 5.5)));
    case 'dado': return caja(0, 0, 84, 84, 16).subtract(une(o(0, 0, 8.5), ...[-1, 1].flatMap((x) => [-1, 1].map((y) => o(x * 23, y * 23, 8.5)))));
    // ---------- Ciencia, cole y música ----------
    case 'cohete': return une(
      blando([[0, 50], [13, 34], [18, 10], [15, -14], [10, -22], [-10, -22], [-15, -14], [-18, 10], [-13, 34]]).subtract(o(0, 14, 8)),
      par(poli([[14, -2], [32, -18], [32, -34], [12, -20]])), blando([[-8, -30], [0, -28], [8, -30], [5, -42], [0, -50], [-5, -42]]));
    case 'engranaje': return une(o(0, 0, 34), ...veces(8, (i) => poli([[-9, 28], [9, 28], [7, 48], [-7, 48]]).rotate(i * 45))).subtract(o(0, 0, 14));
    case 'bombilla': return une(
      o(0, 16, 32).add(poli([[-24, -4], [24, -4], [13, -24], [-13, -24]])).subtract(trazo(6, [[-9, -26], [-9, 0], [-14, 12], [-4, 8], [4, 8], [14, 12], [9, 0], [9, -26]])),
      caja(0, -33, 30, 8, 4), caja(0, -45, 20, 8, 4));
    case 'lapiz': return une(caja(0, 40, 26, 14, 5), caja(0, 6, 26, 42).subtract(caja(0, 4, 6, 30, 2)),
      poli([[-13, -15], [13, -15], [0, -50]]).subtract(trazo(5, [[-20, -32], [20, -32]]))).rotate(-35);
    case 'libro': return par(blando([[4, 26], [20, 34], [40, 33], [48, 30], [48, 0], [48, -28], [30, -26], [14, -28], [4, -36], [4, 0]])
      .subtract(une(trazo(5.5, [[15, 17], [37, 19]]), trazo(5.5, [[15, 2], [37, 4]]), trazo(5.5, [[15, -13], [37, -11]])))).add(caja(0, -34, 14, 7, 2));
    case 'nota': return une(elipse(-24, -34, 17, 13, 20), elipse(26, -24, 17, 13, 20), caja(-11.5, 2, 8, 72), caja(38.5, 12, 8, 72), poli([[-15.5, 38], [42.5, 48], [42.5, 28], [-15.5, 18]]));
    // ---------- Comida y fiestas ----------
    case 'helado': return une(o(-15, 14, 17), o(15, 14, 17), o(0, 33, 17), o(0, 14, 10), poli([[-27, -2], [27, -2], [0, -50]])
      .subtract(une(trazo(5, [[-20, -4], [10, -34]]), trazo(5, [[20, -4], [-10, -34]]))), caja(0, 0, 62, 9, 4));
    case 'pizza': return une(trazo(14, [[-42, 34], [0, 43], [42, 34]], true), poli([[-38, 22], [0, 30], [38, 22], [0, -50]])
      .subtract(une(o(-13, 13, 7), o(13, 11, 7), o(0, -13, 7))));
    case 'magdalena': return une(blando([[-38, -2], [-40, 10], [-28, 18], [-24, 30], [-8, 34], [0, 40], [8, 34], [24, 30], [28, 18], [40, 10], [38, -2], [0, -5]]), o(0, 43, 8),
      poli([[-32, -11], [32, -11], [23, -48], [-23, -48]]).subtract(une(trazo(5.5, [[0, -4], [0, -54]]), par(trazo(5.5, [[17, -4], [12, -54]])))));
    case 'regalo': return une(caja(0, 11, 92, 20, 3), caja(0, -24, 80, 44, 3)).subtract(une(caja(0, -10, 14, 90), caja(0, -1.5, 100, 6)))
      .add(caja(0, -10, 6, 72)).add(par(blando([[0, 22], [8, 38], [22, 46], [32, 38], [26, 24]]).subtract(elipse(18, 33, 7, 4.5, 25))));
    case 'calabaza': return une(par(elipse(23, -8, 24, 32)), elipse(0, -8, 24, 35), trazo(11, [[0, 24], [2, 36], [10, 44]], true))
      .subtract(une(par(poli([[8, 0], [28, 0], [18, 15]])), poli([[-30, -12], [-18, -17], [-11, -11], [-4, -18], [4, -18], [11, -11], [18, -17], [30, -12], [18, -31], [-18, -31]])));
    case 'fantasma': return une(o(0, 14, 34), caja(0, -10, 68, 48), ...[-1, 0, 1].map((i) => o(i * 23, -34, 11)))
      .subtract(une(par(elipse(12, 16, 6.5, 9)), elipse(0, -5, 7, 8)));
    case 'arbol': return une(poli([[0, 40], [22, 12], [-22, 12]]), poli([[0, 24], [32, -12], [-32, -12]]), poli([[0, 2], [42, -36], [-42, -36]]), caja(0, -42, 14, 16), kit.perfilEstrella(5, 0.5, 12).translate([0, 42]))
      .subtract(une(o(-6, 14, 4.5), o(9, -4, 4.5), o(-14, -23, 5), o(15, -25, 5)));
    default: return CATALOGO[id](mesa(kit));
  }
}
