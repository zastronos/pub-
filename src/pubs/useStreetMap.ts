import { LngLatBounds, Map as StreetMap, Marker, setWorkerUrl } from 'maplibre-gl';
import workerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?url';
import { useEffect, useRef, useState } from 'react';
import type { Pub } from '../data/pubs';
import { mainArea, spots, type Spot } from './places';

setWorkerUrl(workerUrl);

const STYLE = 'https://tiles.openfreemap.org/styles/liberty';
const FIT = { padding: 40 };

function around(pubs: Pub[]): LngLatBounds {
  const bounds = new LngLatBounds();
  for (const { longitude, latitude } of pubs) bounds.extend([longitude, latitude]);
  return bounds;
}

function addPin(map: StreetMap, spot: Spot, onChoose: (spot: Spot) => void) {
  const names = spot.pubs.map((pub) => pub.name).join(' and ');
  const count = spot.pubs.length;
  const pin = document.createElement('button');
  pin.type = 'button';
  pin.className = 'pin';
  pin.textContent = count > 1 ? String(count) : '';
  pin.addEventListener('click', () => onChoose(spot));
  new Marker({ element: pin }).setLngLat([spot.longitude, spot.latitude]).addTo(map);
  // Set last, because adding a marker gives it a label of its own.
  pin.setAttribute('aria-label', count > 1 ? `${count} pubs: ${names}` : names);
}

/** Draws a street map with a pin for each spot inside `container`. */
export function useStreetMap(pubs: Pub[], onChoose: (spot: Spot) => void) {
  const container = useRef<HTMLDivElement>(null);
  const street = useRef<StreetMap>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    if (!container.current) return;
    const map = new StreetMap({
      container: container.current,
      style: STYLE,
      // Showing all of them at first would pile the town centre's pins on top of each other.
      bounds: around(mainArea(pubs)),
      fitBoundsOptions: FIT,
      attributionControl: { compact: true },
      // Turning a map by accident is easy with two fingers, and hard to undo.
      dragRotate: false,
      pitchWithRotate: false,
    });
    street.current = map;
    map.touchZoomRotate.disableRotation();
    // One missing tile is no reason to give up on the map, but a missing style is.
    map.on('error', () => setFailed(!map.isStyleLoaded()));
    map.on('load', () => setFailed(false));
    for (const spot of spots(pubs)) addPin(map, spot, onChoose);
    return () => map.remove();
  }, [pubs, onChoose]);

  const showAll = () => street.current?.fitBounds(around(pubs), FIT);
  return { container, failed, showAll };
}
