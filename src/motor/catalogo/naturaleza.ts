// PequeFábrica 3D. © David 2026. Diseñado por David OZC.
// Licencia CC BY-NC-ND 4.0 (Reconocimiento - NoComercial - SinObraDerivada). Uso gratuito en centros educativos.
/** Dibujos de naturaleza y del espacio. */
import { polar, veces, type Dibujo } from './base';

export const NATURALEZA = {
  gota: ({ une, o, poli, trazo }) => une(o(0, -14, 32), poli([[-27.7, 2], [0, 50], [27.7, 2]])).subtract(trazo(7, [[-18, -12], [-14, -25], [-4, -32]], true)),
  trebol: ({ une, o, poli, trazo, delante }) => une(delante(trazo(8, [[0, -8], [3, -28], [16, -52]], true),
    une(...veces(4, (i) => une(o(-9, 31, 11.5), o(9, 31, 11.5), poli([[-19, 26], [19, 26], [0, 2]])).rotate(i * 90 + 45))), 5), o(0, 0, 12.3)),
  hoja: ({ une, blando, trazo, par }) => une(
    blando([[0, 50], [20, 28], [30, 2], [20, -24], [0, -36], [-20, -24], [-30, 2], [-20, 28]])
      .subtract(une(trazo(6, [[0, -40], [0, 28]]), par(trazo(5.5, [[0, -18], [16, -4]])), par(trazo(5.5, [[0, 2], [15, 16]])))),
    trazo(8, [[0, -31], [0, -52]]),
  ).rotate(-35),
  seta: ({ une, o, blando, caja }) => une(
    blando([[-48, 2], [-40, 26], [-18, 44], [18, 44], [40, 26], [48, 2], [34, -8], [0, -10], [-34, -8]]).subtract(une(o(0, 24, 9.5), o(-27, 10, 7.5), o(27, 10, 7.5))),
    caja(0, -33, 32, 34, 9).subtract(une(o(-7, -28, 3.8), o(7, -28, 3.8)))),
  cactus: ({ une, caja, trazo, poli }) => une(
    caja(0, 10, 25, 80, 12), trazo(13, [[0, -8], [-31, -8], [-31, 16]]), trazo(13, [[0, 6], [31, 6], [31, 30]]),
  ).subtract(une(trazo(5.5, [[0, 34], [0, 20]]), trazo(5.5, [[0, 4], [0, -12]]))).subtract(caja(0, -32, 60, 9)).add(poli([[-26, -29], [26, -29], [18, -54], [-18, -54]])),
  tulipan: ({ une, poli, elipse, trazo, par, blando }) => une(
    poli([[-27, 48], [-13, 30], [0, 50], [13, 30], [27, 48], [27, 16], [-27, 16]]), elipse(0, 17, 27, 21),
    trazo(8, [[0, 0], [0, -50]]), par(blando([[2, -48], [22, -36], [34, -8], [16, -20], [5, -34]]))),
  montana: ({ une, poli, trazo, delante, o }) => une(delante(
    poli([[-52, -36], [-12, 40], [26, -36]]).subtract(trazo(6, [[-40, 18], [-24, 8], [-15, 17], [-5, 6], [14, 20]])),
    poli([[0, -36], [30, 10], [56, -36]])), o(38, 32, 11)),
  volcan: ({ poli, trazo, par }) => poli([[-50, -46], [-17, 12], [17, 12], [50, -46]])
    .subtract([trazo(8, [[-7, 16], [-10, -16]]), trazo(8, [[8, 16], [11, -4]])].reduce((a, b) => a.add(b)))
    .add(trazo(8.5, [[0, 25], [0, 47]])).add(par(trazo(8.5, [[13, 24], [20, 34], [33, 34]], true))),
  palmera: ({ une, trazo, par, elipse }) => une(
    trazo(10, [[8, -44], [-3, -18], [0, 16]], true),
    par(trazo(9, [[0, 18], [14, 40], [30, 46]], true)), par(trazo(9, [[0, 18], [24, 26], [46, 14]], true)), par(trazo(9, [[0, 18], [18, 8], [26, -10]], true)),
    elipse(4, -47, 34, 8)),
  fugaz: ({ une, estrella, trazo }) => une(estrella(-17, -17, 34, 0.48).offset(1.5, 'Round', 2, 24),
    trazo(8.5, [[12, 12], [46, 46]]), trazo(8.5, [[-12, 24], [12, 48]]), trazo(8.5, [[24, -12], [48, 12]])),
  ovni: ({ une, o, elipse, trazo, par, delante }) => une(
    delante(elipse(0, 0, 52, 17), o(0, 14, 25)).subtract(une(o(0, -2, 5.5), par(o(27, 0, 5.5)))),
    par(trazo(8, [[20, -26], [30, -46]])), trazo(8, [[0, -29], [0, -48]])),
  astronauta: ({ une, o, caja, par, delante }) => delante(une(
    o(0, 14, 36).subtract(caja(0, 12, 54, 38, 17)).add(caja(0, 12, 40, 24, 11).subtract(par(o(8, 13, 4.5)))), par(caja(39, 13, 9, 22, 4))),
    caja(0, -34, 62, 32, 11).subtract(caja(0, -40, 22, 9, 2)), 5.5),
} satisfies Record<string, Dibujo>;

