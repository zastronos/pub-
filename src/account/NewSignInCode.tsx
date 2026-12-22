import { useState } from 'react';
import { makeSignInCode } from '../data/membership';
import { Problem } from '../ui/Problem';
import { useAction } from '../ui/useAction';
import { SignInCode } from './SignInCode';

/** For someone who has lost their code, or who joined before there were any. */
export function NewSignInCode() {
  const { busy, problem, run } = useAction();
  const [code, setCode] = useState<string>();

  return (
    <>
      <h3>Sign-in code</h3>
      <p className="quiet">
        Gets you back in on a new phone, and signs you out on this one. A new code replaces your old
        one. Keep it to yourself.
      </p>
      {code ? <SignInCode code={code} /> : null}
      <Problem>{problem}</Problem>
      {code ? null : (
        <button
          type="button"
          className="secondary"
          disabled={busy}
          onClick={() => run(async () => setCode(await makeSignInCode()))}
        >
          Get a new sign-in code
        </button>
      )}
    </>
  );
}
