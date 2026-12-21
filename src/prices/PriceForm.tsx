import { useState, type FormEvent } from 'react';
import { addPrice, undoPrice } from '../data/prices';
import { Problem } from '../ui/Problem';
import { Refusal, useAction } from '../ui/useAction';
import { HIGHEST, LOWEST, money, readMoney } from './prices';

const STEP = 10;
/** Somewhere to start from in a pub without a price. */
const USUAL = 400;

interface SavedPrice {
  id: string;
  pence: number;
}

interface Props {
  pubId: string;
  latest: number | undefined;
  onChange: () => Promise<void>;
}

export function PriceForm({ pubId, latest = USUAL, onChange }: Props) {
  // Undefined until someone changes it, so that it follows the latest price.
  const [draft, setDraft] = useState<string>();
  const [saved, setSaved] = useState<SavedPrice>();
  const { busy, problem, run } = useAction();
  const text = draft ?? money(latest);

  function step(by: number) {
    const next = (readMoney(text) ?? latest) + by;
    setDraft(money(Math.min(HIGHEST, Math.max(LOWEST, next))));
  }

  async function save() {
    const pence = readMoney(text);
    if (pence === null)
      throw new Refusal(`Type a price from ${money(LOWEST)} to ${money(HIGHEST)}.`);
    setSaved({ id: await addPrice(pubId, pence), pence });
    await onChange();
    setDraft(undefined);
  }

  async function undo({ id }: SavedPrice) {
    const undone = await undoPrice(id);
    setSaved(undefined);
    if (!undone) throw new Refusal('It is too late to undo that. Save the right price instead.');
    await onChange();
  }

  function onSubmit(event: FormEvent) {
    event.preventDefault();
    void run(save);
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
      <Saved price={saved} busy={busy} onUndo={(price) => void run(() => undo(price))} />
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

interface SavedProps {
  price: SavedPrice | undefined;
  busy: boolean;
  onUndo: (price: SavedPrice) => void;
}

function Saved({ price, busy, onUndo }: SavedProps) {
  return (
    <div className="saved">
      <p role="status">{price ? `Saved ${money(price.pence)}.` : ''}</p>
      {price ? (
        <button type="button" className="plain" disabled={busy} onClick={() => onUndo(price)}>
          Undo
        </button>
      ) : null}
    </div>
  );
}
