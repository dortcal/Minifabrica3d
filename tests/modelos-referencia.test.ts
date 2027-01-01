/**
 * Batería de modelos de referencia. Además de comprobar invariantes, escribe los archivos en
 * `salida/modelos/` para validarlos externamente (scripts/validar_modelos.py: trimesh, lib3mf y PrusaSlicer).
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { beforeAll, describe, expect, it } from 'vitest';
import type { ManifoldToplevel } from 'manifold-3d';
import { PERSONAJES, type Personaje } from '../src/motor/munecos/catalogo';
import { procesar } from '../src/motor/procesar';
import { PLANTILLAS } from '../src/plantillas/registro';
import { aSTLBinario } from '../src/exportar/stl';
import { aOBJ } from '../src/exportar/obj';
import { a3MF, a3MFDosColores } from '../src/exportar/tresmf';
import { muneco } from '../src/plantillas/muneco';
import { aplicarCambio } from '../src/plantillas/tipos';
import { EJEMPLOS } from '../src/plantillas/dibujo/ejemplos';
import { entorno } from './entorno';
import { CARA, HUELLA } from './imagenes-prueba';

const { dinosaurio, robot, pulpo } = EJEMPLOS;
/** Un personaje entero, con su dibujo. */
const personaje = (id: Personaje) => aplicarCambio(muneco, muneco.valoresIniciales, 'personaje', id) as unknown as Record<string, unknown>;
const figura = ({ codigo, ...e }: (typeof EJEMPLOS)[keyof typeof EJEMPLOS]) => ({ figura: codigo, ...e });
/** Piezas de un modelo: una, salvo que el nombre diga otra cosa («-2p», «-3p»). Lo usa también validar_modelos.py. */
const piezas = (nombre: string) => Number(/-(\d)p(?:-2c)?$/.exec(nombre)?.[1] ?? 1);

