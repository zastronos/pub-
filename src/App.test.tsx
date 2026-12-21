import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { App } from './App';
import { setInstalled } from './test/installed';

const guide = () => screen.queryByRole('heading', { name: 'Add it to your Home Screen' });

describe('App', () => {
  it('explains how to install when opened in a browser tab', () => {
    render(<App />);
    expect(screen.getByRole('heading', { name: 'Wishaw pubs' })).toBeVisible();
    expect(guide()).toBeVisible();
  });

  it('leaves the install steps out once it is on the Home Screen', () => {
    setInstalled(true);
    render(<App />);
    expect(guide()).not.toBeInTheDocument();
  });
});
