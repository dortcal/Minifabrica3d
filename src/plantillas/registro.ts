/** Registro de plantillas disponibles. Para añadir un proyecto, impórtalo y añádelo aquí. */
import { iman } from './iman';
import { llavero } from './llavero';
import { placa } from './placa';
import type { Plantilla } from './tipos';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export const PLANTILLAS: Record<string, Plantilla<any>> = { llavero, iman, placa };
export type PlantillaId = 'llavero' | 'iman' | 'placa';
