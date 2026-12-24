// PequeFábrica 3D. © David 2026. Diseñado por David OZC.
// Licencia CC BY-NC-ND 4.0 (Reconocimiento - NoComercial - SinObraDerivada). Uso gratuito en centros educativos.
/** Monta un muñeco con las piezas elegidas y separa lo que va del segundo color. */
import type { CrossSection, Manifold } from 'manifold-3d';
import type { Kit } from '../kit';
import type { Partes, Taller } from './base';
import { construirCabeza, construirCara, construirOrejas } from './cabeza';
import type { PiezasMuneco } from './catalogo';
import { construirBrazos, construirCuerpo, construirEspalda, type Objeto } from './cuerpo';
import { construirGorro, construirPeinado } from './tocados';

export type { Objeto } from './cuerpo';

/** Dibujo del pecho dado por la plantilla: recibe el sitio que hay y devuelve el perfil centrado. */
export type DibujoPecho = (sitio: { ancho: number; alto: number }) => CrossSection;

export interface OpcionesMuneco extends PiezasMuneco {
  /** Altura hasta la coronilla (mm). Orejas, pelo y gorro sobresalen por encima. */
  altura: number;
  dibujoPecho?: DibujoPecho;
  objeto?: Objeto | null;
  /** Aro arriba para colgarlo. */
  anilla: boolean;
}

export interface MunecoHecho {
  solido: Manifold;
  /** Lo que se imprime con el segundo color (ya dentro del sólido). */
  detalle: Manifold;
  /** Cara y pecho vistos de frente, para comprobar que no hay trazos demasiado finos. */
  perfil: CrossSection;
}

/** Medidas comunes de un muñeco de `altura` mm. */
export function tallerMuneco(kit: Kit, altura: number): Taller {
  return { kit, H: altura, R: 0.27 * altura, relieve: Math.min(1.2, Math.max(0.8, 0.014 * altura)), trazo: Math.max(1, 0.014 * altura) };
}

export function construirMuneco(kit: Kit, o: OpcionesMuneco): MunecoHecho {
  const { M } = kit;
  const t = tallerMuneco(kit, o.altura);
  const cabeza = construirCabeza(t, o.cabeza);
  const cuerpo = construirCuerpo(t, o.cuerpo);
  const cara = construirCara(t, o, cabeza);
  // El lazo y los auriculares dejan ver todo el pelo; los demás gorros tapan la parte de arriba.
  const tapado = o.gorro !== 'ninguno' && o.gorro !== 'lazo' && o.gorro !== 'auriculares' && o.gorro !== 'corona';
  const partes: Partes[] = [
    cuerpo, cara,
    construirOrejas(t, o.orejas, cabeza),
    construirPeinado(t, o.peinado, cabeza, tapado || o.gorro === 'corona'),
    construirGorro(t, o.gorro, cabeza),
    construirBrazos(t, o.brazos, cuerpo, o.objeto ?? null),
    construirEspalda(t, o.espalda, cuerpo),
  ];
  let perfil = cara.perfil;
  if (o.dibujoPecho && o.brazos !== 'sujeta') {
    const { z, ancho, alto } = cuerpo.pecho;
    const dibujo = o.dibujoPecho({ ancho, alto });
    if (!dibujo.isEmpty()) {
      partes.push({ detalle: [kit.parcheDePie(dibujo.translate([0, z]), cuerpo.tronco(t.relieve), cuerpo.tronco(-0.8))] });
      perfil = kit.CS.union([perfil, dibujo.translate([0, z - 2 * o.altura])]);
    }
  }
  const junta = (clave: keyof Partes): Manifold[] => partes.flatMap((p) => p[clave] ?? []);
  const encima = junta('encima');
  let detalle = M.union(junta('detalle'));
  if (encima.length) detalle = detalle.subtract(M.union(encima));
  let solido = M.union([cabeza.cuerpo(0), ...junta('figura'), ...encima, detalle]);
  // Donde dos superficies casi se tocan pueden quedar burbujas cerradas de centésimas de milímetro.
  const trozos = solido.decompose();
  if (trozos.length > 1) solido = M.union(trozos.filter((m) => Math.abs(m.volume()) > 0.5));
  if (o.anilla) solido = solido.add(construirAnilla(t, solido));
  return { solido, detalle, perfil };
}

/** Aro vertical en lo más alto del centro de la cabeza (o del gorro). El agujero acaba en punta. */
function construirAnilla(t: Taller, solido: Manifold): Manifold {
  const { kit } = t;
  const [DENTRO, BORDE, GROSOR] = [2.2, 2.6, 4];
  const r = DENTRO + BORDE;
  const columna = solido.intersect(kit.extruir(kit.circulo(1.5), 1000));
  const z = columna.boundingBox().max[2] + r - 1.6;
  const gota = kit.CS.hull([kit.circulo(DENTRO), kit.CS.square([0.6, 0.6], true).translate([0, DENTRO * Math.SQRT2 - 0.3])]);
  const aro = kit.CS.union([kit.circulo(r), kit.CS.square([2 * r * Math.SQRT1_2, r + 6]).translate([-r * Math.SQRT1_2, -r - 6])]).subtract(gota);
  return kit.placaDePie(aro.translate([0, z]), GROSOR);
}

