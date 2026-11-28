import { describe, expect, it } from 'vitest';
import { createTarget } from '../adapters/index.mjs';
import { DEFAULT_WORKBOOK } from '../config.mjs';
import { runEtl } from '../core/pipeline.mjs';
import { APARTMENTS_SHEET, ValidationError } from '../core/transform.mjs';
import { realSheets, workbookBuffer } from './helpers.mjs';

const memory = async () => {
  const target = await createTarget('memory');
  await target.ensureSchema({});
  return target;
};

describe('runEtl (memory target)', () => {
  it('loads the real workbook file and logs the run', async () => {
    const target = await memory();
    const { set, runId } = await runEtl({ file: DEFAULT_WORKBOOK, target });
    const read = await target.readProject(2181);
    expect(read?.apartments).toHaveLength(406);
    expect(read?.project.source_file).toBe('Almogim_Prices_rev1.xlsx');
    expect(read?.project.source_sha256).toMatch(/^[0-9a-f]{64}$/);
    const [log] = await target.listRuns(1);
    expect(log).toMatchObject({
      id: runId,
      status: 'success',
      apartments: 406,
      buildings: 15,
      message: null,
    });
    expect(set.warnings).toEqual([]);
  });

  it('repopulates after the Excel file is edited and the ETL is rerun', async () => {
    const target = await memory();
    await runEtl({ buffer: workbookBuffer(realSheets()), fileName: 'v1.xlsx', target });

    const sheets = realSheets();
    const rows = sheets[APARTMENTS_SHEET];
    rows[1][12] = 1_800_000; // A1-1 new price
    rows.pop(); // C14-13 removed
    const { set } = await runEtl({ buffer: workbookBuffer(sheets), fileName: 'v2.xlsx', target });

    const read = await target.readProject(2181);
    expect(read?.project.source_file).toBe('v2.xlsx');
    expect(read?.apartments).toHaveLength(405);
    expect(read?.apartments[0]?.price).toBe(1_800_000);
    expect(read?.apartments.some((a) => a.building_code === 'C14' && a.unit_no === 13)).toBe(false);
    expect(read?.buildings.find((b) => b.code === 'C14')?.units).toBe(12);
    expect(set.warnings).toContain(
      'building C14: the summary says 13 units, the apartments sheet has 12',
    );
    expect((await target.listRuns()).map((r) => r.status)).toEqual(['success', 'success']);
  });

  it('leaves the stored data untouched when the workbook is invalid', async () => {
    const target = await memory();
    await runEtl({ file: DEFAULT_WORKBOOK, target });
    const before = await target.readProject(2181);

    const sheets = realSheets();
    sheets[APARTMENTS_SHEET][1][5] = 'ground'; // floor must be a number
    await expect(runEtl({ buffer: workbookBuffer(sheets), target })).rejects.toBeInstanceOf(
      ValidationError,
    );
    expect(await target.readProject(2181)).toEqual(before);
    expect(await target.listRuns()).toHaveLength(1); // the invalid run never reached the target
  });

  it('marks the run failed when the load itself fails', async () => {
    const target = await memory();
    target.replaceProject = async () => {
      throw new Error('disk full');
    };
    await expect(runEtl({ file: DEFAULT_WORKBOOK, target })).rejects.toThrow('disk full');
    expect((await target.listRuns(1))[0]).toMatchObject({ status: 'failed', message: 'disk full' });
  });

  it('writes nothing on a dry run', async () => {
    const target = await memory();
    const { set, runId } = await runEtl({ file: DEFAULT_WORKBOOK, target, dryRun: true });
    expect(set.apartments).toHaveLength(406);
    expect(runId).toBeNull();
    expect(await target.readProject(2181)).toBeNull();
    expect(await target.listRuns()).toEqual([]);
  });

  it('rejects an unknown target name', async () => {
    await expect(createTarget('oracle')).rejects.toThrow('Unknown ETL target "oracle"');
  });
});
