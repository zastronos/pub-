import type { Pub } from '../data/pubs';
import { links } from '../app/route';

interface Props {
  pub: Pub | undefined;
  canClear: boolean;
  busy: boolean;
  onClear: () => void;
}

export function Winner({ pub, canClear, busy, onClear }: Props) {
  return (
    <>
      {pub ? (
        <a className="winner" href={links.pub(pub.id)}>
          <span className="badge">The winner</span>
          <strong>{pub.name}</strong>
          <span>{pub.area}</span>
        </a>
      ) : null}
      {canClear ? (
        <button type="button" className="plain" disabled={busy} onClick={onClear}>
          Start over
        </button>
      ) : null}
    </>
  );
}
