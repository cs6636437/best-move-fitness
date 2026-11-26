# BEST Fitness

The current BEST web app. Canonical repository: https://github.com/cs6636437/best-move-fitness

## Run

Requires Node.js 20.9 or later.

1. Run `npm ci`.
2. Copy `.env.example` to `.env.local` and set the Supabase URL and publishable key.
3. Run `npm run dev`, then open http://localhost:3000.

For a production build, run `npm run build` followed by `npm start`.
Use `npm run lint` and `npx tsc --noEmit` for static checks.

## Features

- Loading screen and account sign-in before entering the app
- Email or unique username sign-in; editable name and private profile photo
- Program previews, saved plans, and a custom builder with 64 exercise choices
- Workout calendar, session timer, completed sets, and progress summaries
- Body measurements and an optional tape-measure body-fat calculator
- Estimated calories, macros, and meal plans
- Exercise video buttons search YouTube Shorts in a new tab

## Supabase

The app uses BESTDB (`sblfzisqwmskwwlqdrim`). The project must be active for sign-in and data access.

For a new database, apply these SQL files in order:

1. `supabase/migrations/20261114160402_best_fitness_core_schema.sql`
2. `supabase/usernames-and-avatars.sql`

The second file adds unique usernames, the signup trigger, a private avatars bucket, and username-login rate limiting. These files have already been applied to BESTDB; do not reapply them there.

Deploy `supabase/functions/username-login/index.ts` with JWT verification disabled: this endpoint authenticates the supplied username and password itself before returning a session. Its service-role key stays inside Supabase; never put a secret key in browser code or a `NEXT_PUBLIC_` variable.

The function accepts browser origins from `APP_ORIGINS`, a comma-separated allowlist. It defaults to `http://localhost:3000,http://127.0.0.1:3000`. Add the actual HTTPS app origin when hosting the app. Configure Auth Site URL and redirect URLs for that host as well.

All application tables and profile photos use account-scoped access policies. The app requires sign-in; browser preferences and cached workout history are scoped to the signed-in account.

## Data handling

Save errors keep the editor open for retry and do not report success. Program creation cleans up its newly inserted rows if an exercise or set insert fails. The selected program is retained across data reloads. Body measurements on the same day are ordered newest first.

Body-fat and nutrition results are estimates. The app includes method notes and source links.
