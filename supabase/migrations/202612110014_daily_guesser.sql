begin;

create table marvelleague.guesser_days (
  day date primary key,
  target text not null,
  catalogue jsonb not null,
  version int not null default 1,
  check (catalogue ? target)
);
create table marvelleague.guesser_attempts (
  player uuid references marvelleague.players on delete cascade,
  day date references marvelleague.guesser_days,
  guesses text[] not null default '{}',
  hints smallint not null default 0 check (hints between 0 and 2),
  completed_at timestamptz,
  points int check (points between 0 and 1000),
  primary key (player,day),
  check ((completed_at is null) = (points is null))
);
alter table marvelleague.guesser_days enable row level security;
alter table marvelleague.guesser_attempts enable row level security;

create function marvelleague.guesser_catalogue() returns jsonb
language sql stable set search_path = '' as $$
  select jsonb_object_agg(c.slug,jsonb_build_object('name',c.name,'alias',c.alias,'actor',c.debut_actor,'species',c.species,
    'gender',c.gender,'role',c.narrative_role,'debut',c.debut_title,'year',c.debut_year,'phase',c.debut_phase,
    'teams',coalesce((select jsonb_agg(value order by value) from marvelleague.character_tags
      where slug = c.slug and kind = 'affiliation'),'[]'::jsonb),
    'skills',coalesce((select jsonb_agg(value order by value) from marvelleague.character_tags
      where slug = c.slug and kind = 'ability'),'[]'::jsonb)))
  from marvelleague.characters c
$$;

create function marvelleague.prepare_guesser(first_day date) returns void
language plpgsql set search_path = '' as $$
declare snapshot jsonb := marvelleague.guesser_catalogue();
declare target_day date;
declare pick text;
begin
  perform pg_advisory_xact_lock(hashtext('marvelleague-guesser'));
  for target_day in select first_day + offset_days from generate_series(0,7) as days(offset_days) loop
    if exists(select from marvelleague.guesser_days where day = target_day) then continue; end if;
    select candidate into pick from jsonb_object_keys(snapshot) candidate
    where not exists(select from marvelleague.guesser_days where target = candidate and day between target_day - 14 and target_day + 14)
    order by md5(target_day || ':guesser:v1:' || candidate), candidate limit 1;
    if pick is null then raise exception 'Se requieren más personajes para preparar Guesser sin repeticiones.'; end if;
    insert into marvelleague.guesser_days(day,target,catalogue) values(target_day,pick,snapshot);
  end loop;
end;
$$;

create function marvelleague.guesser_compare(guess jsonb, target jsonb) returns jsonb
language sql immutable set search_path = '' as $$
  select jsonb_agg(jsonb_build_array(
    case when attr in ('skills','teams') then coalesce(nullif((select string_agg(value,' · ') from jsonb_array_elements_text(guess->attr)),''),'Sin ficha')
      when attr = 'continuity' then 'UCM principal' else guess->>attr end,
    case when attr = 'continuity' then 'exact'
      when attr in ('teams','skills') and (guess->attr) = (target->attr) and jsonb_array_length(guess->attr) > 0 then 'exact'
      when attr in ('teams','skills') and exists(select from jsonb_array_elements_text(guess->attr) value where (target->attr) ? value) then 'partial'
      when attr in ('teams','skills') then 'miss'
      when guess->attr = target->attr then 'exact'
      when attr in ('year','phase') and (guess->>attr)::int > (target->>attr)::int then 'down'
      when attr in ('year','phase') then 'up' else 'miss' end
  ) order by ord)
  from unnest(array['gender','species','continuity','teams','skills','role','debut','phase','year'])
    with ordinality attrs(attr,ord)
$$;

create function marvelleague.guesser_snapshot(attempt marvelleague.guesser_attempts, challenge marvelleague.guesser_days)
returns jsonb language sql stable set search_path = '' as $$
  select jsonb_build_object(
    'day', attempt.day, 'hints', attempt.hints, 'finished', attempt.completed_at is not null,
    'points', coalesce(attempt.points,greatest(0,1000 - 70 * cardinality(attempt.guesses) - 120 * attempt.hints)),
    'options', (select jsonb_agg(jsonb_build_object('id',id,'name',character->>'name','alias',character->>'alias') order by character->>'name')
      from jsonb_each(challenge.catalogue) item(id,character) where not id = any(attempt.guesses)),
    'rows', coalesce((select jsonb_agg(jsonb_build_object('id',id,'name',(challenge.catalogue->id)->>'name',
        'cells',marvelleague.guesser_compare(challenge.catalogue->id,challenge.catalogue->challenge.target)) order by seq desc)
      from unnest(attempt.guesses) with ordinality history(id,seq)),'[]'::jsonb),
    'clues', case attempt.hints
      when 1 then jsonb_build_array('Fase ' || ((challenge.catalogue->challenge.target)->>'phase'))
      when 2 then jsonb_build_array('Fase ' || ((challenge.catalogue->challenge.target)->>'phase'),
        'Intérprete de debut: ' || ((challenge.catalogue->challenge.target)->>'actor'))
      else '[]'::jsonb end
  )
$$;

create function public.ml_guesser_daily(action text default 'state', expected_day date default null,
  expected_attempts int default null, character_id text default null)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare player_id uuid := marvelleague.require_player();
declare today date := marvelleague.madrid_day(statement_timestamp());
declare challenge marvelleague.guesser_days;
declare attempt marvelleague.guesser_attempts;
begin
  select * into challenge from marvelleague.guesser_days where day = today;
  if not found then raise exception 'Guesser diario no disponible.'; end if;
  if action not in ('state','guess','hint') or action is null then raise exception 'Operación no válida.'; end if;
  if action <> 'state' and expected_day is distinct from today then raise exception 'El desafío ha cambiado.'; end if;
  if action = 'state' then
    insert into marvelleague.guesser_attempts(player,day) values(player_id,today) on conflict do nothing;
  end if;
  select * into attempt from marvelleague.guesser_attempts where player = player_id and day = today for update;
  if not found then raise exception 'Abre el desafío antes de jugar.'; end if;
  if attempt.completed_at is null and expected_attempts = cardinality(attempt.guesses) then
    if action = 'guess' then
      if character_id is null or length(character_id) > 50 or not (challenge.catalogue ? character_id) then raise exception 'Personaje no válido.'; end if;
      if not character_id = any(attempt.guesses) then
        update marvelleague.guesser_attempts
        set guesses = array_append(guesses,character_id), completed_at = case when character_id = challenge.target then statement_timestamp() end,
          points = case when character_id = challenge.target then greatest(0,1000 - 70 * cardinality(guesses) - 120 * hints) end
        where player = player_id and day = today returning * into attempt;
      end if;
    elsif action = 'hint' and attempt.hints < 2 and character_id = attempt.hints::text then
      update marvelleague.guesser_attempts set hints = hints + 1
        where player = player_id and day = today returning * into attempt;
    end if;
  end if;
  return marvelleague.guesser_snapshot(attempt,challenge);
end;
$$;

revoke all on function public.ml_guesser_daily(text,date,int,text) from public, anon, authenticated;
grant execute on function public.ml_guesser_daily(text,date,int,text) to authenticated;

commit;
