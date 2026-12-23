// PequeFábrica 3D. © David 2026. Diseñado por David OZC.
// Licencia CC BY-NC-ND 4.0 (Reconocimiento - NoComercial - SinObraDerivada). Uso gratuito en centros educativos.
/** Tarjetas de la portada. `plantilla` enlaza con el registro; sin ella, el proyecto está en camino. */
export type IdIlustracion = 'llavero' | 'iman' | 'placa' | 'camiseta' | 'medalla' | 'ficha' | 'trofeo' | 'muneco' | 'dibujo' | 'figuras' | 'mas';

export interface ProyectoPortada {
  id: IdIlustracion;
  titulo: string;
  frase: string;
  color: string;
  plantilla?: string;
}

export const PROYECTOS: ProyectoPortada[] = [
  { id: 'llavero', titulo: 'Llavero', frase: 'Con tu nombre y un agujero para la anilla.', color: 'var(--naranja)', plantilla: 'llavero' },
  { id: 'iman', titulo: 'Imán para la nevera', frase: 'Con un hueco detrás para pegar el imán.', color: 'var(--turquesa)', plantilla: 'iman' },
  { id: 'placa', titulo: 'Placa con nombre', frase: 'Para la puerta de tu cuarto o de la clase.', color: 'var(--azul)', plantilla: 'placa' },
  { id: 'camiseta', titulo: 'Camiseta de equipo', frase: 'Con tu nombre, tu número y franjas.', color: 'var(--amarillo)', plantilla: 'camiseta' },
  { id: 'medalla', titulo: 'Medalla', frase: 'Para premios y torneos, con sitio para la cinta.', color: 'var(--violeta)', plantilla: 'medalla' },
  { id: 'ficha', titulo: 'Fichas y monedas', frase: 'Para juegos, premios de clase o el carro.', color: 'var(--turquesa)', plantilla: 'ficha' },
  { id: 'trofeo', titulo: 'Trofeo', frase: 'Copas y premios de pie para tus competiciones.', color: 'var(--amarillo)', plantilla: 'trofeo' },
  { id: 'muneco', titulo: 'Muñeco', frase: 'Un personaje por piezas: robot, gato, astronauta…', color: 'var(--rosa)', plantilla: 'muneco' },
  { id: 'dibujo', titulo: 'Del dibujo al 3D', frase: 'Sube un dibujo plano y conviértelo en un muñeco.', color: 'var(--naranja)', plantilla: 'dibujo' },
  { id: 'figuras', titulo: 'Figuras', frase: 'Cohetes, casas y torres con cubos, conos y esferas.', color: 'var(--azul)', plantilla: 'figura' },
  { id: 'mas', titulo: 'Y mucho más', frase: 'Marcapáginas, letras gigantes, sellos…', color: 'var(--violeta)' },
];
