import { SignInCode } from './SignInCode';

interface Props {
  code: string;
  onDone: () => void;
}

/** Gives someone new their sign-in code as soon as they have an account. */
export function SignInCodeNotice({ code, onDone }: Props) {
  return (
    <section className="card" aria-labelledby="sign-in-code-title">
      <h2 id="sign-in-code-title">Save your sign-in code</h2>
      <p>
        It gets you back in on a new phone. It works like a password, so keep it to yourself. You
        will not see it again.
      </p>
      <SignInCode code={code} />
      <button type="button" className="plain" onClick={onDone}>
        Done
      </button>
    </section>
  );
}
