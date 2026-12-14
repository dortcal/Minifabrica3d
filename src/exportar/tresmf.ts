// PequeFábrica 3D. © David 2026. Diseñado por David OZC.
// Licencia CC BY-NC-ND 4.0 (Reconocimiento - NoComercial - SinObraDerivada). Uso gratuito en centros educativos.
/**
 * Exportador 3MF (núcleo del estándar, 3MF Core Specification, espacio de nombres 2015/02).
 * Paquete ZIP con: [Content_Types].xml, _rels/.rels y 3D/3dmodel.model.
 * Guarda la unidad (milímetros), el nombre y un color base. Validado con lib3mf en modo estricto.
 */
import { strToU8, zipSync } from 'fflate';
import { APLICACION, DISENADO_POR } from '../creditos';
import type { Malla } from '../motor/tipos';

const escaparXml = (s: string) =>
  s.replace(/[<>&"']/g, (c) => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;', "'": '&apos;' })[c]!);

const num = (n: number) => {
  const r = Math.round(n * 1e5) / 1e5;
  return Object.is(r, -0) ? '0' : String(r);
};

export function a3MF(malla: Malla, opciones: { nombre?: string; color?: string } = {}): Uint8Array {
  const nombre = escaparXml(opciones.nombre ?? 'Mi diseño');
  const color = /^#[0-9a-fA-F]{6}$/.test(opciones.color ?? '') ? opciones.color!.toUpperCase() : '#FF7A1A';
  const { posiciones: v, indices: t } = malla;
  const partes: string[] = [];
  partes.push(`<?xml version="1.0" encoding="UTF-8"?>
<model unit="millimeter" xml:lang="es-ES" xmlns="http://schemas.microsoft.com/3dmanufacturing/core/2015/02">
 <metadata name="Title">${nombre}</metadata>
 <metadata name="Application">${escaparXml(`${APLICACION} (${DISENADO_POR})`)}</metadata>
 <resources>
  <basematerials id="1"><base name="Color" displaycolor="${color}FF"/></basematerials>
  <object id="2" type="model" name="${nombre}" pid="1" pindex="0">
   <mesh>
    <vertices>`);
  for (let i = 0; i < v.length; i += 3) partes.push(`<vertex x="${num(v[i])}" y="${num(v[i + 1])}" z="${num(v[i + 2])}"/>`);
  partes.push('</vertices>\n    <triangles>');
  for (let i = 0; i < t.length; i += 3) partes.push(`<triangle v1="${t[i]}" v2="${t[i + 1]}" v3="${t[i + 2]}"/>`);
  partes.push(`</triangles>
   </mesh>
  </object>
 </resources>
 <build><item objectid="2"/></build>
</model>`);

  const tipos = `<?xml version="1.0" encoding="UTF-8"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="model" ContentType="application/vnd.ms-package.3dmanufacturing-3dmodel+xml"/></Types>`;
  const rels = `<?xml version="1.0" encoding="UTF-8"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Target="/3D/3dmodel.model" Id="rel0" Type="http://schemas.microsoft.com/3dmanufacturing/2013/01/3dmodel"/></Relationships>`;

  return zipSync({
    '[Content_Types].xml': strToU8(tipos),
    '_rels/.rels': strToU8(rels),
    '3D/3dmodel.model': strToU8(partes.join('')),
  }, { level: 6 });
}
