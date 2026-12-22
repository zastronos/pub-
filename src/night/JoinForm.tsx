import { useState, type FormEvent } from 'react';
import { joinNight } from '../data/membership';
import { Problem } from '../ui/Problem';
import { TextField } from '../ui/TextField';
import { Refusal, useAction } from '../ui/useAction';
import { REFUSALS } from './constants';
import { readCode } from './invite';

interface Props {
  code: string | null;
  /** What someone new has typed as their name. Members already have one, so leave it out. */
  name?: string;
  onJoined: () => Promise<void>;
}

export function JoinForm({ code, name, onJoined }: Props) {
  const { busy, problem, run } = useAction();
  const [typedCode, setTypedCode] = useState(code?.toUpperCase() ?? '');

  function submit(event: FormEvent) {
    event.preventDefault();
    void run(async () => {
      const wanted = readCode(typedCode);
      if (!wanted) throw new Refusal('Codes are 6 letters and numbers. Check it and try again.');
      if (name?.trim() === '') throw new Refusal(REFUSALS.name_needed);
      const result = await joinNight(wanted, name?.trim());
      if (result !== 'joined') throw new Refusal(REFUSALS[result]);
      await onJoined();
    });
  }

  return (
    <form className="card" onSubmit={submit} noValidate>
      <h2>Join a night</h2>
      <TextField
        label="Invite code or link"
        value={typedCode}
        onChange={setTypedCode}
        autoCapitalize="characters"
        autoComplete="off"
        autoCorrect="off"
        spellCheck={false}
      />
      <Problem>{problem}</Problem>
      <button type="submit" className="primary" disabled={busy}>
        {busy ? 'Joining…' : 'Join'}
      </button>
    </form>
  );
}
