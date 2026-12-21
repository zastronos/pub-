import { useState, type FormEvent } from 'react';
import { deleteAccount, rename, type Person } from './membership';
import { ConfirmButton } from './ui/ConfirmButton';
import { Problem } from './ui/Problem';
import { Refusal, useAction } from './ui/useAction';

interface Props {
  me: Person;
  onChange: () => Promise<void>;
}

export function AccountCard({ me, onChange }: Props) {
  const { busy, problem, run } = useAction();
  const [name, setName] = useState(me.name);

  function save(event: FormEvent) {
    event.preventDefault();
    void run(async () => {
      if (!name.trim()) throw new Refusal('Enter your name.');
      await rename(name.trim());
      await onChange();
    });
  }

  return (
    <section className="card" aria-labelledby="account-title">
      <h2 id="account-title">You</h2>
      <form onSubmit={save} noValidate>
        <label>
          Your name
          <input
            value={name}
            onChange={(event) => setName(event.target.value)}
            autoComplete="given-name"
            maxLength={30}
          />
        </label>
        <Problem>{problem}</Problem>
        <button type="submit" className="secondary" disabled={busy || name.trim() === me.name}>
          Save
        </button>
      </form>
      <ConfirmButton
        label="Delete my account"
        warning="Your name and everything saved about you is deleted straight away. This cannot be undone."
        confirmLabel="Delete"
        busy={busy}
        onConfirm={() => run(() => deleteAccount().then(onChange))}
      />
    </section>
  );
}
