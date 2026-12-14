// Spike: motor geométrico Mini Fábrica 3D (manifold-3d + opentype.js)
import Module from 'manifold-3d';
import opentype from 'opentype.js';
import { zipSync, strToU8 } from 'fflate';
import fs from 'node:fs';

const w = await Module(); w.setup?.();
const { Manifold, CrossSection } = w;

// ---------- Texto -> contornos 2D (mm) ----------
function flattenPath(cmds, tol = 0.05) {
  const contours = []; let cur = [], x = 0, y = 0;
  const push = (px, py) => cur.push([px, -py]); // y de pantalla -> y arriba
  for (const c of cmds) {
    if (c.type === 'M') { if (cur.length > 2) contours.push(cur); cur = []; x = c.x; y = c.y; push(x, y); }
    else if (c.type === 'L') { x = c.x; y = c.y; push(x, y); }
    else if (c.type === 'Q' || c.type === 'C') {
      const n = 8;
      for (let i = 1; i <= n; i++) {
        const t = i / n, mt = 1 - t; let px, py;
        if (c.type === 'Q') { px = mt*mt*x + 2*mt*t*c.x1 + t*t*c.x; py = mt*mt*y + 2*mt*t*c.y1 + t*t*c.y; }
        else { px = mt**3*x + 3*mt*mt*t*c.x1 + 3*mt*t*t*c.x2 + t**3*c.x; py = mt**3*y + 3*mt*mt*t*c.y1 + 3*mt*t*t*c.y2 + t**3*c.y; }
        push(px, py);
      }
      x = c.x; y = c.y;
    } else if (c.type === 'Z') { if (cur.length > 2) contours.push(cur); cur = []; }
  }
  if (cur.length > 2) contours.push(cur);
  // quitar punto final duplicado
  return contours.map(p => { const a = p[0], b = p[p.length-1]; return (Math.hypot(a[0]-b[0], a[1]-b[1]) < 1e-9) ? p.slice(0,-1) : p; });
}
const area = p => { let s = 0; for (let i = 0; i < p.length; i++) { const [x1,y1] = p[i], [x2,y2] = p[(i+1)%p.length]; s += x1*y2 - x2*y1; } return s/2; };
function inside(pt, poly) { let c = false; for (let i = 0, j = poly.length-1; i < poly.length; j = i++) { const [xi,yi]=poly[i],[xj,yj]=poly[j]; if (((yi>pt[1])!==(yj>pt[1])) && pt[0] < (xj-xi)*(pt[1]-yi)/(yj-yi)+xi) c = !c; } return c; }
// Orientación robusta independiente de la fuente: profundidad de anidamiento par = CCW (relleno), impar = CW (hueco)
function normalize(contours) {
  return contours.map((p, i) => {
    const depth = contours.reduce((d, q, j) => d + (j !== i && Math.abs(area(q)) > Math.abs(area(p)) && inside(p[0], q) ? 1 : 0), 0);
    const ccw = area(p) > 0; const wantCcw = depth % 2 === 0;
    return ccw === wantCcw ? p : [...p].reverse();
  });
}
export function textSection(font, text, sizeMm) {
  const path = font.getPath(text, 0, 0, sizeMm);
  const cs = new CrossSection(normalize(flattenPath(path.commands)));
  return cs;
}
const center2 = cs => { const b = cs.bounds(); return cs.translate([-(b.min[0]+b.max[0])/2, -(b.min[1]+b.max[1])/2]); };

// ---------- Plantillas ----------
export function llavero({ text, font, width = 60, height = 22, thick = 3, relief = 1.2, mode = 'relieve', holeD = 5, ring = 3, textSize = 12 }) {
  const body = CrossSection.square([width - 2*4, height - 2*4], true).offset(4, 'Round', 2, 48); // rectángulo redondeado
  const tabR = holeD/2 + ring;
  const tabX = -width/2 - tabR + ring + 1;
  const tab = CrossSection.circle(tabR, 64).translate([tabX, 0]);
  const outline = CrossSection.hull([body, tab]);
  let solid = outline.extrude(thick);
  const hole = CrossSection.circle(holeD/2, 48).translate([tabX, 0]).extrude(thick + 2).translate([0,0,-1]);
  solid = solid.subtract(hole);
  let ts = center2(textSection(font, text, textSize));
  const tb = ts.bounds(); const avail = width - 8 - (tabR*2 - ring);
  const tw = tb.max[0]-tb.min[0]; if (tw > avail) ts = ts.scale([avail/tw, avail/tw]);
  ts = ts.translate([ (tabR - ring)/2 + 1, 0]);
  if (mode === 'relieve') solid = solid.add(ts.extrude(relief + 0.01).translate([0,0,thick-0.01]));
  else solid = solid.subtract(ts.extrude(relief + 1).translate([0,0,thick-relief]));
  return solid;
}
export function iman({ text, font, d = 50, thick = 4, relief = 1.2, magnetD = 10, magnetH = 2, clearance = 0.3, textSize = 14 }) {
  let solid = CrossSection.circle(d/2, 96).extrude(thick);
  const pocket = CrossSection.circle(magnetD/2 + clearance, 64).extrude(magnetH + clearance + 1).translate([0,0,-1]); // abierto por detrás
  solid = solid.subtract(pocket);
  let ts = center2(textSection(font, text, textSize));
  const b = ts.bounds(), tw = b.max[0]-b.min[0], avail = d*0.8; if (tw > avail) ts = ts.scale([avail/tw, avail/tw]);
  return solid.add(ts.extrude(relief + 0.01).translate([0,0,thick-0.01]));
}

