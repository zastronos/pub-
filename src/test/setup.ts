import '@testing-library/jest-dom/vitest';
import { cleanup } from '@testing-library/react';
import { afterEach, beforeEach, vi } from 'vitest';
import { setInstalled } from './installed';

beforeEach(() => {
  // jsdom has no matchMedia, so every test starts in an ordinary browser tab.
  setInstalled(false);
  // Always the same Monday morning, when the pubs are shut. The app says how busy a pub usually is at
  // this time of the week, so on the real clock a test could pass in the morning and fail at night.
  vi.useFakeTimers({ now: new Date('2026-12-21T09:00:00Z'), toFake: ['Date'] });
});
afterEach(() => {
  cleanup();
  vi.useRealTimers();
  history.replaceState(null, '', '/');
});
