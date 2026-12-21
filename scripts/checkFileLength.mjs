// Fails if a style sheet or SQL file is over 200 lines. ESLint does the same for code.
import { globSync, readFileSync } from 'node:fs';

const LIMIT = 200;
const tooLong = globSync(['src/**/*.css', 'supabase/**/*.sql'])
  .map((file) => ({ file, lines: readFileSync(file, 'utf8').trimEnd().split('\n').length }))
  .filter(({ lines }) => lines > LIMIT);

for (const { file, lines } of tooLong)
  console.error(`${file} has ${lines} lines. The limit is ${LIMIT}.`);
process.exit(tooLong.length ? 1 : 0);
