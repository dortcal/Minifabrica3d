// PequeFábrica 3D. © David 2026. Diseñado por David OZC.
// Licencia CC BY-NC-ND 4.0 (Reconocimiento - NoComercial - SinObraDerivada). Uso gratuito en centros educativos.
/** Comprobaciones de fabricabilidad sobre la pieza construida. Ver docs/PRINTABILITY_RULES.md */
import type { CrossSection } from 'manifold-3d';
import type { Aviso, Informe, Malla, Pieza } from '../motor/tipos';
import { CONFIG_POR_DEFECTO, type ConfigImpresion } from './config';

/**
 * Porcentaje del área de un perfil más fino que `grosor`, mediante apertura morfológica:
 * se erosiona grosor/2 y se vuelve a dilatar; lo que no reaparece es demasiado fino.
 */
export function porcentajeFino(perfil: CrossSection, grosor: number): number {
  if (perfil.isEmpty()) return 0;
  const area = perfil.area();
  if (area <= 0) return 0;
  const abierto = perfil.offset(-grosor / 2, 'Round').offset(grosor / 2, 'Round');
  return (100 * perfil.subtract(abierto).area()) / area;
}

export function triangulosDegenerados(malla: Malla, areaMin = 1e-10): number {
  const { posiciones: v, indices: t } = malla;
  let n = 0;
  for (let i = 0; i < t.length; i += 3) {
    const a = t[i] * 3, b = t[i + 1] * 3, c = t[i + 2] * 3;
    const ux = v[b] - v[a], uy = v[b + 1] - v[a + 1], uz = v[b + 2] - v[a + 2];
    const wx = v[c] - v[a], wy = v[c + 1] - v[a + 1], wz = v[c + 2] - v[a + 2];
    const cx = uy * wz - uz * wy, cy = uz * wx - ux * wz, cz = ux * wy - uy * wx;
    if (0.5 * Math.hypot(cx, cy, cz) < areaMin) n++;
  }
  return n;
}

export function inspeccionar(pieza: Pieza, malla: Malla, config: ConfigImpresion = CONFIG_POR_DEFECTO): Informe {
  const { solido } = pieza;
  const avisos: Aviso[] = [...pieza.avisos];
  const estado = solido.status();
  const volumen = estado === 'NoError' ? solido.volume() : 0;
  const caja = solido.boundingBox();
  const dim = solido.isEmpty()
    ? { x: 0, y: 0, z: 0 }
    : { x: caja.max[0] - caja.min[0], y: caja.max[1] - caja.min[1], z: caja.max[2] - caja.min[2] };
  const piezas = solido.isEmpty() ? 0 : solido.decompose().length;

  if (estado !== 'NoError' || volumen <= 0) {
    avisos.push({ codigo: 'B1_SOLIDO', gravedad: 'bloqueo', mensaje: 'Algo ha salido mal al construir tu pieza. Prueba a cambiar el texto o las medidas.', detalle: `Estado del motor: ${estado}` });
  }
  const esperadas = pieza.piezasEsperadas ?? 1;
  if (piezas > esperadas) {
    avisos.push({ codigo: 'B2_SUELTAS', gravedad: 'bloqueo', mensaje: 'Hay una parte suelta flotando. ¡Se caería al imprimir!', detalle: `${piezas} piezas separadas (se esperaba ${esperadas}).` });
  }
  const { cama } = config;
  if (dim.x > cama.x || dim.y > cama.y || dim.z > cama.z) {
    avisos.push({ codigo: 'B3_CAMA', gravedad: 'bloqueo', mensaje: 'Tu diseño es más grande que la impresora.', detalle: `Pieza ${dim.x.toFixed(1)} × ${dim.y.toFixed(1)} × ${dim.z.toFixed(1)} mm; impresora ${cama.x} × ${cama.y} × ${cama.z} mm.` });
  }
  if (!solido.isEmpty() && Math.abs(caja.min[2]) > 1e-6) {
    avisos.push({ codigo: 'B4_APOYO', gravedad: 'bloqueo', mensaje: 'La pieza no está apoyada en la base.', detalle: `z mínima = ${caja.min[2]}` });
  }
  const degenerados = triangulosDegenerados(malla);
  if (degenerados > 0) {
    avisos.push({ codigo: 'B5_DEGENERADOS', gravedad: 'bloqueo', mensaje: 'La pieza tiene un error interno. Prueba a cambiar algo.', detalle: `${degenerados} triángulos sin área.` });
  }

  for (const d of pieza.detalles) {
    const pct = porcentajeFino(d.perfil, config.grosorMinimoDetalle);
    if (pct > config.porcentajeFinoAviso) {
      avisos.push({ codigo: 'A1_FINO', gravedad: 'aviso',
        mensaje: d.nombre === 'texto'
          ? 'Algunas partes de las letras son muy finas y pueden salir mal. Haz las letras más grandes o prueba otro tipo de letra.'
          : 'Algunas partes del dibujo son muy finas y pueden salir mal. Haz el dibujo más grande.',
        detalle: `${pct.toFixed(1)} % del ${d.nombre} mide menos de ${config.grosorMinimoDetalle} mm de ancho.` });
    }
  }
  if (!solido.isEmpty() && Math.min(dim.x, dim.y) < config.ladoMinimo) {
    avisos.push({ codigo: 'A8_PEQUENA', gravedad: 'aviso', mensaje: 'Es una pieza muy pequeña: costará despegarla de la impresora.' });
  }
  if (volumen > config.volumenGrande) {
    avisos.push({ codigo: 'A9_GRANDE', gravedad: 'info', mensaje: 'Es una pieza grande: tardará bastante en imprimirse.', detalle: `${(volumen / 1000).toFixed(1)} cm³ de material.` });
  }

  return {
    imprimible: !avisos.some((a) => a.gravedad === 'bloqueo'),
    avisos,
    dimensiones: { x: redondear(dim.x), y: redondear(dim.y), z: redondear(dim.z) },
    volumenMm3: redondear(volumen),
    triangulos: malla.indices.length / 3,
    piezas,
    agujeros: estado === 'NoError' && !solido.isEmpty() ? solido.genus() : 0,
  };
}

const redondear = (n: number) => Math.round(n * 100) / 100;
