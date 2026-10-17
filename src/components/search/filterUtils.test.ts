import { describe, it, expect } from 'vitest';
import { buildActiveFilterChips } from './filterUtils';
import type { SearchFilters } from './AdvancedSearch';

const base: SearchFilters = {
  query: '',
  dateRange: { start: '', end: '' },
  classes: [],
  students: [],
  status: 'all',
  riskLevel: 'all',
  attendanceRange: { min: 0, max: 100 },
};

describe('buildActiveFilterChips', () => {
  it('returns an empty list when no filters are active', () => {
    expect(buildActiveFilterChips(base)).toEqual([]);
  });

  it('includes only the active query filter', () => {
    expect(buildActiveFilterChips({ ...base, query: 'abc' })).toEqual([
      { key: 'query', label: 'Search: "abc"' },
    ]);
  });

  it('formats a partial date range with placeholders', () => {
    const chips = buildActiveFilterChips({ ...base, dateRange: { start: '2024-01-01', end: '' } });
    expect(chips).toEqual([{ key: 'dateRange', label: 'Date: 2024-01-01 to ...' }]);
  });

  it('summarizes collection filters by count', () => {
    const chips = buildActiveFilterChips({ ...base, classes: ['a', 'b'], students: ['s1'] });
    expect(chips).toEqual([
      { key: 'classes', label: '2 Classes' },
      { key: 'students', label: '1 Students' },
    ]);
  });

  it('includes non-default status and risk', () => {
    const chips = buildActiveFilterChips({ ...base, status: 'absent', riskLevel: 'high' });
    expect(chips).toEqual([
      { key: 'status', label: 'Status: absent' },
      { key: 'riskLevel', label: 'Risk: high' },
    ]);
  });

  it('ignores attendanceRange (no chip by design)', () => {
    expect(buildActiveFilterChips({ ...base, attendanceRange: { min: 40, max: 80 } })).toEqual([]);
  });
});
