import type { Pub } from '../data/pubs';
import { suggestPub } from '../data/votes';
import type { Act } from './useVoteAction';

interface Props {
  pubs: Pub[];
  busy: boolean;
  act: Act;
}

/** Adds a pub to the vote as soon as it is picked. */
export function AddPub({ pubs, busy, act }: Props) {
  return (
    <label>
      Add another pub
      <select
        value=""
        disabled={busy}
        onChange={(event) => {
          const id = event.target.value;
          act(() => suggestPub(id));
        }}
      >
        <option value="" disabled>
          Choose a pub
        </option>
        {pubs.map(({ id, name }) => (
          <option key={id} value={id}>
            {name}
          </option>
        ))}
      </select>
    </label>
  );
}
