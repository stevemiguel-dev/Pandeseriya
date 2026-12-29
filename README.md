# Pandeserya

Static site (plain JS modules + Three.js), no build step. Game rules: `js/state.js`. Cloud access: only `js/cloud.js`.

## Run
Open with VS Code Live Server (`http://127.0.0.1:5501`). With `js/config.js` empty it plays as before.

## Supabase setup
1. Create a project. In SQL Editor, run `supabase/migrations/0001_init.sql` once.
2. Put the Project URL and anon (publishable) key in `js/config.js`.

## Google sign-in
1. Google Cloud Console: create an OAuth client (Web). Authorized redirect URI: the callback URL shown in Supabase > Authentication > Providers > Google.
2. Paste the client ID and secret into that Supabase provider page and enable it.
3. Authentication > URL Configuration: add your local and live game URLs.

## Keys
Frontend (public): URL, anon key. Never in this folder: service_role key, database password, Google client secret.

## Schema and security
Tables are in the migration. `player_profiles.id` is the permanent player ID; `auth_identities` links a login to it.
RLS lets a player read only their own rows. No direct writes; `save_game()` writes, with a revision check.
Money and XP are reported by the browser, so treat them as **untrusted**. Before rankings, rewards or purchases, add server-side validation and separate server-only tables.

## Admin
Sign in once, find your user ID in Authentication > Users, then run in SQL Editor:

    insert into user_roles select player_id, 'admin' from auth_identities where auth_user_id = 'YOUR-USER-ID';

Nothing in the game uses the role yet.

## Migrations
Add `0002_name.sql` and so on; never edit one that has been run.

## Saves, backup, restore
First sign-in uploads this browser's save. If both exist you choose. The replaced local copy is kept in localStorage `pandeserya-backup` (one copy only).
Restore: signed out, in the console: `localStorage.setItem('pandeserya-save-v2', localStorage.getItem('pandeserya-backup'))`, then reload.
Back up the database from Supabase (Database > Backups, or `supabase db dump`).

## Deploy
Upload the folder to any static host (for example Cloudflare Pages, no build command). Then add that URL in step 3 above.
