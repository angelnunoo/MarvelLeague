// Genera la migración que lleva a PostgreSQL el contenido nuevo de los retos diarios. No toca días ya preparados.
import { writeFileSync, existsSync } from 'node:fs'
import { test } from 'vitest'
import { characters } from '../src/content/catalogue'
import narrative from '../src/content/quiz.json'
import { emojiRounds } from '../src/content/emoji'

const path = 'supabase/migrations/202612170032_content_expansion.sql'
const json = (value: unknown) => '$content$' + JSON.stringify(value) + '$content$::jsonb'

test('escribe la migración', () => {
  if (existsSync(path) && !process.env.REWRITE) return
  const added = narrative.filter(item => 'source' in item)
  const emoji = new Map<string, unknown>()
  for (let day = 0; day < 3000; day++) for (const round of emojiRounds('sql:' + day, ['Fácil', 'Media', 'Difícil', 'Experto'][day % 4] as 'Fácil')) {
    const prompt = round.category + ' · ' + round.symbols.join(' ')
    if (!emoji.has(prompt)) emoji.set(prompt, { prompt, answer: round.answer, options: round.options })
  }
  writeFileSync(path, `begin;
-- Ampliación de contenido: ${characters.length} personajes, ${added.length} preguntas narrativas y ${emoji.size} emojis.
-- Solo añade filas; los retos ya publicados guardan su propia copia y no cambian.

create temporary table ml_new_characters on commit drop as
select value as c from jsonb_array_elements(${json(characters)})
where not exists(select from marvelleague.characters existing where existing.slug = value->>'id')
  -- La tabla exige debut en película; los debuts en series siguen solo en prácticas.
  and exists(select from marvelleague.films f where f.title = value->>'debut');

insert into marvelleague.sources(url, reviewed_on)
select distinct c->>'source', date '2026-12-17' from ml_new_characters
on conflict (url) do nothing;

insert into marvelleague.characters
select c->>'id', c->>'name', c->>'alias', c->>'actor', c->>'species', c->>'gender', c->>'role',
  c->>'debut', (c->>'year')::smallint, (c->>'phase')::smallint, source.id
from ml_new_characters join marvelleague.sources source on source.url = c->>'source';

insert into marvelleague.character_tags
select c->>'id', tag.kind, item.value from ml_new_characters
cross join lateral (values ('affiliation', c->'teams'), ('ability', c->'skills')) tag(kind, items)
cross join lateral jsonb_array_elements_text(tag.items) item(value)
on conflict do nothing;

insert into marvelleague.character_works
select c->>'id', film.title, series.title from ml_new_characters
cross join lateral jsonb_array_elements_text(c->'works') work(title)
left join marvelleague.films film on film.title = work.title
left join marvelleague.series series on series.title = work.title and film.title is null
where num_nonnulls(film.title, series.title) = 1
on conflict do nothing;

insert into marvelleague.narrative_quiz_bank(id, item)
select value->>'id', value from jsonb_array_elements(${json(added)})
on conflict (id) do nothing;

insert into marvelleague.daily_question_bank(game, question)
select game, jsonb_build_object('prompt', value->>'prompt', 'answer', value->>'answer', 'options', value->'options')
from jsonb_array_elements(${json(added)})
cross join (values ('survival'), ('speedrun')) modes(game)
on conflict do nothing;

insert into marvelleague.daily_question_bank(game, question)
select 'emoji', value from jsonb_array_elements(${json([...emoji.values()])})
where not exists(select from marvelleague.daily_question_bank b where b.game = 'emoji' and b.question->>'prompt' = value->>'prompt')
on conflict do nothing;

commit;
`)
}, 60000)
