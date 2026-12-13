select plan(7);
select ok(not has_table_privilege('authenticated','marvelleague.challenges','SELECT'),'invitations private');
select ok(not has_table_privilege('authenticated','marvelleague.story_bank','SELECT'),'editorial solutions private');
select ok(not has_table_privilege('authenticated','marvelleague.daily_question_bank','UPDATE'),'bank requires server');
select ok(not has_function_privilege('anon','public.ml_challenge(text,boolean)','EXECUTE'),'anonymous cannot challenge');
select ok(not has_function_privilege('anon','public.ml_reply_challenge(uuid,boolean)','EXECUTE'),'anonymous cannot accept');
select ok((select count(*)>=24 from marvelleague.story_bank),'narrative import');
select ok(not exists(select from marvelleague.daily_question_bank where game in ('survival','speedrun') and question ?| array['explanation','solution','aliases']),'no editorial answers in playable payloads');
select * from finish();
