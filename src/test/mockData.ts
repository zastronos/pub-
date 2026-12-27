import { vi } from 'vitest';

// Stands in for everything that talks to the database, in every test outside src/data. It is a set-up
// file, listed in vite.config.ts, because mocks written in a helper would come too late for a test
// that imports from src/data first. A new file in src/data that a screen loads from goes here, and
// openApp.ts says what it answers.
vi.mock('../data/amenities');
vi.mock('../data/arrivals');
vi.mock('../data/checkIns');
vi.mock('../data/favourites');
vi.mock('../data/membership');
vi.mock('../data/notes');
vi.mock('../data/prices');
vi.mock('../data/pubs');
vi.mock('../data/votes');
