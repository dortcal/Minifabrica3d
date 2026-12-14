import Module from 'manifold-3d'; import opentype from 'opentype.js'; import fs from 'node:fs';
import { textSection } from './geom.mjs';
const w = await Module(); w.setup?.(); const { CrossSection } = w;
const font = opentype.parse(fs.readFileSync('node_modules/@fontsource/fredoka/files/fredoka-latin-700-normal.woff').buffer);
// Detección de zonas finas: apertura morfológica (erosión t/2 + dilatación t/2). Lo que desaparece es más fino que t.
for (const size of [4, 6, 8, 12]) {
  const cs = textSection(font, 'Lucía', size); const t = 0.8; // 2 perímetros de boquilla 0.4
  const opened = cs.offset(-t/2, 'Round').offset(t/2, 'Round');
  const lost = cs.subtract(opened).area(); const pct = 100*lost/cs.area();
  console.log(`texto ${size} mm: área ${cs.area().toFixed(1)} mm², fino(<${t}mm) ${pct.toFixed(1)}%`);
}
