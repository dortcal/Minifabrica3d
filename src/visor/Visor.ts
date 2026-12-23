// PequeFábrica 3D. © David 2026. Diseñado por David OZC.
// Licencia CC BY-NC-ND 4.0 (Reconocimiento - NoComercial - SinObraDerivada). Uso gratuito en centros educativos.
/**
 * Visor 3D (Three.js). Solo MUESTRA la malla calculada por el motor; nunca la modifica.
 * Convención: el motor usa z hacia arriba (como las impresoras); Three.js usa y hacia arriba,
 * así que se gira el grupo de la escena, no la geometría.
 */
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { montarPuntos } from '../motor/montaje';
import type { Malla, PartesColor, PiezaMontada } from '../motor/tipos';

/** Se dibujan las aristas de más de 40°: las de letras y bordes, no las facetas de una curva. */
const ANGULO_ARISTA = 40;
/** Aleja un poco las caras para que el contorno no parpadee sobre ellas. */
const DETRAS_DEL_CONTORNO = { polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 };

/** Contorno oscuro sobre los filamentos claros y claro sobre el negro, donde uno oscuro no se vería. */
function contornoPara(material: THREE.LineBasicMaterial, pieza: THREE.Color) {
  const luminancia = 0.2126 * pieza.r + 0.7152 * pieza.g + 0.0722 * pieza.b;
  const oscura = luminancia < 0.06;
  material.color.set(oscura ? '#ffffff' : '#141a3a');
  material.opacity = oscura ? 0.55 : 0.4;
}

/** Encuadre fijo para las muestras de piezas: siempre el mismo sitio, sea cual sea el diseño. */
export interface Encuadre {
  /** Punto que queda en el centro (mm del motor, z hacia arriba) y radio de lo que se ve. */
  centro: [number, number, number]; radio: number;
  /** Desde dónde se mira (x derecha, y arriba, z hacia el frente). */
  direccion: [number, number, number];
}

export class Visor {
  private renderer: THREE.WebGLRenderer;
  private escena = new THREE.Scene();
  private camara = new THREE.PerspectiveCamera(35, 1, 0.5, 5000);
  private controles: OrbitControls;
  private grupo = new THREE.Group();
  private malla: THREE.Mesh | null = null;
  private material: THREE.MeshStandardMaterial;
  /** A dos colores: base y decoración por separado (la pieza entera se oculta pero sirve para encuadrar). */
  private partes: { base: THREE.Mesh; detalle: THREE.Mesh } | null = null;
  private material2: THREE.MeshStandardMaterial;
  /** Contorno de las aristas marcadas de la malla: sin él, un relieve del mismo color casi no se lee de frente. */
  private aristas: THREE.LineSegments | null = null;
  private materialAristas = new THREE.LineBasicMaterial({ transparent: true });
  /** Aristas de la segunda parte cuando la pieza está de pie: cada parte lleva el contorno que se lee sobre su color. */
  private aristas2: THREE.LineSegments | null = null;
  private materialAristas2 = new THREE.LineBasicMaterial({ transparent: true });
  private observador: ResizeObserver;
  private cama: THREE.GridHelper;

  private contenedor: HTMLElement;

  /** Pieza que se mira de pie (un trofeo): la vista inicial es de frente, a la altura de los ojos. */
  private dePie: boolean;
  private siempreDePie: boolean;
  private anguloArista: number;

  /** `anguloArista`: las piezas infladas piden un ángulo mayor, para no marcar las facetas del borde. */
  constructor(contenedor: HTMLElement, color = '#ff7a1a', dePie = false, anguloArista = ANGULO_ARISTA) {
    this.anguloArista = anguloArista;
    this.contenedor = contenedor;
    this.dePie = this.siempreDePie = dePie;
    this.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    contenedor.appendChild(this.renderer.domElement);
    this.renderer.domElement.setAttribute('aria-label', 'Vista 3D de tu diseño. Arrastra para girar, rueda o pellizca para acercar.');
    this.renderer.domElement.setAttribute('role', 'img');

    this.grupo.rotation.x = -Math.PI / 2;
    this.escena.add(this.grupo);
    this.escena.add(new THREE.HemisphereLight(0xffffff, 0x8899aa, 1.6));
    const sol = new THREE.DirectionalLight(0xffffff, 2.2);
    sol.position.set(60, 120, 80);
    this.escena.add(sol);
    const contra = new THREE.DirectionalLight(0xffffff, 0.6);
    contra.position.set(-80, 40, -60);
    this.escena.add(contra);
    const inferior = new THREE.DirectionalLight(0xffffff, 1.4); // para ver bien la cara de abajo
    inferior.position.set(20, -120, 30);
    this.escena.add(inferior);

    this.cama = new THREE.GridHelper(200, 20, 0x9aa7b8, 0xd5dbe3);
    this.escena.add(this.cama);

    this.material = new THREE.MeshStandardMaterial({ color, roughness: 0.55, metalness: 0.05, flatShading: true, ...DETRAS_DEL_CONTORNO });
    this.material2 = new THREE.MeshStandardMaterial({ color: '#2e3038', roughness: 0.55, metalness: 0.05, flatShading: true, ...DETRAS_DEL_CONTORNO });
    contornoPara(this.materialAristas, this.material.color);
    contornoPara(this.materialAristas2, this.material2.color);
    this.controles = new OrbitControls(this.camara, this.renderer.domElement);
    this.controles.enableDamping = true;
    this.controles.addEventListener('change', () => this.dibujar());

    this.observador = new ResizeObserver(() => this.ajustarTamano());
    this.observador.observe(contenedor);
    this.ajustarTamano();
    this.animar();
  }

