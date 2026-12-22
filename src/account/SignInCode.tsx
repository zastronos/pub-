import { CopyButton } from '../ui/CopyButton';

/** Shown only once, because the database keeps no readable copy. */
export function SignInCode({ code }: { code: string }) {
  return (
    <>
      <p className="sign-in-code">{code}</p>
      <CopyButton label="Copy the sign-in code" text={code} />
    </>
  );
}
