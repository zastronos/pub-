import AxeBuilder from '@axe-core/playwright';
import type { Page } from '@playwright/test';
import { expect, test } from './friends';

const TILES = 'https://tiles.openfreemap.org/**';

/** A plain background instead of streets, so that the tests do not lean on someone else's server. */
async function plainMap(page: Page) {
  const style = {
    version: 8,
    sources: {},
    layers: [{ id: 'ground', type: 'background', paint: { 'background-color': '#dde3da' } }],
  };
  await page.route(TILES, (route) => route.fulfill({ json: style }));
}

const pins = (page: Page) => page.locator('.map').getByRole('button').and(page.locator('.pin'));

test('a member can find a pub in the list and open its page', async ({ friend }) => {
  const ann = await friend('Ann');
  await ann.getByRole('link', { name: 'Pubs' }).click();
  await expect(ann.getByRole('main').getByRole('listitem')).toHaveCount(15);

  await ann.getByRole('link', { name: /Horse & Anchor/ }).click();
  await expect(ann.getByRole('heading', { name: 'Horse & Anchor' })).toBeFocused();
  await expect(ann.getByText('208-210 Cambusnethan Street')).toBeVisible();
  await expect(ann.getByRole('link', { name: 'Open in Maps' })).toHaveAttribute(
    'href',
    'https://maps.apple.com/?q=Horse+%26+Anchor%2C+208-210+Cambusnethan+Street%2C+ML2+8PW',
  );

  await ann.goBack();
  await expect(ann.getByRole('heading', { name: 'Pubs' })).toBeVisible();
});

test('a member can keep favourites, which are still there next time', async ({ friend }) => {
  const ann = await friend('Ann');
  await ann.goto('./#/pub/king-lud');
  await ann.getByRole('button', { name: 'Favourite' }).click();
  await ann.goto('./#/favourites');
  await ann.reload();
  const rows = ann.getByRole('main').getByRole('listitem');
  await expect(rows).toHaveCount(1);
  await expect(rows).toContainText('King Lud');
  const { violations } = await new AxeBuilder({ page: ann }).analyze();
  expect(violations).toEqual([]);
});

test('a member can find a pub on the map', async ({ friend }) => {
  const ann = await friend('Ann');
  await plainMap(ann);
  await ann.getByRole('link', { name: 'Pubs' }).click();
  await ann.getByRole('link', { name: 'Map' }).click();
  // Two of the fifteen share a postcode, and so a pin.
  await expect(pins(ann)).toHaveCount(14);

  await ann.getByRole('button', { name: '2 pubs: Corrigan’s and The Melody Bar' }).click();
  await ann.getByRole('link', { name: /The Melody Bar/ }).click();
  await expect(ann.getByRole('heading', { name: 'The Melody Bar' })).toBeVisible();
});

test('every pub is on the map once it is zoomed out', async ({ friend }) => {
  const ann = await friend('Ann');
  await plainMap(ann);
  await ann.goto('./#/map');
  await ann.getByRole('button', { name: 'Show all pubs' }).click();

  const inside = async () => {
    const frame = await ann.locator('.map').boundingBox();
    const boxes = await Promise.all((await pins(ann).all()).map((pin) => pin.boundingBox()));
    return boxes.filter(
      (box) =>
        box &&
        frame &&
        box.x >= frame.x &&
        box.y >= frame.y &&
        box.x + box.width <= frame.x + frame.width &&
        box.y + box.height <= frame.y + frame.height,
    ).length;
  };
  await expect.poll(inside).toBe(14);
});

test('the list still works when the map cannot load', async ({ friend }) => {
  const ann = await friend('Ann');
  await ann.route(TILES, (route) => route.abort());
  await ann.goto('./#/map');
  await expect(ann.getByRole('alert')).toContainText('The map could not load');
  await ann.getByRole('link', { name: 'List' }).click();
  await expect(ann.getByRole('main').getByRole('listitem')).toHaveCount(15);
});

test('the pub screens pass the accessibility checks', async ({ friend }) => {
  const ann = await friend('Ann');
  await plainMap(ann);
  for (const [screen, name] of [
    ['./#/pubs', 'Pubs'],
    ['./#/map', 'Pubs'],
    ['./#/pub/king-lud', 'King Lud'],
  ] as const) {
    await ann.goto(screen);
    await expect(ann.getByRole('heading', { name, level: 1 })).toBeVisible();
    if (screen.endsWith('map')) await expect(pins(ann)).toHaveCount(14);
    const { violations } = await new AxeBuilder({ page: ann }).analyze();
    expect(violations, screen).toEqual([]);
  }
});
