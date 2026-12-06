import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router';
import { beforeEach, describe, expect, it } from 'vitest';
import { Providers } from '@/app/providers';
import { AppRoutes } from '@/app/routes';
import { EMPTY_DATASET, useDatasetStore } from '@/store/datasetStore';
import { useMyListStore } from '@/store/myListStore';
import { usePreferredViewsStore } from '@/store/preferredViewsStore';
import { fixturePayload, requestUrl, stubApi } from '@/test/fixtures/dataset';

/** The app as it starts in the browser: nothing loaded yet. */
function startApp(url = '/') {
  useDatasetStore.setState({ status: 'idle', error: null, dataset: EMPTY_DATASET, source: null });
  usePreferredViewsStore.setState({ status: 'idle', error: null, views: [] });
  render(
    <Providers>
      <MemoryRouter initialEntries={[url]}>
        <AppRoutes />
      </MemoryRouter>
    </Providers>,
  );
}

describe('loading the apartments from the database (DataGate)', () => {
  beforeEach(() => {
    useMyListStore.setState({ entries: [], orientation: {} });
  });

  it('shows a loading line, then the app with the database data', async () => {
    const api = stubApi();
    startApp();
    expect(screen.getByRole('status')).toHaveTextContent('טוען את נתוני הדירות…');
    expect(await screen.findByText(/הגרלה 2181 · 406 דירות · 15 בניינים/)).toBeInTheDocument();
    // The apartments, then the notes and the preferred views in the background.
    expect(api.mock.calls.map(([url]) => requestUrl(url))).toEqual([
      '/api/dataset',
      '/api/notes',
      '/api/preferred-views',
    ]);
    // The dropdown lists the views of the file, in its order.
    const menu = await screen.findByRole('combobox', { name: 'תצוגת דירות מועדפות' });
    await waitFor(() => expect(within(menu).getAllByRole('option')).toHaveLength(5));
    expect(
      within(menu)
        .getAllByRole('option')
        .map((o) => o.getAttribute('value')),
    ).toEqual(['', 'rank1', 'rank2', 'rank3', 'rank4']);
    expect(useDatasetStore.getState().source).toMatchObject({
      kind: 'database',
      sourceFile: fixturePayload.source.sourceFile,
    });
  });

  it('shows the error with a retry button, and retry loads the app', async () => {
    stubApi(503, { error: 'The database is unavailable' });
    startApp('/data');
    const alert = await screen.findByRole('alert');
    expect(alert).toHaveTextContent('לא ניתן לטעון את נתוני הדירות מהשרת.');
    expect(alert).toHaveTextContent('/api/dataset answered 503');
    expect(screen.queryByRole('navigation')).not.toBeInTheDocument();

    stubApi();
    await userEvent.setup().click(screen.getByRole('button', { name: 'נסו שוב' }));
    await waitFor(() => expect(useDatasetStore.getState().status).toBe('ready'));
    expect(await screen.findByText(/מסד הנתונים, נטען מהקובץ/)).toBeInTheDocument();
  });

  it('drops saved list entries whose apartment is not in the database once it loads', async () => {
    useMyListStore.setState({
      entries: [
        { id: 'A1-1', note: '' },
        { id: 'ZZ-9', note: '' },
      ],
    });
    stubApi();
    startApp('/my-list');
    await screen.findByText(/הגרלה 2181/);
    expect(useMyListStore.getState().entries.map((e) => e.id)).toEqual(['A1-1']);
  });
});
