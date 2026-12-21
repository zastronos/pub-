import '@testing-library/jest-dom/vitest';
import { cleanup } from '@testing-library/react';
import { afterEach, beforeEach, vi } from 'vitest';
import { setInstalled } from './installed';

// jsdom has no matchMedia, so every test starts in an ordinary browser tab.
beforeEach(() => setInstalled(false));
afterEach(() => {
  cleanup();
  vi.useRealTimers();
  history.replaceState(null, '', '/');
});