export const TIEMPO_LIBRE = {
  // ---------- Deporte ----------
  raqueta: ({ une, elipse, caja, trazo, o }) => {
    const red = une(...[-13, 0, 13].flatMap((d) => [trazo(5.5, [[d, -30], [d, 60]]), trazo(5.5, [[-40, 18 + d], [40, 18 + d]])]));
    return une(elipse(0, 18, 31, 35).subtract(elipse(0, 18, 24, 28)), red.intersect(elipse(0, 18, 27, 31)), caja(0, -34, 11, 40, 4)).rotate(-35).add(o(36, -24, 11));
  },
  bolo: ({ blando, trazo, une, o, delante }) => delante(
    o(26, -24, 23).subtract(une(o(20, -13, 4), o(32, -13, 4), o(27, -24, 4))),
    blando([[-20, 50], [-10, 44], [-9, 30], [-14, 16], [-9, 0], [-3, -18], [-6, -36], [-12, -47], [-28, -47], [-34, -36], [-37, -18], [-31, 0], [-26, 16], [-31, 30], [-30, 44]])
      .subtract(trazo(6, [[-44, 20], [4, 20]]))),
  diana: ({ une, o, trazo, delante }) => delante(
    une(trazo(8, [[0, 0], [42, 42]]), trazo(7.5, [[34, 34], [34, 52]]), trazo(7.5, [[34, 34], [52, 34]])),
    une(o(0, 0, 47).subtract(o(0, 0, 37)), o(0, 0, 28).subtract(o(0, 0, 17))), 6),
  silbato: ({ une, o, caja, trazo }) => une(o(16, -14, 29), caja(-18, 4, 60, 22, 3)).subtract(une(o(16, -14, 11), caja(-14, 14, 11, 16, 1)))
    .add(une(trazo(8, [[-14, 28], [-14, 44]]), trazo(8, [[-32, 26], [-42, 38]]), trazo(8, [[4, 26], [14, 38]]))),
  zapatilla: ({ une, blando, caja, trazo }) => une(
    blando([[-46, 26], [-32, 20], [-18, 32], [-8, 28], [8, 8], [32, 0], [48, -8], [50, -21], [0, -22], [-46, -21], [-48, 0]])
      .subtract(une(trazo(5.5, [[-16, 8], [0, 26]]), trazo(5.5, [[-2, -1], [14, 14]]), trazo(5.5, [[13, -8], [26, 6]]))),
    caja(0, -34, 102, 12, 6)),
  monopatin: ({ une, trazo, par, o, poli }) => une(trazo(11, [[-50, 20], [-36, 4], [36, 4], [50, 20]]), par(poli([[16, 2], [34, 2], [25, -14]])), par(o(25, -18, 14).subtract(o(25, -18, 4.5)))).rotate(14),
  bici: ({ une, par, o, trazo }) => une(par(o(30, -18, 21).subtract(o(30, -18, 13.5))),
    trazo(7, [[-30, -18], [-14, 14], [18, 14], [-2, -18], [-30, -18]]), trazo(7, [[-2, -18], [-18, 26]]), trazo(8, [[-28, 28], [-10, 28]]),
    trazo(7, [[30, -18], [16, 26], [29, 32]])),
  pesa: ({ une, par, caja }) => une(caja(0, 0, 108, 11, 4), par(caja(25, 0, 13, 64, 5)), par(caja(41, 0, 12, 42, 5))).rotate(28),
  // ---------- Juegos ----------
  puzle: ({ caja, o, une }) => une(caja(-6, -6, 66, 66, 5), o(-6, 34, 12), o(34, -6, 12)).subtract(une(o(-34, -6, 11), o(-6, -34, 11))),
  torre: ({ une, caja, poli, par }) => une(caja(0, 38, 60, 24, 2).subtract(par(caja(11, 47, 9, 14))), poli([[-18, 21], [18, 21], [22, -22], [-22, -22]]), caja(0, -36, 68, 18, 5)),
  peonza: ({ une, caja, poli }) => une(caja(0, 20, 88, 15, 7), poli([[-37, 7], [37, 7], [28, -10], [-28, -10]]), poli([[-22, -17], [22, -17], [4, -46], [-4, -46]]), caja(0, 36, 11, 24, 5)).rotate(12),
  cometa: ({ une, poli, trazo }) => une(poli([[0, 56], [38, 18], [0, -28], [-38, 18]]).subtract(une(trazo(6, [[0, 60], [0, -16]]), trazo(6, [[-44, 18], [44, 18]]))),
    trazo(9, [[0, -26], [11, -36], [-7, -46], [6, -58]], true)).rotate(-28),
  bloque: ({ une, caja, o }) => une(caja(0, -10, 100, 48, 5), ...[-31, 0, 31].map((x) => caja(x, 17, 19, 18, 3))).subtract(une(...[-31, 0, 31].map((x) => o(x, -10, 7)))),
  marcianito: ({ une, caja }) => {
    const filas = ['X.......X', 'XX.XXX.XX', '.XXXXXXX.', '.X..X..X.', 'XXXXXXXXX', 'X.XXXXX.X', '..XX.XX..', '.XX...XX.'];
    return une(...filas.flatMap((f, j) => [...f].flatMap((c, i) => (c === 'X' ? [caja((i - 4) * 11, (3.5 - j) * 11, 12, 12)] : []))));
  },
  // ---------- Música ----------
  guitarra: ({ une, o, caja }) => une(o(0, -28, 24), o(0, 0, 18), caja(0, -14, 30, 24, 4), caja(0, 32, 10, 44), caja(0, 58, 18, 17, 4))
    .subtract(une(o(0, -6, 8), caja(0, -34, 22, 6, 2))).rotate(-35),
  tambor: ({ une, caja, elipse, trazo, par, o }) => {
    const parche = elipse(0, 6, 42, 12);
    return une(parche, une(caja(0, -16, 84, 44), elipse(0, -38, 42, 11)).subtract(parche.offset(6, 'Round', 2, 48)).subtract(une(caja(0, 12, 100, 12), trazo(5.5, [[-46, -10], [-22, -42], [0, -16], [22, -42], [46, -10]]))),
      par(o(12, 32, 7)), par(trazo(7, [[12, 32], [36, 48]])));
  },
  microfono: ({ une, o, poli, trazo, caja }) => une(o(0, 30, 23).subtract(une(trazo(5, [[-30, 30], [30, 30]]), trazo(5, [[0, 60], [0, 0]]))), caja(0, 0, 34, 9, 3), poli([[-12, -10], [12, -10], [7, -58], [-7, -58]])).rotate(-32),
  auriculares: ({ une, trazo, par, caja }) => une(trazo(9, veces(13, (i) => { const [x, y] = polar(39, i * 15); return [x, y - 2]; })), par(caja(39, -22, 18, 42, 8)), par(caja(20.5, -22, 8, 32, 3.5))),
  piano: ({ caja, une }) => caja(0, 0, 100, 74, 6).subtract(une(...[-25, 0, 25].flatMap((x) => [caja(x, 14, 12, 52), caja(x, -20, 5.5, 60)]))),
  // ---------- Transportes ----------
  coche: ({ une, caja, poli, par, o }) => une(caja(0, -8, 104, 26, 9), poli([[-32, 0], [-20, 28], [18, 28], [36, 0]]))
    .subtract(une(poli([[-20, 6], [-13, 21], [-4, 21], [-4, 6]]), poli([[4, 6], [4, 21], [13, 21], [22, 6]]), par(o(28, -21, 19)))).add(par(o(28, -21, 13).subtract(o(28, -21, 4.5)))),
  autobus: ({ caja, une, par, o }) => caja(0, 6, 104, 62, 9).subtract(une(...[-36, -12, 12, 36].map((x) => caja(x, 16, 17, 19, 3)), par(o(26, -24, 18))))
    .add(par(o(26, -24, 12).subtract(o(26, -24, 4.5)))),
  tren: ({ une, caja, o, poli }) => {
    const ruedas = [-29, 0, 29];
    return une(caja(-14, 0, 62, 28, 8), caja(30, 12, 34, 52, 3).subtract(caja(30, 21, 19, 17, 2)), caja(0, -14, 94, 12), poli([[-34, 10], [-22, 10], [-18, 34], [-38, 34]]), o(-4, 14, 8), poli([[-44, -20], [-44, -8], [-60, -34], [-50, -34]]))
      .subtract(une(...ruedas.map((x) => o(x, -29, 16.5)))).add(une(...ruedas.map((x) => o(x, -29, 11.5).subtract(o(x, -29, 3.8)))));
  },
  avion: ({ une, elipse, par, poli }) => une(elipse(0, 2, 9.5, 52), par(poli([[0, 18], [52, -12], [52, -24], [0, -8]])), par(poli([[0, -32], [22, -46], [22, -54], [0, -46]]))).rotate(-40),
  helicoptero: ({ une, elipse, trazo, caja }) => une(elipse(-14, -6, 32, 23).subtract(elipse(-26, -2, 12, 11)), trazo(10, [[12, 0], [48, 8]]), trazo(7.5, [[48, -6], [48, 24]]), caja(-12, 20, 9, 16), caja(-12, 30, 88, 8, 4),
    trazo(8, [[-44, -42], [22, -42]]), trazo(7, [[-26, -24], [-28, -42]]), trazo(7, [[0, -24], [4, -42]])),
  tractor: ({ une, o, caja }) => {
    const [grande, chica] = [o(22, -22, 28), o(-33, -34, 16)];
    return une(caja(-20, -6, 54, 28, 4), caja(20, 24, 42, 40, 3).subtract(caja(20, 24, 26, 24, 2)), caja(-30, 18, 9, 28, 2)).subtract(une(grande, chica).offset(6, 'Round', 2, 48))
      .add(une(grande.subtract(o(22, -22, 11)), chica.subtract(o(-33, -34, 5.5))));
  },
  aerostatico: ({ une, o, poli, trazo, par, caja }) => une(une(o(0, 18, 34), poli([[-30, 2], [30, 2], [10, -26], [-10, -26]])).subtract(par(trazo(5.5, [[2, 58], [14, 38], [15, 14], [4, -32]], true))),
    par(trazo(6, [[8, -24], [8, -40]])), caja(0, -44, 25, 15, 4)),
} satisfies Record<string, Dibujo>;
