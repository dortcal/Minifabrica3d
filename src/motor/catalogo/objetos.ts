// PequeFábrica 3D. © David 2026. Diseñado por David OZC.
// Licencia CC BY-NC-ND 4.0 (Reconocimiento - NoComercial - SinObraDerivada). Uso gratuito en centros educativos.
/** Cosas del cole y la ciencia, comida, fiestas y fantasía. */
import { espiral, polar, veces, type Dibujo } from './base';

export const COLE = {
  mochila: ({ une, caja, trazo, par, borde }) => une(caja(0, -10, 66, 76, 20).subtract(une(borde(caja(0, -26, 46, 28, 7), 6), trazo(6, [[-40, 6], [-10, 6]]), trazo(6, [[40, 6], [10, 6]]))),
    trazo(8.5, [[-13, 24], [-12, 42], [12, 42], [13, 24]], true), par(caja(36, -22, 13, 34, 5))),
  tijeras: ({ une, trazo, par, elipse, o }) => une(par(trazo(10, [[-15, -18], [14, 48]])), par(elipse(20, -33, 17, 18).subtract(elipse(20, -33, 9.5, 10.5)))).subtract(o(0, 15, 3.8)),
  paleta: ({ une, elipse, o }) => elipse(0, 0, 52, 40).subtract(une(elipse(22, -18, 11, 8, 20), o(-32, 4, 7.5), o(-15, 22, 7.5), o(9, 24, 7.5), o(32, 11, 7.5), o(-20, -19, 7.5))),
  matraz: ({ une, caja, poli, o, suaviza }) => {
    const vidrio = une(suaviza(poli([[-12, 14], [12, 14], [46, -46], [-46, -46]]), 5, 0.5), caja(0, 26, 24, 40));
    const dentro = vidrio.offset(-7, 'Round', 2, 48).add(caja(0, 40, 10, 40));
    return une(vidrio.subtract(dentro), dentro.intersect(caja(0, -40, 120, 44))).subtract(une(o(-10, -30, 5.5), o(12, -34, 4.5))).add(une(caja(-12, 47, 14, 8, 3), caja(12, 47, 14, 8, 3)));
  },
  imanU: ({ une, o, caja, par }) => une(o(0, -8, 42).subtract(o(0, -8, 20)).intersect(caja(0, -38, 100, 62)), par(caja(31, 8, 22, 32)), par(caja(31, 39, 22, 16))).rotate(-25),
  lupa: ({ une, o, trazo }) => une(o(-10, 12, 36).subtract(o(-10, 12, 26)), trazo(14, [[20, -18], [42, -40]]), trazo(7, [[-25, 14], [-20, 23], [-11, 27]], true)),
  microscopio: ({ une, caja, trazo }) => une(caja(4, -46, 74, 11, 4), trazo(11, [[4, 28], [28, 16], [32, -12], [14, -42]], true), caja(-6, 18, 17, 50, 4, -20), caja(5, 48, 24, 9, 3, -20), caja(-14, -23, 44, 8.5, 3)),
  atomo: ({ une, elipse, o }) => une(o(0, 0, 9), ...veces(3, (i) => elipse(0, 0, 52, 20).subtract(elipse(0, 0, 45, 13)).rotate(i * 60 + 90))),
  reloj: ({ une, o, trazo, par, elipse }) => une(o(0, -4, 38).subtract(o(0, -4, 30)), trazo(7.5, [[0, 14], [0, -4], [13, -4]]), par(elipse(30, 36, 15, 10, -40)), par(trazo(9, [[24, -32], [33, -47]]))),
  birrete: ({ une, poli, trazo, o }) => une(poli([[0, 40], [56, 17], [0, -6], [-56, 17]]), poli([[-29, -2], [0, -14], [29, -2], [29, -26], [15, -34], [-15, -34], [-29, -26]]), trazo(7, [[45, 16], [45, -20]]), o(45, -26, 8)),
  ordenador: ({ une, caja, trazo }) => une(caja(0, 13, 84, 62, 7).subtract(caja(0, 13, 68, 46, 3)), trazo(7, [[-13, 25], [-24, 13], [-13, 1]]), trazo(7, [[13, 25], [24, 13], [13, 1]]), trazo(7, [[-3.5, 1], [3.5, 25]]), caja(0, -31, 110, 13, 6)),
  calculadora: ({ une, caja }) => caja(0, 0, 70, 100, 10).subtract(une(caja(0, 30, 48, 17, 3), ...[-18, 0, 18].flatMap((x) => [4, -14, -32].map((y) => caja(x, y, 10.5, 10.5, 2))))),
} satisfies Record<string, Dibujo>;

