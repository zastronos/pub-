import AxeBuilder from '@axe-core/playwright';
import type { Page } from '@playwright/test';
import { expect, test } from './friends';

const people = (page: Page) => page.getByRole('list').getByRole('listitem');
const shownCode = async (page: Page) =>
  (await page.locator('.code').innerText()).trim().toLowerCase();

/** Presses a button that asks first, then answers it. */
async function confirm(page: Page, label: string, answer: string) {
  await page.getByRole('button', { name: label }).click();
  await page.getByRole('group', { name: label }).getByRole('button', { name: answer }).click();
}

test('a visitor gets the code to take to the Home Screen', async ({ page, code }) => {
  await page.goto(`./#${code}`);
  await expect(page.locator('.code')).toHaveText(code.toUpperCase());
  await expect(page.getByRole('heading', { name: 'Add it to your Home Screen' })).toBeVisible();
});

test('someone new starts a night with only a name, and a friend joins it', async ({ browser }) => {
  const phones = await Promise.all([browser.newContext(), browser.newContext()]);
  const [ann, bob] = await Promise.all([phones[0].newPage(), phones[1].newPage()]);
  await ann.goto('./');
  await ann.getByRole('button', { name: 'Carry on in the browser instead' }).click();
  await ann.getByLabel('Your name').fill('Ann');
  const { violations } = await new AxeBuilder({ page: ann }).analyze();
  expect(violations).toEqual([]);
  await ann.getByRole('button', { name: 'Start a night' }).click();
  await expect(people(ann)).toHaveText(['Ann (you)']);

  await bob.goto(`./#${await shownCode(ann)}`);
  await bob.getByRole('button', { name: 'Carry on in the browser instead' }).click();
  await bob.getByLabel('Your name').fill('Bob');
  await bob.getByRole('button', { name: 'Join' }).click();
  await expect(people(bob)).toHaveText(['Ann', 'Bob (you)']);
  await Promise.all(phones.map((phone) => phone.close()));
});

test('friends on the same link see each other', async ({ friend }) => {
  const ann = await friend('Ann');
  const bob = await friend('Bob');

  await expect(people(bob)).toHaveText(['Ann', 'Bob (you)']);
  await ann.reload();
  await expect(people(ann)).toHaveText(['Ann (you)', 'Bob']);
});

test('people stay signed in when the app is opened again', async ({ friend }) => {
  const ann = await friend('Ann');
  await ann.goto('./');
  await expect(ann.getByRole('heading', { name: 'Pubs' })).toBeVisible();
});

test('a new night is only seen by people with its link', async ({ friend }) => {
  const ann = await friend('Ann');
  const bob = await friend('Bob');
  await confirm(ann, 'Leave the night', 'Leave');
  await ann.getByRole('button', { name: 'Start a night' }).click();
  await expect(people(ann)).toHaveText(['Ann (you)']);

  await bob.reload();
  await expect(people(bob)).toHaveText(['Bob (you)']);

  await bob.goto(`./#${await shownCode(ann)}`);
  await bob.getByRole('button', { name: 'Join' }).click();
  await expect(people(bob)).toHaveText(['Ann', 'Bob (you)']);
});

test('making a new link stops the old one', async ({ friend }) => {
  const ann = await friend('Ann');
  await confirm(ann, 'Leave the night', 'Leave');
  await ann.getByRole('button', { name: 'Start a night' }).click();
  await expect(ann.locator('.code')).toBeVisible();
  const oldCode = await shownCode(ann);

  await confirm(ann, 'Make a new link', 'Replace it');
  await expect(ann.locator('.code')).not.toHaveText(oldCode, { ignoreCase: true });

  const bob = await friend('Bob');
  await bob.goto(`./#${oldCode}`);
  await bob.getByRole('button', { name: 'Join' }).click();
  await expect(bob.getByText('That code does not work.')).toBeVisible();
});

test('someone can change their name', async ({ friend }) => {
  const ann = await friend('Ann');
  await ann.getByLabel('Your name').fill('Annie');
  await ann.getByRole('button', { name: 'Save' }).click();
  await expect(people(ann)).toHaveText(['Annie (you)']);
});

test('an account can be removed, and its owner can join again', async ({ friend, code }) => {
  const ann = await friend('Ann');
  const bob = await friend('Bob');
  await confirm(ann, 'Delete my account', 'Delete');
  await expect(ann.getByRole('heading', { name: 'Add it to your Home Screen' })).toBeVisible();
  await bob.reload();
  await expect(people(bob)).toHaveText(['Bob (you)']);

  await ann.goto(`./#${code}`);
  await ann.getByRole('button', { name: 'Carry on in the browser instead' }).click();
  await ann.getByLabel('Your name').fill('Ann');
  await ann.getByRole('button', { name: 'Join' }).click();
  await expect(people(ann)).toHaveText(['Bob', 'Ann (you)']);
});

test('every screen passes the accessibility checks', async ({ friend, page, code }) => {
  const check = async (screen: Page) =>
    expect((await new AxeBuilder({ page: screen }).analyze()).violations).toEqual([]);

  await page.goto(`./#${code}`);
  await expect(page.getByText('You have been invited')).toBeVisible();
  await check(page);
  await page.getByRole('button', { name: 'Carry on in the browser instead' }).click();
  await check(page);

  const ann = await friend('Ann');
  await check(ann);
  await ann.getByRole('button', { name: 'Leave the night' }).click();
  await check(ann);
  await ann.getByRole('button', { name: 'Leave', exact: true }).click();
  await expect(ann.getByRole('heading', { name: 'Start a night' })).toBeVisible();
  await check(ann);
});
