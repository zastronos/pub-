import { useState } from 'react';
import { addAmenity, removeAmenity, type Amenity } from '../data/amenities';
import { Problem } from '../ui/Problem';
import { useAction } from '../ui/useAction';

interface Props {
  pubId: string;
  specials: Amenity[];
  onChange: () => Promise<void>;
}

/** What makes a pub worth the trip. A removed one can be put back, because nothing else offers it. */
export function Specials({ pubId, specials, onChange }: Props) {
  const { busy, problem, run } = useAction();
  const [removed, setRemoved] = useState<Amenity>();

  const remove = (special: Amenity) =>
    run(async () => {
      await removeAmenity(pubId, special.name);
      setRemoved(special);
      await onChange();
    });

  const putBack = (special: Amenity) =>
    run(async () => {
      await addAmenity(pubId, special);
      setRemoved(undefined);
      await onChange();
    });

  return (
    <>
      {specials.length ? <Chips specials={specials} busy={busy} onRemove={remove} /> : null}
      <div className="saved">
        <p role="status">{removed ? `Removed ${removed.name}.` : ''}</p>
        {removed ? (
          <button type="button" className="plain" disabled={busy} onClick={() => putBack(removed)}>
            Undo
          </button>
        ) : null}
      </div>
      <Problem>{problem}</Problem>
    </>
  );
}

interface ChipsProps {
  specials: Amenity[];
  busy: boolean;
  onRemove: (special: Amenity) => void;
}

function Chips({ specials, busy, onRemove }: ChipsProps) {
  return (
    <>
      <h3 className="special-text">Special</h3>
      <p className="quiet">What makes this pub worth the trip. Tap to remove.</p>
      <div className="chips">
        {specials.map((special) => (
          <button
            key={special.name}
            type="button"
            className="special"
            aria-label={`Remove ${special.name}`}
            disabled={busy}
            onClick={() => onRemove(special)}
          >
            {special.name} ×
          </button>
        ))}
      </div>
    </>
  );
}
