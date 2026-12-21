import { useState, type FormEvent } from 'react';
import { addPrice, undoPrice } from '../data/prices';
import { Problem } from '../ui/Problem';
import { Saved } from '../ui/Saved';
import { Refusal } from '../ui/useAction';
import { useUndoable } from '../ui/useUndoable';
import { ESTIMATE, HIGHEST, LOWEST, STEP } from './constants';
import { money, readMoney } from './prices';

interface Props {
  pubId: string;
  /** Missing when the pub only has an estimate. */
  latest: number | undefined;
  onChange: () => Promise<void>;
}

export function PriceForm({ pubId, latest = ESTIMATE, onChange }: Props) {
  // Undefined until someone changes it, so that it follows the latest price.
  const [draft, setDraft] = useState<string>();
  const { what, busy, problem, save, undo } = useUndoable({
    takeBack: undoPrice,
    onChange: async () => {
      await onChange();
      setDraft(undefined);
    },
  });
  const text = draft ?? money(latest);

  function step(by: number) {
    const next = (readMoney(text) ?? latest) + by;
    setDraft(money(Math.min(HIGHEST, Math.max(LOWEST, next))));
  }

  function onSubmit(event: FormEvent) {
    event.preventDefault();
    save(async () => {
      const pence = readMoney(text);
      if (pence === null)
        throw new Refusal(`Type a price from ${money(LOWEST)} to ${money(HIGHEST)}.`);
      return { id: await addPrice(pubId, pence), what: money(pence) };
    });
  }

  return (
    <>
      <form onSubmit={onSubmit}>
        <PriceInput text={text} onType={setDraft} onStep={step} />
        <button className="primary" disabled={busy}>
          Save price
        </button>
      </form>
      <Problem>{problem}</Problem>
      <Saved what={what} busy={busy} onUndo={undo} />
    </>
  );
}

interface InputProps {
  text: string;
  onType: (text: string) => void;
  onStep: (by: number) => void;
}

function PriceInput({ text, onType, onStep }: InputProps) {
  return (
    <div className="price-input">
      <button type="button" className="secondary" onClick={() => onStep(-STEP)}>
        −{STEP}p
      </button>
      <input
        aria-label="Price of a pint"
        inputMode="decimal"
        autoComplete="off"
        value={text}
        onFocus={(event) => event.target.select()}
        onChange={(event) => onType(event.target.value)}
      />
      <button type="button" className="secondary" onClick={() => onStep(STEP)}>
        +{STEP}p
      </button>
    </div>
  );
}
