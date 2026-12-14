// PequeFábrica 3D. © David 2026. Diseñado por David OZC.
// Licencia CC BY-NC-ND 4.0 (Reconocimiento - NoComercial - SinObraDerivada). Uso gratuito en centros educativos.
/**
 * PequeFábrica 3D — © David 2026. Diseñado por David OZC.
 * Licencia Creative Commons Reconocimiento-NoComercial-SinObraDerivada 4.0 Internacional (CC BY-NC-ND 4.0).
 * Uso gratuito en centros educativos. https://creativecommons.org/licenses/by-nc-nd/4.0/deed.es
 *
 * Nombre, autoría y licencia en un solo sitio: la interfaz, los archivos exportados, la consola
 * del navegador y la cabecera del código compilado los leen de aquí.
 */
export const APLICACION = 'PequeFábrica 3D';
export const APLICACION_ASCII = 'PequeFabrica 3D';
export const AUTOR = 'David OZC';
export const ANIO = 2026;
export const DERECHOS = `© David ${ANIO}`;
export const USO = 'Uso gratuito en centros educativos.';
export const DISENADO_POR = `Diseñado por ${AUTOR}`;
export const LICENCIA = {
  codigo: 'CC BY-NC-ND 4.0',
  spdx: 'CC-BY-NC-ND-4.0',
  nombre: 'Reconocimiento - NoComercial - SinObraDerivada 4.0 Internacional',
  url: 'https://creativecommons.org/licenses/by-nc-nd/4.0/deed.es',
} as const;

/** Aviso de una línea (cabecera del código compilado, consola, metadatos). */
export const AVISO_LICENCIA =
  `${APLICACION} ${DERECHOS}. ${DISENADO_POR}. Licencia ${LICENCIA.codigo} (${LICENCIA.nombre}). ${USO} ${LICENCIA.url}`;
