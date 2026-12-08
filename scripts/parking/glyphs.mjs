// Recognizes the spot-number digits of a parking sheet (see parse.mjs) by template matching.
//
// A glyph is scaled so that a digit is DIGIT_HEIGHT tall and rasterized on a grid of CELL pt
// anchored at its box's top-left corner. Two rasters are compared with a tolerant distance: the
// cells of one that are more than one cell away from every cell of the other, both ways.
// Templates (glyph-templates.json) are hand-labelled digits, or runs of touching digits ("59"), in
// each orientation the sheets use:
//   up    upright, read left to right       down  upside down, read right to left
//   cw    turned 90° clockwise, read down   ccw   turned 90° counter-clockwise, read up

/** Raster cell (pt, after scaling). Fine enough to tell a 6 from an 8. */
export const CELL = 0.35;
/**
 * Digits that touch are one glyph ("59"): a glyph is a digit, or a run of digits, when one side
 * is a digit tall and the other at most this long (pt, scaled).
 */
const MAX_RUN = 22;

/** Glyphs are scaled so that a digit is this tall (pt) before they are compared. */
export const DIGIT_HEIGHT = 8.5;

/**
 * Whether a glyph box can be a digit of a sheet whose digits are `height` pt tall; the other
 * strokes of the digit colour are bigger or smaller.
 */
export const isDigitBox = (bb, height = DIGIT_HEIGHT) => {
  const k = DIGIT_HEIGHT / height;
  const w = (bb[2] - bb[0]) * k;
  const h = (bb[3] - bb[1]) * k;
  const digit = (v) => v >= 7.5 && v <= 11.5;
  const run = (v) => v >= 1.5 && v <= MAX_RUN;
  return (digit(h) && run(w)) || (digit(w) && run(h));
};

/**
 * @typedef {{ w: number, h: number, cells: Uint8Array, dil?: Uint8Array }} Raster
 *   w × h cells, row by row, 1 where a stroke passes; dil caches the cells dilated by one
 */

/**
 * @param {{ bb: number[], segs: number[][] }} glyph
 * @param {number} [height]  the sheet's digit height (pt)
 * @returns {Raster}
 */
export function rasterize(glyph, height = DIGIT_HEIGHT) {
  const k = DIGIT_HEIGHT / height;
  const [x0, y0, x1, y1] = glyph.bb;
  const w = Math.floor(((x1 - x0) * k) / CELL) + 1;
  const h = Math.floor(((y1 - y0) * k) / CELL) + 1;
  const cells = new Uint8Array(w * h);
  for (const [ax, ay, bx, by] of glyph.segs) {
    const steps = Math.max(1, Math.ceil((Math.hypot(bx - ax, by - ay) * k) / (CELL / 3)));
    for (let s = 0; s <= steps; s++) {
      const t = s / steps;
      const cx = Math.floor(((ax + (bx - ax) * t - x0) * k) / CELL);
      const cy = Math.floor(((ay + (by - ay) * t - y0) * k) / CELL);
      if (cx >= 0 && cy >= 0 && cx < w && cy < h) cells[cy * w + cx] = 1;
    }
  }
  return { w, h, cells };
}

function dilated(r) {
  if (r.dil) return r.dil;
  const { w, h, cells } = r;
  const d = new Uint8Array(w * h);
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      if (!cells[y * w + x]) continue;
      for (let yy = Math.max(0, y - 1); yy <= Math.min(h - 1, y + 1); yy++)
        for (let xx = Math.max(0, x - 1); xx <= Math.min(w - 1, x + 1); xx++) d[yy * w + xx] = 1;
    }
  r.dil = d;
  return d;
}

/** Cells of a not near b plus cells of b not near a (rasters of other sizes never match). */
export function distance(a, b) {
  if (Math.abs(a.w - b.w) > 2 || Math.abs(a.h - b.h) > 2) return Infinity;
  const da = dilated(a);
  const db = dilated(b);
  const w = Math.min(a.w, b.w);
  const h = Math.min(a.h, b.h);
  let d = 0;
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      if (a.cells[y * a.w + x] && !db[y * b.w + x]) d++;
      if (b.cells[y * b.w + x] && !da[y * a.w + x]) d++;
    }
  // Cells beyond the smaller raster have nothing near them.
  for (const [r, o] of [
    [a, b],
    [b, a],
  ])
    for (let y = 0; y < r.h; y++)
      for (let x = 0; x < r.w; x++) if ((x >= o.w || y >= o.h) && r.cells[y * r.w + x]) d++;
  return d;
}

