import type { SearchFilters } from './AdvancedSearch';

export interface FilterChip {
  key: keyof SearchFilters;
  label: string;
}

/**
 * Pure helper that derives the active-filter chips shown in the FilterSummary bar.
 * Extracted from the FilterSummary component for testability; behavior is unchanged.
 */
export function buildActiveFilterChips(filters: SearchFilters): FilterChip[] {
  const chips: FilterChip[] = [];

  if (filters.query) {
    chips.push({ key: 'query', label: `Search: "${filters.query}"` });
  }
  if (filters.dateRange.start || filters.dateRange.end) {
    chips.push({
      key: 'dateRange',
      label: `Date: ${filters.dateRange.start || '...'} to ${filters.dateRange.end || '...'}`,
    });
  }
  if (filters.classes.length > 0) {
    chips.push({ key: 'classes', label: `${filters.classes.length} Classes` });
  }
  if (filters.students.length > 0) {
    chips.push({ key: 'students', label: `${filters.students.length} Students` });
  }
  if (filters.status !== 'all') {
    chips.push({ key: 'status', label: `Status: ${filters.status}` });
  }
  if (filters.riskLevel !== 'all') {
    chips.push({ key: 'riskLevel', label: `Risk: ${filters.riskLevel}` });
  }

  return chips;
}
