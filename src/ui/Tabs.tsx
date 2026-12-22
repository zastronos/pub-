import { links } from '../app/route';

/** The bar at the bottom, for moving between the pubs and tonight. */
export function Tabs({ onNight }: { onNight: boolean }) {
  return (
    <nav className="tabs" aria-label="Main">
      <a href={links.pubs} aria-current={onNight ? undefined : 'page'}>
        Pubs
      </a>
      <a href={links.night} aria-current={onNight ? 'page' : undefined}>
        Tonight
      </a>
    </nav>
  );
}
