import { useRef } from 'react';
import { exportApartments } from '@/data/workbook/exportApartments';
import { loadXlsx, type XlsxModule } from '@/data/workbook/xlsx';
import { describeSort } from '@/domain/filterSummary';
import { he } from '@/i18n/he';
import { downloadBlob } from '@/shared/lib/download';
import { Button } from '@/shared/ui/Button';
import { ChipGroup } from '@/shared/ui/ChipGroup';
import { EmptyState, ListHead } from '@/shared/ui/Content';
import { ExportButton } from '@/shared/ui/ExportButton';
import { useFiltersStore } from '@/store/filtersStore';
import { useMyListStore } from '@/store/myListStore';
import { useNotesStore } from '@/store/notesStore';
import { useFilteredApartments, useMyListIds, useNotesSnapshot } from '@/store/selectors';
import { RESULTS_VIEWS, useUiStore } from '@/store/uiStore';
import { ApartmentCard } from './ApartmentCard';
import { ApartmentTable } from './ApartmentTable';
import styles from './ApartmentCard.module.css';

export interface ApartmentListProps {
  /** For tests. */
  load?: () => Promise<XlsxModule>;
  download?: (blob: Blob, name: string) => void;
}

const VIEW_ITEMS = RESULTS_VIEWS.map((v) => ({ value: v, label: he.list.views[v] }));

/**
 * Matching apartments as cards or as a table (the user's choice, kept between visits), 40 at a
 * time, with the active sort and an Excel export. Both views show the apartment notes.
 */
export function ApartmentList({ load = loadXlsx, download = downloadBlob }: ApartmentListProps) {
  const list = useFilteredApartments();
  const filters = useFiltersStore((s) => s.filters);
  const visible = useFiltersStore((s) => s.visibleCount);
  const showMore = useFiltersStore((s) => s.showMore);
  const myList = useMyListIds();
  const toggle = useMyListStore((s) => s.toggle);
  const showToast = useUiStore((s) => s.showToast);
  const view = useUiStore((s) => s.resultsView);
  const setView = useUiStore((s) => s.setResultsView);
  const notes = useNotesSnapshot();
  const shown = list.slice(0, visible);
  // Set by build(), read by onDone(): whether the file went out without the note columns.
  const withoutNotes = useRef(false);

  return (
    <section aria-labelledby="apartments-heading">
      <ListHead>
        <div>
          <h2 id="apartments-heading">
            {he.list.title} <span className="muted num">({list.length})</span>
          </h2>
          <p className={`muted ${styles.sortSummary}`} data-testid="sort-summary">
            {he.filters.sortSummary(describeSort(filters.sort, notes))}
          </p>
        </div>
        <div className={styles.headActions}>
          <ChipGroup
            mode="single"
            label={he.list.viewLabel}
            items={VIEW_ITEMS}
            selected={view}
            onSelect={setView}
          />
          <ExportButton
            variant="default"
            disabled={!list.length}
            build={async () => {
              const notes = await useNotesStore.getState().ensureLoaded();
              withoutNotes.current = !notes;
              return exportApartments({ list, filters, myListIds: myList, notes }, load);
            }}
            onEmpty={() => showToast(he.list.exportEmpty)}
            onDone={() =>
              showToast(
                withoutNotes.current
                  ? `${he.list.exportedToast(list.length)}. ${he.notes.exportWithoutNotes}`
                  : he.list.exportedToast(list.length),
              )
            }
            onError={() => showToast(he.list.exportFailed)}
            download={download}
          >
            {he.list.export(list.length)}
          </ExportButton>
        </div>
      </ListHead>
      {!shown.length ? (
        <EmptyState>{he.list.empty}</EmptyState>
      ) : view === 'table' ? (
        <ApartmentTable apartments={shown} myList={myList} onToggleMyList={toggle} notes={notes} />
      ) : (
        <div className={styles.cards}>
          {shown.map((a) => (
            <ApartmentCard
              key={a.id}
              apartment={a}
              inMyList={myList.has(a.id)}
              onToggleMyList={toggle}
              notes={notes}
            />
          ))}
        </div>
      )}
      {list.length > visible && (
        <Button className={styles.more} onClick={showMore}>
          {he.list.more(list.length - visible)}
        </Button>
      )}
    </section>
  );
}
