// PequeFábrica 3D. © David 2026. Diseñado por David OZC.
// Licencia CC BY-NC-ND 4.0 (Reconocimiento - NoComercial - SinObraDerivada). Uso gratuito en centros educativos.
/**
 * Kit de construcción de alto nivel para las plantillas. Todas las medidas en mm.
 * Las plantillas solo usan este kit: nunca llaman directamente a Manifold.
 */
import type { CrossSection, Manifold, ManifoldToplevel } from 'manifold-3d';
import { aplanarTrazado, normalizarOrientacion, type ComandoTrazado } from './geometria2d';
import { contornoCamiseta } from './camiseta';
import { contornosImagenCodificada } from './imagen';
import { perfilDibujado } from './dibujos';
import { seguir } from './memoria';
import { perfilSilueta } from './siluetas';
import type { Fuente } from './fuentes';
import type { Contorno, Vec2 } from './tipos';

import type { Forma, Icono } from './formas';
export { FORMAS, ICONOS, type Forma, type Icono } from './formas';

const SOLAPE = 0.02; // solape vertical para que relieves y base formen un único sólido
const SEG = 64;      // segmentos por círculo completo

export interface ResultadoTexto {
  perfil: CrossSection;
  /** Caracteres que la fuente no tiene y se han omitido. */
  omitidos: string[];
}

/** Altura de una mayúscula en fracción del cuerpo de letra. */
function proporcionMayuscula(fuente: Fuente): number {
  const os2 = (fuente.tables as { os2?: { sCapHeight?: number } }).os2;
  return os2?.sCapHeight ? os2.sCapHeight / fuente.unitsPerEm : 0.7;
}

/** Parte del segundo color: un cuerpo, o cómo cortarlo moviendo el corte `margen` mm (ver segundoColorPiel). */
export type ParteColor = Manifold | ((margen: number) => Manifold);

export interface SolidoGuardado { vertProperties: Float32Array; triVerts: Uint32Array }

export class Kit {
  readonly CS: ManifoldToplevel['CrossSection'];
  readonly M: ManifoldToplevel['Manifold'];
  private readonly Mesh: ManifoldToplevel['Mesh'];

  constructor(wasm: ManifoldToplevel) {
    this.CS = wasm.CrossSection;
    this.M = wasm.Manifold;
    this.Mesh = wasm.Mesh;
  }

  // ---------- Dos colores ----------
  // Todo lo que pasa por relieve() o grabado() es «decoración» y se imprime con el segundo color.
  // Las plantillas no tienen que hacer nada: el kit lo apunta y procesar() separa las dos partes.

  private dosColores = false;
  private segundoColor: ParteColor[] = [];

  /** Empieza una construcción. Con `dos`, las letras hundidas se rellenan con el segundo color. */
  empezarColores(dos: boolean): void {
    this.dosColores = dos;
    this.segundoColor = [];
  }

  /** Cuerpos del segundo color apuntados desde empezarColores() (vacío si es de un color). */
  terminarColores(): ParteColor[] {
    const r = this.segundoColor;
    this.dosColores = false;
    this.segundoColor = [];
    return r;
  }

  // ---------- 2D básico ----------

  poligono(contornos: Contorno | Contorno[]): CrossSection {
    const lista = (Array.isArray(contornos[0]?.[0]) ? contornos : [contornos]) as Contorno[];
    return seguir(new this.CS(normalizarOrientacion(lista)));
  }

  /** Como `poligono`, con contornos que ya vienen orientados (exterior antihorario, huecos horarios). */
  poligonoOrientado(contornos: Contorno[]): CrossSection {
    return seguir(new this.CS(contornos));
  }

  vacio(): CrossSection {
    return seguir(new this.CS([]));
  }

  circulo(radio: number, x = 0, y = 0): CrossSection {
    return this.CS.circle(radio, SEG).translate([x, y]);
  }

  rectanguloRedondeado(ancho: number, alto: number, radio: number): CrossSection {
    const r = Math.max(0, Math.min(radio, ancho / 2 - 0.01, alto / 2 - 0.01));
    if (r < 0.05) return this.CS.square([ancho, alto], true);
    return this.CS.square([ancho - 2 * r, alto - 2 * r], true).offset(r, 'Round', 2, SEG);
  }