export const BATERIA: [string, string, Record<string, unknown>][] = [
  ['llavero-relieve-lucia', 'llavero', { texto: 'LUCÍA' }],
  ['llavero-grabado-nandu', 'llavero', { texto: 'Ñandú', fuente: 'divertida', acabado: 'grabado', alturaRelieve: 1 }],
  ['llavero-nombre-largo', 'llavero', { texto: 'Maximiliano' }],
  ['llavero-huecos-boa8', 'llavero', { texto: 'BOA 8', fuente: 'divertida' }],
  ['llavero-corazon-icono', 'llavero', { forma: 'corazon', ancho: 45, alto: 40, texto: 'Ana', icono: 'estrella', posicionIcono: 'arriba', posicionAnilla: 'arriba' }],
  ['llavero-estrella-solo-icono', 'llavero', { forma: 'estrella', ancho: 45, alto: 45, texto: '', icono: 'rayo' }],
  ['llavero-nube-clara', 'llavero', { forma: 'nube', ancho: 60, alto: 35, texto: 'Pablo', fuente: 'clara', icono: 'luna', posicionIcono: 'derecha' }],
  ['llavero-dibujo-libre', 'llavero', { texto: 'LEO', icono: 'rayo', posicionIcono: 'libre', iconoX: 20, iconoY: 3, tamanoIcono: 12 }],
  ['llavero-dibujo-libre-recortado', 'llavero', { forma: 'circulo', ancho: 40, alto: 40, texto: '', acabado: 'grabado', alturaRelieve: 1, icono: 'flor', posicionIcono: 'libre', iconoX: 13, iconoY: 13, tamanoIcono: 14 }],
  ['iman-hola', 'iman', { texto: '¡Hola!' }],
  ['iman-dibujo-libre', 'iman', { texto: 'SOL', icono: 'estrella', posicionIcono: 'libre', iconoX: 12, iconoY: 12, tamanoIcono: 14 }],
  ['iman-corazon-d12', 'iman', { forma: 'corazon', ancho: 60, alto: 55, texto: 'MAMÁ', iman: 'd12x3', icono: 'flor' }],
  ['iman-hexagono-grabado', 'iman', { forma: 'hexagono', texto: 'J', alturaLetra: 25, acabado: 'grabado', alturaRelieve: 1 }],
  ['placa-aula-colgar', 'placa', {}],
  ['placa-dos-lineas-tornillos', 'placa', { texto: 'BIBLIOTECA\nSILENCIO', alto: 55, fijacion: 'tornillos', icono: 'ninguno' }],
  ['camiseta-iman-dozc', 'camiseta', { nombre: 'DOZC', numero: '1', linea1: 'V HOMENAJE', linea2: 'FÚTBOL SALA · 2026', ancho: 106, alto: 105 }],
  ['camiseta-por-defecto', 'camiseta', {}],
  ['camiseta-colgar-grabado', 'camiseta', { uso: 'colgar', acabado: 'grabado', alturaRelieve: 1, nombre: 'Ñandú', numero: '23', linea2: '' }],
  ['camiseta-pequena-todo', 'camiseta', { ancho: 50, alto: 50, nombre: 'MAXIMILIANO', numero: '99', fuente: 'redonda' }],
  ['camiseta-adorno-sin-franjas', 'camiseta', { uso: 'adorno', franjasMangas: false, franjaAbajo: false, borde: false, nombre: '', linea1: '', linea2: '', numero: '7', ancho: 100, alto: 99 }],
  ['llavero-forma-camiseta', 'llavero', { forma: 'camiseta', ancho: 45, alto: 45, texto: '7', posicionAnilla: 'arriba' }],
  ['iman-forma-camiseta', 'iman', { forma: 'camiseta', ancho: 60, alto: 59, texto: 'ANA' }],
  ['placa-dibujo-libre-tornillos', 'placa', { fijacion: 'tornillos', icono: 'corazon', posicionIcono: 'libre', iconoX: 40, iconoY: -10, tamanoIcono: 14 }],
  ['llavero-triangulo-arriba', 'llavero', { forma: 'triangulo', ancho: 46, alto: 40, texto: 'Teo', posicionAnilla: 'arriba' }],
  ['llavero-casa-llaves', 'llavero', { forma: 'casa', ancho: 42, alto: 40, texto: 'CASA', fuente: 'clara', posicionAnilla: 'arriba' }],
  ['llavero-anilla-derecha', 'llavero', { texto: 'PABLO', icono: 'estrella', posicionIcono: 'derecha', posicionAnilla: 'derecha' }],
  ['llavero-ovalo-anilla-abajo', 'llavero', { forma: 'ovalo', ancho: 50, alto: 30, texto: 'Sara', posicionAnilla: 'abajo' }],
  ['iman-triangulo-grabado', 'iman', { forma: 'triangulo', ancho: 70, alto: 61, texto: 'A', alturaLetra: 18, acabado: 'grabado', alturaRelieve: 1 }],
  ['iman-casa-icono', 'iman', { forma: 'casa', ancho: 60, alto: 58, texto: 'HOGAR', icono: 'corazon', posicionIcono: 'arriba' }],
  ['placa-ovalo-colgar', 'placa', { forma: 'ovalo', ancho: 110, alto: 60, texto: 'AULA 5', fijacion: 'colgar' }],
  ['llavero-imagen-cara', 'llavero', { texto: 'SOL', icono: 'imagen', imagen: CARA, posicionIcono: 'izquierda' }],
  ['iman-imagen-huella-grabado', 'iman', { forma: 'circulo', ancho: 50, alto: 50, texto: '', icono: 'imagen', imagen: HUELLA, acabado: 'grabado', alturaRelieve: 1 }],
  ['placa-imagen-libre-alreves', 'placa', { icono: 'imagen', imagen: CARA, imagenAlReves: true, posicionIcono: 'izquierda' }],
  ['llavero-cursiva-lucia', 'llavero', { texto: 'Lucía', fuente: 'cursiva' }],
  ['iman-cursiva-grabado', 'iman', { forma: 'circulo', ancho: 55, alto: 55, texto: 'Mamá', fuente: 'cursiva', acabado: 'grabado', alturaRelieve: 1 }],
  ['llavero-videojuego-nivel', 'llavero', { texto: 'NIVEL 2', fuente: 'videojuego', icono: 'estrella', posicionIcono: 'derecha' }],
  ['placa-videojuego-aula', 'placa', { texto: 'AULA\nCÓDIGO', alto: 55, fuente: 'videojuego', icono: 'ninguno' }],
  ['placa-escudo-grabado', 'placa', { forma: 'escudo', ancho: 70, alto: 80, texto: 'CEIP', acabado: 'grabado', icono: 'balon', posicionIcono: 'arriba', fijacion: 'ninguna' }],
  ['llavero-flor', 'llavero', { forma: 'flor', ancho: 46, alto: 46, texto: 'Ana', posicionAnilla: 'arriba' }],
  ['llavero-bocadillo', 'llavero', { forma: 'bocadillo', ancho: 55, alto: 42, texto: '¡Hola!' }],
  ['llavero-etiqueta', 'llavero', { forma: 'etiqueta', ancho: 60, alto: 28, texto: 'MOCHILA' }],
  ['llavero-hueso', 'llavero', { forma: 'hueso', ancho: 60, alto: 34, texto: 'TOBY', icono: 'huella', posicionIcono: 'derecha' }],
  ['llavero-gato', 'llavero', { forma: 'gato', ancho: 46, alto: 42, texto: 'MICHI', posicionAnilla: 'arriba' }],
  ['llavero-pez', 'llavero', { forma: 'pez', ancho: 65, alto: 38, texto: 'NEMO' }],
  ['llavero-cinta-f', 'llavero', { forma: 'cinta', ancho: 64, alto: 33, texto: 'CAMPEONA', posicionAnilla: 'arriba' }],
  ['llavero-explosion-f', 'llavero', { forma: 'explosion', ancho: 55, alto: 39, texto: '¡BUM!', posicionAnilla: 'arriba' }],
  ['llavero-corona-f', 'llavero', { forma: 'corona', ancho: 52, alto: 38, texto: 'REY', posicionAnilla: 'arriba' }],
  ['llavero-diamante-f', 'llavero', { forma: 'diamante', ancho: 50, alto: 40, texto: 'ALBA', posicionAnilla: 'arriba' }],
  ['llavero-trebol-f', 'llavero', { forma: 'trebol', ancho: 44, alto: 51, texto: 'SUERTE', posicionAnilla: 'arriba' }],
  ['llavero-sol-f', 'llavero', { forma: 'sol', ancho: 50, alto: 50, texto: 'SOL', posicionAnilla: 'arriba' }],
  ['llavero-seta-f', 'llavero', { forma: 'seta', ancho: 46, alto: 43, texto: 'SETA', posicionAnilla: 'arriba' }],
  ['llavero-libro-f', 'llavero', { forma: 'libro', ancho: 55, alto: 37, texto: 'LEO', posicionAnilla: 'arriba' }],
  ['llavero-mochila-f', 'llavero', { forma: 'mochila', ancho: 44, alto: 46, texto: '4º A', posicionAnilla: 'arriba' }],
  ['llavero-magdalena-f', 'llavero', { forma: 'magdalena', ancho: 44, alto: 49, texto: 'RICO', posicionAnilla: 'arriba' }],
  ['llavero-coche-f', 'llavero', { forma: 'coche', ancho: 63, alto: 40, texto: 'HUGO', posicionAnilla: 'arriba' }],
  ['llavero-autobus-f', 'llavero', { forma: 'autobus', ancho: 66, alto: 38, texto: 'RUTA 1', posicionAnilla: 'arriba' }],
  ['llavero-cohete-f', 'llavero', { forma: 'cohete', ancho: 64, alto: 42, texto: 'NOA', posicionAnilla: 'arriba' }],
  ['llavero-conejo-f', 'llavero', { forma: 'conejo', ancho: 42, alto: 48, texto: 'LILA', posicionAnilla: 'arriba' }],
  ['llavero-perro-f', 'llavero', { forma: 'perro', ancho: 54, alto: 39, texto: 'TOBY', posicionAnilla: 'arriba' }],
  ['llavero-rana-f', 'llavero', { forma: 'rana', ancho: 50, alto: 41, texto: 'CROAC', posicionAnilla: 'arriba' }],
  ['llavero-ballena-f', 'llavero', { forma: 'ballena', ancho: 65, alto: 40, texto: 'MAR', posicionAnilla: 'arriba' }],
  ['llavero-mariposa-f', 'llavero', { forma: 'mariposa', ancho: 52, alto: 44, texto: 'ALMA', posicionAnilla: 'arriba' }],
  ['llavero-tortuga-f', 'llavero', { forma: 'tortuga', ancho: 65, alto: 38, texto: 'LENTO', posicionAnilla: 'arriba' }],
  ['llavero-dinosaurio-f', 'llavero', { forma: 'dinosaurio', ancho: 60, alto: 45, texto: 'REX', posicionAnilla: 'arriba' }],
  ['iman-oso', 'iman', { forma: 'oso', ancho: 60, alto: 56, texto: 'LEO' }],
  ['iman-fantasma', 'iman', { forma: 'fantasma', ancho: 50, alto: 58, texto: '¡BU!' }],
  ['iman-manzana-grabado', 'iman', { forma: 'manzana', ancho: 58, alto: 62, texto: 'PROFE', acabado: 'grabado', alturaRelieve: 1 }],
  ['iman-octogono', 'iman', { forma: 'octogono', ancho: 55, alto: 55, texto: 'STOP' }],
  ['placa-mando', 'placa', { forma: 'mando', ancho: 110, alto: 72, texto: 'JUGANDO', icono: 'mando', posicionIcono: 'arriba' }],
  ['placa-entrada', 'placa', { forma: 'entrada', ancho: 120, alto: 55, texto: 'TEATRO\n5º B', icono: 'arcoiris', posicionIcono: 'izquierda' }],
  ['medalla-campeones', 'medalla', {}],
  ['medalla-robotica-engranaje', 'medalla', { contorno: 'engranaje', orilla: 'puntos', texto: 'RETO ROBÓTICO', textoAbajo: '5º B', centro: 'dibujo', icono: 'robot', adorno: 'estrellas', reves: 'LUCÍA\n2026' }],
  ['medalla-escudo-cordon-grabado', 'medalla', { contorno: 'escudo', colgar: 'cordon', acabado: 'grabado', alturaRelieve: 1, texto: 'EQUIPO ÑANDÚ', reves: 'CURSO 26-27' }],
  ['medalla-pequena-cinta-ancha', 'medalla', { diametro: 50, cinta: '25', contorno: 'sol', adorno: 'ninguno' }],
  ['medalla-cursiva-roseta', 'medalla', { contorno: 'roseta', orilla: 'bloques', fuente: 'cursiva', texto: 'Mejor lectora', textoAbajo: '', centro: 'dibujo', icono: 'corona' }],
  ['medalla-hexagono-imagen', 'medalla', { contorno: 'hexagono', fuente: 'videojuego', texto: 'NIVEL 10', centro: 'dibujo', icono: 'imagen', imagen: CARA, colgar: 'nada' }],
  ['ficha-cinco', 'ficha', {}],
  ['ficha-carro', 'ficha', { uso: 'carro', texto: 'ANA', reves: '5º B' }],
  ['ficha-hexagono-copa', 'ficha', { contorno: 'hexagono', orilla: 'liso', centro: 'dibujo', icono: 'copa', diametro: 35 }],
  ['ficha-pequena-puntos', 'ficha', { contorno: 'circulo', orilla: 'puntos', diametro: 25, texto: '1', grosor: 2 }],
  ['ficha-premio-estrellas', 'ficha', { contorno: 'roseta', texto: '10', textoArriba: 'PREMIO', adorno: 'estrellas', diametro: 50, reves: 'AULA\n5º B' }],
  ['trofeo-copa', 'trofeo', {}],
  ['trofeo-copa-pequena-redonda', 'trofeo', { altura: 70, peana: 'redonda', centro: 'dibujo', icono: 'rayo', texto: 'ATLETISMO' }],
  ['trofeo-estrella-robotica', 'trofeo', { remate: 'estrella', peana: 'cuadrada', centro: 'dibujo', icono: 'robot', texto: 'RETO ROBÓTICO\n5º B', reves: 'CEIP\n2026' }],
  ['trofeo-balon-grande', 'trofeo', { remate: 'balon', altura: 150, ancho: 100, texto: 'FÚTBOL SALA\nÑANDÚ', fuente: 'deportiva', alturaLetra: 10 }],
  ['trofeo-copa-alta-podio', 'trofeo', { remate: 'copaAlta', peana: 'podio', texto: 'PODIO\n2027' }],
  ['trofeo-copa-ancha-aros', 'trofeo', { remate: 'ensaladera', peana: 'aros', texto: 'TENIS' }],
  ['trofeo-corona-marco', 'trofeo', { remate: 'corona', peana: 'marco', texto: 'REINA DEL\nAJEDREZ' }],
  ['trofeo-escudo-hexagonal', 'trofeo', { remate: 'escudo', peana: 'hexagonal', centro: 'dibujo', icono: 'rayo', reves: 'CEIP' }],
  ['trofeo-corazon-ovalada', 'trofeo', { remate: 'corazon', peana: 'ovalada', texto: 'GRACIAS' }],
  ['trofeo-uno-inclinada', 'trofeo', { remate: 'uno', peana: 'inclinada' }],
  ['trofeo-diamante-dos-escalones', 'trofeo', { remate: 'diamante', peana: 'dosEscalones' }],
  ['trofeo-antorcha', 'trofeo', { remate: 'antorcha', texto: 'OLIMPIADA\nESCOLAR' }],
  ['trofeo-baloncesto-pequeno', 'trofeo', { remate: 'baloncesto', altura: 70, ancho: 40, peana: 'redonda', texto: '3x3' }],
  ['trofeo-peon', 'trofeo', { remate: 'peon', peana: 'cuadrada', texto: 'AJEDREZ' }],
  ['trofeo-lapiz', 'trofeo', { remate: 'lapiz', texto: 'CUENTOS' }],
  ['trofeo-cohete-pequeno', 'trofeo', { remate: 'cohete', altura: 70, ancho: 35, texto: 'STEAM' }],
  ['trofeo-cohete-grande', 'trofeo', { remate: 'cohete', altura: 150, ancho: 90, peana: 'podio', texto: 'ROBÓTICA' }],
  ['trofeo-medallon-imagen', 'trofeo', { remate: 'medallon', centro: 'dibujo', icono: 'imagen', imagen: CARA, fuente: 'cursiva', alturaLetra: 8, texto: 'Mejor lectora' }],
  ...PERSONAJES.map(({ valor }): [string, string, Record<string, unknown>] => [`muneco-${valor}`, 'muneco', personaje(valor)]),
  ['muneco-pequeno-llavero', 'muneco', { ...PERSONAJES[3].piezas, altura: 50, anilla: true }],
  ['muneco-grande-peana-cartel', 'muneco', { ...PERSONAJES[4].piezas, altura: 110, objeto: 'cartel', textoCartel: 'ÁNIMO', suelo: 'cuadrada', texto: 'ÑANDÚ' }],
  ['muneco-imagen', 'muneco', { ...PERSONAJES[0].piezas, pecho: 'dibujo', icono: 'imagen', imagen: CARA, peinado: 'rizado', gorro: 'birrete' }],
  ['figura-cohete', 'figura', {}],
  ['figura-nieve', 'figura', { forma1: 'esfera', ancho1: 48, alto1: 40, forma2: 'esfera', ancho2: 38, alto2: 31, forma3: 'esfera', ancho3: 30, alto3: 27, cara: true }],
  ['figura-seta', 'figura', { pisos: '2', forma1: 'cilindro', ancho1: 24, alto1: 30, forma2: 'cupula', ancho2: 56, alto2: 28 }],
  ['figura-torre-retorcida', 'figura', { forma1: 'cubo', ancho1: 44, alto1: 36, forma2: 'hexagono', ancho2: 36, alto2: 30, forma3: 'estrella', ancho3: 30, alto3: 24, giro: 45 }],
  ['figura-cubo', 'figura', { pisos: '1', forma1: 'cubo', ancho1: 40, alto1: 40 }],
  ...(['castillo', 'tarta', 'lapiz', 'huevo', 'ovni', 'joya', 'tornillo'] as const).map((m): [string, string, Record<string, unknown>] =>
    [`figura-${m}`, 'figura', aplicarCambio(PLANTILLAS.figura, PLANTILLAS.figura.valoresIniciales, 'modelo', m) as Record<string, unknown>]),
  ...(['unicornio', 'buho', 'tortuga', 'pez', 'mariposa', 'astronauta', 'cohete', 'coche'] as const).map((e): [string, string, Record<string, unknown>] =>
    [`dibujo-${e}-2p`, 'dibujo', figura(EJEMPLOS[e])]),
  // Uno de cada tema del catálogo (ADR-36).
  ...(['trebol', 'cactus', 'fugaz', 'astronauta', 'elefante', 'cangrejo', 'bici', 'marcianito', 'microscopio', 'guitarra', 'hamburguesa', 'tractor', 'castillo'] as const).map((i): [string, string, Record<string, unknown>] =>
    [`iman-solo-${i}`, 'iman', { forma: 'circulo', ancho: 45, alto: 45, texto: '', icono: i }]),
  ['dibujo-gato-2p', 'dibujo', {}],
  ['dibujo-dinosaurio-dos-caras-3p', 'dibujo', { ...figura(dinosaurio), caras: 'dos', texto: 'DINO', tamano: 80 }],
  ['dibujo-robot-pisos-2p', 'dibujo', { ...figura(robot), estilo: 'pisos', escalon: 1.4, texto: 'ROBI', fuente: 'videojuego' }],
  ['dibujo-pulpo-sin-peana', 'dibujo', { ...figura(pulpo), peana: false, tamano: 60 }],
  ['dibujo-gato-liso-grande', 'dibujo', { estilo: 'liso', peana: false, tamano: 150, grosor: 4 }],
  ['dibujo-gato-mitades-2p', 'dibujo', { caras: 'dos', peana: false }],
];

