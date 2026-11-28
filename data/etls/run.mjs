/**
 * CLI: loads the price workbook into the database.
 *
 *   npm run etl                         default workbook → default target (MySQL)
 *   npm run etl -- path/to/file.xlsx    another workbook
 *   npm run etl -- --dry-run            validate and report only, write nothing
 *   npm run etl -- --recreate           drop and rebuild the ETL tables first
 *   npm run etl -- --target memory      any registered adapter
 *
 * Exit code 0 on success, 1 on a validation or load error (the database is left unchanged).
 */
import { resolve } from 'node:path';
import { parseArgs } from 'node:util';
import { adapterNames, createTarget } from '../layer/adapters/index.mjs';
import { loadConfig } from './config.mjs';
import { runEtl } from './core/pipeline.mjs';
import { ValidationError } from './core/transform.mjs';

const { values, positionals } = parseArgs({
  allowPositionals: true,
  options: {
    'dry-run': { type: 'boolean', default: false },
    recreate: { type: 'boolean', default: false },
    target: { type: 'string' },
    help: { type: 'boolean', short: 'h', default: false },
  },
});

if (values.help) {
  console.log(
    `Usage: npm run etl -- [workbook.xlsx] [--dry-run] [--recreate] [--target ${adapterNames().join('|')}]`,
  );
  process.exit(0);
}

const config = loadConfig();
const file = resolve(positionals[0] ?? config.workbook);
const targetName = values.target ?? config.target;
const started = performance.now();
let target;

try {
  if (!values['dry-run']) target = await createTarget(targetName, config.adapters[targetName]);
  const { set, runId } = await runEtl({
    file,
    target,
    dryRun: values['dry-run'],
    recreate: values.recreate,
  });
  const p = set.project;
  const targets = set.apartments.filter((a) => a.is_target_price).length;
  console.log(`Workbook  ${file}`);
  console.log(`Project   lottery ${p.lottery_no}, ${p.developer}${p.city ? `, ${p.city}` : ''}`);
  console.log(
    `Rows      ${set.buildings.length} buildings, ${set.apartments.length} apartments (${targets} target-price)`,
  );
  for (const w of set.warnings) console.log(`Warning   ${w}`);
  const where =
    targetName === 'mysql' ? `${targetName}:${config.adapters.mysql.database}` : targetName;
  console.log(
    values['dry-run']
      ? 'Dry run   nothing was written'
      : `Loaded    into ${where} (etl_run #${runId}) in ${Math.round(performance.now() - started)} ms`,
  );
} catch (e) {
  if (e instanceof ValidationError) console.error(`${e.message}\nNothing was written.`);
  else console.error(`ETL failed: ${e?.message ?? e}\nThe previous data is unchanged.`);
  process.exitCode = 1;
} finally {
  await target?.close();
}
