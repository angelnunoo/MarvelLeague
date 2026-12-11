begin;

create table marvelleague.series (
  title text primary key,
  us_release date not null,
  first_phase smallint check (first_phase between 4 and 6),
  source_id bigint not null references marvelleague.sources
);
create table marvelleague.characters (
  slug text primary key,
  name text not null,
  alias text not null,
  debut_actor text not null,
  species text not null,
  gender text not null,
  narrative_role text not null,
  debut_title text not null references marvelleague.films,
  debut_year smallint not null,
  debut_phase smallint not null,
  source_id bigint not null references marvelleague.sources
);
create table marvelleague.character_tags (
  slug text references marvelleague.characters on delete cascade,
  kind text check (kind in ('affiliation', 'ability')),
  value text not null,
  primary key (slug, kind, value)
);
create table marvelleague.character_works (
  slug text references marvelleague.characters on delete cascade,
  film text references marvelleague.films,
  series text references marvelleague.series,
  check (num_nonnulls(film, series) = 1),
  unique nulls not distinct (slug, film, series)
);
alter table marvelleague.series enable row level security;
alter table marvelleague.characters enable row level security;
alter table marvelleague.character_tags enable row level security;
alter table marvelleague.character_works enable row level security;

create temporary table ml_release_seed (
  title text, kind text, released date, phase smallint, source text
) on commit drop;

