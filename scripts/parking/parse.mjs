// Reads a parking-floor sheet (data/files/parking/*.pdf, a vector PDF without layers or text for
// the spot numbers) into what the spot finder needs, in PDF points of the page viewport (origin
// top-left, y down):
//   boxes   the parking spots' fills (SPOT_FILLS), as [x0, y0, x1, y1]
//   glyphs  the spot numbers' digits: the architect's outline font is drawn as many short
//           #b85c5c strokes; strokes that touch are joined into one glyph { bb, segs }
// The result is cached in node_modules/.cache/parking (the sheets take ~20 s each to parse).
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const ROOT = join(import.meta.dirname, '..', '..');
const DISK = join(ROOT, 'node_modules', '.cache', 'parking');
/** Bump when the output changes (invalidates the disk cache). */
const PARSE_VERSION = 6;

/** The spots' fills: plot 211 and plots 214 / 215. */
const SPOT_FILLS = new Set(['#feeab9', '#e6d9b3']);
/** Default digit colour; plot 215 draws its numbers in black. */
const DIGIT_STROKE = '#b85c5c';
/** Strokes closer than this (pt) belong to the same glyph. */
const TOUCH = 0.15;

const mul = (m, n) => [
  m[0] * n[0] + m[2] * n[1],
  m[1] * n[0] + m[3] * n[1],
  m[0] * n[2] + m[2] * n[3],
  m[1] * n[2] + m[3] * n[3],
  m[0] * n[4] + m[2] * n[5] + m[4],
  m[1] * n[4] + m[3] * n[5] + m[5],
];

const r2 = (v) => Math.round(v * 100) / 100;

/** Bézier curves are flattened to this many segments. */
const CURVE_STEPS = 6;

/** pdf.js path data (DrawOPS: 0 move, 1 line, 2 cubic, 3 quadratic, 4 close) → subpaths. */
function points(d, m) {
  const tx = (x, y) => [m[0] * x + m[2] * y + m[4], m[1] * x + m[3] * y + m[5]];
  const subs = [];
  let cur = null;
  let last = [0, 0];
  for (let j = 0; j < d.length;) {
    const o = d[j++];
    if (o === 0 || o === 1) {
      last = [d[j++], d[j++]];
      if (o === 0) subs.push((cur = []));
      cur?.push(tx(...last));
    } else if (o === 2 || o === 3) {
      const c = [];
      for (let q = 0; q < (o === 2 ? 3 : 2); q++) c.push([d[j++], d[j++]]);
      const p0 = last;
      for (let s = 1; s <= CURVE_STEPS; s++) {
        const t = s / CURVE_STEPS;
        const u = 1 - t;
        const p = [0, 1].map((k) =>
          o === 2
            ? u * u * u * p0[k] +
              3 * u * u * t * c[0][k] +
              3 * u * t * t * c[1][k] +
              t * t * t * c[2][k]
            : u * u * p0[k] + 2 * u * t * c[0][k] + t * t * c[1][k],
        );
        cur?.push(tx(p[0], p[1]));
      }
      last = c[c.length - 1];
    } else if (o === 4 && cur?.length) cur.push(cur[0]);
  }
  return subs;
}

const bbox = (pts) => {
  const xs = pts.map((p) => p[0]);
  const ys = pts.map((p) => p[1]);
  return [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)];
};

/** Distance from point p to segment ab. */
function pointSegment(p, a, b) {
  const dx = b[0] - a[0];
  const dy = b[1] - a[1];
  const len = dx * dx + dy * dy;
  const t = len ? Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / len)) : 0;
  return Math.hypot(p[0] - a[0] - t * dx, p[1] - a[1] - t * dy);
}

const cross = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);

/** Whether segments ab and cd cross (the waist of an 8 crosses without a shared vertex). */
function segmentsCross(a, b, c, d) {
  const d1 = cross(c, d, a);
  const d2 = cross(c, d, b);
  const d3 = cross(a, b, c);
  const d4 = cross(a, b, d);
  return d1 * d2 < 0 && d3 * d4 < 0;
}

/** Whether the strokes cross, or a vertex of one lies within TOUCH of a segment of the other. */
function strokesTouch(s, t) {
  const near = (u, v) =>
    u.subs.some((sub) =>
      sub.some((p) =>
        v.subs.some((w) => {
          if (w.length === 1) return Math.hypot(p[0] - w[0][0], p[1] - w[0][1]) <= TOUCH;
          for (let k = 1; k < w.length; k++)
            if (pointSegment(p, w[k - 1], w[k]) <= TOUCH) return true;
          return false;
        }),
      ),
    );
  const crosses = () =>
    s.subs.some((u) =>
      t.subs.some((v) => {
        for (let i = 1; i < u.length; i++)
          for (let j = 1; j < v.length; j++)
            if (segmentsCross(u[i - 1], u[i], v[j - 1], v[j])) return true;
        return false;
      }),
    );
  return near(s, t) || near(t, s) || crosses();
}

/**
 * Joins strokes that touch into glyphs (union-find, sweep on x). Boxes are only a pre-filter:
 * two digits side by side often have overlapping boxes without touching.
 */
