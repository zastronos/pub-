import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import PubMap from './PubMap';
import { pub } from '../test/pubs';

/** Stands in for the map library, which needs a graphics card. The end-to-end tests use the real one. */
const library = vi.hoisted(() => ({
  events: {} as Record<string, () => void>,
  styleLoaded: true,
  remove: vi.fn(),
  fitBounds: vi.fn(),
}));

vi.mock('maplibre-gl', () => ({
  setWorkerUrl: () => {},
  LngLatBounds: class {
    places = 0;
    extend() {
      this.places++;
    }
  },
  Map: class {
    touchZoomRotate = { disableRotation: () => {} };
    container: HTMLElement;
    constructor({ container }: { container: HTMLElement }) {
      this.container = container;
    }
    on(event: string, listener: () => void) {
      library.events[event] = listener;
    }
    isStyleLoaded = () => library.styleLoaded;
    remove = library.remove;
    fitBounds = library.fitBounds;
  },
  Marker: class {
    element: HTMLElement;
    constructor({ element }: { element: HTMLElement }) {
      this.element = element;
    }
    setLngLat() {
      return this;
    }
    addTo(map: { container: HTMLElement }) {
      map.container.append(this.element);
    }
  },
}));

const pubs = [
  pub({ id: 'corrigans', name: 'Corrigan’s' }),
  pub({ id: 'melody', name: 'The Melody Bar' }),
  pub({ id: 'king-lud', name: 'King Lud', latitude: 55.78 }),
];

function setCanDraw(context: object | null) {
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(
    context as WebGL2RenderingContext | null,
  );
}

beforeEach(() => {
  library.styleLoaded = true;
  setCanDraw({});
});

describe('PubMap', () => {
  it('shows a pub when its pin is tapped', async () => {
    render(<PubMap prices={undefined} pubs={pubs} />);
    await userEvent.click(screen.getByRole('button', { name: 'King Lud' }));
    expect(screen.getByRole('link', { name: /King Lud/ })).toHaveAttribute(
      'href',
      '#/pub/king-lud',
    );
  });

  it('shows both pubs when they share a pin', async () => {
    render(<PubMap prices={undefined} pubs={pubs} />);
    const pin = screen.getByRole('button', { name: '2 pubs: Corrigan’s and The Melody Bar' });
    expect(pin).toHaveTextContent('2');
    await userEvent.click(pin);
    expect(screen.getAllByRole('link')).toHaveLength(2);
  });

  it('moves out to every pub when asked', async () => {
    render(<PubMap prices={undefined} pubs={pubs} />);
    await userEvent.click(screen.getByRole('button', { name: 'Show all pubs' }));
    expect(library.fitBounds.mock.calls[0]?.[0]).toMatchObject({ places: 3 });
  });

  it('says so when the map cannot load, and takes it back once it does', () => {
    render(<PubMap prices={undefined} pubs={pubs} />);
    library.styleLoaded = false;
    act(() => library.events.error?.());
    expect(screen.getByRole('alert')).toHaveTextContent('The map could not load');
    act(() => library.events.load?.());
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it('ignores a missing tile once the map is up', () => {
    render(<PubMap prices={undefined} pubs={pubs} />);
    act(() => library.events.error?.());
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it('points to the list on a phone that cannot draw maps', () => {
    setCanDraw(null);
    render(<PubMap prices={undefined} pubs={pubs} />);
    expect(screen.getByText(/Use the list instead/)).toBeVisible();
  });

  it('is cleaned up when it leaves the screen', () => {
    render(<PubMap prices={undefined} pubs={pubs} />).unmount();
    expect(library.remove).toHaveBeenCalled();
  });
});
