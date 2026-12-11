select plan(10);

select has_schema('marvelleague');
select has_table('marvelleague', 'daily', 'daily challenge table exists');
select has_table('marvelleague', 'quiz_attempts', 'quiz attempts table exists');
select ok(not has_schema_privilege('authenticated', 'marvelleague', 'USAGE'), 'authenticated cannot read the private schema');
select ok(not has_function_privilege('anon', 'public.ml_quiz_start()', 'EXECUTE'), 'anon cannot start a scored attempt');
select ok(has_function_privilege('authenticated', 'public.ml_quiz_start()', 'EXECUTE'), 'authenticated can call the gated RPC');
select is(marvelleague.madrid_day(timestamptz '2026-03-29 22:00:00+00'), date '2026-03-30', 'summer rollover');
select is(marvelleague.madrid_day(timestamptz '2026-10-25 23:00:00+00'), date '2026-10-26', 'winter rollover');
select is((select count(*) from marvelleague.daily where day between marvelleague.madrid_day(now()) and marvelleague.madrid_day(now()) + 7), 8::bigint, 'daily rows prepared for today and seven more days');
select is((select count(*) from cron.job where jobname = 'marvelleague-prepare-quiz'), 1::bigint, 'Cron job registered once');

select * from finish();
