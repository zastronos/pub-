import type { FormEvent } from 'react';
import { signInWithCode } from '../data/membership';
import { Problem } from '../ui/Problem';
import { TextField } from '../ui/TextField';
import { Refusal, useAction } from '../ui/useAction';
import { NameField } from './NameField';
import { SIGN_IN_REFUSALS } from './constants';

interface Props {
  name: string;
  onName: (name: string) => void;
  code: string;
  onCode: (code: string) => void;
  onSignedIn: () => Promise<void>;
}

/** Someone new fills in only the name. Someone with an account fills in only their code. */
export function SignInForm({ name, onName, code, onCode, onSignedIn }: Props) {
  const { busy, problem, run } = useAction();

  function submit(event: FormEvent) {
    event.preventDefault();
    if (!code.trim()) return;
    void run(async () => {
      const result = await signInWithCode(code);
      if (result !== 'signed_in') throw new Refusal(SIGN_IN_REFUSALS[result]);
      await onSignedIn();
    });
  }

  return (
    <form className="card" onSubmit={submit} noValidate>
      <NameField value={name} onChange={onName} />
      <TextField
        label="Sign-in code (optional)"
        value={code}
        onChange={onCode}
        aria-describedby="sign-in-code-hint"
        autoCapitalize="none"
        autoComplete="off"
        autoCorrect="off"
        spellCheck={false}
      />
      <p className="quiet" id="sign-in-code-hint">
        Only if you have used the app before. Leave it empty if you are new.
      </p>
      <Problem>{problem}</Problem>
      {code.trim() ? (
        <button type="submit" className="primary" disabled={busy}>
          {busy ? 'Signing in…' : 'Sign in'}
        </button>
      ) : null}
    </form>
  );
}
