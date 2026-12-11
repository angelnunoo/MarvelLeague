begin;

create table marvelleague.rewards (
  player uuid references marvelleague.players on delete cascade,
  reward text not null,
  earned_at timestamptz not null default statement_timestamp(),
  primary key (player,reward)
);
alter table marvelleague.rewards enable row level security;

create function public.ml_rewards() returns jsonb
language plpgsql security definer set search_path = '' as $$
declare viewer uuid := marvelleague.require_player();
declare profile jsonb := public.ml_profile();
declare today date := marvelleague.madrid_day(statement_timestamp());
declare daily_count int;
declare weekly_count int := (profile->>'weeklyGames')::int;
declare games int := (profile->>'games')::int;
declare xp int := (profile->>'xp')::int;
declare eligible text[] := '{}';
begin
  select (select count(*) from marvelleague.quiz_attempts q where q.player = viewer and q.day = today and q.completed_at is not null)
    + (select count(*) from marvelleague.mode_attempts a where a.player = viewer and a.day = today and a.finished_at is not null)
    + (select count(*) from marvelleague.guesser_attempts g where g.player = viewer and g.day = today and g.completed_at is not null)
    into daily_count;
  if games >= 1 then eligible := array_append(eligible,'first-game'); end if;
  if (profile->>'hits')::int >= 100 then eligible := array_append(eligible,'century'); end if;
  if xp >= 1350 then eligible := array_append(eligible,'veteran'); end if;
  if (profile->>'bestStreak')::int >= 7 then eligible := array_append(eligible,'streak-seven'); end if;
  if daily_count >= 2 then eligible := array_append(eligible,'mission-daily:' || today); end if;
  if weekly_count >= 5 then eligible := array_append(eligible,'mission-weekly:' || (today - extract(isodow from today)::int + 1)); end if;
  insert into marvelleague.rewards(player,reward) select viewer, reward from unnest(eligible) reward on conflict do nothing;
  return jsonb_build_object('daily',daily_count,'weekly',weekly_count,
    'earned',(select coalesce(jsonb_agg(reward order by earned_at desc,reward),'[]'::jsonb) from marvelleague.rewards where player = viewer));
end;
$$;

revoke all on function public.ml_rewards() from public, anon, authenticated;
grant execute on function public.ml_rewards() to authenticated;
commit;
