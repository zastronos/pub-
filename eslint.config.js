import js from '@eslint/js';
import checkFile from 'eslint-plugin-check-file';
import reactHooks from 'eslint-plugin-react-hooks';
import globals from 'globals';
import tseslint from 'typescript-eslint';

const code = ['**/*.{ts,tsx,js,mjs}'];
const tests = ['**/*.test.{ts,tsx}', 'e2e/**'];

/** camelCase for most things, PascalCase for types, UPPER_CASE allowed for constants. */
const naming = (functions, variables = []) => [
  'error',
  { selector: 'function', format: functions },
  { selector: 'variable', format: ['camelCase', 'UPPER_CASE', ...variables] },
  // The name comes from whatever is being taken apart, such as a database column.
  { selector: 'variable', modifiers: ['destructured'], format: null },
  { selector: ['parameter', 'method'], format: ['camelCase'], leadingUnderscore: 'allow' },
  { selector: 'parameter', modifiers: ['destructured'], format: null },
  { selector: 'typeLike', format: ['PascalCase'] },
];

export default tseslint.config(
  { ignores: ['dist', 'coverage', 'playwright-report', 'test-results'] },
  js.configs.recommended,
  tseslint.configs.strict,
  { files: ['src/**/*.{ts,tsx}'], ...reactHooks.configs.flat['recommended-latest'] },
  { files: ['scripts/**'], languageOptions: { globals: globals.node } },
  { files: ['public/sw.js'], languageOptions: { globals: globals.serviceworker } },
  { files: ['src/**/*.{ts,tsx}'], languageOptions: { globals: globals.browser } },

  // Size. Style sheets and SQL are held to the same length by scripts/checkFileLength.mjs.
  {
    files: code,
    rules: {
      'max-lines': ['error', 200],
      'max-lines-per-function': ['error', 49],
    },
  },
  // A describe() block is one long function around many short tests.
  { files: tests, rules: { 'max-lines-per-function': 'off' } },

  // Names. A component is a function in PascalCase, and only a .tsx file can hold one.
  { files: ['**/*.ts'], rules: { '@typescript-eslint/naming-convention': naming(['camelCase']) } },
  {
    files: ['**/*.tsx'],
    rules: {
      '@typescript-eslint/naming-convention': naming(['camelCase', 'PascalCase'], ['PascalCase']),
    },
  },
  {
    files: code,
    plugins: { 'check-file': checkFile },
    rules: {
      'check-file/filename-naming-convention': [
        'error',
        { '**/!(main).tsx': 'PASCAL_CASE', '**/!(*.config).{ts,js,mjs}': 'CAMEL_CASE' },
        { ignoreMiddleExtensions: true },
      ],
      'check-file/folder-naming-convention': ['error', { '{src,e2e,scripts}/**/': 'CAMEL_CASE' }],
    },
  },

  // Fixed values live together, in the constants.ts of the folder that uses them.
  {
    files: ['src/**/*.{ts,tsx}'],
    ignores: ['src/**/constants.ts'],
    rules: {
      'no-restricted-syntax': [
        'error',
        {
          selector:
            ':matches(Program, Program > ExportNamedDeclaration) > VariableDeclaration > VariableDeclarator[id.name=/^[A-Z][A-Z0-9_]+$/]',
          message: 'Put it in this folder’s constants.ts.',
        },
      ],
    },
  },

  // Structure. One folder talks to the database, so that everything else can be tested without it.
  {
    files: ['src/**/*.{ts,tsx}'],
    ignores: ['src/data/**'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              group: ['@supabase/*', '**/data/supabase'],
              message: 'Go through a file in src/data.',
            },
          ],
        },
      ],
    },
  },
);