/** Diseños a dos colores: se exportan solo en 3MF (el STL no guarda colores) con el sufijo «-2c». */
export const BATERIA_DOS_COLORES: [string, string, Record<string, unknown>][] = [
  ['llavero-dozc-2c', 'llavero', { texto: 'DOZC', fuente: 'clara', icono: 'balon', posicionIcono: 'izquierda' }],
  ['llavero-incrustado-boa8-2c', 'llavero', { texto: 'BOA 8', fuente: 'divertida', acabado: 'grabado', alturaRelieve: 1 }],
  ['iman-hola-2c', 'iman', { texto: '¡Hola!', icono: 'corazon' }],
  ['placa-aula-2c', 'placa', {}],
  ['llavero-imagen-huella-2c', 'llavero', { texto: 'TOBY', icono: 'imagen', imagen: HUELLA, posicionIcono: 'derecha' }],
  ['llavero-cursiva-2c', 'llavero', { texto: 'Sofía', fuente: 'cursiva', icono: 'corazon', posicionIcono: 'derecha' }],
  ['llavero-videojuego-incrustado-2c', 'llavero', { texto: 'GAME', fuente: 'videojuego', acabado: 'grabado', alturaRelieve: 1 }],
  ['camiseta-dozc-2c', 'camiseta', { nombre: 'DOZC', numero: '1', linea1: 'V HOMENAJE', linea2: 'FÚTBOL SALA · 2026', ancho: 106, alto: 105 }],
  ['camiseta-grabada-2c', 'camiseta', { uso: 'colgar', acabado: 'grabado', alturaRelieve: 1, nombre: 'Ñandú', numero: '23', linea2: '' }],
  ['medalla-campeones-2c', 'medalla', { reves: 'LUCÍA' }],
  ['medalla-grabada-2c', 'medalla', { acabado: 'grabado', alturaRelieve: 1, reves: 'LUCÍA' }],
  ['ficha-cinco-2c', 'ficha', {}],
  ['trofeo-copa-2c', 'trofeo', { reves: 'CEIP 2026' }],
  ['trofeo-corona-podio-2c', 'trofeo', { remate: 'corona', peana: 'podio' }],
  ['trofeo-cohete-aros-2c', 'trofeo', { remate: 'cohete', peana: 'aros', texto: 'STEAM' }],
  ['trofeo-medallon-2c', 'trofeo', { remate: 'medallon', textoCentro: '2º' }],
  ['muneco-heroina-2c', 'muneco', { ...PERSONAJES[1].piezas, icono: 'rayo' }],
  ['muneco-astronauta-peana-2c', 'muneco', { ...PERSONAJES[7].piezas, suelo: 'redonda', texto: 'LUNA' }],
  ['muneco-hada-2c', 'muneco', { ...PERSONAJES[9].piezas }],
  ...(['pirata', 'ninja', 'vikingo', 'tortuga', 'papanoel', 'unicornio'] as const).map((v): [string, string, Record<string, unknown>] => [`muneco-${v}-2c`, 'muneco', personaje(v)]),
  ['iman-oso-arcoiris-2c', 'iman', { forma: 'oso', ancho: 60, alto: 56, texto: '', icono: 'arcoiris' }],
  ...(['trebol', 'astronauta', 'panda', 'raqueta', 'atomo', 'pina'] as const).map((i): [string, string, Record<string, unknown>] =>
    [`iman-solo-${i}-2c`, 'iman', { forma: 'circulo', ancho: 45, alto: 45, texto: '', icono: i }]),
  ['figura-tarta-2c', 'figura', aplicarCambio(PLANTILLAS.figura, PLANTILLAS.figura.valoresIniciales, 'modelo', 'tarta') as Record<string, unknown>],
  ['figura-casa-2c', 'figura', { pisos: '2', forma1: 'cubo', ancho1: 40, alto1: 30, forma2: 'piramide', ancho2: 50, alto2: 26 }],
  ['dibujo-gato-2p-2c', 'dibujo', { texto: 'MICHI' }],
  ['dibujo-robot-3p-2c', 'dibujo', { ...figura(robot), caras: 'dos' }],
];

