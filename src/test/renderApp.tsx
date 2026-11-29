import { render } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { ReactElement } from 'react';
import { MemoryRouter, useLocation } from 'react-router';
import { Providers } from '@/app/providers';
import { AppRoutes } from '@/app/routes';
import { activateDataset } from '@/store/actions';
import { useMyListStore } from '@/store/myListStore';
import { useNotesStore } from '@/store/notesStore';
import { useUiStore } from '@/store/uiStore';
import { emptyNotes, FIXTURE_SOURCE, fixtureDataset } from './fixtures/dataset';

/** Exposes the current URL to tests. */
export const currentLocation = { pathname: '', search: '' };
function LocationProbe() {
  const l = useLocation();
  currentLocation.pathname = l.pathname;
  currentLocation.search = l.search;
  return null;
}

/** Resets every store to a clean state, with the fixture as the loaded database data (no notes). */
export function resetStores() {
  activateDataset(fixtureDataset, { kind: 'database', ...FIXTURE_SOURCE });
  useMyListStore.setState({ entries: [], orientation: {} });
  useUiStore.setState({
    lastSheetTab: 'insights',
    noticeDismissed: false,
    toast: null,
    resultsView: 'cards',
  });
  useNotesStore.setState({
    status: 'ready',
    error: null,
    snapshot: emptyNotes(),
    pending: new Set(),
  });
}

/** Renders the full app at `url` (routes, layout, sheet). */
export function renderApp(url = '/') {
  resetStores();
  const user = userEvent.setup();
  const utils = render(
    <Providers>
      <MemoryRouter initialEntries={[url]}>
        <AppRoutes />
        <LocationProbe />
      </MemoryRouter>
    </Providers>,
  );
  return { user, ...utils };
}

/** Renders a single component inside router + providers. */
export function renderWithRouter(ui: ReactElement, url = '/') {
  const user = userEvent.setup();
  const utils = render(
    <Providers>
      <MemoryRouter initialEntries={[url]}>
        {ui}
        <LocationProbe />
      </MemoryRouter>
    </Providers>,
  );
  return { user, ...utils };
}
