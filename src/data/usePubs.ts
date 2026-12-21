import { useEffect, useState } from 'react';
import { loadPubs, type Pub } from './pubs';

/** The pub list. It hardly ever changes, so it is loaded once each time the app opens. */
export function usePubs() {
  const [pubs, setPubs] = useState<Pub[]>();
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(1);

  useEffect(() => {
    loadPubs().then(setPubs, () => setFailed(true));
  }, [attempt]);

  function retry() {
    setFailed(false);
    setAttempt(attempt + 1);
  }

  return { pubs, failed, retry };
}
