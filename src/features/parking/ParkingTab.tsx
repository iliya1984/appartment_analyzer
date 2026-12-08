import { lazy, Suspense, useState } from 'react';
import { parkingLevels } from '@/domain/parking';
import type { Apartment } from '@/domain/types';
import { he } from '@/i18n/he';
import { Button } from '@/shared/ui/Button';
import { ChipGroup } from '@/shared/ui/ChipGroup';
import { ErrorBoundary } from '@/shared/ui/ErrorBoundary';
import { levelText } from './levelText';
import styles from './ParkingTab.module.css';

const T = he.parking;

/** The map (sheet data and image URLs) is only downloaded when the parking is shown. */
const ParkingMap = lazy(() => import('./ParkingMap'));

function Status({ text }: { text: string }) {
  return (
    <p role="status" className="muted">
      {text}
    </p>
  );
}

/**
 * "חניות" tab: how many spots the apartment has, their numbers and level, and a button that
 * shows the parking sheet of that level with the apartment's spots marked.
 */
export function ParkingTab({ apartment }: { apartment: Apartment }) {
  const spots = apartment.parkingSpots;
  const levels = parkingLevels(spots);
  const [shown, setShown] = useState(false);
  const [level, setLevel] = useState<number | null>(levels[0] ?? null);
  const current = level ?? levels[0] ?? null;
  const [first, second] = spots;
  const spotText = (s: typeof first) =>
    s ? (levels.length > 1 ? `${s.number} (${levelText(s.floor)})` : String(s.number)) : T.none;

  return (
    <div className={styles.tab}>
      <dl className={styles.facts} aria-label={T.factsLabel}>
        <div>
          <dt>{T.count}</dt>
          <dd>{apartment.parking}</dd>
        </div>
        <div>
          <dt>{T.spot1}</dt>
          <dd>{spotText(first)}</dd>
        </div>
        <div>
          <dt>{T.spot2}</dt>
          <dd>{spotText(second)}</dd>
        </div>
        <div>
          <dt>{T.floor}</dt>
          <dd>{levels.length ? levels.map(levelText).join(' / ') : T.none}</dd>
        </div>
      </dl>
      {spots.length === 0 ? (
        <p className="muted">{T.noData}</p>
      ) : (
        <>
          <div className={styles.actions}>
            <Button
              variant={shown ? 'default' : 'primary'}
              aria-expanded={shown}
              onClick={() => setShown((v) => !v)}
            >
              {shown ? T.hide : T.show}
            </Button>
            {shown && levels.length > 1 && current != null && (
              <ChipGroup
                mode="single"
                label={T.levelsLabel}
                items={levels.map((f) => ({ value: String(f), label: T.level(levelText(f)) }))}
                selected={String(current)}
                onSelect={(v) => setLevel(Number(v))}
              />
            )}
          </div>
          {shown && current != null && (
            <ErrorBoundary fallback={<Status text={T.loadFailed} />}>
              <Suspense fallback={<Status text={T.loading} />}>
                <ParkingMap
                  plot={apartment.plot}
                  floor={current}
                  spots={spots.filter((s) => s.floor === current).map((s) => s.number)}
                />
              </Suspense>
            </ErrorBoundary>
          )}
        </>
      )}
    </div>
  );
}
