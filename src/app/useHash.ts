import { useCallback, useEffect, useState } from 'react';

/** The part of the address after the #, and a way to change it without adding a step to go back to. */
export function useHash(): [hash: string, replace: (hash: string) => void] {
  const [hash, setHash] = useState(location.hash);

  useEffect(() => {
    const update = () => setHash(location.hash);
    window.addEventListener('hashchange', update);
    return () => window.removeEventListener('hashchange', update);
  }, []);

  const replace = useCallback((next: string) => {
    history.replaceState(null, '', next);
    setHash(next);
  }, []);

  return [hash, replace];
}
