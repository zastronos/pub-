import { useEffect } from 'react';
import { loadMembership, markUsed } from './membership';
import { useServerData } from './useServerData';

/** Who this phone belongs to. The membership is null when nobody has joined on it. */
export function useMembership() {
  const { data: membership, failed, refresh } = useServerData(loadMembership);

  const isMember = !!membership;
  useEffect(() => {
    // Missing one of these does no harm, so a failure is not worth telling anyone about.
    if (isMember) markUsed().catch(() => {});
  }, [isMember]);

  return { membership, failed, refresh };
}
