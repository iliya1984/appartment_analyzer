import { act, screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { buildNotesSnapshot } from '@/domain/notes';
import { useFiltersStore } from '@/store/filtersStore';
import { useNotesStore } from '@/store/notesStore';
import { RESULTS_VIEW_KEY, useUiStore } from '@/store/uiStore';
import { FIXTURE_NOTE_KINDS } from '@/test/fixtures/dataset';
import { renderApp } from '@/test/renderApp';
import { TABLE_COLUMNS, TABLE_HIDDEN_NOTES, tableColumns } from '../tableColumns';

/** A1-1 has a garbage chute and a sea view; A1-2 a regular view. */
const withNotes = () =>
  act(() =>
    useNotesStore.setState({
      snapshot: buildNotesSnapshot(FIXTURE_NOTE_KINDS, [
        { apartmentId: 'A1-1', code: 'garbage_chute', appliesToPlanType: false, readOnly: false },
        {
          apartmentId: 'A1-1',
          code: 'view_type',
          appliesToPlanType: false,
          readOnly: true,
          value: 'נוף לים',
        },
        {
          apartmentId: 'A1-2',
          code: 'view_type',
          appliesToPlanType: false,
          readOnly: true,
          value: 'נוף רגיל',
        },
      ]),
    }),
  );

const sortById = () => act(() => useFiltersStore.getState().setSortPreset('id'));
const table = () => screen.getByRole('table', { name: 'הדירות כטבלה' });

describe('results views', () => {
  it('shows the notes as tags at the bottom of the card', () => {
    renderApp();
    withNotes();
    sortById();
    const first = screen.getAllByRole('article')[0];
    expect(first).toBeDefined();
    if (!first) return;
    expect(within(first).getByText('פיר אשפה צמוד לדירה')).toBeInTheDocument();
    expect(within(first).getByText('סוג נוף: נוף לים')).toBeInTheDocument();
  });

  it('switches to a table (remembered), with a column per note', async () => {
    const { user } = renderApp();
    withNotes();
    sortById();
    const views = screen.getByRole('radiogroup', { name: 'תצוגת התוצאות' });
    await user.click(within(views).getByRole('radio', { name: 'טבלה' }));
    expect(useUiStore.getState().resultsView).toBe('table');
    expect(localStorage.getItem(RESULTS_VIEW_KEY)).toBe('table');
    expect(screen.queryAllByRole('article')).toHaveLength(0);

    // Note columns sort too: their header is a button.
    expect(
      within(table()).getByRole('button', { name: 'פיר אשפה צמוד לדירה' }),
    ).toBeInTheDocument();
    expect(within(table()).getByRole('button', { name: 'סוג נוף' })).toBeInTheDocument();
    // 40 rows first, as with the cards (plus the header row).
    expect(within(table()).getAllByRole('row')).toHaveLength(41);

    const firstRow = within(table()).getAllByRole('row')[1];
    expect(firstRow).toBeDefined();
    if (!firstRow) return;
    expect(within(firstRow).getByRole('link', { name: 'פתיחת דירה 1 בבניין A1' })).toBeVisible();
    expect(within(firstRow).getByText('נוף לים')).toBeInTheDocument();
    expect(within(firstRow).getByText('כן')).toBeInTheDocument();
  });

  it('sorts by a column header click, and reverses on a second click', async () => {
    const { user } = renderApp();
    act(() => useUiStore.getState().setResultsView('table'));
    const floor = within(table()).getByRole('button', { name: 'קומה' });
    await user.click(floor);
    expect(useFiltersStore.getState().filters.sort[0]).toEqual({ field: 'floor', dir: 'asc' });
    expect(floor.closest('th')).toHaveAttribute('aria-sort', 'ascending');
    await user.click(floor);
    expect(useFiltersStore.getState().filters.sort[0]).toEqual({ field: 'floor', dir: 'desc' });
    expect(floor.closest('th')).toHaveAttribute('aria-sort', 'descending');
  });

  it('filters and sorts by notes from the panel', async () => {
    const { user } = renderApp();
    withNotes();
    // The chips sit next to their label (the multi chip row has no group role).
    const field = screen.getByText('פיר אשפה צמוד לדירה', { selector: 'span' }).parentElement;
    if (!field) throw new Error('no note filter');
    await user.click(within(field).getByRole('button', { name: 'כן' }));
    expect(screen.getByRole('heading', { level: 2, name: /^דירות/ })).toHaveTextContent('(1)');

    await user.selectOptions(
      screen.getByRole('combobox', { name: 'שדה מיון 1' }),
      'note:view_type',
    );
    expect(screen.getByTestId('sort-summary')).toHaveTextContent('מיון: סוג נוף (בסדר עולה)');
  });
});

describe('table columns configuration', () => {
  it('expands "notes" into the note kinds, minus the hidden ones', () => {
    const notes = buildNotesSnapshot(
      [...FIXTURE_NOTE_KINDS, { code: 'air_directions', label: 'מספר כיווני אוויר' }],
      [],
    );
    const keys = tableColumns(notes).map((c) => c.key);
    expect(TABLE_HIDDEN_NOTES).toContain('air_directions');
    expect(keys).toContain('note:garbage_chute');
    expect(keys).toContain('note:view_type');
    expect(keys).not.toContain('note:air_directions');
    expect(keys.filter((k) => !k.startsWith('note:'))).toEqual(
      TABLE_COLUMNS.filter((id) => id !== 'notes'),
    );
    expect(tableColumns(notes, ['price', 'rooms']).map((c) => c.key)).toEqual(['price', 'rooms']);
  });
});
