import { parkingSheet } from '@/data/parking/sheets';
import { usePanZoom } from '@/features/floor-plans';
import { he } from '@/i18n/he';
import { IconButton } from '@/shared/ui/Button';
import { levelText } from './levelText';
import styles from './ParkingTab.module.css';

const T = he.parking;
const P = he.plans;

/**
 * URLs of the rendered parking sheets (resources/parking_rendered, made by
 * `npm run parking:build`). Vite copies each image into the build with a content hash.
 */
const images = import.meta.glob<string>('/resources/parking_rendered/*.webp', {
  query: '?url',
  import: 'default',
  eager: true,
});
const imageUrl = (name: string) => images[`/resources/parking_rendered/${name}.webp`] ?? null;

export interface ParkingMapProps {
  plot: number;
  floor: number;
  /** The apartment's spots on this level. */
  spots: readonly number[];
}

/** One parking level of a plot, with pan / zoom, centred on the apartment's spots. */
export default function ParkingMap({ plot, floor, spots }: ParkingMapProps) {
  const sheet = parkingSheet(plot, floor);
  const placed = sheet
    ? spots.flatMap((n) => {
        const p = sheet.spots[String(n)];
        return p ? [{ n, p }] : [];
      })
    : [];
  const missing = spots.filter((n) => !placed.some((s) => s.n === n));
  const focus: [number, number] | null = placed.length
    ? [
        placed.reduce((s, x) => s + x.p[0], 0) / placed.length,
        placed.reduce((s, x) => s + x.p[1], 0) / placed.length,
      ]
    : null;
  const W = sheet?.width ?? 1;
  const H = sheet?.height ?? 1;
  const { ref, view, zoomIn, zoomOut, fit } = usePanZoom({
    content: { w: W, h: H },
    focus,
    focusZoom: 2,
    resetKey: `${plot}/${floor}`,
  });
  const url = sheet ? imageUrl(sheet.image) : null;
  if (!sheet || !url) return <p className="muted">{T.noSheet}</p>;

  const { s, x, y } = view;
  const r = sheet.radius * W;
  const level = levelText(floor);
  return (
    <figure className={styles.map}>
      <div className={styles.toolbar}>
        <figcaption>{T.caption(plot, level)}</figcaption>
        <div className={styles.zoomTools}>
          <IconButton aria-label={P.zoomOut} title={P.zoomOut} onClick={zoomOut}>
            −
          </IconButton>
          <IconButton aria-label={P.zoomIn} title={P.zoomIn} onClick={zoomIn}>
            +
          </IconButton>
          <IconButton aria-label={P.fit} title={P.fit} onClick={fit}>
            ⤢
          </IconButton>
        </div>
      </div>
      {/* A pan / zoom surface, like the plan viewer's: it takes focus for the keyboard. */}
      {/* eslint-disable jsx-a11y/no-noninteractive-tabindex */}
      <div
        className={styles.stage}
        ref={ref}
        tabIndex={0}
        role="application"
        aria-roledescription="plan"
        aria-label={T.viewerLabel}
        style={{ aspectRatio: `${W} / ${H}` }}
      >
        {/* eslint-enable jsx-a11y/no-noninteractive-tabindex */}
        <div
          className={styles.content}
          data-testid="parking-content"
          style={{ width: W, height: H, transform: `translate(${x}px, ${y}px) scale(${s})` }}
        >
          <img
            className={styles.sheetImg}
            src={url}
            width={W}
            height={H}
            alt={T.imageAlt(plot, level, spots.join(', '))}
            decoding="async"
            draggable={false}
          />
          <svg
            className={styles.overlay}
            viewBox={`0 0 ${W} ${H}`}
            width={W}
            height={H}
            aria-hidden="true"
          >
            {placed.map(({ n, p }) => (
              <g key={n} data-testid="parking-spot" data-spot={n}>
                <circle className={styles.pulse} cx={p[0] * W} cy={p[1] * H} r={r * 1.5} />
                <circle className={styles.ring} cx={p[0] * W} cy={p[1] * H} r={r} />
              </g>
            ))}
          </svg>
          {placed.map(({ n, p }) => (
            <span
              key={n}
              className={styles.label}
              style={{
                left: p[0] * W,
                top: p[1] * H + r * 1.6,
                transform: `translateX(-50%) scale(${1 / s})`,
              }}
            >
              {T.spot(n)}
            </span>
          ))}
        </div>
      </div>
      {missing.length > 0 && <p className="muted">{T.notOnSheet(missing.join(', '))}</p>}
      <p className="muted">{T.disclaimer}</p>
    </figure>
  );
}