insert into ml_release_seed values
  ('Black Widow', 'film', date '2021-07-09', 4, 'https://en.wikipedia.org/wiki/List_of_Marvel_Cinematic_Universe_films'),
  ('Shang-Chi and the Legend of the Ten Rings', 'film', date '2021-09-03', 4, 'https://en.wikipedia.org/wiki/List_of_Marvel_Cinematic_Universe_films'),
  ('Eternals', 'film', date '2021-11-05', 4, 'https://en.wikipedia.org/wiki/List_of_Marvel_Cinematic_Universe_films'),
  ('Spider-Man: No Way Home', 'film', date '2021-12-17', 4, 'https://en.wikipedia.org/wiki/List_of_Marvel_Cinematic_Universe_films'),
  ('Doctor Strange in the Multiverse of Madness', 'film', date '2022-05-06', 4, 'https://en.wikipedia.org/wiki/List_of_Marvel_Cinematic_Universe_films'),
  ('Thor: Love and Thunder', 'film', date '2022-07-08', 4, 'https://en.wikipedia.org/wiki/List_of_Marvel_Cinematic_Universe_films'),
  ('Black Panther: Wakanda Forever', 'film', date '2022-11-11', 4, 'https://en.wikipedia.org/wiki/List_of_Marvel_Cinematic_Universe_films'),
  ('Ant-Man and the Wasp: Quantumania', 'film', date '2023-02-17', 5, 'https://en.wikipedia.org/wiki/List_of_Marvel_Cinematic_Universe_films'),
  ('Guardians of the Galaxy Vol. 3', 'film', date '2023-05-05', 5, 'https://en.wikipedia.org/wiki/List_of_Marvel_Cinematic_Universe_films'),
  ('The Marvels', 'film', date '2023-11-10', 5, 'https://en.wikipedia.org/wiki/List_of_Marvel_Cinematic_Universe_films'),
  ('Deadpool & Wolverine', 'film', date '2024-07-26', 5, 'https://en.wikipedia.org/wiki/List_of_Marvel_Cinematic_Universe_films'),
  ('Captain America: Brave New World', 'film', date '2025-02-14', 5, 'https://en.wikipedia.org/wiki/List_of_Marvel_Cinematic_Universe_films'),
  ('Thunderbolts*', 'film', date '2025-05-02', 5, 'https://en.wikipedia.org/wiki/List_of_Marvel_Cinematic_Universe_films'),
  ('The Fantastic Four: First Steps', 'film', date '2025-07-25', 6, 'https://en.wikipedia.org/wiki/List_of_Marvel_Cinematic_Universe_films'),
  ('Spider-Man: Brand New Day', 'film', date '2026-07-31', 6, 'https://en.wikipedia.org/wiki/List_of_Marvel_Cinematic_Universe_films'),
  ('WandaVision', 'series', date '2021-01-15', 4, 'https://en.wikipedia.org/wiki/List_of_Marvel_Cinematic_Universe_television_series_(Marvel_Studios)'),
  ('The Falcon and the Winter Soldier', 'series', date '2021-03-19', 4, 'https://en.wikipedia.org/wiki/List_of_Marvel_Cinematic_Universe_television_series_(Marvel_Studios)'),
  ('Loki', 'series', date '2021-06-09', 4, 'https://en.wikipedia.org/wiki/List_of_Marvel_Cinematic_Universe_television_series_(Marvel_Studios)'),
  ('What If...?', 'series', date '2021-08-11', 4, 'https://en.wikipedia.org/wiki/List_of_Marvel_Cinematic_Universe_television_series_(Marvel_Studios)'),
  ('Hawkeye', 'series', date '2021-11-24', 4, 'https://en.wikipedia.org/wiki/List_of_Marvel_Cinematic_Universe_television_series_(Marvel_Studios)'),
  ('Moon Knight', 'series', date '2022-03-30', 4, 'https://en.wikipedia.org/wiki/List_of_Marvel_Cinematic_Universe_television_series_(Marvel_Studios)'),
  ('Ms. Marvel', 'series', date '2022-06-08', 4, 'https://en.wikipedia.org/wiki/List_of_Marvel_Cinematic_Universe_television_series_(Marvel_Studios)'),
  ('I Am Groot', 'series', date '2022-08-10', 4, 'https://en.wikipedia.org/wiki/List_of_Marvel_Cinematic_Universe_television_series_(Marvel_Studios)'),
  ('She-Hulk: Attorney at Law', 'series', date '2022-08-18', 4, 'https://en.wikipedia.org/wiki/List_of_Marvel_Cinematic_Universe_television_series_(Marvel_Studios)'),
  ('Secret Invasion', 'series', date '2023-06-21', 5, 'https://en.wikipedia.org/wiki/List_of_Marvel_Cinematic_Universe_television_series_(Marvel_Studios)'),
  ('Echo', 'series', date '2024-01-09', 5, 'https://en.wikipedia.org/wiki/List_of_Marvel_Cinematic_Universe_television_series_(Marvel_Studios)'),
  ('Agatha All Along', 'series', date '2024-09-18', 5, 'https://en.wikipedia.org/wiki/List_of_Marvel_Cinematic_Universe_television_series_(Marvel_Studios)'),
  ('Your Friendly Neighborhood Spider-Man', 'series', date '2025-01-29', 5, 'https://en.wikipedia.org/wiki/List_of_Marvel_Cinematic_Universe_television_series_(Marvel_Studios)'),
  ('Daredevil: Born Again', 'series', date '2025-03-04', 5, 'https://en.wikipedia.org/wiki/List_of_Marvel_Cinematic_Universe_television_series_(Marvel_Studios)'),
  ('Ironheart', 'series', date '2025-06-24', 5, 'https://en.wikipedia.org/wiki/List_of_Marvel_Cinematic_Universe_television_series_(Marvel_Studios)'),
  ('Eyes of Wakanda', 'series', date '2025-08-01', 6, 'https://en.wikipedia.org/wiki/List_of_Marvel_Cinematic_Universe_television_series_(Marvel_Studios)'),
  ('Marvel Zombies', 'series', date '2025-09-24', 6, 'https://en.wikipedia.org/wiki/List_of_Marvel_Cinematic_Universe_television_series_(Marvel_Studios)'),
  ('Wonder Man', 'series', date '2026-01-27', 6, 'https://en.wikipedia.org/wiki/List_of_Marvel_Cinematic_Universe_television_series_(Marvel_Studios)'),
  ('VisionQuest', 'series', date '2026-10-13', 6, 'https://en.wikipedia.org/wiki/List_of_Marvel_Cinematic_Universe_television_series_(Marvel_Studios)'),
  ('Agents of S.H.I.E.L.D.', 'series', date '2013-09-24', null, 'https://en.wikipedia.org/wiki/List_of_Marvel_Cinematic_Universe_television_series_(Marvel_Television)'),
  ('Agent Carter', 'series', date '2015-01-06', null, 'https://en.wikipedia.org/wiki/List_of_Marvel_Cinematic_Universe_television_series_(Marvel_Television)'),
  ('Daredevil', 'series', date '2015-04-10', null, 'https://en.wikipedia.org/wiki/List_of_Marvel_Cinematic_Universe_television_series_(Marvel_Television)'),
  ('Jessica Jones', 'series', date '2015-11-20', null, 'https://en.wikipedia.org/wiki/List_of_Marvel_Cinematic_Universe_television_series_(Marvel_Television)'),
  ('Luke Cage', 'series', date '2016-09-30', null, 'https://en.wikipedia.org/wiki/List_of_Marvel_Cinematic_Universe_television_series_(Marvel_Television)'),
  ('Iron Fist', 'series', date '2017-03-17', null, 'https://en.wikipedia.org/wiki/List_of_Marvel_Cinematic_Universe_television_series_(Marvel_Television)'),
  ('The Defenders', 'series', date '2017-08-18', null, 'https://en.wikipedia.org/wiki/List_of_Marvel_Cinematic_Universe_television_series_(Marvel_Television)'),
  ('Inhumans', 'series', date '2017-09-29', null, 'https://en.wikipedia.org/wiki/List_of_Marvel_Cinematic_Universe_television_series_(Marvel_Television)'),
  ('The Punisher', 'series', date '2017-11-17', null, 'https://en.wikipedia.org/wiki/List_of_Marvel_Cinematic_Universe_television_series_(Marvel_Television)'),
  ('Runaways', 'series', date '2017-11-21', null, 'https://en.wikipedia.org/wiki/List_of_Marvel_Cinematic_Universe_television_series_(Marvel_Television)'),
  ('Cloak & Dagger', 'series', date '2018-06-07', null, 'https://en.wikipedia.org/wiki/List_of_Marvel_Cinematic_Universe_television_series_(Marvel_Television)');

