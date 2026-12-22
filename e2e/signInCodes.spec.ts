import AxeBuilder from '@axe-core/playwright';
import { expect, test } from './friends';

test('someone gets their account back on a new phone', async ({ browser, friend }) => {
  const bob = await friend('Bob');
  const ann = await friend('Ann');
  const code = await ann.locator('.sign-in-code').innerText();
  expect(code).toMatch(/^ann#\d{4}-[A-Z2-9]{6}$/);
  const shown = await new AxeBuilder({ page: ann }).analyze();
  expect(shown.violations).toEqual([]);
  await ann.getByRole('button', { name: 'Done' }).click();
  await expect(ann.getByText(code)).toBeHidden();
  await ann.goto('./#/pub/king-lud');
  const saved = ann.waitForResponse(/save_favourites/);
  await ann.getByRole('button', { name: 'Favourite' }).click();
  await saved;

  const context = await browser.newContext();
  const newPhone = await context.newPage();
  await newPhone.goto('./');
  await newPhone.getByRole('button', { name: 'Carry on in the browser instead' }).click();
  const codeBox = newPhone.getByLabel('Sign-in code (optional)');
  await codeBox.fill(`${code.slice(0, -1)}${code.endsWith('A') ? 'B' : 'A'}`);
  await newPhone.getByRole('button', { name: 'Sign in' }).click();
  await expect(newPhone.getByText('That sign-in code does not work.')).toBeVisible();
  await codeBox.fill(code);
  await newPhone.getByRole('button', { name: 'Sign in' }).click();

  await newPhone.getByRole('link', { name: 'Favourites' }).click();
  await expect(newPhone.getByRole('listitem').filter({ hasText: 'King Lud' })).toBeVisible();
  await newPhone.getByRole('link', { name: 'Tonight' }).click();
  await expect(newPhone.getByRole('listitem').filter({ hasText: 'Ann (you)' })).toBeVisible();
  await bob.reload();
  await expect(bob.getByRole('listitem').filter({ hasText: 'Ann' })).toHaveCount(1);
  await ann.reload();
  await expect(ann.getByRole('heading', { name: 'Start a night' })).toBeHidden();
  await expect(ann.getByRole('heading', { name: 'Your night' })).toBeHidden();
  await context.close();
});