// ---------- Exportadores ----------
export function toBinarySTL(m, name = 'MiniFabrica3D') {
  const mesh = m.getMesh(); const { vertProperties: v, triVerts: t, numProp } = mesh;
  const nt = t.length / 3; const buf = new ArrayBuffer(84 + 50*nt); const dv = new DataView(buf);
  const hdr = strToU8(`${name} units=mm`.slice(0, 80)); new Uint8Array(buf, 0, hdr.length).set(hdr);
  dv.setUint32(80, nt, true); let o = 84;
  for (let i = 0; i < nt; i++) {
    const p = [0,1,2].map(k => [0,1,2].map(a => v[t[3*i+k]*numProp + a]));
    const u = p[1].map((x,a)=>x-p[0][a]), q = p[2].map((x,a)=>x-p[0][a]);
    let n = [u[1]*q[2]-u[2]*q[1], u[2]*q[0]-u[0]*q[2], u[0]*q[1]-u[1]*q[0]]; const l = Math.hypot(...n) || 1; n = n.map(x=>x/l);
    for (const x of n) { dv.setFloat32(o, x, true); o += 4; }
    for (const pt of p) for (const x of pt) { dv.setFloat32(o, x, true); o += 4; }
    dv.setUint16(o, 0, true); o += 2;
  }
  return new Uint8Array(buf);
}
export function to3MF(m, name = 'Mi diseño', colorHex = '#FF7A00') {
  const { vertProperties: v, triVerts: t, numProp } = m.getMesh();
  const nv = v.length/numProp; let verts = '', tris = '';
  for (let i = 0; i < nv; i++) verts += `<vertex x="${+v[i*numProp].toFixed(5)}" y="${+v[i*numProp+1].toFixed(5)}" z="${+v[i*numProp+2].toFixed(5)}"/>`;
  for (let i = 0; i < t.length; i += 3) tris += `<triangle v1="${t[i]}" v2="${t[i+1]}" v3="${t[i+2]}"/>`;
  const esc = s => s.replace(/[<>&"]/g, c => ({'<':'&lt;','>':'&gt;','&':'&amp;','"':'&quot;'}[c]));
  const model = `<?xml version="1.0" encoding="UTF-8"?>
<model unit="millimeter" xml:lang="es-ES" xmlns="http://schemas.microsoft.com/3dmanufacturing/core/2015/02">
<metadata name="Title">${esc(name)}</metadata><metadata name="Application">Mini Fábrica 3D</metadata>
<resources><basematerials id="1"><base name="Color" displaycolor="${colorHex}FF"/></basematerials>
<object id="2" type="model" name="${esc(name)}" pid="1" pindex="0"><mesh><vertices>${verts}</vertices><triangles>${tris}</triangles></mesh></object></resources>
<build><item objectid="2"/></build></model>`;
  const ct = `<?xml version="1.0" encoding="UTF-8"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="model" ContentType="application/vnd.ms-package.3dmanufacturing-3dmodel+xml"/></Types>`;
  const rels = `<?xml version="1.0" encoding="UTF-8"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Target="/3D/3dmodel.model" Id="rel0" Type="http://schemas.microsoft.com/3dmanufacturing/2013/01/3dmodel"/></Relationships>`;
  return zipSync({ '[Content_Types].xml': strToU8(ct), '_rels/.rels': strToU8(rels), '3D/3dmodel.model': strToU8(model) });
}
export function report(m) {
  const b = m.boundingBox(); const parts = m.decompose();
  return { status: m.status(), tris: m.numTri(), volume_mm3: +m.volume().toFixed(1), genus: m.genus(), piezas: parts.length,
    size_mm: [0,1,2].map(a => +(b.max[a]-b.min[a]).toFixed(2)), zmin: +b.min[2].toFixed(3) };
}

if (process.argv[1].endsWith("geom.mjs")) {
const load = f => opentype.parse(fs.readFileSync(f).buffer);
const fredoka = load('node_modules/@fontsource/fredoka/files/fredoka-latin-700-normal.woff');
const baloo = load('node_modules/@fontsource/baloo-2/files/baloo-2-latin-800-normal.woff');
const cases = {
  llavero_relieve_LUCIA: llavero({ text: 'LUCÍA', font: fredoka }),
  llavero_grabado_Ñandú: llavero({ text: 'Ñandú', font: baloo, mode: 'grabado' }),
  llavero_nombre_largo: llavero({ text: 'Maximiliano', font: fredoka }),
  llavero_letras_con_huecos_BOA8: llavero({ text: 'BOA 8', font: baloo }),
  iman_HOLA: iman({ text: '¡Hola!', font: fredoka }),
};
const out = {};
for (const [k, m] of Object.entries(cases)) {
  const t0 = performance.now(); m.status(); out[k] = { ...report(m), ms: +(performance.now()-t0).toFixed(0) };
  fs.writeFileSync(`out/${k}.stl`, toBinarySTL(m, k)); fs.writeFileSync(`out/${k}.3mf`, to3MF(m, k));
}
console.log(JSON.stringify(out, null, 1));
}