/** A raster as text: "<w>x<h>:<base64 of the cells, 8 per byte>". */
export function encodeRaster({ w, h, cells }) {
  const bytes = new Uint8Array(Math.ceil(cells.length / 8));
  cells.forEach((c, i) => {
    if (c) bytes[i >> 3] |= 1 << (i & 7);
  });
  return `${w}x${h}:${Buffer.from(bytes).toString('base64')}`;
}

/** @returns {Raster} */
export function decodeRaster(text) {
  const m = /^(?<w>\d+)x(?<h>\d+):(?<data>.*)$/.exec(text);
  if (!m?.groups) throw new Error(`not a raster: ${text.slice(0, 20)}`);
  const w = Number(m.groups.w);
  const h = Number(m.groups.h);
  const bytes = Buffer.from(m.groups.data, 'base64');
  const cells = new Uint8Array(w * h);
  for (let i = 0; i < cells.length; i++) cells[i] = (bytes[i >> 3] >> (i & 7)) & 1;
  return { w, h, cells };
}

/** Cells that differ, without tolerance (rasters anchored at the same corner). */
export function exactDistance(a, b) {
  let n = 0;
  const w = Math.max(a.w, b.w);
  const h = Math.max(a.h, b.h);
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const u = x < a.w && y < a.h ? a.cells[y * a.w + x] : 0;
      const v = x < b.w && y < b.h ? b.cells[y * b.w + x] : 0;
      if (u !== v) n++;
    }
  return n;
}

/** At most this tolerant distance (cells) is a match. */
export const MATCH = 12;

/**
 * The best template within MATCH, and the best one of each direction (`byDir`). The tolerant
 * distance absorbs small offsets but cannot tell a 6 from an 8 well; the exact distance can, so
 * it breaks near ties (score = tolerant + exact / 4).
 *
 * @param {Raster} raster
 * @param {{ digit: string, dir: string, raster: Raster }[]} templates
 * @returns {{ digit: string, dir: string, d: number, byDir: Record<string, { digit: string, score: number }> } | null}
 */
export function classify(raster, templates) {
  let best = null;
  /** @type {Record<string, { digit: string, score: number }>} */
  const byDir = {};
  for (const t of templates) {
    const d = distance(raster, t.raster);
    if (d > MATCH) continue;
    const score = d + exactDistance(raster, t.raster) / 4;
    if (!byDir[t.dir] || score < (byDir[t.dir]?.score ?? Infinity))
      byDir[t.dir] = { digit: t.digit, score };
    if (!best || score < best.score) best = { digit: t.digit, dir: t.dir, d, score };
  }
  return best && { digit: best.digit, dir: best.dir, d: best.d, byDir };
}

/** Reading order of a direction: the axis and the sign along it. */
export const READ = {
  up: { axis: 0, sign: 1 },
  down: { axis: 0, sign: -1 },
  cw: { axis: 1, sign: 1 },
  ccw: { axis: 1, sign: -1 },
};

/** A digit turned half a turn reads as this one (6 and 9 change; 0, 1 and 8 stay). */
const HALF_TURN = { 6: '9', 9: '6', 0: '0', 1: '1', 8: '8' };
const OPPOSITE = { up: 'down', down: 'up', cw: 'ccw', ccw: 'cw' };
/** Two readings closer than this (score) are a toss-up, settled by the neighbours. */
const AMBIGUOUS = 4;
/** The score of a digit with no template of a direction (nor a half-turn twin). */
const NO_MATCH = 40;

/**
 * A digit read in direction `dir`: its best template of that direction, or a half-turn twin read
 * the opposite way (an upside-down 6 is a 9). Null when neither matched.
 */
