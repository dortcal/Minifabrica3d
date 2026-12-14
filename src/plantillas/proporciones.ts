// PequeFábrica 3D. © David 2026. Diseñado por David OZC.
// Licencia CC BY-NC-ND 4.0 (Reconocimiento - NoComercial - SinObraDerivada). Uso gratuito en centros educativos.
/**
 * Mantiene las formas «con dibujo» (corazón, estrella, nube…) en su proporción natural:
 * un corazón estirado a 60 × 22 mm deja de parecer un corazón.
 */
import { PROPORCION_NATURAL, type Forma } from '../motor/formas';

interface ConMedidas { forma: Forma; ancho: number; alto: number }

/** Factor de tamaño al pasar de una forma libre a una con proporción fija (compensa que llenan menos). */
const AUMENTO_AL_FIJAR = 1.1;

export function ajustarProporcion<P extends ConMedidas>(clave: string, p: P, anterior: P, iniciales: P): Partial<P> {
  const r = PROPORCION_NATURAL[p.forma];
  if (clave === 'forma') {
    if (r === null) {
      // Volver a una forma libre: si venía de una fija, se recuperan las medidas de partida de la plantilla.
      return PROPORCION_NATURAL[anterior.forma] === null ? {} : ({ ancho: iniciales.ancho, alto: iniciales.alto } as Partial<P>);
    }
    const lado = Math.sqrt(anterior.ancho * anterior.alto) * (PROPORCION_NATURAL[anterior.forma] === null ? AUMENTO_AL_FIJAR : 1);
    return { ancho: Math.round(lado * Math.sqrt(r)), alto: Math.round(lado / Math.sqrt(r)) } as Partial<P>;
  }
  if (r === null) return {};
  if (clave === 'ancho') return { alto: Math.round(p.ancho / r) } as Partial<P>;
  if (clave === 'alto') return { ancho: Math.round(p.alto * r) } as Partial<P>;
  return {};
}

/** Indica si la forma bloquea la proporción (para avisar en la interfaz). */
export const proporcionFija = (forma: Forma) => PROPORCION_NATURAL[forma] !== null;
