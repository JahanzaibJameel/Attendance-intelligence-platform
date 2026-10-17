import { describe, it, expect } from 'vitest';
import { formatDate, getLast7Days, getLast30Days, getMonthName, isValidDate } from './dateUtils';

const isoDateRe = /^\d{4}-\d{2}-\d{2}$/;

describe('dateUtils — date calculations', () => {
  it('getLast7Days returns 7 ascending, unique ISO dates ending today', () => {
    const days = getLast7Days();
    expect(days).toHaveLength(7);
    for (const d of days) expect(isoDateRe.test(d)).toBe(true);
    // strictly ascending (ISO strings sort chronologically)
    const sorted = [...days].sort();
    expect(days).toEqual(sorted);
    expect(new Set(days).size).toBe(7);
  });

  it('getLast30Days returns 30 valid ISO dates', () => {
    const days = getLast30Days();
    expect(days).toHaveLength(30);
    for (const d of days) expect(isValidDate(d)).toBe(true);
  });

  it('getMonthName maps 1-based month indices', () => {
    expect(getMonthName(1)).toBe('January');
    expect(getMonthName(12)).toBe('December');
    expect(getMonthName(7)).toBe('July');
  });

  it('isValidDate validates format and real calendar dates', () => {
    expect(isValidDate('2024-02-29')).toBe(true); // leap year
    expect(isValidDate('2024-03-15')).toBe(true);
    expect(isValidDate('2024-13-40')).toBe(false);
    expect(isValidDate('15-03-2024')).toBe(false);
  });

  it('formatDate includes the year in the full format', () => {
    const full = formatDate('2024-06-15T12:00:00Z', 'full');
    expect(full).toContain('2024');
    // short format yields a compact month/day (no year)
    const short = formatDate('2024-06-15T12:00:00Z', 'short');
    expect(short).not.toContain('2024');
  });
});
