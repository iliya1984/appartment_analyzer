// Renders the parking-floor sheets (data/files/parking/*.pdf) to WebP and finds where each spot
// number is drawn, so the site can mark an apartment's spots. Offline step, not part of
// `npm run build`:
//
//   npm run parking:build            # render + locate (only sheets whose PDF or settings changed)
//   npm run parking:build -- --force # everything
//   npm run parking:build -- --debug # also write a montage of unrecognized glyphs and the
//                                    # sheets with the found numbers drawn on them, to
//                                    # node_modules/.cache/parking-debug/
//
// Inputs:  scripts/parking/sheets.json           (plot, level, PDF, digit colour and size)
//          scripts/parking/glyph-templates.json  (hand-labelled digits, see glyphs.mjs)
//          scripts/parking/overrides.json        (spots placed by hand: numbers the reader misses)
//          data/files/parking/parking_info.csv   (to check that every assigned spot is found)
// Outputs: resources/parking_rendered/<plot>_<level>.webp  (the drawing area of the sheet)
//          src/data/parking/sheets.generated.json          (image sizes + spot centres)
//
// The spot numbers are not PDF text: the outline font is drawn as strokes. parse.mjs joins them
// into glyphs, glyphs.mjs recognizes the digits and joins them into numbers. A number found twice
// (the sheets have a few overlapping duplicates) keeps the copy inside a spot's fill when it can.
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { readParkingFile } from '../../data/etls/core/parking.mjs';
import { classify, decodeRaster, isDigitBox, joinNumbers, rasterize } from './glyphs.mjs';
import { parseParkingSheet } from './parse.mjs';

const ROOT = join(import.meta.dirname, '..', '..');
const PDF_DIR = join(ROOT, 'data', 'files', 'parking');
const OUT_DIR = join(ROOT, 'resources', 'parking_rendered');
const GENERATED = join(ROOT, 'src', 'data', 'parking', 'sheets.generated.json');
const DEBUG_DIR = join(ROOT, 'node_modules', '.cache', 'parking-debug');
const CONFIG = JSON.parse(readFileSync(join(import.meta.dirname, 'sheets.json'), 'utf8'));
const TEMPLATES = JSON.parse(
  readFileSync(join(import.meta.dirname, 'glyph-templates.json'), 'utf8'),
).templates.map((t) => ({ ...t, raster: decodeRaster(t.raster) }));
const OVERRIDES = JSON.parse(readFileSync(join(import.meta.dirname, 'overrides.json'), 'utf8'));

/** Rendered image width (px). */
const WIDTH = 3000;
const QUALITY = 80;
/** Margin (pt) around the found numbers that the image keeps. */
const MARGIN = 60;
const SETTINGS = JSON.stringify({ WIDTH, QUALITY, MARGIN, v: 1 });

const round = (v) => Math.round(v * 10000) / 10000;
const inside = (p, b) => p[0] >= b[0] && p[0] <= b[2] && p[1] >= b[1] && p[1] <= b[3];

/** Finds the spot numbers of one sheet. */
async function locate(sheetCfg) {
  const file = join(PDF_DIR, sheetCfg.file);
  const sheet = await parseParkingSheet(file, {
    digitColor: sheetCfg.digitColor,
    maxStroke: sheetCfg.digitHeight * 1.4,
  });
  const digits = [];
  const unknown = [];
  for (const g of sheet.glyphs) {
    if (!isDigitBox(g.bb, sheetCfg.digitHeight)) continue;
    const hit = classify(rasterize(g, sheetCfg.digitHeight), TEMPLATES);
    if (hit) digits.push({ bb: g.bb, digit: hit.digit, dir: hit.dir, byDir: hit.byDir });
    else unknown.push(g);
  }
  const numbers = joinNumbers(digits, sheetCfg.digitHeight).filter((n) =>
    /^[1-9]\d{0,2}$/.test(n.text),
  );
  /** @type {Map<number, { centre: number[], inBox: boolean, copies: number, manual?: boolean }>} */
  const spots = new Map();
  for (const n of numbers) {
    const centre = [(n.bb[0] + n.bb[2]) / 2, (n.bb[1] + n.bb[3]) / 2];
    const inBox = sheet.boxes.some((b) => inside(centre, b));
    const id = Number(n.text);
    const prev = spots.get(id);
    if (!prev || (inBox && !prev.inBox))
      spots.set(id, { centre, inBox, copies: (prev?.copies ?? 0) + 1 });
    else prev.copies++;
  }
  for (const [n, centre] of Object.entries(OVERRIDES[`${sheetCfg.plot}/${sheetCfg.floor}`] ?? {}))
    spots.set(Number(n), { centre, inBox: true, copies: 1, manual: true });
  return { sheet, spots, unknown, numbers };
}

