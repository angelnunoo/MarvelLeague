begin;

create table marvelleague.alliance_wars (
  id uuid primary key default gen_random_uuid(),
  challenger uuid not null references marvelleague.alliances,
  defender uuid not null references marvelleague.alliances,
  duration smallint not null check (duration between 1 and 7),
  proposed_at timestamptz not null default now(),
  first_day date,
  declined_at timestamptz,
  check(challenger <> defender),
  check (first_day is null or declined_at is null)
);
create table marvelleague.war_participants (
  war uuid references marvelleague.alliance_wars on delete cascade,
  player uuid references marvelleague.players on delete cascade,
  alliance uuid not null references marvelleague.alliances,
  primary key(war,player)
);
alter table marvelleague.alliance_wars enable row level security;
alter table marvelleague.war_participants enable row level security;

create function public.ml_war_action(alliance_id uuid, command text, payload jsonb default '{}'::jsonb) returns uuid
language plpgsql security definer set search_path = '' as $$
declare viewer uuid := marvelleague.require_player();
declare other_id uuid;
declare war_id uuid;
declare war marvelleague.alliance_wars;
declare today date := marvelleague.madrid_day(statement_timestamp());
declare challenge_code text := upper(trim(payload->>'code'));
begin
  if not exists (
    select from marvelleague.alliance_members m join marvelleague.alliances a on a.id = m.alliance
    where a.id = alliance_id and m.player = viewer and (a.owner = viewer or m.manager)
  ) then raise exception 'Se requieren permisos de administración de la alianza.' using errcode = '42501'; end if;
  if command = 'propose' then
    select id into other_id from marvelleague.alliances where war_code = challenge_code and id <> alliance_id;
    if not found then raise exception 'Alianza rival no disponible.'; end if;
    perform pg_advisory_xact_lock(hashtextextended('war:' || least(alliance_id,other_id) || ':' || greatest(alliance_id,other_id),0));
    if exists (select from marvelleague.alliance_wars where least(challenger,defender) = least(alliance_id,other_id)
      and greatest(challenger,defender) = greatest(alliance_id,other_id) and declined_at is null
      and (first_day is null or first_day + duration > today)) then raise exception 'Ya existe una guerra pendiente o en curso.'; end if;
    insert into marvelleague.alliance_wars(challenger,defender,duration)
      values(alliance_id,other_id,(payload->>'duration')::smallint) returning id into war_id;
    return war_id;
  end if;
  war_id := (payload->>'war')::uuid;
  select * into war from marvelleague.alliance_wars where id = war_id and defender = alliance_id for update;
  if not found or war.first_day is not null or war.declined_at is not null then raise exception 'Propuesta no disponible.'; end if;
  if command = 'decline' then
    update marvelleague.alliance_wars set declined_at = now() where id = war_id;
  elsif command = 'accept' then
    insert into marvelleague.war_participants
    select war_id,m.player,m.alliance from marvelleague.alliance_members m join marvelleague.players p on p.id = m.player and not p.blocked
    where m.alliance in (war.challenger,war.defender) and not exists (
      select from marvelleague.alliance_members other
      where other.player = m.player and other.alliance in (war.challenger,war.defender) and other.alliance <> m.alliance
    );
    if (select count(distinct alliance) from marvelleague.war_participants where war_participants.war = war_id) <> 2 then
      raise exception 'Cada alianza necesita al menos un participante exclusivo.';
    end if;
    update marvelleague.alliance_wars set first_day = today + 1 where id = war_id;
  else raise exception 'Operación de guerra no válida.';
  end if;
  return war_id;
end;
$$;

create function public.ml_alliance_wars(alliance_id uuid) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare viewer uuid := marvelleague.require_player();
declare today date := marvelleague.madrid_day(statement_timestamp());
declare result jsonb;
begin
  if not exists(select from marvelleague.alliance_members m where m.alliance = alliance_id and m.player = viewer)
  then raise exception 'Alianza no disponible.' using errcode = '42501'; end if;
  with selected as (
    select * from marvelleague.alliance_wars w where alliance_id in(w.challenger,w.defender) order by w.proposed_at desc limit 25
  ), daily_points as (
    select player,day,points from marvelleague.quiz_attempts where completed_at is not null
    union all select player,day,points from marvelleague.mode_attempts where finished_at is not null
    union all select player,day,points from marvelleague.guesser_attempts where completed_at is not null
  ), personal as (
    select w.id, wp.alliance, wp.player, coalesce(sum(s.points),0) as points
    from selected w join marvelleague.war_participants wp on wp.war = w.id
    left join daily_points s on s.player = wp.player and s.day >= w.first_day and s.day < w.first_day + w.duration
    group by w.id,wp.alliance,wp.player
  ), normalized as (
    select id,alliance,round(avg(points),2) as points,count(*) as players
    from personal group by id,alliance
  ), overview as (
    select w.id,w.duration,w.first_day,w.defender = alliance_id as incoming,
      a.name as challenger,b.name as defender,
      case when w.declined_at is not null then 'declined' when w.first_day is null then 'proposed'
        when today < w.first_day then 'scheduled' when today < w.first_day + w.duration then 'active' else 'finished' end as status,
      coalesce((select points from normalized where id = w.id and alliance = w.challenger),0) as challenger_points,
      coalesce((select points from normalized where id = w.id and alliance = w.defender),0) as defender_points,
      (select p.handle from personal s join marvelleague.players p on p.id = s.player
        where s.id = w.id and s.points > 0 order by s.points desc,p.handle limit 1) as mvp
    from selected w join marvelleague.alliances a on a.id = w.challenger join marvelleague.alliances b on b.id = w.defender
  )
  select coalesce(jsonb_agg(to_jsonb(overview)),'[]'::jsonb) into result from overview;
  return result;
end;
$$;

revoke all on function public.ml_war_action(uuid,text,jsonb), public.ml_alliance_wars(uuid) from public, anon, authenticated;
grant execute on function public.ml_war_action(uuid,text,jsonb), public.ml_alliance_wars(uuid) to authenticated;
commit;