export const COMIDA = {
  manzana: ({ une, blando, trazo, elipse, o, delante }) => delante(une(trazo(7.5, [[0, 20], [4, 42]]), elipse(20, 42, 15, 8, 22)),
    blando([[0, 20], [16, 27], [36, 20], [42, -2], [32, -32], [14, -47], [0, -43], [-14, -47], [-32, -32], [-42, -2], [-36, 20], [-16, 27]]).subtract(une(o(48, 0, 14), trazo(6.5, [[-27, 6], [-26, -12]]))), 5),
  platano: ({ blando, trazo }) => blando([[-44, 44], [-32, 44], [-26, 18], [-8, -2], [20, -12], [46, -8], [52, -18], [28, -40], [-8, -38], [-36, -16], [-46, 14]]).subtract(trazo(5.5, [[-36, 18], [-22, -10], [4, -25], [32, -26]], true)),
  cerezas: ({ une, o, trazo, elipse }) => une(o(-24, -28, 20), o(24, -22, 20), trazo(7, [[-22, -14], [-10, 16], [6, 42]], true), trazo(7, [[24, -8], [18, 20], [6, 42]], true), elipse(28, 42, 20, 10, -8))
    .subtract(une(trazo(6, [[-34, -26], [-30, -36]]), trazo(6, [[14, -20], [18, -30]]))),
  fresa: ({ une, blando, elipse, par, trazo, delante }) => delante(une(par(elipse(17, 32, 17, 7.5, -18)), trazo(8.5, [[0, 30], [0, 48]]), elipse(0, 25, 8, 10)),
    blando([[0, 26], [26, 28], [40, 10], [28, -22], [0, -50], [-28, -22], [-40, 10], [-26, 28]]).subtract(une(elipse(0, 2, 4, 5.5), par(elipse(20, 4, 4, 5.5)), par(elipse(11, -14, 4, 5.5)), elipse(0, -31, 4, 5.5))), 5),
  sandia: ({ une, o, caja, elipse, par, borde }) => {
    const abajo = caja(0, -44, 130, 100);
    return une(borde(o(0, 18, 54), 9).intersect(abajo), o(0, 18, 38.5).intersect(abajo).subtract(une(elipse(0, -8, 4, 6), par(elipse(18, -5, 4, 6, 25))))).rotate(22);
  },
  pina: ({ une, elipse, trazo, par }) => une(elipse(0, -18, 31, 35).subtract(une(...[-19, 19].flatMap((d) => [trazo(5.5, [[-50, -18 + d - 50], [50, -18 + d + 50]]), trazo(5.5, [[-50, -18 + d + 50], [50, -18 + d - 50]])]))),
    elipse(0, 35, 8.5, 19), par(elipse(14, 30, 7.5, 18, -34))),
  zanahoria: ({ une, blando, trazo, elipse, par }) => une(blando([[0, 20], [15, 17], [16, 0], [9, -24], [0, -54], [-9, -24], [-16, 0], [-15, 17]]).subtract(une(trazo(5.5, [[-22, 2], [-4, 2]]), trazo(5.5, [[22, -10], [4, -10]]), trazo(5.5, [[-22, -23], [-3, -23]]))),
    elipse(0, 36, 7.5, 18), par(elipse(14, 32, 7.5, 17, -34))).rotate(-32),
  hamburguesa: ({ une, elipse, caja, trazo }) => une(elipse(0, 13, 49, 34).intersect(caja(0, 40, 120, 54)).subtract(une(elipse(0, 34, 6, 3.8), elipse(-22, 26, 6, 3.8, 20), elipse(22, 26, 6, 3.8, -20))),
    trazo(8, veces(9, (i) => [-46 + i * 11.5, i % 2 ? -1 : 4]), true), caja(0, -17, 100, 12, 6), caja(0, -38, 94, 17, 8)),
  donut: ({ une, o, trazo }) => o(0, 0, 50).subtract(une(o(0, 0, 15), ...veces(7, (i) => { const [x, y] = polar(32, i * 51.4 + 10); const [dx, dy] = polar(5, i * 97); return trazo(6, [[x - dx, y - dy], [x + dx, y + dy]]); }))),
  piruleta: ({ une, o, trazo, caja, par, poli }) => une(o(0, 20, 33).subtract(trazo(6, espiral(0, 20, 25, 3, 1.6, 200))), caja(0, -32, 9, 44, 3), par(poli([[0, -24], [19, -14], [19, -34]]))),
  palomitas: ({ une, o, poli, trazo, par }) => une(une(o(-25, 14, 13), o(25, 14, 13), o(0, 16, 16), o(-13, 32, 14), o(14, 32, 14)).subtract(une(o(-13, 30, 4.5), o(15, 31, 4.5), o(0, 14, 4.5))),
    poli([[-34, 5], [34, 5], [24, -50], [-24, -50]]).subtract(par(trazo(7, [[13, 12], [9, -58]])))).subtract(trazo(6, [[-60, 5], [60, 5]])),
  huevo: ({ une, blando, o, trazo }) => une(blando([[-4, 42], [22, 36], [36, 18], [50, 2], [40, -22], [16, -28], [0, -42], [-26, -36], [-34, -14], [-50, 4], [-40, 28], [-22, 30]]).subtract(o(2, 2, 24)), o(2, 2, 18).subtract(trazo(5.5, [[-6, 4], [0, 11]]))),
} satisfies Record<string, Dibujo>;

