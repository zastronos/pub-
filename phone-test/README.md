# iPhone test

A throwaway page that checks four things on a real iPhone before the app is built: adding to the Home Screen, the map, signing in with only a name, and a notification.

- `npm install && npm run build` puts the finished page in `public/`.
- `npm run publish-page` puts `public/` on the `gh-pages` branch, which GitHub Pages serves at https://zastronos.github.io/pub-/.
- `supabase/` holds the two test tables and the function that sends the notification.
- Anonymous sign-ins must be switched on in the Supabase project.

Delete this folder, the two `test_` tables and the `phone-test` function when the test is done.
