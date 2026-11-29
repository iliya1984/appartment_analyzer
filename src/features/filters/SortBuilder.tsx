import { useId, useMemo } from 'react';
import { describeSort, sortDirLabel, sortFieldLabel } from '@/domain/filterSummary';
import {
  isSortField,
  isSortKey,
  MAX_SORT_LEVELS,
  NOTE_SORT_ALIASES,
  noteSortField,
  presetOf,
  SORT_FIELDS,
  SORT_KEYS,
  type SortField,
} from '@/domain/sort';
import { he } from '@/i18n/he';
import { Button, controlClasses } from '@/shared/ui/Button';
import { useFiltersStore } from '@/store/filtersStore';
import { useNotesSnapshot } from '@/store/selectors';
import styles from './SortBuilder.module.css';

const T = he.filters;
const CUSTOM = 'custom';

/**
 * Multi-level sort: a quick-sort preset dropdown plus an ordered list of levels, each with a
 * field, a direction toggle, move up/down and remove.
 */
export function SortBuilder() {
  const spec = useFiltersStore((s) => s.filters.sort);
  const actions = useFiltersStore.getState();
  const headingId = useId();
  const quickId = useId();
  const notes = useNotesSnapshot();
  // The built-in fields, then one per note kind (except notes a built-in field already sorts).
  const fields = useMemo<SortField[]>(
    () => [
      ...SORT_FIELDS,
      ...notes.kinds.filter((k) => !NOTE_SORT_ALIASES[k.code]).map((k) => noteSortField(k.code)),
    ],
    [notes],
  );
  const preset = presetOf(spec);
  const summary = T.sortSummary(describeSort(spec, notes));

  return (
    <div className={styles.builder} role="group" aria-labelledby={headingId}>
      <div className={styles.head}>
        <span className={styles.label} id={headingId}>
          {T.sort}
        </span>
        <div className={styles.quick}>
          <span className={styles.quickLabel} id={quickId}>
            {T.sortQuick}
          </span>
          <select
            aria-labelledby={quickId}
            className={controlClasses.input}
            value={preset ?? CUSTOM}
            onChange={(e) => {
              if (isSortKey(e.target.value)) actions.setSortPreset(e.target.value);
            }}
          >
            {preset == null && (
              <option value={CUSTOM} disabled>
                {T.sortCustom}
              </option>
            )}
            {SORT_KEYS.map((k) => (
              <option key={k} value={k}>
                {T.sortOptions[k]}
              </option>
            ))}
          </select>
        </div>
      </div>

      <ol className={styles.levels} aria-label={T.sortLevels}>
        {spec.map((level, i) => {
          const n = i + 1;
          const dirText = sortDirLabel(level.field, level.dir, notes);
          return (
            <li key={i} className={styles.level}>
              <span className={`${styles.index} num`} aria-hidden="true">
                {n}.
              </span>
              <select
                aria-label={T.sortFieldLabel(n)}
                className={`${controlClasses.input} ${styles.field}`}
                value={level.field}
                onChange={(e) => {
                  if (isSortField(e.target.value)) actions.setSortField(i, e.target.value);
                }}
              >
                {(fields.includes(level.field) ? fields : [...fields, level.field]).map((f) => (
                  <option key={f} value={f}>
                    {sortFieldLabel(f, notes)}
                  </option>
                ))}
              </select>
              <Button
                className={styles.dir}
                aria-label={T.sortDirLabel(n, dirText)}
                onClick={() => actions.toggleSortDir(i)}
              >
                <span aria-hidden="true">{level.dir === 'asc' ? '↑' : '↓'}</span> {dirText}
              </Button>
              <span className={styles.tools}>
                <Button
                  className={styles.icon}
                  aria-label={T.sortMoveUp(n)}
                  disabled={i === 0}
                  onClick={() => actions.moveSortLevel(i, -1)}
                >
                  <span aria-hidden="true">▲</span>
                </Button>
                <Button
                  className={styles.icon}
                  aria-label={T.sortMoveDown(n)}
                  disabled={i === spec.length - 1}
                  onClick={() => actions.moveSortLevel(i, 1)}
                >
                  <span aria-hidden="true">▼</span>
                </Button>
                <Button
                  className={styles.icon}
                  aria-label={T.sortRemove(n)}
                  disabled={spec.length <= 1}
                  onClick={() => actions.removeSortLevel(i)}
                >
                  <span aria-hidden="true">✕</span>
                </Button>
              </span>
            </li>
          );
        })}
      </ol>

      <div className={styles.foot}>
        <Button disabled={spec.length >= MAX_SORT_LEVELS} onClick={actions.addSortLevel}>
          <span aria-hidden="true">+</span> {T.sortAdd}
        </Button>
      </div>
      <p className="visually-hidden" aria-live="polite">
        {summary}
      </p>
    </div>
  );
}
