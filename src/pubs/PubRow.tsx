import type { Pub } from '../data/pubs';
import { links } from '../app/route';

export function PubRow({ pub }: { pub: Pub }) {
  return (
    <a className="card pub-row" href={links.pub(pub.id)}>
      <strong>{pub.name}</strong>
      <span className="quiet">{pub.area}</span>
    </a>
  );
}
