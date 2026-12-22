import AxeBuilder from '@axe-core/playwright';
import type { Page } from '@playwright/test';
import { expect, test } from './friends';

/** Test browsers have no delivery company behind them, so this stands in for the phone's own part. */
async function pretendPhone(page: Page) {
  await page.addInitScript(() => {
    const keys = { p256dh: 'k'.repeat(87), auth: 'a'.repeat(22) };
    const endpoint = `https://web.push.apple.com/${crypto.randomUUID()}`;
    let current: object | null = null;
    const subscription = {
      toJSON: () => ({ endpoint, keys }),
      unsubscribe: () => Promise.resolve(!(current = null)),
    };
    const pushManager = {
      getSubscription: () => Promise.resolve(current),
      subscribe: () => Promise.resolve((current = subscription)),
    };
    const registration = { pushManager };
    Object.defineProperty(window, 'PushManager', { value: Object });
    Object.defineProperty(window, 'Notification', {
      value: { permission: 'default', requestPermission: () => Promise.resolve('granted') },
    });
    Object.defineProperty(navigator, 'serviceWorker', {
      value: {
        register: () => Promise.resolve(registration),
        ready: Promise.resolve(registration),
      },
    });
  });
  await page.reload();
}

test('notifications can be turned on and off', async ({ friend }) => {
  const ann = await friend('Ann');
  await pretendPhone(ann);
  await ann.getByRole('button', { name: 'Turn on notifications' }).click();
  await expect(ann.getByText('On. You will hear when a friend')).toBeVisible();
  const { violations } = await new AxeBuilder({ page: ann }).analyze();
  expect(violations).toEqual([]);
  await ann.getByRole('button', { name: 'Turn off notifications' }).click();
  await expect(ann.getByRole('button', { name: 'Turn on notifications' })).toBeVisible();
});

test('checking in asks the server to tell friends', async ({ friend }) => {
  const ann = await friend('Ann');
  await ann.goto('./#/pub/horse-and-anchor');
  const told = ann.waitForResponse(
    (response) =>
      response.url().endsWith('/functions/v1/arrivals') && response.request().method() === 'POST',
  );
  await ann.getByRole('button', { name: 'I’m here' }).click();
  // Nobody else is on the night.
  expect(await (await told).json()).toEqual({ told: 0 });
});

test('a notification shows, with the pub to open', async ({ page, context, browserName }) => {
  test.skip(browserName !== 'chromium', 'Only Chrome lets a test deliver a push');
  await context.grantPermissions(['notifications']);
  await page.goto('./');
  const scope = await page.evaluate(async () => {
    await navigator.serviceWorker.register('/pub-/sw.js');
    return (await navigator.serviceWorker.ready).scope;
  });
  const browser = await context.newCDPSession(page);
  const registered = new Promise<string>((resolve) => {
    browser.on('ServiceWorker.workerRegistrationUpdated', ({ registrations }) => {
      const found = registrations.find(({ scopeURL }) => scopeURL === scope);
      if (found) resolve(found.registrationId);
    });
  });
  await browser.send('ServiceWorker.enable');
  await browser.send('ServiceWorker.deliverPushMessage', {
    origin: new URL(scope).origin,
    registrationId: await registered,
    data: JSON.stringify({ title: 'Ann is at Bar 6', body: 'Tap', pubId: 'bar-6' }),
  });
  const shown = () =>
    page.evaluate(async () => {
      const worker = await navigator.serviceWorker.ready;
      return (await worker.getNotifications()).map(({ title, data }) => ({
        title,
        data: data as unknown,
      }));
    });
  await expect.poll(shown).toEqual([{ title: 'Ann is at Bar 6', data: { pubId: 'bar-6' } }]);
});