create temporary table ml_character_seed (
  slug text, name text, alias text, actor text, species text, gender text, role text,
  debut text, year smallint, phase smallint, affiliations jsonb, abilities jsonb, works jsonb, source text
) on commit drop;

insert into ml_character_seed values
  ('iron-man', 'Iron Man', 'Tony Stark', 'Robert Downey Jr.', 'Humano', 'Masculino', 'Héroe', 'Iron Man', 2008, 1, '["Vengadores"]'::jsonb, '["Vuelo","Armadura"]'::jsonb, '["Iron Man","The Avengers","Avengers: Endgame"]'::jsonb, 'https://en.wikipedia.org/wiki/Marvel_Cinematic_Universe%3A_Phase_One'),
  ('hulk', 'Hulk', 'Bruce Banner', 'Edward Norton', 'Humano', 'Masculino', 'Héroe', 'The Incredible Hulk', 2008, 1, '["Vengadores"]'::jsonb, '["Fuerza sobrehumana","Transformación"]'::jsonb, '["The Incredible Hulk","The Avengers","Avengers: Endgame"]'::jsonb, 'https://en.wikipedia.org/wiki/Marvel_Cinematic_Universe%3A_Phase_One'),
  ('black-widow', 'Black Widow', 'Natasha Romanoff', 'Scarlett Johansson', 'Humano', 'Femenino', 'Héroe', 'Iron Man 2', 2010, 1, '["Vengadores","S.H.I.E.L.D."]'::jsonb, '["Combate","Espionaje"]'::jsonb, '["Iron Man 2","The Avengers","Avengers: Endgame"]'::jsonb, 'https://en.wikipedia.org/wiki/Marvel_Cinematic_Universe%3A_Phase_One'),
  ('captain-america', 'Captain America', 'Steve Rogers', 'Chris Evans', 'Humano', 'Masculino', 'Héroe', 'Captain America: The First Avenger', 2011, 1, '["Vengadores"]'::jsonb, '["Fuerza sobrehumana","Combate"]'::jsonb, '["Captain America: The First Avenger","The Avengers","Avengers: Endgame"]'::jsonb, 'https://en.wikipedia.org/wiki/Marvel_Cinematic_Universe%3A_Phase_One'),
  ('thor', 'Thor', 'Thor Odinson', 'Chris Hemsworth', 'Asgardiano', 'Masculino', 'Héroe', 'Thor', 2011, 1, '["Vengadores"]'::jsonb, '["Vuelo","Fuerza sobrehumana","Relámpagos"]'::jsonb, '["Thor","The Avengers","Avengers: Endgame"]'::jsonb, 'https://en.wikipedia.org/wiki/Marvel_Cinematic_Universe%3A_Phase_One'),
  ('loki', 'Loki', 'Loki Laufeyson', 'Tom Hiddleston', 'Gigante de hielo', 'Masculino', 'Antihéroe', 'Thor', 2011, 1, '[]'::jsonb, '["Ilusión","Magia"]'::jsonb, '["Thor","The Avengers","Loki"]'::jsonb, 'https://en.wikipedia.org/wiki/Marvel_Cinematic_Universe%3A_Phase_One'),
  ('hawkeye', 'Hawkeye', 'Clint Barton', 'Jeremy Renner', 'Humano', 'Masculino', 'Héroe', 'Thor', 2011, 1, '["Vengadores","S.H.I.E.L.D."]'::jsonb, '["Tiro con arco","Combate"]'::jsonb, '["Thor","The Avengers","Hawkeye"]'::jsonb, 'https://en.wikipedia.org/wiki/Marvel_Cinematic_Universe%3A_Phase_One'),
  ('nick-fury', 'Nick Fury', 'Nicholas Fury', 'Samuel L. Jackson', 'Humano', 'Masculino', 'Héroe', 'Iron Man', 2008, 1, '["S.H.I.E.L.D."]'::jsonb, '["Espionaje"]'::jsonb, '["Iron Man","The Avengers","Secret Invasion"]'::jsonb, 'https://en.wikipedia.org/wiki/Marvel_Cinematic_Universe%3A_Phase_One'),
  ('star-lord', 'Star-Lord', 'Peter Quill', 'Chris Pratt', 'Híbrido humano y celestial', 'Masculino', 'Héroe', 'Guardians of the Galaxy', 2014, 2, '["Guardianes de la Galaxia"]'::jsonb, '["Pilotaje"]'::jsonb, '["Guardians of the Galaxy","Guardians of the Galaxy Vol. 2","Avengers: Infinity War"]'::jsonb, 'https://movies.disney.com/marvels-guardians-of-the-galaxy'),
  ('gamora', 'Gamora', 'Gamora', 'Zoë Saldaña', 'Zehoberei', 'Femenino', 'Héroe', 'Guardians of the Galaxy', 2014, 2, '["Guardianes de la Galaxia"]'::jsonb, '["Combate"]'::jsonb, '["Guardians of the Galaxy","Guardians of the Galaxy Vol. 2","Avengers: Infinity War"]'::jsonb, 'https://movies.disney.com/marvels-guardians-of-the-galaxy'),
  ('rocket', 'Rocket', 'Rocket Raccoon', 'Bradley Cooper', 'Mapache modificado', 'Masculino', 'Héroe', 'Guardians of the Galaxy', 2014, 2, '["Guardianes de la Galaxia"]'::jsonb, '["Ingeniería","Pilotaje"]'::jsonb, '["Guardians of the Galaxy","Guardians of the Galaxy Vol. 2","Avengers: Infinity War"]'::jsonb, 'https://movies.disney.com/marvels-guardians-of-the-galaxy'),
  ('groot', 'Groot', 'Groot', 'Vin Diesel', 'Humanoide arbóreo', 'Masculino', 'Héroe', 'Guardians of the Galaxy', 2014, 2, '["Guardianes de la Galaxia"]'::jsonb, '["Extensión de ramas"]'::jsonb, '["Guardians of the Galaxy"]'::jsonb, 'https://movies.disney.com/marvels-guardians-of-the-galaxy'),
  ('drax', 'Drax', 'Drax el Destructor', 'Dave Bautista', 'Extraterrestre', 'Masculino', 'Héroe', 'Guardians of the Galaxy', 2014, 2, '["Guardianes de la Galaxia"]'::jsonb, '["Fuerza sobrehumana","Combate"]'::jsonb, '["Guardians of the Galaxy","Guardians of the Galaxy Vol. 2","Avengers: Infinity War"]'::jsonb, 'https://movies.disney.com/marvels-guardians-of-the-galaxy'),
  ('doctor-strange', 'Doctor Strange', 'Stephen Strange', 'Benedict Cumberbatch', 'Humano', 'Masculino', 'Héroe', 'Doctor Strange', 2016, 3, '[]'::jsonb, '["Magia","Portales"]'::jsonb, '["Doctor Strange","Avengers: Infinity War","Avengers: Endgame"]'::jsonb, 'https://www.disneyplus.com/explore/articles/marvel-movies-in-order'),
  ('black-panther', 'Black Panther', 'T''Challa', 'Chadwick Boseman', 'Humano', 'Masculino', 'Héroe', 'Captain America: Civil War', 2016, 3, '[]'::jsonb, '["Fuerza sobrehumana","Combate"]'::jsonb, '["Captain America: Civil War","Black Panther","Avengers: Infinity War"]'::jsonb, 'https://www.disneyplus.com/explore/articles/marvel-movies-in-order'),
  ('spider-man', 'Spider-Man', 'Peter Parker', 'Tom Holland', 'Humano', 'Masculino', 'Héroe', 'Captain America: Civil War', 2016, 3, '[]'::jsonb, '["Sentido arácnido","Fuerza sobrehumana"]'::jsonb, '["Captain America: Civil War","Spider-Man: Homecoming","Avengers: Infinity War"]'::jsonb, 'https://www.disneyplus.com/explore/articles/marvel-movies-in-order'),
  ('captain-marvel', 'Captain Marvel', 'Carol Danvers', 'Brie Larson', 'Humano', 'Femenino', 'Héroe', 'Captain Marvel', 2019, 3, '[]'::jsonb, '["Vuelo","Energía","Fuerza sobrehumana"]'::jsonb, '["Captain Marvel","Avengers: Endgame","The Marvels"]'::jsonb, 'https://www.disneyplus.com/explore/articles/marvel-movies-in-order');