function readAs(d, dir) {
  const own = d.byDir?.[dir];
  const twin = d.byDir?.[OPPOSITE[/** @type {keyof typeof OPPOSITE} */ (dir)]];
  const turned =
    twin && [...twin.digit].every((c) => c in HALF_TURN)
      ? {
          digit: [...twin.digit]
            .reverse()
            .map((c) => HALF_TURN[/** @type {keyof typeof HALF_TURN} */ (c)])
            .join(''),
          score: twin.score + 1,
        }
      : null;
  if (own && (!turned || own.score <= turned.score)) return own;
  return turned ?? (d.dir === dir ? { digit: d.digit, score: 0 } : null);
}

/**
 * Joins recognized digits into numbers: digits that sit side by side along a reading axis (a gap
 * under half a digit height) and overlap across it. Upside-down text looks like upright text
 * turned half a turn (a 9 can pass for an upside-down 6), so digits are joined per axis and the
 * number is read in the direction of that axis that its digits match best, in total. When both
 * directions match about as well (19 is 61 upside down, 100 is 001), the number takes the
 * direction of its nearest unambiguous neighbours: numbers next to each other are written alike.
 *
 * @param {{ bb: number[], digit: string, dir: string, byDir?: Record<string, { digit: string, score: number }> }[]} digits
 * @param {number} [height]  the sheet's digit height (pt)
 * @returns {{ text: string, dir: string, bb: number[] }[]}
 */
export function joinNumbers(digits, height = DIGIT_HEIGHT) {
  const out = [];
  const byAxis = Map.groupBy(digits, (d) => READ[/** @type {keyof typeof READ} */ (d.dir)].axis);
  for (const [axis, list] of byAxis) {
    const across = 1 - axis;
    const sorted = [...list].sort((a, b) => a.bb[axis] - b.bb[axis]);
    const used = new Set();
    for (const d of sorted) {
      if (used.has(d)) continue;
      used.add(d);
      const run = [d];
      let last = d;
      for (;;) {
        const next = sorted.find(
          (e) =>
            !used.has(e) &&
            e.bb[axis] >= last.bb[axis + 2] - 0.1 * height &&
            e.bb[axis] - last.bb[axis + 2] < 0.5 * height &&
            Math.min(e.bb[across + 2], last.bb[across + 2]) -
              Math.max(e.bb[across], last.bb[across]) >
              0.2 * height,
        );
        if (!next) break;
        used.add(next);
        run.push(next);
        last = next;
      }
      const dirs = axis === 0 ? ['up', 'down'] : ['ccw', 'cw'];
      const reads = dirs.map((dir) => {
        const parts = run.map((r) => readAs(r, dir));
        const score = parts.reduce((s, p) => s + (p?.score ?? NO_MATCH), 0);
        return { dir, parts, score };
      });
      const [a, b] = reads;
      out.push({
        reads,
        dir: a.score <= b.score ? a.dir : b.dir,
        ambiguous: Math.abs(a.score - b.score) < AMBIGUOUS,
        run,
        bb: [
          Math.min(...run.map((r) => r.bb[0])),
          Math.min(...run.map((r) => r.bb[1])),
          Math.max(...run.map((r) => r.bb[2])),
          Math.max(...run.map((r) => r.bb[3])),
        ],
      });
    }
  }
  const centre = (n) => [(n.bb[0] + n.bb[2]) / 2, (n.bb[1] + n.bb[3]) / 2];
  const sure = out.filter((n) => !n.ambiguous);
  return out.map((n) => {
    let dir = n.dir;
    if (n.ambiguous) {
      const [x, y] = centre(n);
      const near = sure
        .filter((m) => n.reads.some((r) => r.dir === m.dir))
        .map((m) => ({ m, d: Math.hypot(centre(m)[0] - x, centre(m)[1] - y) }))
        .filter((e) => e.d < 12 * height)
        .sort((p, q) => p.d - q.d)
        .slice(0, 3);
      const votes = Map.groupBy(near, (e) => e.m.dir);
      const top = [...votes].sort((p, q) => q[1].length - p[1].length)[0];
      if (top) dir = top[0];
    }
    const read = n.reads.find((r) => r.dir === dir) ?? n.reads[0];
    const text = read.parts.map((p, k) => p?.digit ?? n.run[k]?.digit ?? '');
    if (READ[/** @type {keyof typeof READ} */ (dir)].sign < 0) text.reverse();
    return { text: text.join(''), dir, bb: n.bb };
  });
}