function joinGlyphs(strokes) {
  const n = strokes.length;
  const par = [...Array(n).keys()];
  const find = (x) => (par[x] === x ? x : (par[x] = find(par[x])));
  const order = [...Array(n).keys()].sort((a, b) => strokes[a].bb[0] - strokes[b].bb[0]);
  for (let i = 0; i < n; i++) {
    const a = strokes[order[i]].bb;
    for (let j = i + 1; j < n; j++) {
      const b = strokes[order[j]].bb;
      if (b[0] > a[2] + TOUCH) break;
      if (b[1] > a[3] + TOUCH || b[3] < a[1] - TOUCH) continue;
      if (find(order[i]) === find(order[j])) continue;
      if (strokesTouch(strokes[order[i]], strokes[order[j]])) par[find(order[i])] = find(order[j]);
    }
  }
  const groups = new Map();
  for (let i = 0; i < n; i++) {
    const r = find(i);
    if (!groups.has(r)) groups.set(r, []);
    groups.get(r).push(strokes[i]);
  }
  const glyphs = [...groups.values()].map((g) => ({
    bb: [
      Math.min(...g.map((s) => s.bb[0])),
      Math.min(...g.map((s) => s.bb[1])),
      Math.max(...g.map((s) => s.bb[2])),
      Math.max(...g.map((s) => s.bb[3])),
    ],
    strokes: g,
  }));
  // A piece inside another glyph's box belongs to it (the waist of an 8 is drawn apart).
  glyphs.sort((a, b) => area(b.bb) - area(a.bb));
  const kept = [];
  for (const g of glyphs) {
    const host = kept.find((k) => contains(k.bb, g.bb));
    if (host) host.strokes.push(...g.strokes);
    else kept.push(g);
  }
  return kept.map(({ bb, strokes }) => {
    const segs = [];
    for (const s of strokes)
      for (const sub of s.subs)
        for (let k = 1; k < sub.length; k++)
          segs.push([sub[k - 1][0], sub[k - 1][1], sub[k][0], sub[k][1]].map(r2));
    return { bb: bb.map(r2), segs };
  });
}

const area = (b) => (b[2] - b[0]) * (b[3] - b[1]);
const contains = (o, i) =>
  i[0] >= o[0] - TOUCH && i[1] >= o[1] - TOUCH && i[2] <= o[2] + TOUCH && i[3] <= o[3] + TOUCH;

/**
 * @param {string} file  the sheet PDF
 * @param {{ digitColor?: string, maxStroke?: number }} [options]  the digits' stroke colour; strokes
 *   longer than maxStroke (pt) are never part of a digit
 * @returns {Promise<{ width: number, height: number, boxes: number[][], glyphs: { bb: number[], segs: number[][] }[] }>}
 */
export async function parseParkingSheet(file, { digitColor = DIGIT_STROKE, maxStroke = 12 } = {}) {
  const bytes = readFileSync(file);
  const hash = createHash('sha256')
    .update(bytes)
    .update(`${digitColor}/${maxStroke}`)
    .digest('hex')
    .slice(0, 16);
  const cached = join(DISK, `${hash}.v${PARSE_VERSION}.json`);
  if (existsSync(cached)) return JSON.parse(readFileSync(cached, 'utf8'));

  const { getDocument, OPS } = await import('pdfjs-dist/legacy/build/pdf.mjs');
  const task = getDocument({ data: new Uint8Array(bytes), verbosity: 0 });
  const doc = await task.promise;
  const page = await doc.getPage(1);
  const vp = page.getViewport({ scale: 1 });
  const ol = await page.getOperatorList();
  const FILL = new Set([OPS.fill, OPS.eoFill, OPS.fillStroke, OPS.closeFillStroke]);
  const STROKE = new Set([OPS.stroke, OPS.closeStroke]);
  let st = { m: [...vp.transform], stroke: '#000000', fill: '#000000' };
  const stack = [];
  const boxes = [];
  const strokes = [];
  for (let i = 0; i < ol.fnArray.length; i++) {
    const fn = ol.fnArray[i];
    const a = ol.argsArray[i];
    if (fn === OPS.save) stack.push({ ...st });
    else if (fn === OPS.restore) st = stack.pop() ?? st;
    else if (fn === OPS.transform) st.m = mul(st.m, a);
    else if (fn === OPS.setStrokeRGBColor) st.stroke = a[0];
    else if (fn === OPS.setFillRGBColor) st.fill = a[0];
    else if (fn === OPS.constructPath) {
      const isBox = FILL.has(a[0]) && SPOT_FILLS.has(st.fill);
      const isDigit = STROKE.has(a[0]) && st.stroke === digitColor;
      if (!isBox && !isDigit) continue;
      const d = a[1]?.[0];
      if (!d) continue;
      const subs = points(d, st.m);
      const pts = subs.flat();
      if (!pts.length) continue;
      const bb = bbox(pts);
      if (isBox) boxes.push(bb.map(r2));
      else if (Math.max(bb[2] - bb[0], bb[3] - bb[1]) <= maxStroke) strokes.push({ bb, subs });
    }
  }
  await task.destroy();
  const out = { width: r2(vp.width), height: r2(vp.height), boxes, glyphs: joinGlyphs(strokes) };
  mkdirSync(DISK, { recursive: true });
  writeFileSync(cached, JSON.stringify(out));
  return out;
}
