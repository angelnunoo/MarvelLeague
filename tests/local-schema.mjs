import {readFile} from 'node:fs/promises'
export async function installLocalSchema(db) {
    await db.exec(`
      create role anon;
      create role authenticated;
      create publication supabase_realtime;
      create schema auth;
      create table auth.users (id uuid primary key, email text, email_confirmed_at timestamptz);
      create function auth.uid() returns uuid language sql stable as $$
        select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid
      $$;
      create function auth.jwt() returns jsonb language sql stable as $$
        select jsonb_build_object('aal', current_setting('request.jwt.claim.aal', true))
      $$;
    `)
    for (const migration of ['202612110001_core.sql', '202612110002_films.sql', '202612110004_friends.sql', '202612110005_player_summary.sql', '202612110006_catalogue.sql', '202612110007_profiles.sql', '202612110008_daily_modes.sql', '202612110010_rooms.sql', '202612110011_messages.sql', '202612110012_profile_stats.sql', '202612110013_admin.sql', '202612110014_daily_guesser.sql', '202612110016_guesser_ranking.sql', '202612110017_alliances.sql', '202612110018_alliance_wars.sql', '202612110019_rewards.sql', '202612110020_profile_guesser.sql', '202612110021_tournaments.sql', '202612110022_daily_validation.sql', '202612130023_challenges.sql']) {
      await db.exec(await readFile(new URL('../supabase/migrations/' + migration, import.meta.url), 'utf8'))
    }
    const narrative = await readFile(new URL('../supabase/migrations/202612130024_story_bank.sql',import.meta.url),'utf8')
    await db.exec(narrative)
    await db.exec(narrative)
    await db.exec(await readFile(new URL('../supabase/migrations/202612130025_archive.sql',import.meta.url),'utf8'))
    await db.exec(await readFile(new URL('../supabase/migrations/202612130026_summary.sql',import.meta.url),'utf8'))
    await db.exec(await readFile(new URL('../supabase/migrations/202612130027_social.sql',import.meta.url),'utf8'))
}
