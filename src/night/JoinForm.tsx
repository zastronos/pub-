import { useState, type FormEvent } from 'react';
import { NameField } from '../account/NameField';
import { joinNight, type JoinResult } from '../data/membership';
import { Problem } from '../ui/Problem';
import { TextField } from '../ui/TextField';
import { Refusal, useAction } from '../ui/useAction';
import { readCode } from './invite';

const REFUSALS: Record<Exclude<JoinResult, 'joined'>, string> = {
  wrong_code: 'That code does not work. It may have ended, so ask for a new link.',
  too_many_tries: 'Too many wrong codes. Try again in an hour.',
  name_needed: 'Enter your name.',
};

interface Props {
  code: string | null;
  /** New people give a name. Members already have one. */
  needsName: boolean;
  onJoined: () => Promise<void>;
}

export function JoinForm({ code, needsName, onJoined }: Props) {
  const { busy, problem, run } = useAction();
  const [typedCode, setTypedCode] = useState(code?.toUpperCase() ?? '');
  const [name, setName] = useState('');

  function submit(event: FormEvent) {
    event.preventDefault();
    void run(async () => {
      const wanted = readCode(typedCode);
      if (!wanted) throw new Refusal('Codes are 6 letters and numbers. Check it and try again.');
      if (needsName && !name.trim()) throw new Refusal(REFUSALS.name_needed);
      const result = await joinNight(wanted, needsName ? name.trim() : undefined);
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
      {needsName ? <NameField value={name} onChange={setName} /> : null}
      <Problem>{problem}</Problem>
      <button type="submit" className="primary" disabled={busy}>
        {busy ? 'Joining…' : 'Join'}
      </button>
    </form>
  );
}
