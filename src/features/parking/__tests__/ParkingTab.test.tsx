import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import type { Apartment } from '@/domain/types';
import { ParkingTab } from '@/features/parking';
import { dataset, row } from '@/test/factories';

function apartment(parkingSpots?: { p1: number | null; p2: number | null; floor: string | null }) {
  const base = { building: 'B4', plot: 211, unit: 14, parking: 2 };
  const a = dataset([row(parkingSpots ? { ...base, parkingSpots } : base)]).apartments[0];
  if (!a) throw new Error('no apartment');
  return a;
}

const fact = (label: string) => {
  const term = screen.getByText(label, { selector: 'dt' });
  return term.nextElementSibling?.textContent ?? '';
};

const renderTab = (a: Apartment) => render(<ParkingTab apartment={a} />);

describe('ParkingTab', () => {
  it('shows the number of spots, the two spots and the level', () => {
    renderTab(apartment({ p1: 46, p2: 47, floor: '-1' }));
    expect(fact('מספר חניות')).toBe('2');
    expect(fact('חניה 1')).toBe('46');
    expect(fact('חניה 2')).toBe('47');
    expect(fact('קומת חניות')).toContain('-1');
  });

  it('shows the level of each spot when they differ', () => {
    renderTab(apartment({ p1: 142, p2: 143, floor: '-2,-1' }));
    expect(fact('חניה 1')).toMatch(/142 \(.*-2.*\)/);
    expect(fact('חניה 2')).toMatch(/143 \(.*-1.*\)/);
  });

  it('says so when the database has no spots, without a map button', () => {
    renderTab(apartment());
    expect(fact('חניה 1')).toBe('—');
    expect(screen.getByText('אין במאגר מספרי חניות לדירה זו.')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'הצגת החניון' })).toBeNull();
  });

  it('shows the parking sheet with the apartment\u2019s spots marked', async () => {
    const user = userEvent.setup();
    renderTab(apartment({ p1: 46, p2: 47, floor: '-1' }));
    await user.click(screen.getByRole('button', { name: 'הצגת החניון' }));
    const map = await screen.findByRole('figure', {}, { timeout: 10_000 });
    expect(within(map).getByText('מגרש 211 · חניון \u2066-1\u2069')).toBeInTheDocument();
    expect(
      within(map).getByRole('img', { name: /החניות של הדירה מסומנות: 46, 47/ }),
    ).toBeInTheDocument();
    const marked = map.querySelectorAll('[data-testid="parking-spot"]');
    expect([...marked].map((m) => m.getAttribute('data-spot'))).toEqual(['46', '47']);
    expect(within(map).getByText('חניה 46')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'הסתרת החניון' }));
    expect(screen.queryByRole('figure')).toBeNull();
  });

  it('switches between the levels of spots on two levels', async () => {
    const user = userEvent.setup();
    renderTab(apartment({ p1: 142, p2: 143, floor: '-2,-1' }));
    await user.click(screen.getByRole('button', { name: 'הצגת החניון' }));
    let map = await screen.findByRole('figure', {}, { timeout: 10_000 });
    expect(map.querySelector('[data-testid="parking-spot"]')?.getAttribute('data-spot')).toBe(
      '142',
    );
    await user.click(screen.getByRole('radio', { name: /חניון .*-1/ }));
    map = await screen.findByRole('figure', {}, { timeout: 10_000 });
    expect(within(map).getByText('מגרש 211 · חניון \u2066-1\u2069')).toBeInTheDocument();
    expect(map.querySelector('[data-testid="parking-spot"]')?.getAttribute('data-spot')).toBe(
      '143',
    );
  });
});
