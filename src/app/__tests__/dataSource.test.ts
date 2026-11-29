import { readdirSync, readFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { describe, expect, it } from 'vitest';

const SRC = join(process.cwd(), 'src');

function sourceFiles(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const path = join(dir, e.name);
    if (e.isDirectory())
      return e.name === '__tests__' || e.name === 'test' ? [] : sourceFiles(path);
    return /\.(ts|tsx)$/.test(e.name) && !/\.test\.tsx?$/.test(e.name) ? [path] : [];
  });
}

describe('the site reads its data from the database', () => {
  const files = sourceFiles(SRC);

  it('has no apartment data module any more', () => {
    expect(files.map((f) => relative(SRC, f).replaceAll('\\', '/'))).not.toContain(
      'data/apartments.data.ts',
    );
  });

  it('never imports the frozen test fixture or any test helper from app code', () => {
    const offenders = files.filter((f) =>
      /from ['"](@\/test\/|.*apartments\.(data|fixture))/.test(readFileSync(f, 'utf8')),
    );
    expect(offenders).toEqual([]);
  });

  it('starts from an empty dataset and loads it through the read API', () => {
    const store = readFileSync(join(SRC, 'store/datasetStore.ts'), 'utf8');
    expect(store).toMatch(/dataset: EMPTY_DATASET/);
    const actions = readFileSync(join(SRC, 'store/actions.ts'), 'utf8');
    expect(actions).toMatch(/fetchDataset/);
  });
});
