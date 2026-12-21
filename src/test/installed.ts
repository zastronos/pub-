import { vi } from 'vitest';

/** Pretends the app was opened from the Home Screen, or in a browser tab. */
export function setInstalled(installed: boolean) {
  vi.stubGlobal('matchMedia', (query: string) => ({
    matches: installed && query === '(display-mode: standalone)',
  }));
}
