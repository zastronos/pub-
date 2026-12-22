import { useState } from 'react';
import { NameField } from '../account/NameField';
import { JoinForm } from '../night/JoinForm';
import { StartNightCard } from '../night/StartNightCard';

interface Props {
  code: string | null;
  onJoined: () => Promise<void>;
}

/** Someone new gives a name, then starts a night or joins one. Either makes their account. */
export function GetIn({ code, onJoined }: Props) {
  const [name, setName] = useState('');
  const start = <StartNightCard name={name} onStarted={onJoined} />;

  return (
    <>
      <div className="card">
        <NameField value={name} onChange={setName} />
      </div>
      {/* Someone who was invited is here to join, so that comes first for them. */}
      {code ? null : start}
      <JoinForm code={code} name={name} onJoined={onJoined} />
      {code ? start : null}
    </>
  );
}
