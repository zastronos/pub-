import { useCallback, useEffect, useRef, useState } from 'react';
import { REFRESH_EVERY } from './constants';

export interface ServerData<Data> {
  /** Undefined until the first answer. */
  data: Data | undefined;
  /** True when the latest try failed. `data` then still holds the last answer. */
  failed: boolean;
  refresh: () => Promise<void>;
}

/** Keeps something from the server up to date while the app is on screen. */
export function useServerData<Data>(
  load: () => Promise<Data>,
  refreshEvery = REFRESH_EVERY,
): ServerData<Data> {
  const [data, setData] = useState<Data>();
  const [failed, setFailed] = useState(false);
  const latest = useRef(0);

  const refresh = useCallback(async () => {
    const request = ++latest.current;
    try {
      const answer = await load();
      // A slow answer must not replace a newer one.
      if (request !== latest.current) return;
      setData(answer);
      setFailed(false);
    } catch {
      if (request === latest.current) setFailed(true);
    }
  }, [load]);

  useEffect(() => {
    const refreshIfVisible = () => {
      if (document.visibilityState === 'visible') void refresh();
    };
    refreshIfVisible();
    const timer = setInterval(refreshIfVisible, refreshEvery);
    document.addEventListener('visibilitychange', refreshIfVisible);
    return () => {
      clearInterval(timer);
      document.removeEventListener('visibilitychange', refreshIfVisible);
    };
  }, [refresh, refreshEvery]);

  return { data, failed, refresh };
}
