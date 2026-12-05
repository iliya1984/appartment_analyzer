import { describe, expect, it } from 'vitest';
import liveConfig from '../../../config/preferred-views.json';
import frozenConfig from '../../../fixtures/preferred-views.json';
import { DEFAULT_FILTERS } from '../filters';
import { parsePreferredViews, preferredViewOf } from '../preferredViews';

const one = (filters: unknown, extra: object = {}) =>
  parsePreferredViews({ views: [{ id: 'v', label: 'View', filters, ...extra }] });

describe('parsePreferredViews', () => {
  it('accepts config/preferred-views.json (the file the site serves) with no errors', () => {
    const { views, errors } = parsePreferredViews(liveConfig);
    expect(errors).toEqual([]);
    expect(views.length).toBeGreaterThan(0);
  });

  it('reads the frozen copy: four views in file order', () => {
    const { views, errors } = parsePreferredViews(frozenConfig);
    expect(errors).toEqual([]);
    expect(views.map((v) => v.id)).toEqual(['rank1', 'rank2', 'rank3', 'rank4']);
    expect(views[0]?.label).toBe('5 ח. נוף פתוח, 3 או 4 כיווני אוויר');
  });

  it('fills what the view does not set with the defaults', () => {
    const { views } = one({ rooms: [4] });
    expect(views[0]?.filters).toEqual({ ...DEFAULT_FILTERS, rooms: [4] });
    expect(Object.isFrozen(views[0]?.filters)).toBe(true);
    expect(one(undefined).views[0]?.filters).toEqual(DEFAULT_FILTERS);
  });

  it('parses the type search text', () => {
    const { views } = one({ typeQuery: ' T5 ' });
    expect(views[0]?.typeQueryText).toBe('T5');
    expect(views[0]?.filters.typeQuery.length).toBe(1);
  });

  it.each([
    [{ rooms: [7] }, 'rooms'],
    [{ category: 'cheap' }, 'category'],
    [{ sort: [{ field: 'nope', dir: 'desc' }] }, 'sort'],
    [{ sort: [{ field: 'rooms', dir: 'down' }] }, 'sort'],
    [{ balconyDirections: ['NE'] }, 'balconyDirections'],
    [{ notes: { view_type: 'נוף פתוח' } }, 'notes'],
    [{ room: [5] }, 'room'],
  ])('leaves out a view with an invalid filter %j', (filters, path) => {
    const { views, errors } = one(filters);
    expect(views).toEqual([]);
    expect(errors).toHaveLength(1);
    expect(errors[0]).toContain(path);
  });

  it('leaves out views with no id or label, or a repeated id, and keeps the rest', () => {
    const { views, errors } = parsePreferredViews({
      views: [
        { id: 'a', label: 'A' },
        { id: '', label: 'B' },
        { id: 'c' },
        { id: 'a', label: 'A again' },
        { id: 'd', label: 'D', filters: { category: 'free' } },
      ],
    });
    expect(views.map((v) => v.id)).toEqual(['a', 'd']);
    expect(errors).toHaveLength(3);
    expect(errors[2]).toMatch(/View 4: the id "a"/);
  });

  it('reports a file without a views list', () => {
    expect(parsePreferredViews({})).toEqual({ views: [], errors: [expect.any(String)] });
    expect(parsePreferredViews(null).views).toEqual([]);
  });

  it('preferredViewOf finds the view by identity only', () => {
    const { views } = parsePreferredViews(frozenConfig);
    const rank2 = views[1];
    expect(rank2 && preferredViewOf(rank2.filters, views)).toBe('rank2');
    expect(rank2 && preferredViewOf({ ...rank2.filters }, views)).toBeNull();
    expect(preferredViewOf(DEFAULT_FILTERS, views)).toBeNull();
  });
});
