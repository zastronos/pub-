import { beforeEach, expect, it, vi } from 'vitest';
import { arrivalMessage, tellPhones, type Phone } from './tell';

const phone = (endpoint: string): Phone => ({
  person: 'Ann',
  pub: 'Bar 6',
  pub_id: 'bar-6',
  endpoint,
  p256dh: 'key',
  auth: 'secret',
});
const forget = vi.fn();

beforeEach(() => {
  forget.mockReset().mockResolvedValue(undefined);
  vi.spyOn(console, 'error').mockImplementation(() => {});
});

it('says who is where, and which pub to open', () => {
  expect(JSON.parse(arrivalMessage(phone('a')))).toEqual({
    title: 'Ann is at Bar 6',
    body: 'Tap to see who else is there.',
    pubId: 'bar-6',
  });
});

it('tells every phone, whatever happens to the others', async () => {
  const send = vi.fn(({ endpoint }: Phone) =>
    endpoint === 'broken' ? Promise.reject(new Error('offline')) : Promise.resolve(201),
  );
  expect(await tellPhones(['a', 'broken', 'b'].map(phone), { send, forget })).toBe(2);
  expect(send).toHaveBeenCalledTimes(3);
  expect(forget).not.toHaveBeenCalled();
});

it('forgets a phone that is gone, but not one that was only refused', async () => {
  const statuses: Record<string, number> = { gone: 410, unknown: 404, busy: 429 };
  const send = ({ endpoint }: Phone) => Promise.resolve(statuses[endpoint] ?? 201);
  expect(await tellPhones(Object.keys(statuses).map(phone), { send, forget })).toBe(0);
  expect(forget.mock.calls).toEqual([['gone'], ['unknown']]);
});
