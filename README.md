# Wishaw pubs

A web app that helps friends pick a pub in Wishaw. It is made for iPhone and is added to the Home Screen from Safari.

## Run it

You need Node 22 or later, and Docker for the local copy of the database.

```sh
npm install
npm run dev
```

`npm run dev` starts the local database and points the app at it, so nothing you do while building touches the live one. The first start takes a few minutes. `npx supabase stop` shuts it down.

To get in, tap **Carry on in the browser instead**, enter a name and tap **Start a night**. No invite code is needed. At most 30 new people a day can get in that way, because the app's address is public. Anyone else needs a friend's invite code. At most 20 nights can be on at once.

Everyone new is given a sign-in code, such as `john#2212-K7QM9X`, which moves their account to another phone. The database keeps only a hash of it.

## Check it

| Command           | What it does                                                            |
| ----------------- | ----------------------------------------------------------------------- |
| `npm run check`   | Formatting, linting, unit tests with coverage, and the build            |
| `npm run test:db` | The database rules: who can see and change what                         |
| `npm run e2e`     | End-to-end tests in Safari's engine and Chrome, with the local database |

The first time, run `npx playwright install chromium webkit` before `npm run e2e`. The database tests need the local database running.

## Where things go

| Folder                | What is in it                                                        |
| --------------------- | -------------------------------------------------------------------- |
| `src/app`             | The outer app: which screen to show, and the look they all share     |
| `src/welcome`         | What someone sees before they have joined                            |
| `src/night`           | Starting, joining and leaving a night, and invite links              |
| `src/pubs`            | The pub list, the map and each pub's page                            |
| `src/prices`          | What a pint costs in each pub, and adding a price                    |
| `src/busyness`        | How busy each pub is or usually is, and adding a note                |
| `src/amenities`       | What each pub has, such as a pool table                              |
| `src/checkIns`        | Which friends are at which pub                                       |
| `src/notifications`   | Turning on notifications about friends arriving at a pub             |
| `src/favourites`      | A person's favourite pubs, on their phone and their account          |
| `src/votes`           | Voting on where to go                                                |
| `src/account`         | A person's own name, account and sign-in code                        |
| `src/data`            | Everything that talks to the database. Nothing else may              |
| `src/ui`              | Small pieces that any screen can use, such as buttons and text boxes |
| `src/test`            | Helpers for unit tests                                               |
| `e2e`                 | End-to-end tests                                                     |
| `supabase/migrations` | The tables, and the rules on who can see and change what             |
| `supabase/tests`      | Tests of those rules                                                 |
| `supabase/functions`  | `arrivals`, which sends the notifications                            |

Each part of the app gets its own folder in `src`, with its unit tests beside the code.

A check-in calls the `arrivals` function, which notifies everyone else on the night who has turned that on, once for each pub. `public/sw.js` shows the notification on their phone. The function makes its own signing keys the first time it runs, and they stay in the database.

Nobody can write to a table directly: every change goes through a database function that checks it first. `.env.production` points the released app at the live database, and the key in it is meant to be public.

To add, move or remove a pub, add a migration that changes the `pubs` table.

## Rules the checks enforce

- No file over 200 lines, style sheets and SQL included.
- Every function under 50 lines. Test files are let off, because a `describe` block counts as one function.
- Components are in PascalCase, and so are their files: `NightCard.tsx`. Everything else is in camelCase: `readCode` in `invite.ts`. Types are in PascalCase.
- Fixed values, such as `LEVELS`, are in UPPER_CASE and live in the `constants.ts` of the folder that uses them.
- Only `src/data` can use the database client.

## How changes get in

Each feature has its own branch and pull request. Every pull request runs all the checks, and nothing goes into `main` until it has been reviewed.

Each pull request also gets a working page of its own, at `https://zastronos.github.io/pub-/preview/pr-<number>/`. The pull request links to it with a **View deployment** button. It uses a separate practice database, so nothing done there touches real data, and it goes away when the pull request is closed. A pull request with new files in `supabase/migrations` needs them applied to the practice database before its preview works.

Merging puts the app live: the checks run once more on `main`, and if they pass, the built app replaces the live page. New files in `supabase/migrations` have to be applied to the live database separately, straight after the merge. The same goes for changes to `supabase/functions`.
