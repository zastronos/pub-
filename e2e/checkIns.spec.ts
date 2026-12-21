import AxeBuilder from '@axe-core/playwright';
import { expect, test } from './friends';

test('friends on the same night see where someone is, and nobody else does', async ({ friend }) => {
  const ann = await friend('Ann');
  await ann.goto('./#/pub/horse-and-anchor');
  await ann.getByRole('button', { name: 'I’m here' }).click();
  await expect(ann.getByText('You are here')).toBeVisible();
  const { violations } = await new AxeBuilder({ page: ann }).analyze();
  expect(violations).toEqual([]);

  const bob = await friend('Bob');
  await expect(bob.getByRole('listitem').filter({ hasText: 'Ann' })).toHaveText(
    'Ann at Horse & Anchor',
  );
  await bob.getByRole('link', { name: 'Horse & Anchor' }).click();
  await expect(bob.getByText('Ann is here')).toBeVisible();

  // Bob leaves for a night of their own.
  await bob.getByRole('link', { name: 'Tonight' }).click();
  await bob.getByRole('button', { name: 'Leave the night' }).click();
  await bob.getByRole('button', { name: 'Leave', exact: true }).click();
  await bob.getByRole('button', { name: 'Start a night' }).click();
  await expect(bob.getByRole('heading', { name: 'Your night' })).toBeVisible();
  await bob.goto('./#/pub/horse-and-anchor');
  await bob.reload();
  await expect(bob.getByText('Nobody from your night yet.')).toBeVisible();

  await ann.getByRole('button', { name: 'Check out' }).click();
  await expect(ann.getByText('Nobody from your night yet.')).toBeVisible();
});
