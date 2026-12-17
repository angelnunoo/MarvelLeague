begin;

create function marvelleague.archive_data(game_id text, from_day date) returns jsonb
language plpgsql stable set search_path = '' as $$
begin
  perform marvelleague.require_player();
  if from_day is null or from_day >= marvelleague.madrid_day(statement_timestamp()) then
    raise exception 'El archivo solo incluye días anteriores.';
  end if;
  if game_id='quiz' then
    return (select questions from marvelleague.daily where day=from_day);
  end if;
  return (select snap from marvelleague.mode_challenges where game=game_id and day=from_day);
end;
$$;
revoke all on function marvelleague.archive_data(text,date) from public,anon,authenticated;

create or replace function public.ml_daily_archive(game_id text, from_day date) returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_agg(jsonb_build_object('prompt',q->'prompt','options',q->'options') order by pos)
  from jsonb_array_elements(marvelleague.archive_data(game_id,from_day)) with ordinality as items(q,pos)
$$;

create function public.ml_archive_check(game_id text, from_day date, question_index int, choice text)
returns boolean language plpgsql stable security definer set search_path = '' as $$
declare q jsonb := marvelleague.archive_data(game_id,from_day)->question_index;
begin
  if question_index is null or question_index<0 or q is null or choice is null or not ((q->'options') ? choice) then
    raise exception 'Respuesta no disponible.';
  end if;
  return choice=q->>'answer';
end;
$$;

create function public.ml_guesser_archive(from_day date, tried text[] default '{}', clue_count int default 0)
returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare challenge marvelleague.guesser_days;
declare practice marvelleague.guesser_attempts;
begin
  perform marvelleague.require_player();
  if from_day is null or from_day >= marvelleague.madrid_day(statement_timestamp()) then
    raise exception 'El archivo solo incluye días anteriores.';
  end if;
  select * into challenge from marvelleague.guesser_days where day=from_day;
  if not found then return null; end if;
  if tried is null or clue_count is null or clue_count not between 0 and 2
    or cardinality(tried)>(select count(*) from jsonb_object_keys(challenge.catalogue))
    or cardinality(tried)<>(select count(distinct id) from unnest(tried) id)
    or exists(select from unnest(tried) with ordinality as attempts(id,seq)
      where not (challenge.catalogue ? id) or (id=challenge.target and seq<cardinality(tried)))
  then raise exception 'Historial no válido.'; end if;
  practice.day:=from_day;
  practice.guesses:=tried;
  practice.hints:=clue_count;
  practice.points:=0;
  if challenge.target=any(tried) then practice.completed_at:=statement_timestamp(); end if;
  return marvelleague.guesser_snapshot(practice,challenge);
end;
$$;

revoke all on function public.ml_daily_archive(text,date),public.ml_archive_check(text,date,int,text),
 public.ml_guesser_archive(date,text[],int) from public,anon;
grant execute on function public.ml_daily_archive(text,date),public.ml_archive_check(text,date,int,text),
 public.ml_guesser_archive(date,text[],int) to authenticated;
commit;
