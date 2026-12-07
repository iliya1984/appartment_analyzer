import { create } from 'zustand';
import { safeStorage } from '@/shared/lib/storage';

/** 'schematic' keeps its id (old shared links) but now shows the plan-based 3D model when one exists. */
export const SHEET_TABS = [
  'insights',
  'plans',
  'parking',
  'building',
  'schematic',
  'notes',
] as const;
export type SheetTab = (typeof SHEET_TABS)[number];
export const isSheetTab = (v: unknown): v is SheetTab =>
  typeof v === 'string' && (SHEET_TABS as readonly string[]).includes(v);

export const TOAST_MS = 3200;

/** How the matching apartments are shown. */
export const RESULTS_VIEWS = ['cards', 'table'] as const;
export type ResultsView = (typeof RESULTS_VIEWS)[number];
export const isResultsView = (v: unknown): v is ResultsView =>
  typeof v === 'string' && (RESULTS_VIEWS as readonly string[]).includes(v);

/** localStorage key of the chosen results view (kept between visits). */
export const RESULTS_VIEW_KEY = 'almogim2181.resultsView';

const storedView = (): ResultsView => {
  const v = safeStorage.get(RESULTS_VIEW_KEY);
  return isResultsView(v) ? v : 'cards';
};

interface Toast {
  id: number;
  message: string;
}

interface UiState {
  /** The apartment sheet reopens on the last tab used, as in the legacy site. */
  lastSheetTab: SheetTab;
  noticeDismissed: boolean;
  resultsView: ResultsView;
  setResultsView: (view: ResultsView) => void;
  toast: Toast | null;
  setLastSheetTab: (tab: SheetTab) => void;
  dismissNotice: () => void;
  showToast: (message: string) => void;
  clearToast: (id: number) => void;
}

let toastSeq = 0;

export const useUiStore = create<UiState>()((set) => ({
  lastSheetTab: 'insights',
  noticeDismissed: false,
  resultsView: storedView(),
  setResultsView: (resultsView) => {
    safeStorage.set(RESULTS_VIEW_KEY, resultsView);
    set({ resultsView });
  },
  toast: null,
  setLastSheetTab: (lastSheetTab) => set({ lastSheetTab }),
  dismissNotice: () => set({ noticeDismissed: true }),
  showToast: (message) => set({ toast: { id: ++toastSeq, message } }),
  clearToast: (id) => set((s) => (s.toast?.id === id ? { toast: null } : s)),
}));
