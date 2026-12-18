// Genera la migración que hace que las opciones del reparto diario salgan de la misma película.
import { readFileSync, writeFileSync } from 'node:fs'
import { roster } from '../src/content/roster.ts'
import { characters } from '../src/content/catalogue.ts'

const read = path => readFileSync(new URL(path, import.meta.url), 'utf8')
const titles = [...new Set(JSON.parse(read('../src/content/characters.json')).map(item => item.debut))]
const byId = new Map(characters.map(item => [item.id, item]))
const rows = titles.flatMap(title => roster.filter(item => item.works.includes(title))
  .map(item => ({ title, name: item.name, actor: item.actor, gender: byId.get(item.id).gender })))

const daily = read('../supabase/migrations/202612110008_daily_modes.sql').replace(/\r\n/g, '\n')
const start = daily.indexOf('create function marvelleague.mode_pool')
const body = daily.slice(start, daily.indexOf('$$;', start) + 3)
const from = body.indexOf("  select jsonb_build_object('prompt', '¿A quién interpretó '")
const to = body.indexOf('  union all', from)
const cast = `  select jsonb_build_object('prompt', '¿A quién interpretó ' || c.debut_actor || ' en ' || c.debut_title || '?',
    'answer', c.name, 'options', jsonb_build_array(c.name) || (
      select jsonb_agg(name) from (
        select t.name from marvelleague.title_cast t where t.name <> c.name and t.actor <> c.debut_actor
        group by t.name
        order by min(case when t.title = c.debut_title and t.gender = c.gender then 0 when t.title = c.debut_title then 1 else 2 end),
          md5(seed || c.slug || t.name)
        limit 3
      ) alternatives
    )) from marvelleague.characters c where game_id = 'cast'
`
const replaced = body.slice(0, from).replace('create function', 'create or replace function') + cast + body.slice(to)

writeFileSync(new URL('../supabase/migrations/202612180038_same_film_options.sql', import.meta.url),
  `-- Las opciones del reto de reparto salen de la misma película que la pregunta.
create table if not exists marvelleague.title_cast (
  title text not null, name text not null, actor text not null, gender text not null, primary key (title, name)
);
alter table marvelleague.title_cast enable row level security;
insert into marvelleague.title_cast(title, name, actor, gender)
select title, name, actor, gender from jsonb_to_recordset($json$${JSON.stringify(rows)}$json$::jsonb)
  as seed(title text, name text, actor text, gender text)
on conflict do nothing;

${replaced}
`)
console.log(rows.length, 'filas')
