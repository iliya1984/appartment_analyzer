import { useEffect, useId, useMemo, useState } from 'react';
import {
  apartmentsOfType,
  blockedByReadOnly,
  isReadOnly,
  type NoteChange,
  noteValue,
  type NoteKind,
  type NoteState,
  toggleNote,
  toggleTypeWide,
} from '@/domain/notes';
import type { Apartment } from '@/domain/types';
import { he } from '@/i18n/he';
import { Button } from '@/shared/ui/Button';
import { pendingKey, useNotesStore } from '@/store/notesStore';
import { useApartmentNotes, useDataset } from '@/store/selectors';
import { useUiStore } from '@/store/uiStore';
import styles from './NotesTab.module.css';

const T = he.notes;

function NoteRow({
  kind,
  state,
  planType,
  typeSize,
  busy,
  locked,
  noteBlocked,
  typeBlocked,
  value,
  onChange,
}: {
  kind: NoteKind;
  state: NoteState;
  planType: string;
  typeSize: number;
  busy: boolean;
  /** The note is read-only on this apartment. */
  locked: boolean;
  /** Clicking the note or the type checkbox would change a read-only note (here or on the type). */
  noteBlocked: boolean;
  typeBlocked: boolean;
  /** Text stored with the note in the database, if any. */
  value: string | undefined;
  onChange: (change: NoteChange) => void;
}) {
  const hintId = useId();
  const valueId = useId();
  // A locked note with a value (e.g. "סוג נוף", computed by the ETL) is information, not a
  // choice: show "label: value" without checkboxes.
  if (locked && value)
    return (
      <div
        className={styles.row}
        role="group"
        aria-label={T.groupLabel(kind.label)}
        aria-describedby={valueId}
      >
        <p className={styles.computed}>
          <span className={styles.note}>{kind.label}:</span>{' '}
          <span id={valueId} className={styles.computedValue} dir="auto">
            {value}
          </span>
        </p>
        <span className={styles.locked} title={T.readOnlyHint}>
          {T.readOnly}
        </span>
        {/* Written type-wide (e.g. "מספר כיווני אוויר" when the whole type has the same count). */}
        {state === 'type' && (
          <p className={`muted ${styles.hint}`}>{T.sameForType(planType, typeSize)}</p>
        )}
      </div>
    );
  const hint = locked ? T.readOnlyHint : noteBlocked || typeBlocked ? T.typeReadOnlyHint : null;
  return (
    <div
      className={styles.row}
      role="group"
      aria-label={T.groupLabel(kind.label)}
      aria-describedby={
        [value ? valueId : '', hint ? hintId : ''].filter(Boolean).join(' ') || undefined
      }
    >
      <label className={styles.note}>
        <input
          type="checkbox"
          checked={state !== 'off'}
          disabled={busy || noteBlocked}
          onChange={() => onChange(toggleNote(state))}
        />
        <span>{kind.label}</span>
      </label>
      <label className={styles.type}>
        <input
          type="checkbox"
          checked={state === 'type'}
          disabled={busy || typeBlocked}
          onChange={() => onChange(toggleTypeWide(state))}
        />
        <span>{T.allOfType(planType, typeSize)}</span>
      </label>
      {locked && <span className={styles.locked}>{T.readOnly}</span>}
      {value && (
        <p id={valueId} className={styles.value} dir="auto">
          <span className={styles.valueLabel}>{T.valueLabel}</span> {value}
        </p>
      )}
      {hint && (
        <p id={hintId} className={`muted ${styles.hint}`}>
          {hint}
        </p>
      )}
    </div>
  );
}

/**
 * The "הערות" tab: the user's own yes/no notes on the apartment, saved to the database on every
 * click. "True for every apartment of this type" applies the note to the whole plan type.
 */
export function NotesTab({ apartment }: { apartment: Apartment }) {
  const status = useNotesStore((s) => s.status);
  const error = useNotesStore((s) => s.error);
  const snapshot = useNotesStore((s) => s.snapshot);
  const kinds = snapshot.kinds;
  const pending = useNotesStore((s) => s.pending);
  const load = useNotesStore((s) => s.load);
  const setNote = useNotesStore((s) => s.setNote);
  const notes = useApartmentNotes(apartment.id);
  const dataset = useDataset();
  const showToast = useUiStore((s) => s.showToast);
  const [announce, setAnnounce] = useState('');
  const typeSize = useMemo(
    () => apartmentsOfType(dataset.apartments, apartment).length,
    [dataset, apartment],
  );

  useEffect(() => {
    if (useNotesStore.getState().status === 'idle') void load();
  }, [load]);

  const change = async (code: string, next: NoteChange, before: NoteState) => {
    setAnnounce(T.saving);
    const result = await setNote(apartment, code, next);
    if (!result.ok) {
      setAnnounce('');
      showToast(T.saveFailed);
      return;
    }
    setAnnounce(T.saved);
    const typeWideOn = next.appliesToPlanType && before !== 'type';
    const typeWideOff = before === 'type' && !next.appliesToPlanType;
    if (typeWideOn) showToast(T.checkedAll(result.typeSize, apartment.planType));
    else if (typeWideOff && result.changed > 0) showToast(T.removedFrom(result.changed));
  };

  if (status === 'error')
    return (
      <div className={styles.error} role="alert">
        <p>{T.loadError}</p>
        {error && (
          <p className="muted" dir="ltr">
            {error}
          </p>
        )}
        <Button onClick={() => void load()}>{T.retry}</Button>
      </div>
    );
  if (status !== 'ready')
    return (
      <p role="status" className="muted">
        {T.loading}
      </p>
    );

  const busy = kinds.some((k) => pending.has(pendingKey(apartment, k.code)));
  return (
    <section className={styles.notes} aria-busy={busy}>
      <p className={`muted ${styles.intro}`}>{T.intro}</p>
      {kinds.length ? (
        <div className={styles.list}>
          {kinds.map((k) => {
            const state: NoteState = notes?.get(k.code) ?? 'off';
            const blocked = (next: NoteChange) =>
              blockedByReadOnly(snapshot, dataset.apartments, apartment, k.code, next);
            return (
              <NoteRow
                key={k.code}
                kind={k}
                state={state}
                planType={apartment.planType}
                typeSize={typeSize}
                busy={pending.has(pendingKey(apartment, k.code))}
                locked={isReadOnly(snapshot, apartment.id, k.code)}
                noteBlocked={blocked(toggleNote(state))}
                typeBlocked={blocked(toggleTypeWide(state))}
                value={noteValue(snapshot, apartment.id, k.code)}
                onChange={(next) => void change(k.code, next, state)}
              />
            );
          })}
        </div>
      ) : (
        <p className="muted">{T.empty}</p>
      )}
      <p className={`muted ${styles.status}`} aria-live="polite">
        {announce}
      </p>
    </section>
  );
}
