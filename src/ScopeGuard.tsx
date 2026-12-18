import { Component, type ReactNode } from 'react'
import { NotEnough } from './content/scope'

/** Si las obras marcadas no dan para una partida, lo explica en lugar de fallar. */
export class ScopeGuard extends Component<{ children: ReactNode }, { error?: Error }> {
  state: { error?: Error } = {}
  static getDerivedStateFromError(error: Error) { return { error } }
  render() {
    const { error } = this.state
    if (!error) return this.props.children
    return <section className="panel game-panel">
      <h2>{error instanceof NotEnough ? 'Faltan obras vistas' : 'No se pudo preparar la partida'}</h2>
      <p>{error instanceof NotEnough ? 'Con lo que has marcado no hay contenido suficiente para este minijuego.' : 'Recarga la página para intentarlo de nuevo.'}</p>
      <a className="primary" href="#mis-peliculas">Elegir mis películas</a>
    </section>
  }
}
