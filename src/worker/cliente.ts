// PequeFábrica 3D. © David 2026. Diseñado por David OZC.
// Licencia CC BY-NC-ND 4.0 (Reconocimiento - NoComercial - SinObraDerivada). Uso gratuito en centros educativos.
/** Cliente del worker: peticiones con promesa y descarte de resultados obsoletos. */
import type { Formato } from '../exportar/formatos';
import type { Miniaturas } from '../motor/miniaturas';
import type { Plano } from '../motor/procesar';
import type { Informe, Malla, PartesColor, PiezaMontada } from '../motor/tipos';
import type { Peticion, Respuesta } from './mensajes';

export interface ResultadoMotor {
  parametros: Record<string, unknown>;
  malla: Malla;
  /** Solo a dos colores: base y decoración por separado. */
  partes?: PartesColor;
  informe: Informe;
  plano?: Plano;
  efectivos?: Record<string, number>;
  montaje?: PiezaMontada[];
  milisegundos: number;
}

type PeticionSinId = Peticion extends infer T ? (T extends { id: number } ? Omit<T, 'id'> : never) : never;

export class ClienteMotor {
  private worker = new Worker(new URL('./motor.worker.ts', import.meta.url), { type: 'module' });
  private siguienteId = 1;
  private ultimoProcesar = 0;
  private pendientes = new Map<number, { ok: (r: Respuesta) => void; ko: (e: Error) => void }>();
  readonly listo: Promise<void>;

  constructor() {
    let marcarListo!: () => void;
    this.listo = new Promise((r) => (marcarListo = r));
    this.worker.onmessage = (e: MessageEvent<Respuesta>) => {
      const r = e.data;
      if (r.tipo === 'listo') return marcarListo();
      const p = this.pendientes.get(r.id);
      if (!p) return;
      this.pendientes.delete(r.id);
      if (r.tipo === 'error') p.ko(new Error(r.mensaje));
      else p.ok(r);
    };
  }

  private enviar(p: PeticionSinId): Promise<Respuesta> {
    const id = this.siguienteId++;
    if (p.tipo === 'procesar') this.ultimoProcesar = id;
    return new Promise((ok, ko) => {
      this.pendientes.set(id, { ok, ko });
      this.worker.postMessage({ ...p, id } as Peticion);
    });
  }

  /** Devuelve null si mientras tanto se pidió un modelo más reciente. */
  async procesar(plantilla: string, parametros: Record<string, unknown>, dosColores = false): Promise<ResultadoMotor | null> {
    const pr = this.enviar({ tipo: 'procesar', plantilla, parametros, dosColores });
    const id = this.siguienteId - 1;
    const r = await pr;
    if (r.tipo !== 'resultado' || id !== this.ultimoProcesar) return null;
    return { parametros: r.parametros, malla: { posiciones: r.posiciones, indices: r.indices }, partes: r.partes, informe: r.informe, plano: r.plano, efectivos: r.efectivos, montaje: r.montaje, milisegundos: r.milisegundos };
  }

  async exportar(formato: Formato, nombre: string, color?: string, color2?: string): Promise<Blob> {
    const r = await this.enviar({ tipo: 'exportar', formato, nombre, color, color2 });
    if (r.tipo !== 'archivo') throw new Error('Respuesta inesperada del motor');
    return new Blob([r.bytes as Uint8Array<ArrayBuffer>], { type: r.mime });
  }

  private cacheMiniaturas: Promise<Miniaturas> | null = null;
  /** Contornos de formas e iconos para las tarjetas (se calculan una sola vez). */
  miniaturas(): Promise<Miniaturas> {
    return (this.cacheMiniaturas ??= this.enviar({ tipo: 'miniaturas' }).then((r) => {
      if (r.tipo !== 'miniaturas') throw new Error('Respuesta inesperada del motor');
      return r.miniaturas;
    }));
  }

  terminar() { this.worker.terminate(); }
}
