import { test as base, expect, type Page } from '@playwright/test';
import pg from 'pg';

/** Asks the local database directly, for what a test cannot do through the app. */
export async function query<Row extends pg.QueryResultRow>(sql: string, values: unknown[] = []) {
  const connectionString = process.env.LOCAL_DB_URL;
  if (!connectionString) throw new Error('Run these with `npm run e2e`, which starts the database');
  const database = new pg.Client({ connectionString });
  await database.connect();
  try {
    return (await database.query<Row>(sql, values)).rows;
  } finally {
    await database.end();
  }
}

/** An invite code made straight in the database, the way the very first person gets in. */
async function firstInvite(): Promise<string> {
  const [night] = await query<{ code: string }>(
    `insert into public.nights (code, ends_at)
     values (private.new_code(), now() + interval '1 day') returning code`,
  );
  if (!night) throw new Error('The database did not make an invite code');
  return night.code;
}

/**
 * Removes the people a test signed in, and what they said about how busy pubs are. Left on their
 * nights, they would soon use up the limit, and old notes would change the averages of the next run.
 */
async function forget(phones: Page[]) {
  const ids = await Promise.all(
    phones.map((phone) =>
      phone.evaluate(() => {
        const key = Object.keys(localStorage).find((name) => name.endsWith('-auth-token'));
        const session = JSON.parse((key && localStorage.getItem(key)) ?? 'null') as {
          user: { id: string };
        } | null;
        return session?.user.id;
      }),
    ),
  );
  const people = [ids.filter(Boolean)];
  await query(
    `delete from public.busy_notes where id in
       (select note_id from public.note_authors where person_id = any($1::uuid[]))`,
    people,
  );
  await query('delete from auth.users where id = any($1::uuid[])', people);
  // Only so many new people a day can start a night, and nothing says which of them were tests.
  await query('delete from private.first_nights');
}

/** Opens an invite link and joins in the browser. */
async function join(page: Page, code: string, name: string) {
  await page.goto(`./#${code}`);
  await page.getByRole('button', { name: 'Carry on in the browser instead' }).click();
  await page.getByLabel('Your name').fill(name);
  await page.getByRole('button', { name: 'Join' }).click();
  await expect(page.getByRole('heading', { name: 'Your night' })).toBeVisible();
}

interface Friends {
  /** A fresh invite code for each test, so that tests can run side by side. */
  code: string;
  /** Gives a phone that nobody has used. Whoever ends up signed in on it is removed afterwards. */
  newPhone: () => Promise<Page>;
  /** Joins that night as a new person, and gives back their phone. */
  friend: (name: string) => Promise<Page>;
}

export const test = base.extend<Friends>({
  // eslint-disable-next-line no-empty-pattern -- Playwright insists on this form.
  code: async ({}, use) => use(await firstInvite()),
  newPhone: async ({ browser }, use) => {
    const phones: Page[] = [];
    await use(async () => {
      const phone = await (await browser.newContext()).newPage();
      phones.push(phone);
      return phone;
    });
    await forget(phones);
    await Promise.all(phones.map((phone) => phone.context().close()));
  },
  friend: async ({ newPhone, code }, use) => {
    await use(async (name) => {
      const phone = await newPhone();
      await join(phone, code, name);
      return phone;
    });
  },
});

export { expect };
