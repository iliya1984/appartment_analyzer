import { memo, useMemo } from 'react';
import type { NotesSnapshot } from '@/domain/notes';
import type { SortField } from '@/domain/sort';
import type { Apartment } from '@/domain/types';
import { ApartmentLink, PlanLink } from '@/features/apartment-detail';
import { he } from '@/i18n/he';
import { cx } from '@/shared/lib/cx';
import { StarButton } from '@/shared/ui/StarButton';
import { useFiltersStore } from '@/store/filtersStore';
import styles from './ApartmentTable.module.css';
import { type TableColumn, tableColumns } from './tableColumns';

export interface ApartmentTableProps {
  apartments: readonly Apartment[];
  myList: ReadonlySet<string>;
  onToggleMyList: (id: string) => void;
  notes: NotesSnapshot;
}

function Cell({
  column: c,
  apartment: a,
  inMyList,
  onToggleMyList,
}: {
  column: TableColumn;
  apartment: Apartment;
  inMyList: boolean;
  onToggleMyList: (id: string) => void;
}) {
  switch (c.special) {
    case 'myList':
      return (
        <StarButton
          className={styles.star}
          pressed={inMyList}
          label={he.common.addToMyList}
          onToggle={() => onToggleMyList(a.id)}
        />
      );
    case 'apartment':
      return (
        <ApartmentLink
          apartmentId={a.id}
          className={styles.open}
          aria-label={he.card.open(a.number, a.building)}
        >
          {a.building} · {a.number}
        </ApartmentLink>
      );
    case 'plan':
      return <PlanLink apartment={a} className={styles.planLink} />;
    default:
      return c.cell(a);
  }
}

const Row = memo(function Row({
  apartment: a,
  columns,
  inMyList,
  onToggleMyList,
}: {
  apartment: Apartment;
  columns: readonly TableColumn[];
  inMyList: boolean;
  onToggleMyList: (id: string) => void;
}) {
  return (
    <tr data-id={a.id} className={cx(a.category === 'free' && styles.free)}>
      {columns.map((c) => {
        const tone = c.tone?.(a);
        return (
          <td key={c.key} className={cx(c.numeric && styles.num, tone && styles[tone])}>
            <Cell column={c} apartment={a} inMyList={inMyList} onToggleMyList={onToggleMyList} />
          </td>
        );
      })}
    </tr>
  );
});

/**
 * The matching apartments as a table. The columns come from `tableColumns.tsx` (configuration),
 * with one column per apartment note. A header click sorts by the column (again: reverses).
 */
export function ApartmentTable({ apartments, myList, onToggleMyList, notes }: ApartmentTableProps) {
  const sort = useFiltersStore((s) => s.filters.sort);
  const sortByField = useFiltersStore((s) => s.sortByField);
  const columns = useMemo(() => tableColumns(notes), [notes]);
  const first = sort[0];
  const ariaSort = (field: SortField | undefined) =>
    field && first?.field === field
      ? first.dir === 'asc'
        ? 'ascending'
        : 'descending'
      : undefined;

  return (
    <div className={styles.scroll}>
      <table className={styles.table} aria-label={he.list.tableLabel}>
        <thead>
          <tr>
            {columns.map((c) => {
              const state = ariaSort(c.sort);
              return (
                <th
                  key={c.key}
                  scope="col"
                  aria-sort={state}
                  className={cx(c.numeric && styles.num)}
                >
                  {c.sort ? (
                    <button
                      type="button"
                      className={styles.sortButton}
                      title={he.list.sortBy(c.head)}
                      onClick={() => c.sort && sortByField(c.sort)}
                    >
                      {c.head}
                      <span aria-hidden="true" className={styles.arrow}>
                        {state === 'ascending' ? '▲' : state === 'descending' ? '▼' : '↕'}
                      </span>
                    </button>
                  ) : (
                    c.head
                  )}
                </th>
              );
            })}
          </tr>
        </thead>
        <tbody>
          {apartments.map((a) => (
            <Row
              key={a.id}
              apartment={a}
              columns={columns}
              inMyList={myList.has(a.id)}
              onToggleMyList={onToggleMyList}
            />
          ))}
        </tbody>
      </table>
    </div>
  );
}