export const FANTASIA = {
  globos: ({ une, elipse, trazo, poli }) => une(elipse(-25, 22, 20, 25), elipse(25, 26, 20, 25), poli([[-25, 0], [-32, -8], [-18, -8]]), poli([[25, 4], [18, -4], [32, -4]]), trazo(7, [[-25, -4], [-14, -28], [0, -50]], true), trazo(7, [[25, 0], [16, -26], [0, -50]], true))
    .subtract(une(trazo(6, [[-34, 26], [-29, 34]]), trazo(6, [[16, 30], [21, 38]]))),
  tarta: ({ une, caja, elipse, trazo }) => une(caja(0, -32, 96, 34, 5).subtract(trazo(6, veces(9, (i) => [-56 + i * 14, i % 2 ? -34 : -24]), true)), caja(0, -5, 68, 24, 5),
    ...[-21, 0, 21].flatMap((x) => [caja(x, 13, 8, 18), elipse(x, 37, 5.5, 9)])),
  campana: ({ une, blando, trazo, o, delante }) => une(delante(blando([[0, 40], [18, 34], [26, 10], [31, -12], [46, -28], [0, -30], [-46, -28], [-31, -12], [-26, 10], [-18, 34]]), o(0, -36, 13), 5.5), o(0, 44, 9)).subtract(trazo(6, [[-50, -10], [50, -10]])),
  baston: ({ trazo, une }) => trazo(17, [[-14, -46], [-14, 16], [-8, 34], [8, 40], [22, 32], [25, 14]], true)
    .subtract(une(...[-34, -15, 4].map((y) => trazo(6, [[-30, y - 9], [2, y + 9]])), trazo(6, [[-26, 34], [6, 22]]), trazo(6, [[6, 24], [18, 52]]))),
  nieve: ({ une, o, caja, trazo, par }) => une(o(0, -28, 27), o(0, 10, 19), caja(0, 28, 44, 8, 3), caja(0, 40, 26, 22, 2), par(trazo(7, [[20, -20], [46, 2]])))
    .subtract(une(par(o(7, 15, 3.8)), trazo(6, [[-26, -5], [0, -9], [26, -5]], true), o(0, -22, 4.5), o(0, -37, 4.5))),
  sombrero: ({ une, elipse, poli, caja }) => une(elipse(0, -36, 56, 12), poli([[-34, -32], [-15, 18], [2, 46], [28, 52], [13, 24], [32, -32]]).offset(1, 'Round', 2, 24)).subtract(caja(0, -14, 90, 12)).add(caja(0, -14, 22, 20, 3).subtract(caja(0, -14, 8, 7))),
  castillo: ({ une, par, caja, poli, o }) => une(par(caja(36, -18, 26, 64).subtract(caja(36, -4, 8, 13, 4))), par(poli([[19, 20], [53, 20], [36, 52]])), caja(0, -22, 50, 56).subtract(une(caja(0, 4, 9, 14), par(caja(18, 4, 9, 14)))))
    .subtract(une(caja(0, -42, 18, 22), o(0, -31, 9))),
  varita: ({ estrella, trazo, une }) => une(estrella(16, 16, 38, 0.48).offset(1.5, 'Round', 2, 24), trazo(10, [[-46, -46], [10, 10]]).subtract(trazo(6, [[-38, -24], [-24, -38]]))),
  unicornio: ({ blando, poli, trazo, o, une }) => une(blando([[-46, -20], [-38, -34], [-20, -30], [-2, -18], [0, -48], [44, -48], [42, -8], [30, 22], [10, 34], [-10, 24], [-26, 2]]), poli([[8, 28], [16, 50], [26, 24]]), poli([[-24, 4], [-42, 54], [0, 26]]))
    .subtract(une(trazo(5.5, [[20, 32], [26, 8], [22, -16], [26, -54]], true), o(-3, 8, 4.8), o(-34, -21, 3.8), trazo(5.5, [[-46, 24], [-16, 40]]))),
} satisfies Record<string, Dibujo>;
