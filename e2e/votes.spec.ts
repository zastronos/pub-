import AxeBuilder from '@axe-core/playwright';
import type { Page } from '@playwright/test';
import { expect, test } from './friends';

const option = (page: Page, name: string) => page.locator('.vote-option').filter({ hasText: name });

test('friends vote for a pub, and whoever made the link breaks the tie', async ({ friend }) => {
  // Ann starts a night, so that closing the vote is up to her, and Bob joins it.
  const ann = await friend('Ann');
  await ann.getByRole('button', { name: 'Leave the night' }).click();
  await ann.getByRole('button', { name: 'Leave', exact: true }).click();
  await ann.getByRole('button', { name: 'Start a night' }).click();
  const code = await ann.locator('.code').innerText();
  const bob = await friend('Bob');
  await bob.goto(`./#${code.toLowerCase()}`);
  await bob.getByRole('button', { name: 'Join' }).click();
  await expect(bob.getByRole('heading', { name: 'Your night' })).toBeVisible();

  await ann.getByRole('button', { name: 'Start a vote' }).click();
  await expect(ann.locator('.vote-option')).toHaveCount(4);
  // Whatever the four cheapest are, two more make sure there are two pubs to vote for.
  for (const name of ['Raven’s Cliff', 'Ross’s Bar']) {
    const isOption = (await option(ann, name).count()) > 0;
    if (!isOption) await ann.getByLabel('Add another pub').selectOption({ label: name });
    await expect(option(ann, name)).toBeVisible();
  }
  await option(ann, 'Raven’s Cliff').click();
  await expect(option(ann, 'Raven’s Cliff')).toHaveAttribute('aria-pressed', 'true');

  // The vote on Bob's phone keeps itself up to date.
  await expect(option(bob, 'Raven’s Cliff')).toContainText('Ann', { timeout: 15_000 });
  await option(bob, 'Ross’s Bar').click();
  await expect(option(bob, 'Ross’s Bar')).toContainText('You');
  await expect(bob.getByRole('button', { name: 'Close the vote' })).toHaveCount(0);

  await expect(option(ann, 'Ross’s Bar')).toContainText('Bob', { timeout: 15_000 });
  const { violations } = await new AxeBuilder({ page: ann }).analyze();
  expect(violations).toEqual([]);
  await ann.getByRole('button', { name: 'Close the vote' }).click();
  await ann.getByRole('button', { name: 'Ross’s Bar', exact: true }).click();
  await expect(ann.locator('.winner')).toContainText('Ross’s Bar');
  await expect(bob.locator('.winner')).toContainText('Ross’s Bar', { timeout: 15_000 });
});
