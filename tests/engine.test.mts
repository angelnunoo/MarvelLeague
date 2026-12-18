import assert from 'node:assert/strict'
import { test } from 'vitest'
import { gradeWord, madridDay, nextMadridDay, normalizeWord, questions, randomFrom, shuffle } from '../src/engine.ts'
import { films } from '../src/films.ts'

test('Madrid cambia de día a la hora UTC correcta en invierno y verano', () => {
  for (const [input, expected] of [
    ['2026-01-30T12:00:00Z', '2026-01-30T23:00:00.000Z'],
    ['2026-03-29T12:00:00Z', '2026-03-29T22:00:00.000Z'],
    ['2026-10-25T12:00:00Z', '2026-10-25T23:00:00.000Z'],
  ]) {
    const current = new Date(input)
    const boundary = nextMadridDay(current)
    assert.equal(new Date(boundary).toISOString(), expected)
    assert.equal(madridDay(new Date(boundary - 1)), madridDay(current))
    assert.notEqual(madridDay(new Date(boundary)), madridDay(current))
  }
})

test('Wordle consume primero las coincidencias exactas y luego las parciales', () => {
  assert.deepEqual(gradeWord('LOOOO', 'GROOT'), ['miss', 'miss', 'exact', 'exact', 'miss'])
  assert.deepEqual(gradeWord('ORGAN', 'GROOT'), ['partial', 'exact', 'partial', 'miss', 'miss'])
  assert.equal(normalizeWord('  Ánt Mán '), 'ANTMAN')
})

test('365 semillas generan rondas reproducibles con una solución por pregunta', () => {
  for (let day = 0; day < 365; day++) {
    for (const game of ['quiz', 'impostor', 'true-false', 'higher-lower', 'survival', 'speedrun'] as const) {
      const seed = `${day}:${game}`
      const rounds = questions(game, randomFrom(seed))
      assert.deepEqual(rounds, questions(game, randomFrom(seed)))
      for (const round of rounds) assert.equal(round.options.filter(option => option === round.answer).length, 1)
    }
    const selected = shuffle(films, randomFrom(String(day))).slice(0, 8)
    assert.equal(new Set(selected.map(film => film[1])).size, 8)
  }
})

import { characterPool, difficulties } from '../src/content/catalogue'
import { compareSet, guesserScore, guesserCells } from '../src/Guesser'
import { emojiRounds, acceptsEmojiAnswer } from '../src/content/emoji'
import { buildDraft, buildGrid, solveAssignments } from '../src/content/grid'
import { contentGames, contentRounds } from '../src/content/trivia'
import { quizRounds } from '../src/content/quiz'
import { buildConnections, connectionGroups } from '../src/content/connections'
import { groups } from '../src/Connections'
import { identify, characters } from '../src/content/catalogue'
import { bank, practiceRounds, sharedGames, size } from '../src/content/bank'

test('Guesser distingue exactas, parciales y ordinales y limita la puntuación', () => {
  assert.equal(compareSet(['a', 'b'], ['b', 'a']), 'exact')
  assert.equal(compareSet(['a', 'b'], ['b', 'c']), 'partial')
  assert.equal(compareSet(['a'], ['c']), 'miss')
  assert.equal(compareSet([], ['a']), 'unknown')
  const candidates = characterPool('Media')
  const thor = candidates.find(character => character.id === 'thor')!
  const ironMan = candidates.find(character => character.id === 'iron-man')!
  assert.equal(guesserCells(ironMan, thor).at(-1)?.[1], 'up')
  assert.equal(guesserCells(thor, ironMan).at(-1)?.[1], 'down')
  assert.equal(guesserScore(3, 1), 670)
  assert.equal(guesserScore(100, 8), 0)
})

