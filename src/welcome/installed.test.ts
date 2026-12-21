import { afterEach, describe, expect, it } from 'vitest';
import { setInstalled } from '../test/installed';
import { isInstalled } from './installed';

afterEach(() => Reflect.deleteProperty(navigator, 'standalone'));

describe('isInstalled', () => {
  it('is false in a browser tab', () => {
    expect(isInstalled()).toBe(false);
  });

  it('is true when the display mode is standalone', () => {
    setInstalled(true);
    expect(isInstalled()).toBe(true);
  });

  it("is true when Safari's own flag says so", () => {
    Object.defineProperty(navigator, 'standalone', { value: true, configurable: true });
    expect(isInstalled()).toBe(true);
  });
});
