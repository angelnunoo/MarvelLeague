begin;
with source as (
  insert into marvelleague.sources(url, reviewed_on)
    values ('https://editorial.rottentomatoes.com/guide/marvel-movies-in-order/', '2026-12-11')
    returning id
)
insert into marvelleague.films(title, us_release, phase, source_id)
select entry.title, entry.us_release::date, entry.phase, entry.source_id from source cross join lateral (values
  ('Iron Man', '2008-05-02', 1, source.id),
  ('The Incredible Hulk', '2008-06-13', 1, source.id),
  ('Iron Man 2', '2010-05-07', 1, source.id),
  ('Thor', '2011-05-06', 1, source.id),
  ('Captain America: The First Avenger', '2011-07-22', 1, source.id),
  ('The Avengers', '2012-05-04', 1, source.id),
  ('Iron Man 3', '2013-05-03', 2, source.id),
  ('Thor: The Dark World', '2013-11-08', 2, source.id),
  ('Captain America: The Winter Soldier', '2014-04-04', 2, source.id),
  ('Guardians of the Galaxy', '2014-08-01', 2, source.id),
  ('Avengers: Age of Ultron', '2015-05-01', 2, source.id),
  ('Ant-Man', '2015-07-17', 2, source.id),
  ('Captain America: Civil War', '2016-05-06', 3, source.id),
  ('Doctor Strange', '2016-11-04', 3, source.id),
  ('Guardians of the Galaxy Vol. 2', '2017-05-05', 3, source.id),
  ('Spider-Man: Homecoming', '2017-07-07', 3, source.id),
  ('Thor: Ragnarok', '2017-11-03', 3, source.id),
  ('Black Panther', '2018-02-16', 3, source.id),
  ('Avengers: Infinity War', '2018-04-27', 3, source.id),
  ('Ant-Man and the Wasp', '2018-07-06', 3, source.id),
  ('Captain Marvel', '2019-03-08', 3, source.id),
  ('Avengers: Endgame', '2019-04-26', 3, source.id),
  ('Spider-Man: Far From Home', '2019-07-02', 3, source.id)
) as entry(title, us_release, phase, source_id);
commit;