/** The image's crop box (pt): every found number plus a margin, inside the page. */
function cropOf(sheet, spots) {
  const cs = [...spots.values()].map((s) => s.centre);
  return [
    Math.max(0, Math.min(...cs.map((c) => c[0])) - MARGIN),
    Math.max(0, Math.min(...cs.map((c) => c[1])) - MARGIN),
    Math.min(sheet.width, Math.max(...cs.map((c) => c[0])) + MARGIN),
    Math.min(sheet.height, Math.max(...cs.map((c) => c[1])) + MARGIN),
  ];
}

async function render(file, crop, out) {
  const [{ getDocument }, { createCanvas }] = await Promise.all([
    import('pdfjs-dist/legacy/build/pdf.mjs'),
    import('@napi-rs/canvas'),
  ]);
  const task = getDocument({ data: new Uint8Array(readFileSync(file)), verbosity: 0 });
  const doc = await task.promise;
  const page = await doc.getPage(1);
  const scale = WIDTH / (crop[2] - crop[0]);
  const vp = page.getViewport({ scale });
  const H = Math.round((crop[3] - crop[1]) * scale);
  const canvas = createCanvas(WIDTH, H);
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#fff';
  ctx.fillRect(0, 0, WIDTH, H);
  ctx.translate(-crop[0] * scale, -crop[1] * scale);
  await page.render({ canvasContext: ctx, viewport: vp }).promise;
  writeFileSync(out, await canvas.encode('webp', QUALITY));
  await task.destroy();
  return { width: WIDTH, height: H, canvas };
}

async function debugMontage(name, glyphs) {
  if (!glyphs.length) return;
  const { createCanvas } = await import('@napi-rs/canvas');
  const cols = 12;
  const cell = 80;
  const c = createCanvas(cols * cell, Math.ceil(glyphs.length / cols) * cell);
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#fff';
  ctx.fillRect(0, 0, c.width, c.height);
  ctx.strokeStyle = '#000';
  glyphs.forEach((g, i) => {
    const k = (cell - 10) / Math.max(g.bb[2] - g.bb[0], g.bb[3] - g.bb[1]);
    const ox = (i % cols) * cell + 5;
    const oy = Math.floor(i / cols) * cell + 5;
    ctx.beginPath();
    for (const [ax, ay, bx, by] of g.segs) {
      ctx.moveTo(ox + (ax - g.bb[0]) * k, oy + (ay - g.bb[1]) * k);
      ctx.lineTo(ox + (bx - g.bb[0]) * k, oy + (by - g.bb[1]) * k);
    }
    ctx.stroke();
  });
  writeFileSync(join(DEBUG_DIR, `${name}-unknown.png`), await c.encode('png'));
}

