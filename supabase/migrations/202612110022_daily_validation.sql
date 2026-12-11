begin;

create or replace function marvelleague.valid_mode(challenge jsonb, count_required integer) returns boolean
language sql immutable set search_path = '' as $$
  select case when jsonb_typeof(challenge) = 'array' and count_required is not null then
    jsonb_array_length(challenge) = count_required and not exists (
      select 1 from jsonb_array_elements(challenge) question
      where case when jsonb_typeof(question) = 'object'
        and jsonb_typeof(question->'prompt') = 'string'
        and jsonb_typeof(question->'answer') = 'string'
        and jsonb_typeof(question->'options') = 'array'
      then length(trim(question->>'prompt')) = 0 or length(trim(question->>'answer')) = 0
        or not ((question->'options') ? (question->>'answer'))
        or jsonb_array_length(question->'options') < 2
        or exists (select from jsonb_array_elements(question->'options') option
          where jsonb_typeof(option) <> 'string' or length(trim(option#>>'{}')) = 0)
        or (select count(distinct value) from jsonb_array_elements_text(question->'options')) <> jsonb_array_length(question->'options')
      else true end
    )
  else false end
$$;

create function marvelleague.mode_fingerprint(challenge jsonb) returns text
language sql immutable set search_path = '' as $$
  select md5(jsonb_agg(jsonb_build_array(question->>'prompt',question->>'answer')
    order by question->>'prompt',question->>'answer')::text)
  from jsonb_array_elements(challenge) question
$$;

create or replace function marvelleague.prepare_modes(first_day date) returns void
language plpgsql set search_path = '' as $$
declare mode marvelleague.daily_modes;
declare target date;
declare snapshot jsonb;
declare selected_variant int;
declare alternate jsonb;
begin
  perform pg_advisory_xact_lock(hashtext('marvelleague-daily-modes'));
  for mode in select * from marvelleague.daily_modes order by game loop
    for target in select first_day + offset_days from generate_series(0,7) as days(offset_days) loop
      if exists (select 1 from marvelleague.mode_challenges where game = mode.game and day = target) then continue; end if;
      begin
        alternate := null;
        selected_variant := null;
        for variation in 0..4 loop
          snapshot := marvelleague.generate_mode(mode.game, target, variation);
          if marvelleague.valid_mode(snapshot, mode.rounds) and not exists (
            select 1 from marvelleague.mode_challenges where game = mode.game
              and day between target - 14 and target + 14
              and marvelleague.mode_fingerprint(snap) = marvelleague.mode_fingerprint(snapshot)
          ) then selected_variant := variation; exit; end if;
          if alternate is null and marvelleague.valid_mode(snapshot, mode.rounds) and not exists (
            select 1 from marvelleague.mode_challenges where game = mode.game
              and day between target - 14 and target + 14 and snap = snapshot
          ) then alternate := snapshot; end if;
          snapshot := null;
        end loop;
        snapshot := coalesce(snapshot,alternate);
        if snapshot is null then raise exception 'Sin contenido válido y distinto en cinco variantes.'; end if;
        insert into marvelleague.mode_challenges(game, day, snap) values(mode.game, target, snapshot);
        insert into marvelleague.mode_runs(game, day, outcome, detail)
          values(mode.game, target, case when selected_variant = 0 then 'prepared' else 'reserve' end,
            case when selected_variant is null then 'Reserva con distinto orden tras agotar conjuntos recientes.' end);
      exception when others then
        insert into marvelleague.mode_runs(game, day, outcome, detail) values(mode.game, target, 'error', sqlstate || ': ' || sqlerrm);
      end;
    end loop;
  end loop;
end;
$$;


commit;