insert into marvelleague.sources(url, reviewed_on)
select source, date '2026-12-11' from (
  select source from ml_release_seed union select source from ml_character_seed
) urls on conflict (url) do nothing;

insert into marvelleague.films(title, us_release, phase, source_id)
select seed.title, seed.released, seed.phase, source.id
from ml_release_seed seed join marvelleague.sources source on source.url = seed.source
where seed.kind = 'film';

insert into marvelleague.series(title, us_release, first_phase, source_id)
select seed.title, seed.released, seed.phase, source.id
from ml_release_seed seed join marvelleague.sources source on source.url = seed.source
where seed.kind = 'series';

insert into marvelleague.characters
select seed.slug, seed.name, seed.alias, seed.actor, seed.species, seed.gender, seed.role,
  seed.debut, seed.year, seed.phase, source.id
from ml_character_seed seed join marvelleague.sources source on source.url = seed.source;

insert into marvelleague.character_tags
select seed.slug, tag.kind, item.value
from ml_character_seed seed
cross join lateral (values ('affiliation', seed.affiliations), ('ability', seed.abilities)) tag(kind, items)
cross join lateral jsonb_array_elements_text(tag.items) item(value);

insert into marvelleague.character_works
select seed.slug, film.title, series.title
from ml_character_seed seed
cross join lateral jsonb_array_elements_text(seed.works) work(title)
left join marvelleague.films film on film.title = work.title
left join marvelleague.series series on series.title = work.title;

commit;
