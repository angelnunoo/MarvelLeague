select plan(23);

select is((select count(*) from marvelleague.films), 38::bigint, '38 theatrical releases');
select is((select count(*) from marvelleague.series), 30::bigint, '30 series with sources');
select ok((select count(*) from marvelleague.characters) >= 17, 'seeded character catalogue');
select ok((select count(*) = 104 from marvelleague.mode_challenges
  where day between marvelleague.madrid_day(now()) and marvelleague.madrid_day(now()) + 7), '13 modes prepared for eight dates');
select is((select count(*) from marvelleague.guesser_days
  where day between marvelleague.madrid_day(now()) and marvelleague.madrid_day(now()) + 7),8::bigint,'Guesser prepared for eight dates');
select is((select count(*) from cron.job where jobname in ('marvelleague-prepare-modes','marvelleague-prepare-guesser') and active),2::bigint,'two additional active Cron tasks');
select ok(not has_table_privilege('authenticated','marvelleague.guesser_days','SELECT'),'Guesser answers are private');
select ok(not has_table_privilege('authenticated','marvelleague.mode_challenges','SELECT'),'daily mode answers are private');
select ok(not has_table_privilege('authenticated','marvelleague.room_answers','INSERT'),'room score writes require RPC');
select ok(not has_table_privilege('authenticated','public.ml_messages','INSERT'),'message writes require RPC');
select ok(not has_table_privilege('anon','public.ml_room_updates','SELECT'),'anonymous cannot read room updates');
select ok(not has_function_privilege('anon','public.ml_admin_overview()','EXECUTE'),'anonymous cannot call administration');
select ok((select relrowsecurity from pg_class where oid = 'public.ml_messages'::regclass),'message row isolation enabled');
select ok((select relrowsecurity from pg_class where oid = 'public.ml_alliance_messages'::regclass),'alliance chat row isolation enabled');
select ok((select count(*) from pg_publication_tables where pubname = 'supabase_realtime'
  and tablename in ('ml_messages','ml_room_updates','ml_alliance_messages')) = 3,'three protected realtime feeds are registered');
select ok(not has_table_privilege('authenticated','marvelleague.reports','SELECT'),'reports are private');
select is((select count(*) from marvelleague.admins),1::bigint,'the single administrator is configured');
select ok((select count(*) from marvelleague.mode_runs where outcome = 'error') = 0,'initial daily generation produced no errors');

select has_table('marvelleague','tournaments','private tournaments exist');
select ok(not has_table_privilege('authenticated','marvelleague.tournament_games','UPDATE'),'bracket advancement requires the server');
select ok(not has_function_privilege('anon','public.ml_tournament_action(text,jsonb)','EXECUTE'),'anonymous cannot create or join tournaments');

select ok(not marvelleague.valid_mode('[{"prompt":"Test","options":null,"answer":"A"}]'::jsonb,1),'invalid option list rejected');
select is(marvelleague.mode_fingerprint('[{"prompt":"Test","options":["A","B"],"answer":"A"}]'::jsonb),
  marvelleague.mode_fingerprint('[{"prompt":"Test","options":["B","A"],"answer":"A"}]'::jsonb),'question fingerprint ignores option order');

select * from finish();
