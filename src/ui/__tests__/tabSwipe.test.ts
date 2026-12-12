import { TAB_ORDER, nextTab } from '../tabSwipe';

describe('9.2b tab order', () => {
  it('lists the four tabs in swipe order', () => {
    expect(TAB_ORDER).toEqual(['/', '/analytics', '/history', '/settings']);
  });

  it('moves to the next tab', () => {
    expect(nextTab('/', 'next')).toBe('/analytics');
    expect(nextTab('/analytics', 'next')).toBe('/history');
    expect(nextTab('/history', 'next')).toBe('/settings');
  });

  it('moves to the previous tab', () => {
    expect(nextTab('/settings', 'previous')).toBe('/history');
    expect(nextTab('/history', 'previous')).toBe('/analytics');
    expect(nextTab('/analytics', 'previous')).toBe('/');
  });

  it('clamps at the ends instead of wrapping', () => {
    expect(nextTab('/', 'previous')).toBe('/');
    expect(nextTab('/settings', 'next')).toBe('/settings');
  });

  it('leaves unknown paths unchanged', () => {
    expect(nextTab('/lending', 'next')).toBe('/lending');
    expect(nextTab('/lending', 'previous')).toBe('/lending');
  });
});
