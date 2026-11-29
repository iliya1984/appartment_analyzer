import { type ReactNode, useEffect } from 'react';
import { he } from '@/i18n/he';
import { Button } from '@/shared/ui/Button';
import { loadFromDatabase } from '@/store/actions';
import { useDatasetStore } from '@/store/datasetStore';
import styles from './DataGate.module.css';

const T = he.app;

const load = () => {
  loadFromDatabase().catch(() => undefined); // the store records the error
};

/**
 * Loads the apartments from the database on start and renders the app only once they are here.
 * While loading it shows a status line; on failure, the error and a retry button.
 */
export function DataGate({ children }: { children: ReactNode }) {
  const status = useDatasetStore((s) => s.status);
  const error = useDatasetStore((s) => s.error);

  useEffect(() => {
    if (useDatasetStore.getState().status === 'idle') load();
  }, []);

  if (status === 'ready') return children;
  if (status === 'error')
    return (
      <main className={styles.gate} role="alert">
        <h1>{T.loadError}</h1>
        <p>{T.loadErrorHint}</p>
        {error && (
          <p className={styles.detail} dir="ltr">
            {error}
          </p>
        )}
        <Button variant="primary" onClick={load}>
          {T.retry}
        </Button>
      </main>
    );
  return (
    <main className={styles.gate}>
      <p role="status">{T.loadingData}</p>
    </main>
  );
}
