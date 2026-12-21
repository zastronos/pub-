import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

test('opens under the /pub-/ address with no errors', async ({ page }) => {
  const problems: string[] = [];
  page.on('pageerror', (error) => problems.push(error.message));
  page.on('response', (response) => {
    if (response.status() >= 400) problems.push(`${response.status()} ${response.url()}`);
  });

  await page.goto('./');

  await expect(page.getByRole('heading', { name: 'Wishaw pubs', level: 1 })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Add it to your Home Screen' })).toBeVisible();
  expect(problems).toEqual([]);
});

test('can be installed: the manifest and its icons load', async ({ page, request }) => {
  await page.goto('./');
  const href = await page.locator('link[rel=manifest]').getAttribute('href');
  const address = new URL(href ?? '', page.url());
  const manifest = await (await request.get(address.href)).json();

  expect(new URL(manifest.start_url, address).pathname).toBe('/pub-/');
  for (const icon of manifest.icons) {
    const response = await request.get(new URL(icon.src, address).href);
    expect(response.headers()['content-type']).toBe('image/png');
  }
});

test('has no accessibility problems', async ({ page }) => {
  await page.goto('./');
  const { violations } = await new AxeBuilder({ page }).analyze();
  expect(violations).toEqual([]);
});
