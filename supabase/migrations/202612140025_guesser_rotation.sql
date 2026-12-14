begin;

create or replace function marvelleague.prepare_guesser(first_day date) returns void
language plpgsql set search_path = '' as $$
declare snapshot jsonb := marvelleague.guesser_catalogue();
declare target_day date;
declare pick text;
begin
  perform pg_advisory_xact_lock(hashtext('marvelleague-guesser'));
  for target_day in select first_day + offset_days from generate_series(0,7) as days(offset_days) loop
    if exists(select from marvelleague.guesser_days where day = target_day) then continue; end if;
    select candidate into pick
    from jsonb_object_keys(snapshot) candidate
    cross join lateral (
      select coalesce(min(abs(d.day - target_day)),31) as distance
      from marvelleague.guesser_days d
      where d.target = candidate and d.day between target_day - 30 and target_day + 30
    ) separation
    order by separation.distance desc, md5(target_day || ':guesser:v2:' || candidate), candidate
    limit 1;
    if pick is null then raise exception 'Se requieren personajes para preparar Guesser.'; end if;
    insert into marvelleague.guesser_days(day,target,catalogue,version) values(target_day,pick,snapshot,2);
  end loop;
end;
$$;

create or replace function marvelleague.guesser_compare(guess jsonb, target jsonb) returns jsonb
language sql immutable set search_path = '' as $$
  select jsonb_agg(jsonb_build_array(
    case when attr in ('skills','teams') then coalesce(nullif((select string_agg(value,' · ') from jsonb_array_elements_text(guess->attr)),''),'Sin ficha')
      when attr = 'continuity' then 'UCM principal' else coalesce(guess->>attr,'Sin ficha') end,
    case when attr = 'continuity' then 'exact'
      when attr in ('skills','teams') and (coalesce(jsonb_array_length(guess->attr),0) = 0 or coalesce(jsonb_array_length(target->attr),0) = 0) then 'unknown'
      when guess->>attr is null or target->>attr is null then 'unknown'
      when guess->attr = target->attr then 'exact'
      when attr in ('teams','skills') and exists(select from jsonb_array_elements_text(guess->attr) value where (target->attr) ? value) then 'partial'
      when attr in ('year','phase') and (guess->>attr)::int > (target->>attr)::int then 'down'
      when attr in ('year','phase') then 'up' else 'miss' end
  ) order by ord)
  from unnest(array['gender','species','continuity','teams','skills','role','debut','phase','year'])
    with ordinality attrs(attr,ord)
$$;

alter table marvelleague.guesser_attempts
  add column surrendered_at timestamptz,
  add constraint ml_guesser_outcome_exclusive check (completed_at is null or surrendered_at is null);

create or replace function marvelleague.guesser_snapshot(attempt marvelleague.guesser_attempts, challenge marvelleague.guesser_days)
returns jsonb language sql stable set search_path = '' as $$
  select jsonb_build_object(
    'day', attempt.day, 'hints', attempt.hints, 'finished', attempt.completed_at is not null or attempt.surrendered_at is not null,
    'surrendered', attempt.surrendered_at is not null,
    'points', case when attempt.surrendered_at is not null then 0
      else coalesce(attempt.points,greatest(0,1000 - 70 * cardinality(attempt.guesses) - 120 * attempt.hints)) end,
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

create or replace function public.ml_guesser_daily(action text default 'state', expected_day date default null,
  expected_attempts int default null, character_id text default null)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare player_id uuid := marvelleague.require_player();
declare today date := marvelleague.madrid_day(statement_timestamp());
declare challenge marvelleague.guesser_days;
declare attempt marvelleague.guesser_attempts;
begin
  select * into challenge from marvelleague.guesser_days where day = today;
  if not found then raise exception 'Guesser diario no disponible.'; end if;
  if action not in ('state','guess','hint','give-up') or action is null then raise exception 'Operación no válida.'; end if;
  if action <> 'state' and expected_day is distinct from today then raise exception 'El desafío ha cambiado.'; end if;
  if action = 'state' then
    insert into marvelleague.guesser_attempts(player,day) values(player_id,today) on conflict do nothing;
  end if;
  select * into attempt from marvelleague.guesser_attempts where player = player_id and day = today for update;
  if not found then raise exception 'Abre el desafío antes de jugar.'; end if;
  if attempt.completed_at is null and attempt.surrendered_at is null and expected_attempts = cardinality(attempt.guesses) then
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
    elsif action = 'give-up' then
      update marvelleague.guesser_attempts set surrendered_at = statement_timestamp()
        where player = player_id and day = today returning * into attempt;
    end if;
  end if;
  return marvelleague.guesser_snapshot(attempt,challenge);
end;
$$;

create or replace function public.ml_daily_available() returns table(game text, completed boolean)
language plpgsql stable security definer set search_path = '' as $$
declare player_id uuid := marvelleague.require_player();
declare today date := marvelleague.madrid_day(statement_timestamp());
begin
  return query
    select c.game, a.finished_at is not null
    from marvelleague.mode_challenges c left join marvelleague.mode_attempts a
      on a.game = c.game and a.day = c.day and a.player = player_id
    where c.day = today
    union all
    select 'guesser', a.completed_at is not null or a.surrendered_at is not null
    from marvelleague.guesser_days c left join marvelleague.guesser_attempts a on a.day = c.day and a.player = player_id
    where c.day = today order by 1;
end;
$$;

commit;