  setColor(color: string) {
    this.material.color.set(color);
    contornoPara(this.materialAristas, this.material.color);
    this.dibujar();
  }

  /** Color de la decoración en los diseños a dos colores. */
  setColor2(color: string) {
    this.material2.color.set(color);
    contornoPara(this.materialAristas2, this.material2.color);
    this.dibujar();
  }

  /**
   * Muestra la pieza. Con `partes` (dos colores) se ven la base y la decoración con su color;
   * juntas son exactamente la pieza entera. Con `montaje`, las piezas se enseñan ya montadas y de pie:
   * son las mismas, solo cambian de sitio.
   */
  setMalla(m: Malla, reencuadrar = false, partes?: PartesColor, montaje?: PiezaMontada[]) {
    this.dePie = this.siempreDePie || Boolean(montaje);
    const g = geometria(m, montaje);
    const primera = !this.malla;
    this.quitarPartes();
    if (partes) {
      this.partes = { base: new THREE.Mesh(geometria(partes.base, montaje), this.material), detalle: new THREE.Mesh(geometria(partes.detalle, montaje), this.material2) };
      this.grupo.add(this.partes.base, this.partes.detalle);
    }
    if (this.malla) {
      this.malla.geometry.dispose();
      this.malla.geometry = g;
    } else {
      this.malla = new THREE.Mesh(g, this.material);
      this.grupo.add(this.malla);
    }
    this.malla.visible = !partes;
    this.ponerAristas(g, this.dePie ? this.partes : null);
    if (primera || reencuadrar) this.vistaInicial();
    this.dibujar();
  }

  private ponerAristas(entera: THREE.BufferGeometry, partes: { base: THREE.Mesh; detalle: THREE.Mesh } | null) {
    this.quitarAristas();
    this.aristas = new THREE.LineSegments(new THREE.EdgesGeometry(partes?.base.geometry ?? entera, this.anguloArista), this.materialAristas);
    this.grupo.add(this.aristas);
    if (!partes) return;
    this.aristas2 = new THREE.LineSegments(new THREE.EdgesGeometry(partes.detalle.geometry, this.anguloArista), this.materialAristas2);
    this.grupo.add(this.aristas2);
  }

  private quitarAristas() {
    for (const a of [this.aristas, this.aristas2]) {
      if (!a) continue;
      this.grupo.remove(a);
      a.geometry.dispose();
    }
    this.aristas = this.aristas2 = null;
  }

  private quitarPartes() {
    if (!this.partes) return;
    for (const p of [this.partes.base, this.partes.detalle]) {
      this.grupo.remove(p);
      p.geometry.dispose();
    }
    this.partes = null;
  }

  /** Coloca la cámara en una vista en perspectiva que muestra bien el relieve. */
  vistaInicial() {
    this.colocarVistaInicial();
    this.controles.update();
    this.dibujar();
  }

  private colocarVistaInicial() {
    this.encuadrar(this.dePie ? new THREE.Vector3(0.32, 0.3, 1) : new THREE.Vector3(0.35, 0.8, 0.75));
  }

  /**
   * Pone la cámara mirando al centro de la pieza desde `direccion`, a la distancia justa para que
   * la pieza entera quepa en el visor, sea ancho o estrecho (en tableta vertical el visor es apaisado
   * y en ordenador es una columna estrecha).
   */
  private encuadrar(direccion: THREE.Vector3, fijo?: Encuadre) {
    const centro = new THREE.Vector3();
    let radio = 30;
    if (fijo) {
      const [x, y, z] = fijo.centro;
      centro.set(x, z, -y);
      radio = fijo.radio;
    } else if (this.malla) {
      const g = this.malla.geometry;
      if (!g.boundingSphere) g.computeBoundingSphere();
      this.grupo.updateMatrixWorld();
      centro.copy(g.boundingSphere!.center).applyMatrix4(this.malla.matrixWorld);
      radio = Math.max(g.boundingSphere!.radius, 10);
    }
    const vertical = THREE.MathUtils.degToRad(this.camara.fov);
    const horizontal = 2 * Math.atan(Math.tan(vertical / 2) * this.camara.aspect);
    // De pie se deja más aire: la cabeza no debe quedar detrás de los botones de vista.
    const margen = this.dePie && !fijo ? 1.2 : 1.08;
    const distancia = (radio * margen) / Math.sin(Math.min(vertical, horizontal) / 2);
    this.camara.position.copy(centro).addScaledVector(direccion.normalize(), distancia);
    this.controles.target.copy(centro);
    this.camara.lookAt(centro);
  }

