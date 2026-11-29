import { screen } from '@testing-library/react';
import { beforeAll, describe, expect, it, vi } from 'vitest';
import type * as Manifest from '@/data/floor-plans/manifest';
import { currentLocation, renderApp } from '@/test/renderApp';

// Every apartment has a sheet now; drop D15's building set (keeping its 1:50 unit sheet) to get
// apartments without a plan, as before the D15 sheets were delivered.
vi.mock('@/data/floor-plans/manifest', async (importOriginal) => {
  const mod = await importOriginal<typeof Manifest>();
  const sheets = mod.floorPlanManifest.sheets.filter(
    (s) => s.building !== 'D15' || s.kind === 'unit',
  );
  return { ...mod, floorPlanManifest: { ...mod.floorPlanManifest, sheets } };
});

vi.mock('@/features/viewer3d', () => ({
  VIEW_MODES: ['dollhouse', 'top', 'walk'],
  ApartmentViewer: () => <div data-testid="viewer" />,
}));

// Warm the lazy plan browser chunk so the test does not race the Suspense fallback.
beforeAll(async () => {
  await import('@/features/floor-plans/PlanBrowser');
});

describe('plans tab without a sheet for the apartment', () => {
  it('shows a notice (never a wrong sheet) and offers the building sheets', async () => {
    const { user } = renderApp('/?apt=D15-1&tab=plans');
    expect(await screen.findByText('תוכנית לדירה זו טרם נוספה')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'הצגת גיליונות הבניין' }));
    expect(new URLSearchParams(currentLocation.search).get('pmode')).toBe('building');
    expect(await screen.findAllByRole('button', { name: /תוכנית דירה 1:50/ })).not.toHaveLength(0);
  });
});
