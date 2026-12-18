begin;
-- Alta abierta: basta una cuenta con correo confirmado. Las invitaciones anteriores se conservan sin uso en la web.
create function public.ml_join_open(handle text) returns void
language plpgsql security definer set search_path = '' as $$
declare player_id uuid := auth.uid();
begin
  if player_id is null or not exists (
    select 1 from auth.users where id = player_id and email_confirmed_at is not null
  ) then raise exception 'Confirma tu correo para acceder.' using errcode = '42501'; end if;
  if handle is null or handle !~ '^[A-Za-z0-9_]{3,24}$' then raise exception 'Nombre de usuario inválido.'; end if;
  insert into marvelleague.players(id, handle) values (player_id, ml_join_open.handle) on conflict (id) do nothing;
end;
$$;
revoke all on function public.ml_join_open(text) from public, anon, authenticated;
grant execute on function public.ml_join_open(text) to authenticated;
commit;
