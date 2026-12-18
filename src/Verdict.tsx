const good = /^(¡|✓)/
const bad = /^(Incorrecto|Respuesta|La respuesta|Todavía|×|Prueba)/

/** Aviso de acierto o fallo. `turn` hace que la animación se repita aunque el texto no cambie. */
export function Verdict({ text, turn }: { text: string; turn?: number | string }) {
  const tone = bad.test(text) ? ' bad' : good.test(text) ? ' good' : ''
  return <p role="status" className={'verdict' + tone}>{text && <span key={turn}>{text}</span>}</p>
}
