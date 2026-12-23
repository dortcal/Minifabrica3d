// PequeFábrica 3D. © David 2026. Diseñado por David OZC.
// Licencia CC BY-NC-ND 4.0 (Reconocimiento - NoComercial - SinObraDerivada). Uso gratuito en centros educativos.
/** Registro de plantillas disponibles. Para añadir un proyecto, impórtalo y añádelo aquí. */
import { camiseta } from './camiseta';
import { dibujo } from './dibujo';
import { ficha } from './ficha';
import { figura } from './figura';
import { iman } from './iman';
import { llavero } from './llavero';
import { medalla } from './medalla';
import { muneco } from './muneco';
import { placa } from './placa';
import { trofeo } from './trofeo';
import type { Plantilla } from './tipos';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export const PLANTILLAS: Record<string, Plantilla<any>> = { llavero, iman, placa, camiseta, medalla, ficha, trofeo, muneco, figura, dibujo };
export type PlantillaId = 'llavero' | 'iman' | 'placa' | 'camiseta' | 'medalla' | 'ficha' | 'trofeo' | 'muneco' | 'figura' | 'dibujo';
