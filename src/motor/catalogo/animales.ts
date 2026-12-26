// PequeFábrica 3D. © David 2026. Diseñado por David OZC.
// Licencia CC BY-NC-ND 4.0 (Reconocimiento - NoComercial - SinObraDerivada). Uso gratuito en centros educativos.
/** Animales de tierra, aire y mar, y cosas de la playa. */
import { espiral, polar, veces, type Dibujo } from './base';

export const ANIMALES = {
  oso: ({ une, o, par, elipse, borde }) => une(o(0, -5, 39), par(o(29, 28, 16)))
    .subtract(une(par(o(30, 29, 7)), par(o(15, 5, 5.5)), borde(elipse(0, -20, 21, 16), 5.5))),
  panda: ({ une, o, par, elipse, trazo, borde }) => une(borde(o(0, -4, 42), 7), par(o(33, 32, 14)), par(elipse(16, 3, 9.5, 13, -28)).subtract(par(o(14.5, 5, 4))),
    elipse(0, -14, 8, 5.5), trazo(6, [[-10, -24], [0, -28], [10, -24]], true)),
  zorro: ({ une, o, par, poli, trazo }) => poli([[0, -46], [44, 4], [42, 46], [18, 26], [-18, 26], [-42, 46], [-44, 4]]).offset(2, 'Round', 2, 24)
    .subtract(une(par(o(17, 9, 5.2)), par(trazo(5.5, [[56, 2], [26, -3], [12, -18], [0, -24]], true)), par(poli([[36, 35], [35, 22], [26, 27]]).offset(1, 'Round', 2, 16)))),
  leon: ({ une, o, par, poli, trazo }) => une(une(...veces(12, (i) => { const [x, y] = polar(39, i * 30); return o(x, y, 12); }), o(0, 0, 38)).subtract(o(0, 0, 33)),
    o(0, 0, 27).subtract(une(par(o(11, 8, 4.8)), poli([[-7, 0], [7, 0], [0, -7]]), trazo(5, [[-11, -11], [0, -15], [11, -11]], true)))),
  elefante: ({ une, par, elipse, trazo, o, delante }) => delante(
    une(elipse(0, 12, 26, 29), trazo(16, [[0, -8], [0, -30], [9, -42], [24, -38]], true), par(trazo(7.5, [[14, -10], [27, -24]]))).subtract(par(o(12, 13, 4.8))),
    par(elipse(37, 16, 18, 27)), 5.5),
  mono: ({ une, o, par, elipse, trazo }) => {
    const cara = une(par(o(12, 9, 14)), elipse(0, -13, 24, 15));
    return une(o(0, 0, 45), par(o(47, 4, 15))).subtract(par(o(52, 4, 5.5))).subtract(cara.offset(5.5, 'Round', 2, 48).subtract(cara))
      .subtract(une(par(o(11, 8, 5)), trazo(5.5, [[-12, -14], [0, -19], [12, -14]], true)));
  },
  rana: ({ une, par, elipse, o, trazo }) => une(elipse(0, -10, 48, 31), par(o(25, 20, 18))).subtract(une(par(o(25, 21, 8)), trazo(6, [[-30, -10], [0, -25], [30, -10]], true), par(o(6, 2, 3.2)))),
  cerdo: ({ une, elipse, par, poli, o, borde }) => une(elipse(0, -5, 45, 38), par(poli([[14, 26], [42, 45], [42, 12]]).offset(2, 'Round', 2, 24)))
    .subtract(une(par(o(20, 11, 5)), borde(elipse(0, -13, 24, 18), 5.5), par(elipse(7.5, -13, 3.5, 5.5)))),
  vaca: ({ une, blando, par, elipse, trazo, o }) => une(blando([[0, 36], [20, 32], [25, 10], [22, -10], [29, -28], [18, -44], [0, -48], [-18, -44], [-29, -28], [-22, -10], [-25, 10], [-20, 32]]),
    par(trazo(9, [[14, 30], [28, 36], [31, 50]], true)), par(elipse(38, 15, 16, 8.5, -12)))
    .subtract(une(trazo(5.5, [[-34, -14], [0, -9], [34, -14]], true), par(o(10, -28, 4.8)), par(o(12, 12, 5)))),
  oveja: ({ une, o, elipse, caja, delante }) => delante(elipse(36, 10, 13, 18, 18).subtract(o(38, 15, 3.8)),
    une(...veces(9, (i) => { const [x, y] = polar(1, i * 40); return o(-10 + 27 * x, 8 + 18 * y, 14); }), elipse(-10, 8, 28, 20), caja(-24, -30, 9, 34, 3), caja(4, -30, 9, 34, 3))),
  koala: ({ une, elipse, par, o, trazo }) => une(elipse(0, -6, 33, 35), par(o(36, 22, 19))).subtract(une(par(o(38, 23, 8.5)), par(o(18, 5, 5)), elipse(0, -7, 9, 14), trazo(5, [[-9, -31], [0, -34], [9, -31]], true))),
  pollito: ({ une, elipse, trazo, par, o, poli }) => {
    const pico = poli([[-11, -5], [0, 2], [11, -5], [0, -14]]);
    return une(elipse(0, -4, 34, 37).subtract(une(par(o(14, 9, 5)), pico.offset(5, 'Round', 2, 24))), pico, trazo(7, [[0, 30], [0, 48]]), trazo(7, [[0, 30], [12, 43]]), trazo(7, [[0, 30], [-12, 43]]),
      par(elipse(38, -8, 9, 17, 24)), par(trazo(7.5, [[13, -36], [13, -50]])));
  },
  pato: ({ une, blando, o, elipse, trazo }) => une(blando([[-50, 10], [-32, 0], [-8, 2], [10, 6], [34, 2], [40, -20], [22, -40], [-20, -42], [-42, -24]]), o(16, 23, 23), elipse(43, 18, 13, 7.5))
    .subtract(une(o(21, 29, 5), trazo(6, [[-22, -10], [-8, -24], [12, -18]], true))),
  caracol: ({ une, o, trazo, delante }) => delante(une(trazo(13, [[-48, -38], [24, -38], [36, -26], [40, -4]], true), trazo(7, [[39, -4], [32, 16]]), trazo(7, [[41, -4], [52, 14]])),
    o(-8, 6, 37).subtract(trazo(6, espiral(-8, 6, 24, 5, 1.4, -60))), 5.5),
  serpiente: ({ trazo, elipse, une, o }) => une(trazo(14, [[-48, -36], [-10, -42], [28, -38], [36, -24], [18, -14], [-14, -10], [-28, 4], [-20, 22], [8, 28]], true), elipse(18, 30, 20, 13), trazo(6.5, [[36, 30], [50, 30]]))
    .subtract(o(24, 34, 4.5)),
  abeja: ({ une, elipse, trazo, o, poli }) => {
    const cuerpo = elipse(-2, -12, 40, 27);
    return une(cuerpo.subtract(une(...[-20, 0].map((x) => trazo(7, [[x - 2, 30], [x + 4, -12], [x - 2, -54]], true)), o(24, -7, 4.8))), poli([[-38, -6], [-54, -12], [-38, -18]]),
      une(elipse(-12, 30, 12, 21, 25), elipse(14, 32, 11, 19, -20)).subtract(cuerpo.offset(5.5, 'Round', 2, 48)), trazo(7, [[28, 6], [36, 22], [46, 24]], true));
  },
  mariquita: ({ une, o, trazo, par, delante }) => une(delante(
    o(0, -8, 37).subtract(une(trazo(6, [[0, 40], [0, -60]]), par(o(17, 7, 7)), par(o(17, -18, 7)))), o(0, 25, 18)), par(trazo(7, [[8, 40], [18, 52]])),
    par(trazo(7.5, [[32, 6], [48, 16]])), par(trazo(7.5, [[34, -10], [52, -10]])), par(trazo(7.5, [[28, -26], [44, -38]]))),
  murcielago: ({ une, elipse, par, poli, o }) => une(elipse(0, 0, 14, 23), par(poli([[2, 14], [13, 36], [14, 8]])),
    par(poli([[6, 10], [24, 30], [44, 26], [58, 4], [52, -20], [6, -16]]).subtract(une(o(46, -26, 12), o(24, -26, 12))))).subtract(par(o(6, 6, 3.8))),
} satisfies Record<string, Dibujo>;

