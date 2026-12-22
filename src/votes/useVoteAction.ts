import { Refusal, useAction } from '../ui/useAction';
import { TOO_LATE } from './constants';

/** Runs something that changes the vote, then shows how the vote stands, even if it came too late. */
export function useVoteAction(refresh: () => Promise<void>) {
  const { busy, problem, run } = useAction();

  function act(action: () => Promise<boolean>) {
    void run(async () => {
      const done = await action();
      await refresh();
      if (!done) throw new Refusal(TOO_LATE);
    });
  }

  return { busy, problem, act };
}

export type Act = ReturnType<typeof useVoteAction>['act'];
