import { useRef } from 'react';
import { exportMyList } from '@/data/workbook/exportMyList';
import { loadXlsx, type XlsxModule } from '@/data/workbook/xlsx';
import { he } from '@/i18n/he';
import { downloadBlob } from '@/shared/lib/download';
import { ExportButton as GenericExportButton } from '@/shared/ui/ExportButton';
import { useMyListStore } from '@/store/myListStore';
import { useNotesStore } from '@/store/notesStore';
import { useDataset } from '@/store/selectors';
import { useUiStore } from '@/store/uiStore';

export interface ExportButtonProps {
  /** For tests. */
  load?: () => Promise<XlsxModule>;
  download?: (blob: Blob, name: string) => void;
}

/** Downloads the list as .xlsx (RTL, formatted), or .csv when SheetJS cannot load. */
export function ExportButton({ load = loadXlsx, download = downloadBlob }: ExportButtonProps) {
  const dataset = useDataset();
  const showToast = useUiStore((s) => s.showToast);
  // Set by build(), read by onDone(): whether the file went out without the note columns.
  const withoutNotes = useRef(false);

  return (
    <GenericExportButton
      build={async () => {
        const notes = await useNotesStore.getState().ensureLoaded();
        withoutNotes.current = !notes;
        return exportMyList(useMyListStore.getState().entries, dataset, load, notes);
      }}
      onEmpty={() => showToast(he.myList.emptyToast)}
      onDone={() =>
        showToast(
          withoutNotes.current
            ? `${he.myList.savedToast}. ${he.notes.exportWithoutNotes}`
            : he.myList.savedToast,
        )
      }
      onError={() => showToast(he.myList.exportFailed)}
      download={download}
    >
      {he.myList.export}
    </GenericExportButton>
  );
}
