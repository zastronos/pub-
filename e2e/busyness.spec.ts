import AxeBuilder from '@axe-core/playwright';
import { expect, test } from './friends';

test('friends on the same night see who said it, and nobody else does', async ({ friend }, {
  project,
}) => {
  // Notes belong to the pubs, so each browser gets a pub of its own.
  const id = project.name === 'chromium' ? 'clydesdale' : 'imperial';
  const ann = await friend('Ann');
  await ann.goto(`./#/pub/${id}`);
  await ann.getByRole('button', { name: 'Rammed' }).click();
  await expect(ann.getByText('just now, from you (there at the time)')).toBeVisible();

  const bob = await friend('Bob');
  await bob.goto(`./#/pub/${id}`);
  await expect(bob.getByText('from Ann (there at the time)')).toBeVisible();

  await bob.getByRole('link', { name: 'Tonight' }).click();
  await bob.getByRole('button', { name: 'Leave the night' }).click();
  await bob.getByRole('button', { name: 'Leave', exact: true }).click();
  await expect(bob.getByRole('button', { name: 'Start a night' })).toBeVisible();
  await bob.goto(`./#/pub/${id}`);
  await bob.reload();
  await expect(bob.getByText('from someone (there at the time)')).toBeVisible();

  await ann.getByRole('button', { name: 'Undo' }).click();
  await expect(ann.getByText('Nobody has said in the last 3 hours.')).toBeVisible();
});

test('the busiest pub comes first when asked', async ({ friend }) => {
  const ann = await friend('Ann');
  await ann.goto('./#/pub/robins');
  await ann.getByRole('button', { name: 'Rammed' }).click();
  await expect(ann.getByText('Saved rammed.')).toBeVisible();
  const { violations } = await new AxeBuilder({ page: ann }).analyze();
  expect(violations).toEqual([]);

  await ann.getByRole('link', { name: 'All pubs' }).click();
  await ann.getByRole('button', { name: 'Busiest first' }).click();
  const first = ann.getByRole('main').getByRole('listitem').first();
  await expect(first).toContainText('Busiest right now');
  await expect(first).toContainText('Rammed');
  const list = await new AxeBuilder({ page: ann }).analyze();
  expect(list.violations).toEqual([]);
});

test('what friends say is averaged, and each of them counts once', async ({ friend }, {
  project,
}) => {
  const id = project.name === 'chromium' ? 'rosss' : 'ravens-cliff';
  const ann = await friend('Ann');
  const bob = await friend('Bob');
  await ann.goto(`./#/pub/${id}`);
  await ann.getByRole('button', { name: 'Dead' }).click();
  await expect(ann.getByText('Saved dead.')).toBeVisible();
  await ann.getByRole('button', { name: 'Rammed' }).click();
  await expect(ann.getByText('Saved rammed.')).toBeVisible();

  await bob.goto(`./#/pub/${id}`);
  await bob.getByRole('button', { name: 'Quiet' }).click();
  await expect(bob.getByText(/The average of what 2 people said\. Newest: quiet/)).toBeVisible();
  await expect(bob.locator('.latest-note strong')).toHaveText('Busy');

  await bob.getByRole('button', { name: 'Undo' }).click();
  await expect(bob.locator('.latest-note strong')).toHaveText('Rammed');
  await expect(bob.getByText('from Ann (there at the time)')).toBeVisible();
});
