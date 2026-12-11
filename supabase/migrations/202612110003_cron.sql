begin;
create extension if not exists pg_cron;
select marvelleague.prepare_quiz(marvelleague.madrid_day(statement_timestamp()));
select cron.schedule('marvelleague-prepare-quiz', '17 * * * *',
  'select marvelleague.prepare_quiz(marvelleague.madrid_day(statement_timestamp()));');
commit;
