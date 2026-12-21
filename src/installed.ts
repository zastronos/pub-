/** True when the app was opened from the Home Screen rather than in a browser tab. */
export function isInstalled(): boolean {
  // Older iPhones only report this through Safari's own `standalone` flag.
  const safari = navigator as Navigator & { standalone?: boolean };
  return safari.standalone === true || window.matchMedia('(display-mode: standalone)').matches;
}
