import { useState } from 'react';
import { OFFLINE } from './constants';

/** Thrown by an action to show its own message, for problems that are not about the connection. */
export class Refusal extends Error {}

/** Runs something that talks to the server, and says whether it is still going or went wrong. */
export function useAction() {
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState('');

  async function run(action: () => Promise<void>) {
    setBusy(true);
    setProblem('');
    try {
      await action();
    } catch (error) {
      setProblem(error instanceof Refusal ? error.message : OFFLINE);
    } finally {
      setBusy(false);
    }
  }

  return { busy, problem, run };
}