  /** Escala y centra un perfil para que ocupe exactamente ancho × alto (deforma si hace falta). */
  encajarExacto(cs: CrossSection, ancho: number, alto: number): CrossSection {
    const c = this.centrar(cs);
    const b = c.bounds();
    const w = b.max[0] - b.min[0], h = b.max[1] - b.min[1];
    return w > 0 && h > 0 ? c.scale([ancho / w, alto / h]) : c;
  }

  /** Escala proporcionalmente y centra para que quepa en ancho × alto (nunca agranda más de `maxEscala`). */
  encajar(cs: CrossSection, ancho: number, alto: number, maxEscala = Infinity): { perfil: CrossSection; escala: number } {
    const c = this.centrar(cs);
    const b = c.bounds();
    const w = b.max[0] - b.min[0], h = b.max[1] - b.min[1];
    if (w <= 0 || h <= 0) return { perfil: c, escala: 1 };
    const s = Math.min(ancho / w, alto / h, maxEscala);
    return { perfil: c.scale([s, s]), escala: s };
  }

  centrar(cs: CrossSection): CrossSection {
    if (cs.isEmpty()) return cs;
    const b = cs.bounds();
    return cs.translate([-(b.min[0] + b.max[0]) / 2, -(b.min[1] + b.max[1]) / 2]);
  }

  tamano(cs: CrossSection): { ancho: number; alto: number } {
    if (cs.isEmpty()) return { ancho: 0, alto: 0 };
    const b = cs.bounds();
    return { ancho: b.max[0] - b.min[0], alto: b.max[1] - b.min[1] };
  }

  // ---------- Formas de base ----------

  formaBase(forma: Forma, ancho: number, alto: number, radioEsquina = 4): CrossSection {
    switch (forma) {
      case 'rectangulo': return this.rectanguloRedondeado(ancho, alto, radioEsquina);
      case 'capsula': return this.rectanguloRedondeado(ancho, alto, Math.min(ancho, alto) / 2);
      default: return this.encajarExacto(this.perfilForma(forma), ancho, alto);
    }
  }

  /** Perfil de una forma sin estirar, en su proporción natural (ver PROPORCION_NATURAL). */
  perfilForma(forma: Forma): CrossSection {
    switch (forma) {
      case 'rectangulo': return this.rectanguloRedondeado(80, 50, 6);
      case 'capsula': return this.rectanguloRedondeado(90, 40, 20);
      case 'circulo': return this.circulo(50);
      case 'corazon': return this.perfilCorazon();
      case 'estrella': return this.perfilEstrella(5, 0.5).offset(2.5, 'Round', 2, SEG);
      case 'hexagono': return this.poligonoRegular(6).offset(3, 'Round', 2, SEG);
      case 'escudo': return this.perfilEscudo();
      case 'nube': return this.perfilNube();
      case 'camiseta': return this.perfilCamiseta();
      case 'triangulo': return this.poligonoRegular(3).offset(4, 'Round', 2, SEG);
      case 'ovalo': return this.circulo(50).scale([0.9, 0.6]);
      case 'casa': return this.perfilCasa();
      default: return perfilSilueta(this, forma);
    }
  }

  poligonoRegular(lados: number, radio = 50, giro = Math.PI / 2): CrossSection {
    const pts: Contorno = [];
    for (let i = 0; i < lados; i++) {
      const a = giro + (i * 2 * Math.PI) / lados;
      pts.push([radio * Math.cos(a), radio * Math.sin(a)]);
    }
    return this.poligono(pts);
  }

  perfilEstrella(puntas = 5, interior = 0.45, radio = 50): CrossSection {
    const pts: Contorno = [];
    for (let i = 0; i < puntas * 2; i++) {
      const r = i % 2 === 0 ? radio : radio * interior;
      const a = Math.PI / 2 + (i * Math.PI) / puntas;
      pts.push([r * Math.cos(a), r * Math.sin(a)]);
    }
    return this.poligono(pts);
  }

