begin;

select marvelleague.prepare_guesser(marvelleague.madrid_day(statement_timestamp()));
select cron.schedule('marvelleague-prepare-guesser', '37 * * * *',
  'select marvelleague.prepare_guesser(marvelleague.madrid_day(statement_timestamp()));');

commit;
