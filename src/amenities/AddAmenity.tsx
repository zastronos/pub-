import { useState, type FormEvent } from 'react';
import { addAmenity, type Amenity } from '../data/amenities';
import { Problem } from '../ui/Problem';
import { TextField } from '../ui/TextField';
import { Refusal, useAction } from '../ui/useAction';
import { has, tidyName } from './amenities';
import { LONGEST_NAME, NO_ROOM } from './constants';

interface Props {
  pubId: string;
  here: Amenity[];
  choices: string[];
  onChange: () => Promise<void>;
  onClose: () => void;
}

/** Adds something that is not offered yet, either as an ordinary amenity or as a special one. */
export function AddAmenity(props: Omit<Props, 'onClose'>) {
  const [isOpen, setIsOpen] = useState(false);
  if (isOpen) return <AddForm {...props} onClose={() => setIsOpen(false)} />;
  return (
    <button type="button" className="secondary" onClick={() => setIsOpen(true)}>
      Add a new one
    </button>
  );
}

function AddForm({ pubId, here, choices, onChange, onClose }: Props) {
  const { busy, problem, run } = useAction();
  const [typed, setTyped] = useState('');

  const add = (isSpecial: boolean) =>
    run(async () => {
      const name = tidyName(typed, choices);
      if (!name) throw new Refusal('Type a name first.');
      if (has(here, name)) throw new Refusal('This pub already has that.');
      if (!(await addAmenity(pubId, { name, isSpecial }))) throw new Refusal(NO_ROOM);
      await onChange();
      onClose();
    });

  function submit(event: FormEvent) {
    event.preventDefault();
    void add(false);
  }

  return (
    <form onSubmit={submit} noValidate>
      <TextField
        label="What does it have?"
        value={typed}
        onChange={setTyped}
        maxLength={LONGEST_NAME}
        placeholder="Karaoke Fridays"
        autoComplete="off"
        autoFocus
      />
      <Problem>{problem}</Problem>
      <div className="row">
        <button type="button" className="special" disabled={busy} onClick={() => add(true)}>
          Add as special
        </button>
        <button type="submit" className="primary" disabled={busy}>
          Add
        </button>
      </div>
      <button type="button" className="plain" onClick={onClose}>
        Cancel
      </button>
    </form>
  );
}
