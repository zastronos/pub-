# Wishaw pubs

A web app that helps friends pick a pub in Wishaw. It is made for iPhone and is added to the Home Screen from Safari.

## Run it

You need Node 22 or later.

```sh
npm install
npm run dev
```

## Check it

| Command         | What it does                                                 |
| --------------- | ------------------------------------------------------------ |
| `npm run check` | Formatting, linting, unit tests with coverage, and the build |
| `npm run e2e`   | End-to-end tests in Safari's engine and Chrome               |

The first time, run `npx playwright install chromium webkit` before `npm run e2e`.

## How changes get in

Each feature has its own branch and pull request. Every pull request runs both sets of checks, and nothing goes into `main` until it has been reviewed.
