import { screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { links } from '../app/route';
import { addPrice, loadPrices, undoPrice, type Price } from '../data/prices';
import { button, noNight, openApp } from '../test/openApp';
import { price } from '../test/pubs';

vi.mock('../data/membership');
vi.mock('../data/amenities');
vi.mock('../data/checkIns');
vi.mock('../data/favourites');
vi.mock('../data/notes');
vi.mock('../data/prices');
vi.mock('../data/pubs');
vi.mock('../data/votes');

/** Stands in for the server's prices. */
let prices: Map<string, Price>;

beforeEach(() => {
  prices = new Map();
  vi.mocked(loadPrices).mockImplementation(() => Promise.resolve(new Map(prices)));
  vi.mocked(addPrice).mockImplementation((pubId, pence) => {
    prices.set(pubId, price(pence));
    return Promise.resolve('price-1');
  });
});

const openBar6 = () => openApp(noNight, links.pub('bar-6'));
const box = () => screen.getByRole('textbox', { name: 'Price of a pint' });

describe('the price on a pub page', () => {
  it('can be typed in when there is none', async () => {
    const user = await openBar6();
    expect(screen.getByText('About £4.20')).toBeVisible();
    expect(screen.getByText(/An estimate/)).toBeVisible();

    await user.click(box());
    await user.keyboard('3.79');
    await user.click(button('Save price'));

    expect(addPrice).toHaveBeenCalledWith('bar-6', 379);
    expect(screen.getByText('£3.79')).toBeVisible();
    expect(screen.queryByText(/An estimate/)).not.toBeInTheDocument();
    expect(screen.getByText('Last added: today')).toBeVisible();
    expect(screen.getByText('Saved £3.79.')).toBeVisible();
  });

  it('goes up and down 10p at a time from the latest one', async () => {
    prices.set('bar-6', price(420));
    const user = await openBar6();
    await user.click(button('+10p'));
    await user.click(button('+10p'));
    await user.click(button('−10p'));
    expect(box()).toHaveValue('£4.30');
    await user.click(button('Save price'));
    expect(addPrice).toHaveBeenCalledWith('bar-6', 430);
  });

  it('is the average of the recent ones, and says what the latest was', async () => {
    prices.set('bar-6', price(413, { count: 3, latestPence: 425 }));
    const user = await openBar6();
    expect(screen.getByText('£4.13')).toBeVisible();
    expect(screen.getByText('The average of 3 recent prices. Latest: £4.25, today.')).toBeVisible();
    // The next price is most likely close to what someone last paid.
    await user.click(button('+10p'));
    expect(box()).toHaveValue('£4.35');
  });

  it('stays within what a pint could cost', async () => {
    prices.set('bar-6', price(1495));
    const user = await openBar6();
    await user.click(button('+10p'));
    expect(box()).toHaveValue('£15.00');
  });

  it('is not saved when it makes no sense', async () => {
    const user = await openBar6();
    await user.click(box());
    await user.keyboard('379');
    await user.click(button('Save price'));
    expect(addPrice).not.toHaveBeenCalled();
    expect(screen.getByText('Type a price from £1.00 to £15.00.')).toBeVisible();
  });

  it('keeps what was typed when it cannot be saved', async () => {
    vi.mocked(addPrice).mockRejectedValue(new Error('offline'));
    const user = await openBar6();
    await user.click(button('+10p'));
    await user.click(button('Save price'));
    expect(screen.getByText(/Check your connection/)).toBeVisible();
    expect(box()).toHaveValue('£4.30');
  });
});

describe('undoing a price', () => {
  it('brings back the one before', async () => {
    const before = price(420);
    prices.set('bar-6', before);
    vi.mocked(undoPrice).mockImplementation(() => {
      prices.set('bar-6', before);
      return Promise.resolve(true);
    });
    const user = await openBar6();
    await user.click(button('+10p'));
    await user.click(button('Save price'));
    await user.click(button('Undo'));

    expect(undoPrice).toHaveBeenCalledWith('price-1');
    expect(screen.getByText('£4.20')).toBeVisible();
    expect(screen.queryByRole('button', { name: 'Undo' })).not.toBeInTheDocument();
  });

  it('says when it is too late', async () => {
    vi.mocked(undoPrice).mockResolvedValue(false);
    const user = await openBar6();
    await user.click(button('Save price'));
    await user.click(button('Undo'));
    expect(screen.getByText(/too late to undo/)).toBeVisible();
    expect(screen.getByText('£4.20')).toBeVisible();
  });
});

describe('prices in the list', () => {
  const rows = () => screen.getAllByRole('listitem').map((row) => row.textContent);

  it('can put the cheapest pub first, and stay that way after a look at a pub', async () => {
    prices.set('bar-6', price(450));
    prices.set('king-lud', price(380));
    const user = await openApp(noNight);
    expect(rows()[0]).toBe('Bar 6Town centre£4.50today');

    await user.click(button('Cheapest first'));
    const sorted = ['Cheapest pintKing LudCraigneuk£3.80today', 'Bar 6Town centre£4.50today'];
    expect(rows()).toEqual(sorted);

    await user.click(screen.getByRole('link', { name: /King Lud/ }));
    await user.click(await screen.findByRole('link', { name: 'All pubs' }));
    await screen.findByRole('heading', { name: 'Pubs' });
    expect(button('Cheapest first')).toHaveAttribute('aria-pressed', 'true');
    expect(rows()).toEqual(sorted);
  });

  it('say when they are an average', async () => {
    prices.set('bar-6', price(413, { count: 3 }));
    await openApp(noNight);
    expect(rows()[0]).toBe('Bar 6Town centre£4.13average of 3');
  });

  it('explain themselves when nobody has added any', async () => {
    const user = await openApp(noNight);
    await user.click(button('Cheapest first'));
    expect(screen.getByText(/These are all estimates/)).toBeVisible();
    expect(screen.queryByText('Cheapest pint')).not.toBeInTheDocument();
  });

  it('are never called the cheapest when they are only an estimate', async () => {
    prices.set('king-lud', price(450));
    const user = await openApp(noNight);
    await user.click(button('Cheapest first'));
    expect(rows()).toEqual(['Bar 6Town centreabout £4.20estimate', 'King LudCraigneuk£4.50today']);
  });

  it('do not hide the pubs when they fail to load', async () => {
    vi.mocked(loadPrices).mockRejectedValue(new Error('offline'));
    const user = await openApp(noNight);
    expect(screen.getByText('Some details could not load. Trying again…')).toBeVisible();
    expect(screen.queryByText('estimate')).not.toBeInTheDocument();
    await user.click(screen.getByRole('link', { name: /Bar 6/ }));
    expect(await screen.findByText('The price could not load. Trying again…')).toBeVisible();
  });
});