  perfilCorazon(): CrossSection {
    // Curva paramétrica clásica del corazón: suave y siempre simple.
    const pts: Contorno = [];
    const n = 160;
    for (let i = 0; i < n; i++) {
      const t = (i / n) * 2 * Math.PI;
      const x = 16 * Math.sin(t) ** 3;
      const y = 13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t);
      pts.push([x, y]);
    }
    return this.poligono(pts);
  }

  perfilEscudo(): CrossSection {
    // Lados rectos y punta inferior trazada con curvas de Bézier cuadráticas.
    const pts: Contorno = [[-40, 40], [40, 40], [40, 0]];
    const n = 32;
    const bezier = (p0: Vec2, c: Vec2, p1: Vec2, t: number): Vec2 => [
      (1 - t) ** 2 * p0[0] + 2 * (1 - t) * t * c[0] + t * t * p1[0],
      (1 - t) ** 2 * p0[1] + 2 * (1 - t) * t * c[1] + t * t * p1[1],
    ];
    for (let i = 1; i <= n; i++) pts.push(bezier([40, 0], [38, -32], [0, -48], i / n));
    for (let i = 1; i < n; i++) pts.push(bezier([0, -48], [-38, -32], [-40, 0], i / n));
    pts.push([-40, 0]);
    return this.poligono(pts).offset(-3, 'Round', 2, SEG).offset(3, 'Round', 2, SEG);
  }

  perfilNube(): CrossSection {
    return this.CS.union([
      this.circulo(18, -22, -2), this.circulo(24, 0, 6), this.circulo(18, 22, -2),
      this.rectanguloRedondeado(70, 26, 12).translate([0, -8]),
    ]);
  }

  /** Camiseta de fútbol (ver motor/camiseta.ts). Esquinas suavizadas para que no queden picos frágiles. */
  perfilCamiseta(): CrossSection {
    return this.poligono(contornoCamiseta())
      .offset(-1.2, 'Round', 2, SEG).offset(1.2, 'Round', 2, SEG)
      .offset(0.8, 'Round', 2, SEG).offset(-0.8, 'Round', 2, SEG);
  }

  /** Casa con tejado a dos aguas y aleros. Esquinas suavizadas (también las de debajo de los aleros). */
  perfilCasa(): CrossSection {
    return this.poligono([[-33, -45], [33, -45], [33, 4], [47, 4], [47, 8], [0, 46], [-47, 8], [-47, 4], [-33, 4]])
      .offset(-2, 'Round', 2, SEG).offset(2, 'Round', 2, SEG)
      .offset(1.5, 'Round', 2, SEG).offset(-1.5, 'Round', 2, SEG);
  }

  // ---------- Iconos decorativos (procedurales, sin licencias externas) ----------

  icono(id: Icono, tamano: number): CrossSection {
    let p: CrossSection;
    switch (id) {
      case 'ninguno': return this.vacio();
      case 'corazon': p = this.perfilCorazon(); break;
      case 'estrella': p = this.perfilEstrella(5, 0.45).offset(1.5, 'Round', 2, SEG); break;
      case 'rayo': p = this.poligono([[8, 50], [-22, -4], [-2, -4], [-10, -50], [24, 10], [3, 10], [14, 50]]); break;
      case 'luna': p = this.circulo(50).subtract(this.circulo(42, 24, 14)); break;
      case 'flor': {
        const petalos = [];
        for (let i = 0; i < 6; i++) {
          const a = (i * Math.PI) / 3;
          petalos.push(this.circulo(17, 30 * Math.cos(a), 30 * Math.sin(a)));
        }
        p = this.CS.union([...petalos, this.circulo(20)]).subtract(this.circulo(9));
        break;
      }
      case 'balon': {
        const pent = this.poligonoRegular(5, 15);
        p = this.circulo(50).subtract(pent);
        for (let i = 0; i < 5; i++) {
          const a = Math.PI / 2 + (i * 2 * Math.PI) / 5;
          p = p.subtract(this.poligonoRegular(5, 12, a + Math.PI).translate([38 * Math.cos(a), 38 * Math.sin(a)]));
        }
        break;
      }
      case 'copa': {
        const asa = this.circulo(16).subtract(this.circulo(8));
        p = this.CS.union([
          this.poligono([[-28, 48], [28, 48], [26, 20], [16, 2], [6, -5], [-6, -5], [-16, 2], [-26, 20]]),
          asa.translate([-29, 28]), asa.translate([29, 28]),
          this.rectanguloRedondeado(12, 30, 0).translate([0, -16]),
          this.rectanguloRedondeado(48, 16, 4).translate([0, -36]),
        ]);
        break;
      }
      case 'corona':
        p = this.CS.union([
          this.poligono([[-40, -34], [40, -34], [46, 22], [22, -2], [0, 34], [-22, -2], [-46, 22]]),
          this.circulo(8, -46, 24), this.circulo(8, 46, 24), this.circulo(8, 0, 36),
        ]);
        break;
      case 'robot': {
        const cabeza = this.CS.union([
          this.rectanguloRedondeado(76, 60, 12), this.rectanguloRedondeado(96, 24, 6),
          this.rectanguloRedondeado(10, 24, 0).translate([0, 38]), this.circulo(10, 0, 52),
        ]);
        p = cabeza.subtract(this.CS.union([
          this.circulo(10, -18, 8), this.circulo(10, 18, 8), this.rectanguloRedondeado(38, 10, 5).translate([0, -15]),
        ]));
        break;
      }
      case 'imagen': {
        // Solo para la tarjeta «Mi imagen»: un cuadro con montañas y sol.
        const marco = this.rectanguloRedondeado(100, 80, 8).subtract(this.rectanguloRedondeado(84, 64, 3));
        const montes = this.poligono([[-42, -32], [-14, 4], [2, -14], [18, 10], [42, -20], [42, -32]]);
        p = this.CS.union([marco, montes, this.circulo(9, -20, 18)]);
        break;
      }
      default: p = perfilDibujado(this, id);
    }
    return this.encajar(p, tamano, tamano).perfil;
  }

  /**
   * Imagen propia del alumno (texto de motor/imagen.ts) convertida en perfil que cabe en un
   * cuadrado de `tamano` mm, sin deformarla. Limpia lo que la impresora no puede hacer: trazos
   * de menos de 0,4 mm y motas sueltas de menos de 0,5 mm². Si no hay imagen válida, queda vacío.
   */
  imagen(codigo: string, nivel: number, invertir: boolean, tamano: number): CrossSection {
    const contornos = contornosImagenCodificada(codigo, nivel, invertir);
    if (!contornos || contornos.length === 0) return this.vacio();
    // Los contornos ya vienen orientados (exterior antihorario, huecos horarios).
    const bruto = seguir(new this.CS(contornos)).simplify(0.05);
    if (bruto.isEmpty()) return this.vacio();
    const { perfil } = this.encajar(bruto, tamano, tamano);
    const limpio = perfil.offset(-0.2, 'Round', 2, 16).offset(0.2, 'Round', 2, 16);
    const trozos = limpio.decompose().filter((t) => t.area() >= 0.5);
    return trozos.length ? this.centrar(this.CS.union(trozos)) : this.vacio();
  }

  // ---------- Texto ----------

  /**
   * Convierte texto en perfil 2D. `alturaMayuscula` es la altura de una letra mayúscula en mm.
   * Admite varias líneas separadas por «\n». Los caracteres que la fuente no tiene se omiten y se informan.
   * `espaciado`: separación extra entre letras, en fracción del cuerpo de letra (0 = la de la fuente).
   */
  texto(fuente: Fuente, cadena: string, alturaMayuscula: number, interlineado = 1.25, espaciado = 0): ResultadoTexto {
    const omitidos = new Set<string>();
    const cuerpo = alturaMayuscula / proporcionMayuscula(fuente);
    const lineas = cadena.replace(/\r/g, '').split('\n').map((l) => l.trim()).filter((l) => l.length > 0);
    const perfiles: CrossSection[] = [];
    lineas.forEach((linea, i) => {
      let limpia = '';
      for (const ch of linea) {
        const glifo = fuente.charToGlyph(ch);
        if (ch === ' ' || (glifo && glifo.index !== 0)) limpia += ch;
        else omitidos.add(ch);
      }
      if (!limpia.trim()) return;
      const trazado = fuente.getPath(limpia, 0, 0, cuerpo, espaciado ? { kerning: true, letterSpacing: espaciado } : { kerning: true });
      const contornos = aplanarTrazado(trazado.commands as ComandoTrazado[], Math.max(0.08, cuerpo / 80));
      if (contornos.length === 0) return;
      let p = this.centrar(this.poligono(contornos));
      p = p.translate([0, -i * alturaMayuscula * interlineado * 1.4]);
      perfiles.push(p);
    });
    const perfil = perfiles.length ? this.centrar(this.CS.union(perfiles)) : this.vacio();
    return { perfil, omitidos: [...omitidos] };
  }

  /** Lo que sube y baja una línea respecto a la mayúscula (0 = base, 1 = mayúscula): tildes, «ç», «g»… */
  extremosTexto(fuente: Fuente, cadena: string): { abajo: number; arriba: number } {
    const mayus = proporcionMayuscula(fuente) * fuente.unitsPerEm;
    let abajo = 0, arriba = 1;
    for (const ch of cadena.trim()) {
      const glifo = fuente.charToGlyph(ch);
      if (ch === ' ' || !glifo || glifo.index === 0) continue;
      const b = glifo.getBoundingBox();
      abajo = Math.min(abajo, b.y1 / mayus);
      arriba = Math.max(arriba, b.y2 / mayus);
    }
    return { abajo, arriba };
  }

  /**
   * Texto en curva, centrado arriba o abajo de un círculo con centro en el origen y siempre legible
   * del derecho. `radio` es el de la línea media de las letras. Si ocupa más de `gradosMax`, se
   * reducen las letras (la altura real se devuelve en `altura`). `ligada`: letra de mano, sin separar
   * las letras para que sigan enlazadas.
   */
  textoArco(
    fuente: Fuente, cadena: string, alturaMayuscula: number, radio: number, lugar: 'arriba' | 'abajo', gradosMax: number, ligada = false,
  ): ResultadoTexto & { altura: number; grados: number } {
    const omitidos = new Set<string>();
    const letras = [...cadena.trim()].filter((ch) => {
      const glifo = fuente.charToGlyph(ch);
      const vale = ch === ' ' || (glifo && glifo.index !== 0);
      if (!vale) omitidos.add(ch);
      return vale;
    }).map((ch) => fuente.charToGlyph(ch));
    const { abajo, arriba } = this.extremosTexto(fuente, cadena);
    // Separación extra: en curva, los pies (o las cabezas) de las letras se acercan entre sí.
    const EXTRA = ligada ? 0 : 0.06;
    const avances = letras.map((g, i) => (g.advanceWidth ?? 0) / fuente.unitsPerEm
      + (i < letras.length - 1 ? fuente.getKerningValue(g, letras[i + 1]) / fuente.unitsPerEm + EXTRA : 0));
    const totalEm = avances.reduce((s, a) => s + a, 0);
    if (letras.length === 0 || totalEm <= 0 || radio <= 0) return { perfil: this.vacio(), omitidos: [...omitidos], altura: 0, grados: 0 };

    const mayus = proporcionMayuscula(fuente);
    const maximo = (gradosMax * Math.PI) / 180;
    const cuerpo = Math.min(alturaMayuscula / mayus, (maximo * radio) / totalEm);
    const altura = cuerpo * mayus;
    const total = (totalEm * cuerpo) / radio;
    const base = (lugar === 'arriba' ? radio : -radio) - ((abajo + arriba) / 2) * altura;
    const perfiles: CrossSection[] = [];
    let angulo = -total / 2;
    letras.forEach((g, i) => {
      const propio = ((g.advanceWidth ?? 0) / fuente.unitsPerEm) * cuerpo;
      const contornos = aplanarTrazado(g.getPath(0, 0, cuerpo).commands as ComandoTrazado[], Math.max(0.08, cuerpo / 80));
      if (contornos.length) {
        const centro = angulo + propio / 2 / radio;
        const giro = ((lugar === 'arriba' ? -centro : centro) * 180) / Math.PI;
        perfiles.push(this.poligono(contornos).translate([-propio / 2, base]).rotate(giro));
      }
      angulo += (avances[i] * cuerpo) / radio;
    });
    return { perfil: perfiles.length ? this.CS.union(perfiles) : this.vacio(), omitidos: [...omitidos], altura, grados: (total * 180) / Math.PI };
  }

  /** Centra un perfil y lo escala para que quepa entero en un círculo de `radio` mm. */
  encajarEnCirculo(cs: CrossSection, radio: number, maxEscala = Infinity): { perfil: CrossSection; escala: number } {
    const c = this.centrar(cs);
    if (c.isEmpty()) return { perfil: c, escala: 1 };
    const lejos = Math.max(...c.toPolygons().flat().map(([x, y]) => Math.hypot(x, y)));
    const s = Math.min(radio / lejos, maxEscala);
    return { perfil: c.scale([s, s]), escala: s };
  }

  // ---------- 3D ----------

  extruir(cs: CrossSection, altura: number, z = 0): Manifold {
    return cs.extrude(altura).translate([0, 0, z]);
  }

  /** Añade un perfil en relieve sobre la cara superior (z = zSuperior). */
  relieve(solido: Manifold, perfil: CrossSection, zSuperior: number, altura: number): Manifold {
    if (perfil.isEmpty() || altura <= 0) return solido;
    if (this.dosColores) this.segundoColor.push(perfil.extrude(altura).translate([0, 0, zSuperior]));
    return solido.add(perfil.extrude(altura + SOLAPE).translate([0, 0, zSuperior - SOLAPE]));
  }

  /**
   * Graba un perfil hacia dentro desde la cara superior. A dos colores no se vacía: el hueco se
   * rellena con el segundo color (letras «incrustadas», a ras de la superficie).
   */
  grabado(solido: Manifold, perfil: CrossSection, zSuperior: number, profundidad: number): Manifold {
    if (perfil.isEmpty() || profundidad <= 0) return solido;
    if (this.dosColores) {
      this.segundoColor.push(perfil.extrude(profundidad).translate([0, 0, zSuperior - profundidad]));
      return solido;
    }
    return solido.subtract(perfil.extrude(profundidad + 1).translate([0, 0, zSuperior - profundidad]));
  }

  /**
   * Graba un perfil en la cara de abajo. El perfil se da «como se lee» y aquí se refleja, para que
   * salga del derecho al dar la vuelta a la pieza de lado (como una medalla que cuelga). Nunca lleva
   * segundo color: queda hundido, y así se puede seguir cambiando el filamento por altura.
   */
  grabadoInferior(solido: Manifold, perfil: CrossSection, profundidad: number): Manifold {
    if (perfil.isEmpty() || profundidad <= 0) return solido;
    return solido.subtract(perfil.mirror([1, 0]).extrude(profundidad + 1).translate([0, 0, -1]));
  }

  /** Agujero pasante vertical con cualquier forma (p. ej. la ranura de una cinta). */
  ranura(solido: Manifold, perfil: CrossSection): Manifold {
    const alto = solido.boundingBox().max[2] + 2;
    return solido.subtract(perfil.extrude(alto + 2).translate([0, 0, -2]));
  }

  /** Agujero pasante vertical. */
  agujero(solido: Manifold, diametro: number, x: number, y: number): Manifold {
    const alto = solido.boundingBox().max[2] + 2;
    return solido.subtract(this.circulo(diametro / 2, x, y).extrude(alto + 2).translate([0, 0, -2]));
  }

  /** Hueco abierto por la cara inferior (para alojar un imán u otra pieza comercial). */
  alojamientoInferior(solido: Manifold, perfil: CrossSection, profundidad: number): Manifold {
    return solido.subtract(perfil.extrude(profundidad + 1).translate([0, 0, -1]));
  }

  // ---------- Piezas de pie (trofeos, muñecos y figuras) ----------
  // El frente mira hacia -y. Los perfiles se dan «como se leen»: x a la derecha, y hacia arriba.

  /** Gira un perfil alrededor del eje vertical. El perfil es simétrico: x = radio, y = altura. */
  revolucion(perfil: CrossSection): Manifold {
    return perfil.revolve(SEG * 1.5);
  }

  /** Placa vertical con la silueta del perfil, centrada en el eje y. */
  placaDePie(perfil: CrossSection, grosor: number): Manifold {
    return perfil.extrude(grosor).translate([0, 0, -grosor / 2]).rotate([90, 0, 0]);
  }

  /** Prisma que sale del eje de la pieza hacia el frente (o hacia atrás, legible desde atrás). */
  private haciaFuera(perfil: CrossSection, lado: 'frente' | 'detras'): Manifold {
    const p = perfil.extrude(200).rotate([90, 0, 0]);
    return lado === 'frente' ? p : p.rotate([0, 0, 180]);
  }

  /**
   * Relieve sobre una superficie vertical, plana o curva. `mayor` es el cuerpo hinchado lo que
   * tiene que sobresalir el relieve: así las letras siguen la curva y salen lo mismo en todas partes.
   */
  relieveDePie(solido: Manifold, perfil: CrossSection, mayor: Manifold, lado: 'frente' | 'detras' = 'frente'): Manifold {
    return perfil.isEmpty() ? solido : solido.add(this.haciaFuera(perfil, lado).intersect(mayor));
  }

  /** Lo mismo, pero hundido: `menor` es el cuerpo encogido la profundidad del grabado. */
  grabadoDePie(solido: Manifold, perfil: CrossSection, menor: Manifold, lado: 'frente' | 'detras' = 'frente'): Manifold {
    return perfil.isEmpty() ? solido : solido.subtract(this.haciaFuera(perfil, lado).subtract(menor));
  }

  /**
   * Solo la piel de un relieve: el trozo de perfil que va desde el cuerpo encogido (`menor`) hasta el
   * hinchado (`mayor`). Sirve para pintarlo del segundo color sin que ese color llegue al centro.
   */
  parcheDePie(perfil: CrossSection, mayor: Manifold, menor: Manifold, lado: 'frente' | 'detras' = 'frente'): Manifold {
    return this.haciaFuera(perfil, lado).intersect(mayor).subtract(menor);
  }

  /** Apunta un cuerpo ya colocado para que se imprima con el segundo color. */
  pintar(cuerpo: Manifold): void {
    if (this.dosColores) this.segundoColor.push(cuerpo);
  }

  /**
   * A dos colores, todo lo que queda por encima de `z` va con el segundo. El corte es plano: basta
   * cambiar una vez de filamento, también en impresoras de un solo color.
   */
  segundoColorDesde(solido: Manifold, z: number): void {
    if (this.dosColores) this.segundoColor.push(solido.trimByPlane([0, 0, 1], z));
  }

  // ---------- Dibujos con volumen (motor/dibujo3d.ts) ----------

  /** Sólido a partir de una malla cerrada con el fondo en z = 0. Se simplifica sin separarse más de 0,03 mm. */
  solidoDeMalla(vertices: Float32Array, triangulos: Uint32Array): Manifold {
    return seguir(new this.M(new this.Mesh({ numProp: 3, vertProperties: vertices, triVerts: triangulos }))).simplify(0.03)
      // Al simplificar, el fondo puede bajar unas milésimas: se devuelve a la cama.
      .warp((v) => { if (v[2] < 0.1) v[2] = 0; });
  }

  /** Guarda un sólido fuera de la memoria WASM para volver a usarlo en otra regeneración. */
  guardar(solido: Manifold): SolidoGuardado {
    const { vertProperties, triVerts } = solido.getMesh();
    return { vertProperties, triVerts };
  }

  recuperar(g: SolidoGuardado): Manifold {
    return seguir(new this.M(new this.Mesh({ numProp: 3, ...g })));
  }

  /** El mismo sólido con todo lo que está por encima de `desde` subido `mas` mm: solo se estira la pared. */
  estirar(solido: Manifold, desde: number, mas: number): Manifold {
    return solido.warp((v) => { if (v[2] > desde) v[2] += mas; });
  }

  /** A dos colores, este cuerpo (ya en su sitio definitivo) va con el segundo. */
  segundoColorEn(cuerpo: Manifold): void {
    if (this.dosColores && !cuerpo.isEmpty()) this.segundoColor.push(cuerpo);
  }

  /**
   * A dos colores, pinta con el segundo la piel de arriba (de `fondo` mm) dentro del perfil. El corte se
   * puede mover unas centésimas (`margen`) para que las dos partes no se rocen: lo decide `separarColores`.
   */
  segundoColorPiel(solido: Manifold, perfil: CrossSection, fondo: number): void {
    if (!this.dosColores || perfil.isEmpty()) return;
    const techo = solido.boundingBox().max[2] + 1;
    this.segundoColor.push((margen) => {
      const zona = solido.intersect((margen ? perfil.offset(margen, 'Round', 2, 16) : perfil).extrude(techo));
      return zona.subtract(zona.translate([0, 0, -fondo]));
    });
  }
}
