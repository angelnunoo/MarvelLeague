// Recompensas solo cosméticas. Los códigos coinciden con ml_save_profile y ml_set_banner.
export const cosmetics = {
  'first-game': { badge: 'Primera partida', title: 'Recluta de la liga', frame: 'Bronce' },
  century: { badge: 'Cien aciertos', title: 'Centurión', frame: 'Plata' },
  veteran: { badge: 'Veterano', title: 'Veterano de la liga', frame: 'Oro' },
  'streak-seven': { badge: 'Racha de siete días', title: 'Guardián de la racha', frame: 'Cósmico' },
  'quiz-perfect': { badge: '10 de 10', title: 'Memoria perfecta', frame: 'Esmeralda' },
  'guesser-five': { badge: 'Cinco identidades', title: 'Rastreador', frame: 'Zafiro' },
  'duel-first': { badge: 'Primer duelo', title: 'Rival amistoso', frame: 'Rubí' },
  'mission-ten': { badge: 'Diez misiones', title: 'Agente de campo', frame: 'Obsidiana' },
}
export type Reward = keyof typeof cosmetics
export const rewardName = (code: string) => {
  const [type, id, date] = code.split(':')
  if (type === 'mission' && date) return 'Misión completada · ' + date
  if (type === 'mission-daily') return 'Misión diaria · ' + id
  if (type === 'mission-weekly') return 'Misión semanal · ' + id
  return cosmetics[type as Reward]?.badge ?? type
}
