import type { State } from './useNotifications';

export const BLOCKED =
  'Notifications are not allowed yet. On an iPhone, go to Settings, Notifications, Wishaw pubs.';

export const EXPLANATIONS: Record<State, string> = {
  loading: 'Loading…',
  failed: 'This could not load. Open the app again to retry.',
  unavailable: 'To get these, open the app from your Home Screen. It needs iOS 16.4 or later.',
  blocked: BLOCKED,
  off: 'Get a notification when a friend on your night checks in at a pub.',
  on: 'On. You will hear when a friend on your night checks in at a pub.',
};
