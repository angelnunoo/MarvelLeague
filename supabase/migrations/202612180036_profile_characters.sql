begin;
-- Personajes que se pueden elegir como favorito (más que los que usan los minijuegos).
create table if not exists marvelleague.profile_characters (slug text primary key);
alter table marvelleague.profile_characters enable row level security;
revoke all on marvelleague.profile_characters from public, anon, authenticated;
insert into marvelleague.profile_characters(slug)
  select unnest(string_to_array('iron-man,hulk,black-widow,captain-america,thor,loki,hawkeye,nick-fury,star-lord,gamora,rocket,groot,drax,doctor-strange,black-panther,spider-man,captain-marvel,kate-bishop,ms-marvel,moon-knight,war-machine,pepper-potts,obadiah-stane,phil-coulson,whiplash,red-skull,winter-soldier,peggy-carter,odin,heimdall,aldrich-killian,malekith,falcon,sharon-carter,nebula,ronan,yondu,ultron,vision,ant-man,hank-pym,wasp,yellowjacket,zemo,wong,ancient-one,mordo,kaecilius,mantis,ego,vulture,mj,ned-leeds,hela,valkyrie,korg,grandmaster,shuri,okoye,nakia,killmonger,mbaku,ulysses-klaue,ghost,yon-rogg,mysterio,yelena,red-guardian,taskmaster,shang-chi,katy,wenwu,sersi,ikaris,thena,namor,ironheart,america-chavez,gorr,adam-warlock,high-evolutionary,abomination,agatha-harkness,ajak,arishem,arthur-harrow,ben-grimm,captain-carter,cassie-lang,cosmo,dar-benn,daredevil,deadpool,death,doc-ock,druig,echo,electro,frigga,giah,galactus,gilgamesh,gravik,green-goblin,happy-hogan,he-who-remains,iron-fist,jane-foster,janet-van-dyne,jessica-jones,johnny-storm,kang,khonshu,kilgrave,kingo,kingpin,kraglin,lizard,luke-cage,makkari,maria-hill,mobius,monica-rambeau,mr-fantastic,ouroboros,phastos,quicksilver,ravonna-renslayer,red-hulk,sandman,scarlet-scarab,scarlet-witch,sentry,she-hulk,sif,silver-surfer,spider-man-andrew,spider-man-tobey,sprite,sue-storm,sylvie,talos,thanos,the-collector,the-hood,the-leader,the-punisher,the-watcher,may-parker,us-agent,valentina,white-vision,wiccan,wolverine,wonder-man,xialing', ','))
  union select slug from marvelleague.characters
  on conflict do nothing;
alter table marvelleague.profiles drop constraint if exists profiles_favorite_character_fkey;
alter table marvelleague.profiles add constraint profiles_favorite_character_fkey
  foreign key (favorite_character) references marvelleague.profile_characters(slug);
-- El resumen incluye el nombre visible y el favorito para la cabecera.
create or replace function public.ml_player_summary() returns jsonb
language sql stable security definer set search_path = '' as $$
  with dates as (
    select marvelleague.madrid_day(statement_timestamp()) as today
  ),
  results as (
    select q.points, q.day, true as quiz from marvelleague.quiz_attempts q
    where q.player = auth.uid() and q.completed_at is not null
    union all
    select a.points, a.day, false from marvelleague.mode_attempts a
    where a.player = auth.uid() and a.finished_at is not null
    union all
    select g.points, g.day, false from marvelleague.guesser_attempts g
    where g.player = auth.uid() and g.completed_at is not null
  )
  select jsonb_build_object(
    'handle', p.handle,
    'displayName', coalesce((select nullif(s.display_name,'') from marvelleague.profile_style s where s.player = p.id), p.handle),
    'favoriteCharacter', (select v.favorite_character from marvelleague.profiles v where v.player = p.id),
    'points', coalesce((select sum(points) from results
      where day >= date_trunc('month', dates.today::timestamp)::date and day <= dates.today), 0),
    'completedToday', exists (select from results where quiz and day = dates.today),
    'friends', (select count(*) from marvelleague.friendships f
      join marvelleague.players u on u.id = case when f.first_player = p.id then f.second_player else f.first_player end
      where p.id in (f.first_player, f.second_player) and f.accepted_at is not null and not u.blocked)
  )
  from marvelleague.players p cross join dates where p.id = auth.uid() and not p.blocked
$$;

revoke all on function public.ml_player_summary() from public, anon, authenticated;
grant execute on function public.ml_player_summary() to authenticated;
commit;
