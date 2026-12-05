import { type ReactNode, useId, useMemo } from 'react';
import {
  BALCONY_FILTERS,
  CATEGORY_FILTERS,
  FLAG_FILTERS,
  hasBalconyDirections,
  ROOM_FILTERS,
  type RoomsFilter,
} from '@/domain/filters';
import { noteOptionLabel } from '@/domain/filterSummary';
import { noteFilterOptions, noteHasValues } from '@/domain/notes';
import { preferredViewOf } from '@/domain/preferredViews';
import { he } from '@/i18n/he';
import { Button, controlClasses } from '@/shared/ui/Button';
import { ChipGroup, type ChipItem } from '@/shared/ui/ChipGroup';
import { type FilterInputs, useFiltersStore } from '@/store/filtersStore';
import { usePreferredViewsStore } from '@/store/preferredViewsStore';
import { useDataset, useFilteredApartments, useNotesSnapshot } from '@/store/selectors';
import styles from './FiltersPanel.module.css';
import { SortBuilder } from './SortBuilder';
import { TypeSearchInput } from './TypeSearchInput';

const T = he.filters;

const ROOM_ITEMS: ChipItem<`${RoomsFilter}`>[] = ROOM_FILTERS.map((r) => ({
  value: `${r}`,
  label: T.roomOptions[r],
}));
const CATEGORY_ITEMS = CATEGORY_FILTERS.map((c) => ({
  value: c,
  label: c === 'all' ? T.categoryAll : c === 'target' ? he.common.target : he.common.free,
}));
const FLAG_ITEMS = FLAG_FILTERS.map((f) => ({ value: f, label: T.flagOptions[f] }));
const BALCONY_ITEMS = BALCONY_FILTERS.map((d) => ({ value: d, label: he.balconyDirections[d] }));
const STORAGE_ITEMS: ChipItem<string>[] = [
  { value: 'קרקע', label: T.storageOptions.ground },
  { value: '-1', label: T.storageOptions.minus1 },
  { value: '-2', label: T.storageOptions.minus2 },
];

function Field({
  label,
  children,
}: {
  label: (id: string) => ReactNode;
  children: (id: string) => ReactNode;
}) {
  const id = useId();
  return (
    <div>
      {label(id)}
      {children(id)}
    </div>
  );
}

function NumberInput({
  field,
  placeholder,
  ariaLabel,
  min,
  step,
}: {
  field: keyof FilterInputs;
  placeholder: string;
  ariaLabel: string;
  min?: number;
  step?: number;
}) {
  const value = useFiltersStore((s) => s.inputs[field]);
  const setInput = useFiltersStore((s) => s.setInput);
  return (
    <input
      className={`${controlClasses.input} num`}
      type="number"
      inputMode="numeric"
      placeholder={placeholder}
      aria-label={ariaLabel}
      value={value}
      min={min}
      step={step}
      onChange={(e) => setInput(field, e.target.value)}
    />
  );
}