export const MAR = {
  ballena: ({ une, blando, trazo, o }) => une(blando([[-50, -10], [-42, 12], [-16, 20], [10, 8], [32, 2], [38, -14], [16, -32], [-24, -36], [-44, -28]]), trazo(12, [[30, -6], [44, 12]]),
    blando([[44, 8], [28, 20], [24, 32], [42, 26], [58, 34], [58, 20]]), trazo(7, [[-20, 28], [-20, 38], [-34, 46]], true), trazo(7, [[-20, 38], [-6, 46]]))
    .subtract(une(o(-32, 2, 5), trazo(5.5, [[-56, -14], [-26, -14], [2, -26]], true))),
  tiburon: ({ une, blando, poli, o, trazo }) => une(blando([[-54, 2], [-32, 19], [0, 20], [28, 8], [44, 0], [28, -8], [0, -20], [-34, -16]]), poli([[-12, 14], [8, 46], [18, 8]]), poli([[32, 0], [58, 32], [50, 0], [58, -26]]), poli([[-14, -12], [8, -44], [12, -12]]))
    .subtract(une(o(-33, 7, 4.8), trazo(5.5, [[-14, 8], [-14, -8]]), trazo(5.5, [[0, 8], [0, -8]]), trazo(5.5, [[-56, -8], [-32, -5]]))),
  cangrejo: ({ une, elipse, par, trazo, o, poli }) => une(elipse(0, -14, 32, 22).subtract(trazo(5.5, [[-12, -13], [0, -19], [12, -13]], true)), par(trazo(7, [[10, 0], [11, 20]])), par(o(11, 22, 7.5)),
    par(trazo(9, [[26, -6], [42, 4], [40, 20]], true)), par(o(38, 30, 16).subtract(poli([[36, 30], [22, 52], [42, 52]]))), par(trazo(7.5, [[26, -22], [48, -22]])), par(trazo(7.5, [[20, -30], [38, -42]]))),
  estrellamar: ({ une, o, par, trazo, suaviza, estrella }) => suaviza(estrella(0, 0, 56, 0.48), 6, 8)
    .subtract(une(par(o(9, 5, 5)), trazo(5.5, [[-9, -9], [0, -13], [9, -9]], true), ...veces(5, (i) => { const [x, y] = polar(33, 90 + i * 72); return o(x, y, 4.5); }))),
  caballito: ({ une, trazo, elipse, o, poli }) => une(trazo(20, [[6, 26], [-6, 10], [0, -10]], true), elipse(4, 2, 17, 21), trazo(11, [[4, -14], [4, -32], [-6, -45], [-22, -40], [-18, -27]], true), elipse(10, 33, 18, 15), trazo(10, [[18, 30], [42, 20]]),
    poli([[-2, 42], [0, 58], [10, 49], [20, 58], [22, 42]]), poli([[-8, 20], [-32, 12], [-28, 0], [-32, -10], [-8, -8]])).subtract(une(o(15, 36, 4.8), trazo(5, [[6, 9], [28, 7]]), trazo(5, [[6, -5], [28, -7]]))),
  medusa: ({ une, o, caja, par, trazo }) => une(une(o(0, 12, 40).intersect(caja(0, 40, 100, 70)), caja(0, 5, 80, 12, 6)).subtract(une(par(o(13, 24, 5)), trazo(5.5, [[-8, 14], [0, 11], [8, 14]], true))),
    ...[-28, -9.5, 9.5, 28].map((x, i) => trazo(8, [[x, 2], [x + 4, -14], [x - 4, -30], [x + 2, i % 3 ? -50 : -42]], true))),
  concha: ({ une, o, trazo, caja, kit }) => une(
    une(...[34, 62, 90, 118, 146].map((g) => { const [x, y] = polar(62, g); return kit.CS.hull([o(x, y - 32, 15), o(0, -30, 6)]); }))
      .subtract(une(...[48, 76, 104, 132].map((g) => { const [a, b] = [polar(28, g), polar(90, g)]; return trazo(5.5, [[a[0], a[1] - 32], [b[0], b[1] - 32]]); }))),
    caja(0, -36, 34, 14, 4)),
  ancla: ({ une, o, caja, trazo, par, poli }) => une(o(0, 40, 13).subtract(o(0, 40, 5.5)), caja(0, -8, 10, 76), caja(0, 17, 44, 10, 4), trazo(10, [[-40, -12], [-30, -36], [0, -46], [30, -36], [40, -12]], true), par(poli([[27, -10], [53, -10], [41, 10]]))),
  velero: ({ une, poli, caja }) => une(poli([[-48, -22], [48, -22], [32, -46], [-32, -46]]), caja(0, 14, 7, 76), poli([[10, 48], [10, -13], [46, -13]]), poli([[-10, 34], [-10, -13], [-36, -13]])),
  faro: ({ une, poli, caja, par, trazo }) => une(poli([[-14, 16], [14, 16], [21, -42], [-21, -42]]).subtract(une(caja(0, 0, 60, 8, 0, 8), caja(0, -22, 60, 8, 0, 8))), caja(0, 20, 42, 8, 2), caja(0, 32, 20, 18), poli([[-18, 39], [18, 39], [0, 54]]),
    par(trazo(7.5, [[23, 36], [46, 46]])), par(trazo(7.5, [[26, 29], [48, 25]])), caja(0, -46, 62, 10, 3)),
  sombrilla: ({ une, o, caja, elipse, trazo, par }) => une(
    une(o(0, 2, 48).intersect(caja(0, 35, 120, 66)).subtract(une(elipse(0, 2, 13, 7), par(elipse(31, 2, 14, 7)), par(trazo(5.5, [[2, 58], [14, 36], [17, 0]], true)))), caja(0, -20, 8, 72)).rotate(18), elipse(16, -52, 36, 8)),
} satisfies Record<string, Dibujo>;
