import { useCallback, useEffect, useRef, useState } from 'react';
import { loadMembership, markUsed, type Membership } from './membership';

const REFRESH_EVERY = 30_000;

export interface MembershipState {
  /** Undefined until the first answer, and null when nobody has joined on this phone. */
  membership: Membership | null | undefined;
  /** True when the latest try failed. `membership` then still holds the last answer. */
  failed: boolean;
  refresh: () => Promise<void>;
}

/** Keeps the membership up to date while the app is on screen. */
export function useMembership(): MembershipState {
  const [membership, setMembership] = useState<Membership | null>();
  const [failed, setFailed] = useState(false);
  const latest = useRef(0);

  const refresh = useCallback(async () => {
    const request = ++latest.current;
    try {
      const answer = await loadMembership();
      // A slow answer must not replace a newer one.
      if (request !== latest.current) return;
      setMembership(answer);
      setFailed(false);
    } catch {
      if (request === latest.current) setFailed(true);
    }
  }, []);

  useEffect(() => {
    const refreshIfVisible = () => {
      if (document.visibilityState === 'visible') void refresh();
    };
    refreshIfVisible();
    const timer = setInterval(refreshIfVisible, REFRESH_EVERY);
    document.addEventListener('visibilitychange', refreshIfVisible);
    return () => {
      clearInterval(timer);
      document.removeEventListener('visibilitychange', refreshIfVisible);
    };
  }, [refresh]);

  const isMember = !!membership;
  useEffect(() => {
    // Missing one of these does no harm, so a failure is not worth telling anyone about.
    if (isMember) markUsed().catch(() => {});
  }, [isMember]);

  return { membership, failed, refresh };
}
