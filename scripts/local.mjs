// Runs a command against the local copy of the database, starting it first if need be:
//   node scripts/local.mjs vite
import { execFileSync, spawnSync } from 'node:child_process';

const [command, ...args] = process.argv.slice(2);
// Keeps standard output for the JSON, and shows progress and errors as they happen.
const stdio = ['ignore', 'pipe', 'inherit'];

execFileSync('supabase', ['start'], { stdio: ['ignore', 'ignore', 'inherit'] });
const local = JSON.parse(execFileSync('supabase', ['status', '-o', 'json'], { stdio }).toString());

const { status } = spawnSync(command, args, {
  stdio: 'inherit',
  env: {
    ...process.env,
    VITE_SUPABASE_URL: local.API_URL,
    VITE_SUPABASE_KEY: local.PUBLISHABLE_KEY,
    LOCAL_DB_URL: local.DB_URL,
  },
});
process.exit(status ?? 1);
