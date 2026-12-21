import { useCallback, useEffect, useState } from 'react';
import { readCode } from './invite';

/** The code from the invite link that opened the app, and a way to drop it once it is used. */
export function useInviteCode(): [code: string | null, clear: () => void] {
  const [code, setCode] = useState(() => readCode(location.hash));

  useEffect(() => {
    const update = () => setCode(readCode(location.hash));
    window.addEventListener('hashchange', update);
    return () => window.removeEventListener('hashchange', update);
  }, []);

  const clear = useCallback(() => {
    history.replaceState(null, '', location.pathname);
    setCode(null);
  }, []);

  return [code, clear];
}
