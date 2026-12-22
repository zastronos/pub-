import { useState, type FormEvent } from 'react';
import { deleteAccount, rename, type Person } from '../data/membership';
import { ConfirmButton } from '../ui/ConfirmButton';
import { Problem } from '../ui/Problem';
import { Refusal, useAction } from '../ui/useAction';
import { forgetFavourites } from '../favourites/useFavourites';
import { unsubscribe } from '../notifications/phone';
import { NameField } from './NameField';
import { NewSignInCode } from './NewSignInCode';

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

  async function remove() {
    await deleteAccount();
    forgetFavourites();
    // The server has already forgotten this phone, so it does not matter if this fails.
    await unsubscribe().catch(() => {});
    await onChange();
  }

  return (
    <section className="card" aria-labelledby="account-title">
      <h2 id="account-title">You</h2>
      <form onSubmit={save} noValidate>
        <NameField value={name} onChange={setName} />
        <Problem>{problem}</Problem>
        <button type="submit" className="secondary" disabled={busy || name.trim() === me.name}>
          Save
        </button>
      </form>
      <NewSignInCode />
      <ConfirmButton
        label="Delete my account"
        warning="Your name and everything saved about you is deleted straight away. This cannot be undone."
        confirmLabel="Delete"
        busy={busy}
        onConfirm={() => run(remove)}
      />
    </section>
  );
}
