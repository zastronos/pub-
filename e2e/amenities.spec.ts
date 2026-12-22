import AxeBuilder from '@axe-core/playwright';
import { expect, test } from './friends';

test('friends keep what a pub has right between them', async ({ friend }, { project }) => {
  // One pub for each browser, because they run side by side. Neither starts with any amenities.
  const id = project.name === 'chromium' ? 'king-lud' : 'robins';
  const ann = await friend('Ann');
  await ann.goto(`./#/pub/${id}`);
  await ann.getByRole('button', { name: 'Darts' }).click();
  await expect(ann.getByRole('button', { name: 'Darts' })).toHaveAttribute('aria-pressed', 'true');
  await ann.getByRole('button', { name: 'Add a new one' }).click();
  await ann.getByLabel('What does it have?').fill('Free jukebox');
  await ann.getByRole('button', { name: 'Add as special' }).click();
  await expect(ann.getByRole('button', { name: 'Remove Free jukebox' })).toBeVisible();
  const { violations } = await new AxeBuilder({ page: ann }).analyze();
  expect(violations).toEqual([]);

  const bob = await friend('Bob');
  await bob.goto('./#/pubs');
  const row = bob.locator(`a[href="#/pub/${id}"]`);
  await expect(row).toContainText('| Free jukebox +1');
  await row.click();
  await bob.getByRole('button', { name: 'Remove Free jukebox' }).click();
  await bob.getByRole('button', { name: 'Undo' }).click();
  await expect(bob.getByRole('button', { name: 'Remove Free jukebox' })).toBeVisible();
});
