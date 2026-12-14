// PequeFábrica 3D. © David 2026. Diseñado por David OZC.
// Licencia CC BY-NC-ND 4.0 (Reconocimiento - NoComercial - SinObraDerivada). Uso gratuito en centros educativos.
/** Red de seguridad: si algo falla al dibujar una página, se explica en vez de dejar la pantalla en blanco. */
import { Component, type ReactNode } from 'react';
import { enlaceInicio } from './ruta';

export class Fallo extends Component<{ children: ReactNode }, { fallo: boolean }> {
  state = { fallo: false };

  static getDerivedStateFromError() {
    return { fallo: true };
  }

  componentDidCatch(error: unknown) {
    // Solo en la consola del propio navegador: no se envía a ningún sitio.
    console.error('PequeFábrica 3D:', error);
  }

  render() {
    if (!this.state.fallo) return this.props.children;
    return (
      <div className="cargando">
        <div className="no-encontrado" role="alert">
          <h1>¡Vaya! Algo se ha atascado</h1>
          <p>Tus diseños guardados siguen en «Mis diseños». Vuelve a la portada y prueba otra vez.</p>
          <a className="boton boton--principal" href={enlaceInicio} onClick={() => this.setState({ fallo: false })}>Ir a la portada</a>
        </div>
      </div>
    );
  }
}
