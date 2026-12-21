import 'maplibre-gl/dist/maplibre-gl.css';
import { useState } from 'react';
import type { Pub } from '../data/pubs';
import type { PubFacts } from '../data/usePubFacts';
import type { Spot } from './places';
import { PubRow } from './PubRow';
import { useStreetMap } from './useStreetMap';

interface Props {
  pubs: Pub[];
  facts: PubFacts;
}

export default function PubMap(props: Props) {
  // Lockdown Mode on an iPhone turns off what the map needs to draw.
  const [canDraw] = useState(() => !!document.createElement('canvas').getContext('webgl2'));

  if (!canDraw) {
    return <p className="card">This phone cannot show the map. Use the list instead.</p>;
  }
  return <DrawnMap {...props} />;
}

function DrawnMap({ pubs, facts }: Props) {
  const [chosen, setChosen] = useState<Spot>();
  const { container, failed, showAll } = useStreetMap(pubs, setChosen);

  return (
    <>
      {failed ? (
        <p className="card" role="alert">
          The map could not load. Check your connection, or use the list.
        </p>
      ) : null}
      <div className="map" ref={container} />
      <button type="button" className="on-ground" onClick={showAll}>
        Show all pubs
      </button>
      <div className="chosen" role="status">
        {chosen ? (
          chosen.pubs.map((pub) => <PubRow key={pub.id} pub={pub} facts={facts} />)
        ) : (
          <p className="quiet">Tap a pin to see the pub.</p>
        )}
      </div>
    </>
  );
}
