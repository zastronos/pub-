import './amenities.css';
import { addAmenity, removeAmenity, type Amenities } from '../data/amenities';
import type { ServerData } from '../data/useServerData';
import { Problem } from '../ui/Problem';
import { useAction } from '../ui/useAction';
import { AddAmenity } from './AddAmenity';
import { choicesFor, has } from './amenities';
import { Specials } from './Specials';

interface Props {
  pubId: string;
  amenities: ServerData<Amenities>;
}

/** What one pub has, which any friend can put right. */
export function AmenitiesCard({ pubId, amenities: { data, failed, refresh } }: Props) {
  const { busy, problem, run } = useAction();
  const here = data?.get(pubId) ?? [];
  const choices = data ? choicesFor(pubId, data) : [];

  // Someone else may have just made the same change, so this never minds if it was done already.
  const toggle = (name: string) =>
    run(async () => {
      if (has(here, name)) await removeAmenity(pubId, name);
      else await addAmenity(pubId, { name, isSpecial: false });
      await refresh();
    });

  return (
    <section className="card" aria-labelledby="amenities-title">
      <h2 id="amenities-title">Amenities</h2>
      {data ? (
        <>
          <p className="quiet">Tap to add or remove what this pub has.</p>
          <div className="chips">
            {choices.map((name) => (
              <button
                key={name}
                type="button"
                className="secondary choice"
                aria-pressed={has(here, name)}
                disabled={busy}
                onClick={() => toggle(name)}
              >
                {name}
              </button>
            ))}
          </div>
          <Problem>{problem}</Problem>
          <Specials
            pubId={pubId}
            specials={here.filter(({ isSpecial }) => isSpecial)}
            onChange={refresh}
          />
          <AddAmenity pubId={pubId} here={here} choices={choices} onChange={refresh} />
        </>
      ) : (
        <p role="status">{failed ? 'Amenities could not load. Trying again…' : 'Loading…'}</p>
      )}
    </section>
  );
}
