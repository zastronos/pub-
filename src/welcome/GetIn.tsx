import { useState } from 'react';
import { SignInForm } from '../account/SignInForm';
import { JoinForm } from '../night/JoinForm';
import { StartNightCard } from '../night/StartNightCard';

interface Props {
  code: string | null;
  /** They made an account. */
  onJoined: () => Promise<void>;
  /** They got back the account they had. */
  onSignedIn: () => Promise<void>;
}

/**
 * Someone new gives a name, then starts a night or joins one. Either makes their account.
 * Someone who has an account gives their sign-in code instead.
 */
export function GetIn({ code, onJoined, onSignedIn }: Props) {
  const [name, setName] = useState('');
  const [signInCode, setSignInCode] = useState('');
  const isNew = !signInCode.trim();
  const start = <StartNightCard name={name} onStarted={onJoined} />;

  return (
    <>
      <SignInForm
        name={name}
        onName={setName}
        code={signInCode}
        onCode={setSignInCode}
        onSignedIn={onSignedIn}
      />
      {/* Someone who was invited is here to join, so that comes first for them. */}
      {isNew && !code ? start : null}
      {isNew ? <JoinForm code={code} name={name} onJoined={onJoined} /> : null}
      {isNew && code ? start : null}
    </>
  );
}
