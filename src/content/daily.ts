import { madridDay } from '../engine.ts'

/** Semilla de la partida del día: cambia a medianoche (España peninsular) y es igual para todos. */
export const dailySeed = (game: string, date = new Date()) => `dia:${madridDay(date)}:${game}`