test('Nuevas fichas verificadas aparecen en Guesser, Emoji y Quiz sin comparar vacíos', () => {
  const added = ['kate-bishop', 'ms-marvel', 'moon-knight']
  assert.ok(added.every(id => characters.some(character => character.id === id)))
  const kate = characters.find(character => character.id === 'kate-bishop')!
  const kamala = characters.find(character => character.id === 'ms-marvel')!
  assert.equal(identify(characters, 'Caballero Luna')?.id, 'moon-knight')
  assert.equal(guesserCells(kate, kamala)[1][1], 'unknown')
  for (const [day, difficulty] of [[1, 'Fácil'], [3, 'Media'], [12, 'Difícil'], [20, 'Experto']] as const) {
    const emoji = emojiRounds(`${day}:new-catalogue`, difficulty)
    assert.equal(emoji.length, 5)
    assert.ok(emoji.every(round => round.options.filter(option => acceptsEmojiAnswer(round, option)).length === 1))
  }
  const quiz = practiceRounds('quiz', 'new-catalogue', 'Media', [])
  assert.equal(quiz.length, 10)
  assert.equal(new Set(quiz.map(question => question.solution)).size, quiz.length)
  assert.ok(quiz.every(question => question.source && question.explanation))
})

test('365 semillas y cuatro dificultades respetan las reglas de los nuevos juegos', () => {
  for (let day = 0; day < 365; day++) {
    for (const difficulty of difficulties) {
      const seed = `${day}:${difficulty}`
      const grid = buildGrid(seed, difficulty)
      const gridPlan = solveAssignments(grid.slots)
      assert.equal(new Set(gridPlan).size, 9)
      assert.ok(gridPlan?.every((id, index) => grid.slots[index].includes(id)))
      assert.equal(new Set(solveAssignments(buildDraft(seed, difficulty).map(item => item.accepts))).size, 5)
      assert.ok(characterPool(difficulty).length >= 5)
      const emoji = emojiRounds(seed, difficulty)
      const quiz = quizRounds(seed, difficulty)
      assert.equal(quiz.length, 10)
      assert.equal(new Set(quiz.map(question => question.id)).size, 10)
      for (const question of quiz) {
        assert.equal(new Set(question.options).size, 4)
        assert.ok(question.options.includes(question.answer))
        assert.ok(question.explanation)
        if (difficulty === 'Experto') assert.ok(question.reasoning)
      }
      assert.equal(emoji.length, 5)
      assert.equal(new Set(emoji.map(round => round.symbols.join(''))).size, 5)
      for (const round of emoji) {
        assert.equal(new Set(round.options).size, 4)
        assert.ok(acceptsEmojiAnswer(round, round.alias))
        assert.deepEqual(round.options.filter(choice => acceptsEmojiAnswer(round, choice)), [round.answer])
      }
      for (const game of contentGames) {
        const rounds = contentRounds(game, seed, difficulty)
        assert.equal(rounds.length, 5, game)
        for (const round of rounds) {
          assert.equal(round.options.filter(option => option === round.answer).length, 1, game)
          assert.ok(round.options.length >= 2, game)
        }
      }
    }
  }
}, 60000)
test('Emoji limita pistas y alternativas a las obras marcadas como vistas', () => {
  const watched = new Set(['Captain America: Civil War','Thor','Iron Man','Guardians of the Galaxy','Black Panther'])
  const allowed = new Set(['Spider-Man','Thor','Iron Man','Rocket','Black Panther','Guardians of the Galaxy','Guardianes de la Galaxia','Drax','Nova Corps','Shuri','Loki','Dora Milaje','La Batalla del aeropuerto','Captain America: Civil War','Nebula','Mantis'])
  assert.deepEqual(emojiRounds('insuficiente','Media',new Set(['Thor'])), [])
  const rounds = emojiRounds('compatible','Media',watched)
  assert.equal(rounds.length,5)
  for (const round of rounds) {
    assert.ok(watched.has(round.work))
    assert.ok(allowed.has(round.answer))
    assert.ok(round.options.every(option => allowed.has(option)))
  }
})

test('Connections admite una sola agrupación en 365 tableros', () => {
  for (let day = 0; day < 365; day++) {
    const board = buildConnections('board:' + day)
    const chosen = connectionGroups.filter(group => board.some(item => item.title === group.title))
    for (const group of board) for (const entry of group.entries) {
      assert.deepEqual(chosen.filter(other => other.members.includes(entry)).map(other => other.title), [group.title])
    }
    assert.equal(new Set(board.flatMap(group => group.entries)).size, 16)
  }
})
