import { act, screen, waitFor, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { buildNotesSnapshot } from '@/domain/notes';
import { useNotesStore } from '@/store/notesStore';
import { useUiStore } from '@/store/uiStore';
import { FIXTURE_NOTE_KINDS, fixtureDataset, requestUrl } from '@/test/fixtures/dataset';
import { renderApp } from '@/test/renderApp';

const T5C = fixtureDataset.apartments.filter((a) => a.planType === 'T-T5C');
const [first, second] = T5C;
if (!first || !second) throw new Error('fixture has no T-T5C apartments');
const wire = (id: string, appliesToPlanType: boolean, code: string) => {
  const [building = '', unit = ''] = id.split('-');
  return { building, unit: Number(unit), code, appliesToPlanType, readOnly: false, value: null };
};

/** Answers every PUT with `notes(code)` for the note code in the URL. */
function stubSave(notes: (code: string) => unknown[], status = 200) {
  const fetchMock = vi.fn<typeof fetch>((input) => {
    const code = requestUrl(input).split('/').pop() ?? '';
    return Promise.resolve(
      new Response(JSON.stringify({ planType: 'T-T5C', notes: notes(code) }), { status }),
    );
  });
  vi.stubGlobal('fetch', fetchMock);
  return fetchMock;
}

async function openNotes(id: string) {
  const utils = renderApp(`/?apt=${id}&tab=notes`);
  const dialog = await screen.findByRole('dialog');
  return { ...utils, dialog };
}

const group = (dialog: HTMLElement, label: string) =>
  within(dialog).getByRole('group', { name: `הערה: ${label}` });
const noteBox = (dialog: HTMLElement, label: string) =>
  within(group(dialog, label)).getByRole('checkbox', { name: label });
const typeBox = (dialog: HTMLElement, label: string) =>
  within(group(dialog, label)).getByRole('checkbox', { name: /נכון לכל הדירות מטיפוס/ });

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('notes tab', () => {
  it('is the sixth tab and lists the notes from the database, unchecked', async () => {
    const { dialog } = await openNotes(first.id);
    expect(
      within(dialog)
        .getAllByRole('tab')
        .map((t) => t.textContent),
    ).toEqual(['תובנות', 'תוכנית', 'חניות', 'הבניין והקומה', 'הדמיה תלת־ממדית', 'הערות']);
    for (const k of FIXTURE_NOTE_KINDS) {
      expect(noteBox(dialog, k.label)).not.toBeChecked();
      expect(typeBox(dialog, k.label)).not.toBeChecked();
    }
    expect(typeBox(dialog, 'סוג נוף')).toHaveAccessibleName(
      `נכון לכל הדירות מטיפוס T-T5C (${T5C.length} דירות)`,
    );
  });

  it('shows what was saved before when it opens', async () => {
    const { dialog } = await openNotes(first.id); // renderApp starts with no notes
    act(() =>
      useNotesStore.setState({
        snapshot: buildNotesSnapshot(FIXTURE_NOTE_KINDS, [
          { apartmentId: first.id, code: 'view_type', appliesToPlanType: false, readOnly: false },
          {
            apartmentId: first.id,
            code: 'garbage_chute',
            appliesToPlanType: true,
            readOnly: false,
          },
        ]),
      }),
    );
    expect(noteBox(dialog, 'סוג נוף')).toBeChecked();
    expect(typeBox(dialog, 'סוג נוף')).not.toBeChecked();
    expect(noteBox(dialog, 'פיר אשפה צמוד לדירה')).toBeChecked();
    expect(typeBox(dialog, 'פיר אשפה צמוד לדירה')).toBeChecked();
  });

  it('saves a note on one click', async () => {
    const api = stubSave((code) => [wire(first.id, false, code)]);
    const { user, dialog } = await openNotes(first.id);
    await user.click(noteBox(dialog, 'סוג נוף'));
    await waitFor(() => expect(noteBox(dialog, 'סוג נוף')).toBeChecked());
    expect(api).toHaveBeenCalledWith(
      `/api/projects/2181/apartments/${first.building}/${first.number}/notes/view_type`,
      expect.objectContaining({
        method: 'PUT',
        body: JSON.stringify({ checked: true, appliesToPlanType: false }),
      }),
    );
    expect(await within(dialog).findByText('נשמר')).toBeInTheDocument();
  });

  it('the type box checks the note on every apartment of the type, and says so', async () => {
    stubSave((code) => T5C.map((a) => wire(a.id, true, code)));
    const { user, dialog } = await openNotes(first.id);
    await user.click(typeBox(dialog, 'פיר אשפה צמוד לדירה'));
    await waitFor(() =>
      expect(useUiStore.getState().toast?.message).toBe(
        `ההערה סומנה ב־${T5C.length} דירות מטיפוס T-T5C`,
      ),
    );
    expect(noteBox(dialog, 'פיר אשפה צמוד לדירה')).toBeChecked();
    expect(typeBox(dialog, 'פיר אשפה צמוד לדירה')).toBeChecked();
    expect(
      T5C.every(
        (a) =>
          useNotesStore.getState().snapshot.byApartment.get(a.id)?.get('garbage_chute') === 'type',
      ),
    ).toBe(true);

    // Unchecking the type box keeps the note here and removes it from the other apartments.
    stubSave((code) => [wire(first.id, false, code)]);
    await user.click(typeBox(dialog, 'פיר אשפה צמוד לדירה'));
    await waitFor(() =>
      expect(useUiStore.getState().toast?.message).toBe(`ההערה הוסרה מ־${T5C.length - 1} דירות`),
    );
    expect(noteBox(dialog, 'פיר אשפה צמוד לדירה')).toBeChecked();
    expect(typeBox(dialog, 'פיר אשפה צמוד לדירה')).not.toBeChecked();
    expect(useNotesStore.getState().snapshot.byApartment.get(second.id)).toBeUndefined();
  });

  it('rolls back and says so when the save fails', async () => {
    stubSave(() => [], 503);
    const { user, dialog } = await openNotes(first.id);
    await user.click(noteBox(dialog, 'סוג נוף'));
    await waitFor(() =>
      expect(useUiStore.getState().toast?.message).toBe('ההערה לא נשמרה. נסו שוב.'),
    );
    expect(noteBox(dialog, 'סוג נוף')).not.toBeChecked();
  });

  it('shows a load error with a retry, without blocking the sheet', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn<typeof fetch>(() => Promise.resolve(new Response('', { status: 503 }))),
    );
    const { user, dialog } = await openNotes(first.id);
    act(() => useNotesStore.setState({ status: 'idle' }));
    await act(() => useNotesStore.getState().load());
    expect(within(dialog).getByRole('alert')).toHaveTextContent('לא ניתן לטעון את ההערות מהשרת.');
    expect(within(dialog).getByRole('tab', { name: 'תובנות' })).toBeEnabled();

    vi.stubGlobal(
      'fetch',
      vi.fn<typeof fetch>(() =>
        Promise.resolve(
          new Response(
            JSON.stringify({
              kinds: FIXTURE_NOTE_KINDS,
              notes: [wire(first.id, false, 'view_type')],
            }),
          ),
        ),
      ),
    );
    await user.click(within(dialog).getByRole('button', { name: 'נסו שוב' }));
    await waitFor(() => expect(noteBox(dialog, 'סוג נוף')).toBeChecked());
  });

  it('a read-only note cannot be changed, and blocks type-wide changes on its type', async () => {
    const api = stubSave(() => []);
    const { dialog } = await openNotes(first.id);
    act(() =>
      useNotesStore.setState({
        snapshot: buildNotesSnapshot(FIXTURE_NOTE_KINDS, [
          { apartmentId: first.id, code: 'view_type', appliesToPlanType: false, readOnly: true },
          {
            apartmentId: second.id,
            code: 'garbage_chute',
            appliesToPlanType: false,
            readOnly: true,
          },
        ]),
      }),
    );
    // Locked on this apartment: both boxes disabled, with the reason.
    expect(noteBox(dialog, 'סוג נוף')).toBeChecked();
    expect(noteBox(dialog, 'סוג נוף')).toBeDisabled();
    expect(typeBox(dialog, 'סוג נוף')).toBeDisabled();
    expect(group(dialog, 'סוג נוף')).toHaveAccessibleDescription(
      'הערה זו נעולה במסד הנתונים ואינה ניתנת לשינוי מכאן.',
    );
    expect(within(group(dialog, 'סוג נוף')).getByText('נעול לעריכה')).toBeInTheDocument();
    // Locked on another apartment of the type: this apartment's own box still works,
    // the type box (which would change the locked one) does not.
    expect(noteBox(dialog, 'פיר אשפה צמוד לדירה')).toBeEnabled();
    expect(typeBox(dialog, 'פיר אשפה צמוד לדירה')).toBeDisabled();
    // The store refuses too, without calling the API.
    const result = await act(() =>
      useNotesStore
        .getState()
        .setNote(first, 'view_type', { checked: false, appliesToPlanType: false }),
    );
    expect(result.ok).toBe(false);
    expect(api).not.toHaveBeenCalled();
  });

  it('shows the value stored with a note, and nothing when there is none', async () => {
    const { dialog } = await openNotes(first.id);
    act(() =>
      useNotesStore.setState({
        snapshot: buildNotesSnapshot(FIXTURE_NOTE_KINDS, [
          {
            apartmentId: first.id,
            code: 'view_type',
            appliesToPlanType: false,
            readOnly: false,
            value: 'נוף לים מהמרפסת',
          },
          {
            apartmentId: first.id,
            code: 'garbage_chute',
            appliesToPlanType: false,
            readOnly: false,
          },
        ]),
      }),
    );
    const view = group(dialog, 'סוג נוף');
    expect(within(view).getByText('נוף לים מהמרפסת', { exact: false })).toHaveTextContent(
      'ערך: נוף לים מהמרפסת',
    );
    expect(view).toHaveAccessibleDescription('ערך: נוף לים מהמרפסת');
    expect(within(group(dialog, 'פיר אשפה צמוד לדירה')).queryByText(/ערך:/)).toBeNull();
  });

  it('shows a computed note (read-only with a value) as "label: value", without checkboxes', async () => {
    const { dialog } = await openNotes(first.id);
    act(() =>
      useNotesStore.setState({
        snapshot: buildNotesSnapshot(FIXTURE_NOTE_KINDS, [
          {
            apartmentId: first.id,
            code: 'view_type',
            appliesToPlanType: false,
            readOnly: true,
            value: 'נוף לים',
          },
        ]),
      }),
    );
    const view = group(dialog, 'סוג נוף');
    expect(view).toHaveTextContent('סוג נוף: נוף לים');
    expect(view).toHaveAccessibleDescription('נוף לים');
    expect(within(view).getByText('נעול לעריכה')).toBeInTheDocument();
    expect(within(view).queryByRole('checkbox')).toBeNull();
    // The other notes keep their checkboxes.
    expect(noteBox(dialog, 'פיר אשפה צמוד לדירה')).toBeEnabled();
    // Written for this apartment only, so it does not claim the type.
    expect(within(view).queryByText(/זהה בכל הדירות/)).toBeNull();
  });

  it('says when a computed note is the same for the whole plan type', async () => {
    const { dialog } = await openNotes(first.id);
    act(() =>
      useNotesStore.setState({
        snapshot: buildNotesSnapshot(FIXTURE_NOTE_KINDS, [
          {
            apartmentId: first.id,
            code: 'view_type',
            appliesToPlanType: true,
            readOnly: true,
            value: '3',
          },
        ]),
      }),
    );
    const view = group(dialog, 'סוג נוף');
    expect(view).toHaveTextContent('סוג נוף: 3');
    expect(
      within(view).getByText(`זהה בכל הדירות מטיפוס T-T5C (${T5C.length} דירות)`),
    ).toBeInTheDocument();
    expect(within(view).queryByRole('checkbox')).toBeNull();
  });
});
