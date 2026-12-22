import AxeBuilder from '@axe-core/playwright';
import type { Page } from '@playwright/test';
import { expect, test } from './friends';

// Prices belong to the pubs, not to a night, so every test sees the same ones. These tests share
// one pub each and never count on it starting without a price.
const pubPage = (id: string) => `./#/pub/${id}`;

const priceBox = (page: Page) => page.getByRole('textbox', { name: 'Price of a pint' });

async function savePrice(page: Page, price: string) {
  await priceBox(page).fill(price);
  await page.getByRole('button', { name: 'Save price' }).click();
  await expect(page.getByText(`Saved £${price}.`)).toBeVisible();
}

test('a price one friend adds is there for the others, and can be undone', async ({ friend }, {
  project,
}) => {
  // One pub for each browser, because they run side by side.
  const id = project.name === 'chromium' ? 'bar-6' : 'king-lud';
  const ann = await friend('Ann');
  await ann.goto(pubPage(id));
  await savePrice(ann, '4.35');
  await savePrice(ann, '5.25');

  const bob = await friend('Bob');
  await bob.goto(pubPage(id));
  // The box starts at the latest price. The big one is an average, which earlier tests can change.
  await expect(priceBox(bob)).toHaveValue('£5.25');
  await expect(
    bob.getByText(/The average of \d recent prices\. Latest: £5\.25, today/),
  ).toBeVisible();

  await ann.getByRole('button', { name: 'Undo' }).click();
  await expect(priceBox(ann)).toHaveValue('£4.35');
  await bob.reload();
  await expect(priceBox(bob)).toHaveValue('£4.35');
});

test('the cheapest pub comes first when asked', async ({ friend }) => {
  const ann = await friend('Ann');
  await ann.goto(pubPage('melody'));
  await savePrice(ann, '1.00');
  await ann.getByRole('link', { name: 'All pubs' }).click();

  const first = ann.getByRole('main').getByRole('listitem').first();
  await expect(first).not.toContainText('Melody');
  // No test adds a price here, so it keeps its estimate.
  await expect(ann.getByRole('link', { name: /Robin’s Bar/ })).toContainText('about £4.20');
  await ann.getByRole('button', { name: 'Cheapest first' }).click();
  await expect(first).toContainText('Cheapest pint');
  await expect(first).toContainText('The Melody Bar');
  await expect(first).toContainText('£1.00');

  const { violations } = await new AxeBuilder({ page: ann }).analyze();
  expect(violations).toEqual([]);
});
