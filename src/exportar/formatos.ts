// PequeFábrica 3D. © David 2026. Diseñado por David OZC.
// Licencia CC BY-NC-ND 4.0 (Reconocimiento - NoComercial - SinObraDerivada). Uso gratuito en centros educativos.
/** Formatos en los que se puede descargar la pieza, con su tipo MIME. */
export const MIME = { '3mf': 'model/3mf', stl: 'model/stl', obj: 'model/obj' } as const;
export type Formato = keyof typeof MIME;