let wasm: ManifoldToplevel;
beforeAll(async () => { ({ wasm } = await entorno()); });

describe('batería de modelos de referencia', () => {
  const dir = new URL('../salida/modelos/', import.meta.url);
  mkdirSync(dir, { recursive: true });
  const resumen: Record<string, unknown> = {};

  it.each(BATERIA)('%s', (nombre, plantilla, params) => {
    const r = procesar(wasm, PLANTILLAS[plantilla], params);
    expect(r.informe.avisos.filter((a) => a.gravedad === 'bloqueo')).toEqual([]);
    expect(r.informe.piezas).toBe(piezas(nombre));
    writeFileSync(new URL(`${nombre}.stl`, dir), aSTLBinario(r.malla, nombre));
    writeFileSync(new URL(`${nombre}.obj`, dir), aOBJ(r.malla, nombre));
    writeFileSync(new URL(`${nombre}.3mf`, dir), a3MF(r.malla, { nombre }));
    resumen[nombre] = { ...r.informe, avisos: r.informe.avisos.map((a) => a.codigo), ms: r.milisegundos };
    writeFileSync(new URL('resumen.json', dir), JSON.stringify(resumen, null, 1));
  });

  it.each(BATERIA_DOS_COLORES)('%s', (nombre, plantilla, params) => {
    const r = procesar(wasm, PLANTILLAS[plantilla], params, undefined, { dosColores: true });
    expect(r.informe.avisos.filter((a) => a.gravedad === 'bloqueo')).toEqual([]);
    expect(r.informe.piezas).toBe(piezas(nombre));
    expect(r.partes).toBeDefined();
    writeFileSync(new URL(`${nombre}.3mf`, dir), a3MFDosColores(r.partes!, { nombre, color: '#ffc531', color2: '#2e3038' }));
    resumen[nombre] = { ...r.informe, avisos: r.informe.avisos.map((a) => a.codigo), ms: r.milisegundos };
    writeFileSync(new URL('resumen.json', dir), JSON.stringify(resumen, null, 1));
  });
});
