begin;

alter table marvelleague.reports
  add column challenge_game text,
  add column challenge_day date,
  add column challenge_version integer,
  add column challenge_round integer;

create unique index ml_report_challenge_once on marvelleague.reports
  (reporter,challenge_game,challenge_day,challenge_version,challenge_round)
  where challenge_game is not null;

create function public.ml_report_challenge(game_id text, report_day date, round_index integer, reason text)
returns void language plpgsql security definer set search_path = '' as $$
declare viewer uuid := marvelleague.require_player();
declare published_version integer;
begin
  if reason is null or char_length(trim(reason)) not between 4 and 500 or round_index is null or round_index < 0
    then raise exception 'Reporte no válido.'; end if;
  if game_id = 'quiz' then
    select d.version into published_version from marvelleague.daily d
    join marvelleague.quiz_attempts a on a.day = d.day and a.player = viewer
    where d.day = report_day and round_index < jsonb_array_length(d.questions);
  elsif game_id = 'guesser' then
    select d.version into published_version from marvelleague.guesser_days d
    join marvelleague.guesser_attempts a on a.day = d.day and a.player = viewer
    where d.day = report_day and round_index = 0;
  else
    select d.version into published_version from marvelleague.mode_challenges d
    join marvelleague.mode_attempts a on a.day = d.day and a.game = d.game and a.player = viewer
    where d.game = game_id and d.day = report_day and round_index < jsonb_array_length(d.questions);
  end if;
  if published_version is null then raise exception 'Desafío no disponible.' using errcode = '42501'; end if;
  insert into marvelleague.reports(reporter,body,reason,challenge_game,challenge_day,challenge_version,challenge_round)
  values (viewer,format('%s · %s · v%s · ronda %s',game_id,report_day,published_version,round_index+1),
    trim(reason),game_id,report_day,published_version,round_index)
  on conflict do nothing;
end;
$$;

revoke all on function public.ml_report_challenge(text,date,integer,text) from public, anon, authenticated;
grant execute on function public.ml_report_challenge(text,date,integer,text) to authenticated;

commit;

