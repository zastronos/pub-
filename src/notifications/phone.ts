// Everything that asks the phone itself about notifications. iPhones only allow them in an app that
// was opened from the Home Screen.

export const canNotify = () =>
  'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;

export const isBlocked = () => Notification.permission === 'denied';

const worker = () => navigator.serviceWorker.register(`${import.meta.env.BASE_URL}sw.js`);

/** Where this phone can be reached, or null if notifications are off. */
export async function findSubscription(): Promise<PushSubscription | null> {
  if (!canNotify()) return null;
  return (await worker()).pushManager.getSubscription();
}

/**
 * Asks for permission, then turns notifications on. Null if the person said no.
 * Call it straight from a tap, with the key already loaded, or an iPhone will not ask.
 */
export async function subscribe(key: string): Promise<PushSubscription | null> {
  if ((await Notification.requestPermission()) !== 'granted') return null;
  await worker();
  const { pushManager } = await navigator.serviceWorker.ready;
  return pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: key });
}

export async function unsubscribe() {
  await (await findSubscription())?.unsubscribe();
}
