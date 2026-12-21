# Wishaw pubs

A web app that helps friends pick a pub in Wishaw. It is made for iPhone and is added to the Home Screen from Safari.

## Run it

You need Node 22 or later, and Docker for the local copy of the database.

```sh
npm install
npm run dev
```

`npm run dev` starts the local database and points the app at it, so nothing you do while building touches the live one. The first start takes a few minutes. `npx supabase stop` shuts it down.

Everything needs an invite code, including your own first visit. Make one like this:

```sh
npx supabase db query "insert into nights (code, ends_at) values ('start2', now() + interval '1 day')"
```

## Check it

| Command           | What it does                                                            |
| ----------------- | ----------------------------------------------------------------------- |
| `npm run check`   | Formatting, linting, unit tests with coverage, and the build            |
| `npm run test:db` | The database rules: who can see and change what                         |
| `npm run e2e`     | End-to-end tests in Safari's engine and Chrome, with the local database |

The first time, run `npx playwright install chromium webkit` before `npm run e2e`. The database tests need the local database running.

## How it fits together

- `src/membership.ts` is the only file that talks to the database.
- `supabase/migrations` holds the tables and the rules on who can see what. Nobody can write to a table directly: every change goes through a function that checks it first.
- `.env.production` points the released app at the live database. The key in it is meant to be public.

## How changes get in

Each feature has its own branch and pull request. Every pull request runs both sets of checks, and nothing goes into `main` until it has been reviewed.
