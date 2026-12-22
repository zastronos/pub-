import { test as base, expect, type Browser, type Page } from '@playwright/test';
import pg from 'pg';

async function query<Row extends pg.QueryResultRow>(sql: string, values: unknown[] = []) {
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

/** Removes the people a test signed in. Left on their nights, they would soon use up the limit. */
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
  await query('delete from auth.users where id = any($1::uuid[])', [ids.filter(Boolean)]);
}

/** Opens an invite link on a phone of its own and joins in the browser. */
async function join(browser: Browser, code: string, name: string): Promise<Page> {
  const context = await browser.newContext();
  const page = await context.newPage();
  await page.goto(`./#${code}`);
  await page.getByRole('button', { name: 'Carry on in the browser instead' }).click();
  await page.getByLabel('Your name').fill(name);
  await page.getByRole('button', { name: 'Join' }).click();
  await expect(page.getByRole('heading', { name: 'Your night' })).toBeVisible();
  return page;
}

interface Friends {
  /** A fresh invite code for each test, so that tests can run side by side. */
  code: string;
  /** Joins that night as a new person, and gives back their phone. */
  friend: (name: string) => Promise<Page>;
}

export const test = base.extend<Friends>({
  // eslint-disable-next-line no-empty-pattern -- Playwright insists on this form.
  code: async ({}, use) => use(await firstInvite()),
  friend: async ({ browser, code }, use) => {
    const phones: Page[] = [];
    await use(async (name) => {
      const phone = await join(browser, code, name);
      phones.push(phone);
      return phone;
    });
    await forget(phones);
    await Promise.all(phones.map((phone) => phone.context().close()));
  },
});

export { expect };