/** All filter fields, the sort order and reset; the summary shows the live match count. */
export function FiltersPanel() {
  const count = useFilteredApartments().length;
  const dataset = useDataset();
  const f = useFiltersStore((s) => s.filters);
  const actions = useFiltersStore.getState();
  const preferredViews = usePreferredViewsStore((s) => s.views);
  const preferredFailed = usePreferredViewsStore((s) => s.status === 'error');
  const buildingItems = dataset.buildings.map((b) => ({ value: b, label: b }));
  // Shown only when the database has balcony directions (an uploaded workbook has none).
  const showBalcony = hasBalconyDirections(dataset.apartments);
  const notes = useNotesSnapshot();
  // One filter per note kind, with the values found in the data (e.g. כן / לא, or 'נוף לים'). A note with a
  // single value (nothing marked yet) has nothing to filter, unless it is already filtering.
  const noteFilters = useMemo(
    () =>
      notes.kinds.map((k) => {
        const hasValues = noteHasValues(notes, k.code);
        return {
          kind: k,
          items: noteFilterOptions(notes, dataset.apartments, k.code).map((v) => ({
            value: v,
            label: noteOptionLabel(v, hasValues),
          })),
        };
      }),
    [notes, dataset],
  );
  const shownNoteFilters = noteFilters.filter(
    (n) => n.items.length > 1 || (f.notes[n.kind.code]?.length ?? 0) > 0,
  );
  const chipLabel = (text: string) => (id: string) => (
    <span className={styles.label} id={id}>
      {text}
    </span>
  );

  return (
    <details className={styles.filters} open>
      <summary>
        <span>{T.title}</span>
        <span className={`${styles.count} num`}>{T.count(count)}</span>
      </summary>
      <div className={styles.grid}>
        <TypeSearchInput />
        <div>
          <span className={styles.label}>{T.budget}</span>
          <div className={styles.pair}>
            <NumberInput
              field="budgetMin"
              placeholder={T.budgetMin}
              ariaLabel={T.budgetMinAria}
              min={0}
              step={50}
            />
            <NumberInput
              field="budgetMax"
              placeholder={T.budgetMax}
              ariaLabel={T.budgetMaxAria}
              min={0}
              step={50}
            />
          </div>
        </div>
        <Field label={chipLabel(T.rooms)}>
          {(id) => (
            <ChipGroup
              mode="multi"
              labelledBy={id}
              items={ROOM_ITEMS}
              selected={f.rooms.map((r) => `${r}` as const)}
              onToggle={(v) => actions.toggleRoom(Number(v) as RoomsFilter)}
            />
          )}
        </Field>
        <div>
          <span className={styles.label}>{T.floor}</span>
          <div className={styles.pair}>
            <NumberInput field="floorMin" placeholder={T.floorMin} ariaLabel={T.floorMin} />
            <NumberInput field="floorMax" placeholder={T.floorMax} ariaLabel={T.floorMax} />
          </div>
        </div>
        <Field label={chipLabel(T.building)}>
          {(id) => (
            <ChipGroup
              mode="multi"
              labelledBy={id}
              items={buildingItems}
              selected={f.buildings}
              onToggle={actions.toggleBuilding}
            />
          )}
        </Field>
        <Field label={chipLabel(T.category)}>
          {(id) => (
            <ChipGroup
              mode="single"
              labelledBy={id}
              items={CATEGORY_ITEMS}
              selected={f.category}
              onSelect={actions.setCategory}
            />
          )}
        </Field>
        <Field label={chipLabel(T.flags)}>
          {(id) => (
            <ChipGroup
              mode="multi"
              labelledBy={id}
              items={FLAG_ITEMS}
              selected={f.flags}
              onToggle={actions.toggleFlag}
            />
          )}
        </Field>
        <Field label={chipLabel(T.storage)}>
          {(id) => (
            <ChipGroup
              mode="multi"
              labelledBy={id}
              items={STORAGE_ITEMS}
              selected={f.storageFloors}
              onToggle={actions.toggleStorageFloor}
            />
          )}
        </Field>
        {showBalcony && (
          <Field label={chipLabel(T.balcony)}>
            {(id) => (
              <ChipGroup
                mode="multi"
                labelledBy={id}
                items={BALCONY_ITEMS}
                selected={f.balconyDirections}
                onToggle={actions.toggleBalconyDirection}
              />
            )}
          </Field>
        )}
        {shownNoteFilters.map(({ kind, items }) => (
          <Field key={kind.code} label={chipLabel(kind.label)}>
            {(id) => (
              <ChipGroup
                mode="multi"
                labelledBy={id}
                items={items}
                selected={f.notes[kind.code] ?? []}
                onToggle={(v) => actions.toggleNoteFilter(kind.code, v)}
              />
            )}
          </Field>
        ))}
        <SortBuilder />
      </div>
      <div className={styles.actions}>
        {(preferredViews.length > 0 || preferredFailed) && (
          <select
            aria-label={T.preferred}
            className={`${controlClasses.input} ${styles.preferred}`}
            value={preferredViewOf(f, preferredViews) ?? ''}
            disabled={preferredViews.length === 0}
            onChange={(e) => actions.applyPreferred(e.target.value)}
          >
            <option value="" disabled>
              {preferredViews.length ? T.preferred : T.preferredUnavailable}
            </option>
            {preferredViews.map((v) => (
              <option key={v.id} value={v.id}>
                {v.label}
              </option>
            ))}
          </select>
        )}
        <Button onClick={actions.reset}>{T.reset}</Button>
      </div>
    </details>
  );
}
