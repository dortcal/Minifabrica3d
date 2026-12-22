// PequeFábrica 3D. © David 2026. Diseñado por David OZC.
// Licencia CC BY-NC-ND 4.0 (Reconocimiento - NoComercial - SinObraDerivada). Uso gratuito en centros educativos.
/**
 * Exportador 3MF (núcleo del estándar, 3MF Core Specification, espacio de nombres 2015/02).
 * Paquete ZIP con: [Content_Types].xml, _rels/.rels y 3D/3dmodel.model.
 * Guarda la unidad (milímetros), el nombre y un color base. Validado con lib3mf en modo estricto.
 *
 * A dos colores (a3MFDosColores) el modelo lleva dos cuerpos (base y decoración), cada uno con su
 * color, agrupados en un único objeto con <components>. Así lo entiende cada laminador:
 * - Bambu Studio y OrcaSlicer: un objeto con dos partes. Además leen Metadata/model_settings.config,
 *   donde se asigna el filamento 1 a la base y el 2 a la decoración. El COLOR de cada filamento no se
 *   puede fijar desde aquí: sin Metadata/project_settings.config (que cambiaría la impresora y los
 *   perfiles del aula) OrcaSlicer crea el filamento 2 con un color automático parecido al 1.
 *   Por eso el nombre de cada parte lleva su número de filamento y la app pide elegir los colores.
 * - PrusaSlicer: carga las dos partes y pregunta si son «un objeto con varias partes»; al decir que sí,
 *   numera los extrusores 1 y 2 en ese orden.
 * - Cura: un grupo con dos piezas; se elige el extrusor de cada una.
 * Las dos partes no se solapan y juntas forman exactamente la pieza validada.
 */
import { strToU8, zipSync } from 'fflate';
import { APLICACION, DISENADO_POR } from '../creditos';
import { PARTES_POR_DEFECTO, type Malla, type NombresPartes, type PartesColor } from '../motor/tipos';

const escaparXml = (s: string) =>
  s.replace(/[<>&"']/g, (c) => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;', "'": '&apos;' })[c]!);

const num = (n: number) => {
  const r = Math.round(n * 1e5) / 1e5;
  return Object.is(r, -0) ? '0' : String(r);
};

const COLOR_POR_DEFECTO = '#FF7A1A';
const colorValido = (c: string | undefined, porDefecto = COLOR_POR_DEFECTO) =>
  (/^#[0-9a-fA-F]{6}$/.test(c ?? '') ? c! : porDefecto).toUpperCase();

function xmlMalla(malla: Malla): string {
  const { posiciones: v, indices: t } = malla;
  const partes: string[] = ['<mesh>\n    <vertices>'];
  for (let i = 0; i < v.length; i += 3) partes.push(`<vertex x="${num(v[i])}" y="${num(v[i + 1])}" z="${num(v[i + 2])}"/>`);
  partes.push('</vertices>\n    <triangles>');
  for (let i = 0; i < t.length; i += 3) partes.push(`<triangle v1="${t[i]}" v2="${t[i + 1]}" v3="${t[i + 2]}"/>`);
  partes.push('</triangles>\n   </mesh>');
  return partes.join('');
}

function modelo(nombre: string, recursos: string, build: string): string {
  return `<?xml version="1.0" encoding="UTF-8"?>
<model unit="millimeter" xml:lang="es-ES" xmlns="http://schemas.microsoft.com/3dmanufacturing/core/2015/02">
 <metadata name="Title">${nombre}</metadata>
 <metadata name="Application">${escaparXml(`${APLICACION} (${DISENADO_POR})`)}</metadata>
 <resources>
${recursos}
 </resources>
 <build>${build}</build>
</model>`;
}

function empaquetar(modeloXml: string, extra: Record<string, string> = {}): Uint8Array {
  const tipos = `<?xml version="1.0" encoding="UTF-8"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="model" ContentType="application/vnd.ms-package.3dmanufacturing-3dmodel+xml"/>${Object.keys(extra).length ? '<Default Extension="config" ContentType="text/xml"/>' : ''}</Types>`;
  const rels = `<?xml version="1.0" encoding="UTF-8"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Target="/3D/3dmodel.model" Id="rel0" Type="http://schemas.microsoft.com/3dmanufacturing/2013/01/3dmodel"/></Relationships>`;
  const archivos: Record<string, Uint8Array> = {
    '[Content_Types].xml': strToU8(tipos),
    '_rels/.rels': strToU8(rels),
    '3D/3dmodel.model': strToU8(modeloXml),
  };
  for (const [ruta, texto] of Object.entries(extra)) archivos[ruta] = strToU8(texto);
  return zipSync(archivos, { level: 6 });
}

export function a3MF(malla: Malla, opciones: { nombre?: string; color?: string } = {}): Uint8Array {
  const nombre = escaparXml(opciones.nombre ?? 'Mi diseño');
  const color = colorValido(opciones.color);
  return empaquetar(modelo(nombre, `  <basematerials id="1"><base name="Color" displaycolor="${color}FF"/></basematerials>
  <object id="2" type="model" name="${nombre}" pid="1" pindex="0">
   ${xmlMalla(malla)}
  </object>`, '<item objectid="2"/>'));
}

const conMayuscula = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/** 3MF a dos colores: un objeto con dos partes (base = filamento 1, decoración = filamento 2). */
export function a3MFDosColores(partes: PartesColor, opciones: { nombre?: string; color?: string; color2?: string; partes?: NombresPartes } = {}): Uint8Array {
  // El nombre de cada parte lleva su número de filamento para encontrarla en el laminador.
  const nombres = opciones.partes ?? PARTES_POR_DEFECTO;
  const parteBase = escaparXml(`${conMayuscula(nombres.base)} · filamento 1`);
  const parteDetalle = escaparXml(`${conMayuscula(nombres.detalle)} · filamento 2`);
  const nombre = escaparXml(opciones.nombre ?? 'Mi diseño');
  const c1 = colorValido(opciones.color);
  const c2 = colorValido(opciones.color2, '#2E3038');
  const recursos = `  <basematerials id="1"><base name="${parteBase}" displaycolor="${c1}FF"/><base name="${parteDetalle}" displaycolor="${c2}FF"/></basematerials>
  <object id="2" type="model" name="${parteBase}" pid="1" pindex="0">
   ${xmlMalla(partes.base)}
  </object>
  <object id="3" type="model" name="${parteDetalle}" pid="1" pindex="1">
   ${xmlMalla(partes.detalle)}
  </object>
  <object id="4" type="model" name="${nombre}">
   <components><component objectid="2"/><component objectid="3"/></components>
  </object>`;
  // Formato de Bambu Studio / OrcaSlicer para asignar filamento a cada parte. Los demás lo ignoran.
  const ajustes = `<?xml version="1.0" encoding="UTF-8"?>
<config>
  <object id="4">
    <metadata key="name" value="${nombre}"/>
    <metadata key="extruder" value="1"/>
    <part id="2" subtype="normal_part">
      <metadata key="name" value="${parteBase}"/>
      <metadata key="extruder" value="1"/>
    </part>
    <part id="3" subtype="normal_part">
      <metadata key="name" value="${parteDetalle}"/>
      <metadata key="extruder" value="2"/>
    </part>
  </object>
</config>
`;
  return empaquetar(modelo(nombre, recursos, '<item objectid="4"/>'), { 'Metadata/model_settings.config': ajustes });
}
