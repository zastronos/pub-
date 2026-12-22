import { vi } from 'vitest';

/** Gives the browser notifications, which the test browser does not have. */
export function setPhone({ permission = 'default', answer = 'granted', isOn = false } = {}) {
  const subscription = {
    toJSON: () => ({ endpoint: 'https://push', keys: { p256dh: 'key', auth: 'secret' } }),
    unsubscribe: vi.fn(() => {
      current = null;
      return Promise.resolve(true);
    }),
  };
  let current = isOn ? subscription : null;
  const subscribe = vi.fn(() => {
    current = subscription;
    return Promise.resolve(subscription);
  });
  const registration = {
    pushManager: { getSubscription: () => Promise.resolve(current), subscribe },
  };
  const notification = {
    permission,
    requestPermission: vi.fn(() => {
      notification.permission = answer;
      return Promise.resolve(answer);
    }),
  };
  vi.stubGlobal('PushManager', Object);
  vi.stubGlobal('Notification', notification);
  Object.defineProperty(navigator, 'serviceWorker', {
    configurable: true,
    value: {
      register: () => Promise.resolve(registration),
      ready: Promise.resolve(registration),
    },
  });
  return { subscribe, unsubscribe: subscription.unsubscribe };
}

export function removePhone() {
  Reflect.deleteProperty(navigator, 'serviceWorker');
}