async function main() {
  const args = process.argv.slice(2);
  const force = args.includes('--force');
  const debug = args.includes('--debug');
  const csv = await readParkingFile(join(PDF_DIR, 'parking_info.csv'));
  /** "plot/level" → the spots the CSV assigns there */
  const wanted = new Map();
  for (const [apt, r] of csv.rows)
    r.spots.forEach((s, k) => {
      const key = `${r.plot}/${r.floors[k]}`;
      if (!wanted.has(key)) wanted.set(key, new Map());
      wanted.get(key).set(s, apt);
    });

  mkdirSync(OUT_DIR, { recursive: true });
  if (debug) mkdirSync(DEBUG_DIR, { recursive: true });
  const hashesFile = join(OUT_DIR, 'hashes.json');
  const hashes = existsSync(hashesFile) ? JSON.parse(readFileSync(hashesFile, 'utf8')) : {};
  const generated = {};
  let problems = 0;
  for (const s of CONFIG.sheets) {
    const key = `${s.plot}/${s.floor}`;
    const name = `${s.plot}_${s.floor}`;
    const pdf = join(PDF_DIR, s.file);
    const { sheet, spots, unknown, numbers } = await locate(s);
    const missing = [...(wanted.get(key) ?? new Map())].filter(([spot]) => !spots.has(spot));
    const dup = [...spots].filter(([, v]) => v.copies > 1).map(([n]) => n);
    console.log(
      `${key}: ${spots.size} spots found (${[...spots.values()].filter((v) => v.manual).length} placed by hand; ${numbers.length} numbers, ${unknown.length} unknown glyphs)` +
        (dup.length ? `; found twice: ${dup.join(' ')}` : ''),
    );
    if (missing.length) {
      problems += missing.length;
      console.log(`  NOT FOUND: ${missing.map(([spot, apt]) => `${spot} (${apt})`).join(', ')}`);
    }
    const crop = cropOf(sheet, spots);
    const out = join(OUT_DIR, `${name}.webp`);
    const hash = createHash('sha256')
      .update(readFileSync(pdf))
      .update(SETTINGS)
      .update(JSON.stringify(crop))
      .digest('hex')
      .slice(0, 16);
    const scale = WIDTH / (crop[2] - crop[0]);
    const height = Math.round((crop[3] - crop[1]) * scale);
    let canvas = null;
    if (force || debug || hashes[name] !== hash || !existsSync(out)) {
      ({ canvas } = await render(pdf, crop, out));
      hashes[name] = hash;
      console.log(`  rendered ${name}.webp (${WIDTH}x${height})`);
    }
    // A marker's radius: about a spot's width (the digits are ~1/5 of it).
    const radius = round((s.digitHeight * 2.4) / (crop[2] - crop[0]));
    generated[key] = {
      image: name,
      width: WIDTH,
      height,
      radius,
      /** The image's box on the PDF page (pt), for debugging. */
      crop: crop.map((v) => Math.round(v * 10) / 10),
      spots: Object.fromEntries(
        [...spots]
          .sort(([a], [b]) => a - b)
          .map(([n, v]) => [
            String(n),
            [
              round((v.centre[0] - crop[0]) / (crop[2] - crop[0])),
              round((v.centre[1] - crop[1]) / (crop[3] - crop[1])),
            ],
          ]),
      ),
    };
    if (debug && canvas) {
      await debugMontage(name, unknown);
      const ctx = canvas.getContext('2d');
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.font = 'bold 14px sans-serif';
      for (const [n, v] of spots) {
        const x = (v.centre[0] - crop[0]) * scale;
        const y = (v.centre[1] - crop[1]) * scale;
        ctx.strokeStyle = '#0070ff';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(x, y, s.digitHeight * 2 * scale, 0, Math.PI * 2);
        ctx.stroke();
        ctx.fillStyle = '#0040c0';
        ctx.fillText(String(n), x + 6, y - 6);
      }
      writeFileSync(join(DEBUG_DIR, `${name}-found.png`), await canvas.encode('png'));
    }
  }
  mkdirSync(join(GENERATED, '..'), { recursive: true });
  writeFileSync(GENERATED, JSON.stringify(generated, null, 2) + '\n');
  writeFileSync(hashesFile, JSON.stringify(hashes, null, 2) + '\n');
  if (problems) {
    console.log(`${problems} assigned spot(s) were not found on the sheets.`);
    process.exitCode = 1;
  }
}

await main();