  /**
   * Imagen pequeña del diseño (para «Mis diseños»), siempre desde la vista inicial y sin la cama,
   * aunque el alumno esté mirando la pieza desde otro ángulo.
   */
  captura(ancho = 240, alto = 180, fijo?: Encuadre): string | null {
    if (!this.malla) return null;
    const pos = this.camara.position.clone();
    const objetivo = this.controles.target.clone();
    const aspecto = this.camara.aspect;
    const tamano = this.renderer.getSize(new THREE.Vector2());
    this.cama.visible = false;
    this.renderer.setSize(ancho * 2, alto * 2, false);
    this.camara.aspect = ancho / alto;
    this.camara.updateProjectionMatrix();
    if (fijo) this.encuadrar(new THREE.Vector3(...fijo.direccion), fijo);
    else this.colocarVistaInicial();
    this.renderer.render(this.escena, this.camara);
    const lienzo = document.createElement('canvas');
    lienzo.width = ancho;
    lienzo.height = alto;
    lienzo.getContext('2d')?.drawImage(this.renderer.domElement, 0, 0, ancho, alto);
    // Se deja todo como estaba.
    this.renderer.setSize(tamano.x, tamano.y, false);
    this.camara.aspect = aspecto;
    this.camara.position.copy(pos);
    this.controles.target.copy(objetivo);
    this.camara.updateProjectionMatrix();
    this.controles.update();
    this.cama.visible = true;
    this.renderer.render(this.escena, this.camara);
    this.dibujar();
    return lienzo.toDataURL('image/webp', 0.8);
  }

  /** Vista desde abajo (para ver, por ejemplo, el hueco del imán). */
  vistaInferior() {
    this.encuadrar(new THREE.Vector3(0, -1, 0.22));
    this.controles.update();
    this.dibujar();
  }

  /** La cara de atrás como al dar la vuelta a una medalla que cuelga: lo de arriba sigue arriba. */
  vistaTrasera() {
    this.encuadrar(this.dePie ? new THREE.Vector3(0, 0.12, -1) : new THREE.Vector3(0, -1, -0.22));
    this.controles.update();
    this.dibujar();
  }

  /** De frente, sin perspectiva inclinada (piezas de pie). */
  vistaFrontal() {
    this.encuadrar(new THREE.Vector3(0, 0.08, 1));
    this.controles.update();
    this.dibujar();
  }

  /** Vista cenital: el diseño visto desde arriba, como un dibujo. */
  vistaSuperior() {
    this.encuadrar(new THREE.Vector3(0, 1, 0.0005));
    this.controles.update();
    this.dibujar();
  }

  private ajustarTamano() {
    const { clientWidth: w, clientHeight: h } = this.contenedor;
    if (!w || !h) return;
    this.renderer.setSize(w, h, false);
    this.camara.aspect = w / h;
    this.camara.updateProjectionMatrix();
    this.dibujar();
  }

  private pendiente = false;
  private dibujar() {
    if (this.pendiente) return;
    this.pendiente = true;
    requestAnimationFrame(() => {
      this.pendiente = false;
      // La rejilla de la cama tapa la vista desde abajo: se oculta cuando la cámara está por debajo.
      this.cama.visible = this.camara.position.y > this.controles.target.y;
      this.renderer.render(this.escena, this.camara);
    });
  }

  private idAnimacion = 0;
  private animar = () => {
    this.idAnimacion = requestAnimationFrame(this.animar);
    if (this.controles.update()) this.dibujar();
  };

  destruir() {
    cancelAnimationFrame(this.idAnimacion);
    this.observador.disconnect();
    this.controles.dispose();
    this.malla?.geometry.dispose();
    this.quitarPartes();
    this.material.dispose();
    this.material2.dispose();
    this.quitarAristas();
    this.materialAristas.dispose();
    this.materialAristas2.dispose();
    this.cama.dispose();
    this.renderer.dispose();
    this.renderer.domElement.remove();
  }
}

function geometria(m: Malla, montaje?: PiezaMontada[]): THREE.BufferGeometry {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(montaje ? montarPuntos(m.posiciones, montaje) : m.posiciones, 3));
  g.setIndex(new THREE.BufferAttribute(m.indices, 1));
  g.computeBoundingBox();
  return g;
}
