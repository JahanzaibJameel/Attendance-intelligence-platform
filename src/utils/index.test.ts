import { describe, it, expect } from 'vitest';
import {
  getRiskLevel,
  calculatePercentage,
  getInitials,
  truncateText,
  getRiskColor,
  isWeekend,
} from './index';

describe('utils/index — shared utilities', () => {
  it('getRiskLevel maps attendance percentages to risk buckets', () => {
    expect(getRiskLevel(95)).toBe('safe');
    expect(getRiskLevel(85)).toBe('safe');
    expect(getRiskLevel(80)).toBe('monitor');
    expect(getRiskLevel(70)).toBe('monitor');
    expect(getRiskLevel(60)).toBe('high-risk');
    expect(getRiskLevel(50)).toBe('high-risk');
    expect(getRiskLevel(49)).toBe('critical');
  });

  it('calculatePercentage rounds and guards divide-by-zero', () => {
    expect(calculatePercentage(0, 0)).toBe(0);
    expect(calculatePercentage(50, 100)).toBe(50);
    expect(calculatePercentage(1, 3)).toBe(33);
  });

  it('getInitials returns up to two uppercase initials', () => {
    expect(getInitials('John Doe')).toBe('JD');
    expect(getInitials('Ada Lovelace King')).toBe('AL');
    expect(getInitials('elon')).toBe('E');
  });

  it('truncateText only truncates when the text exceeds the limit', () => {
    expect(truncateText('hello', 5)).toBe('hello');
    expect(truncateText('hello world', 5)).toBe('hello...');
  });

  it('getRiskColor returns a themed class string per risk level', () => {
    expect(getRiskColor('safe')).toContain('text-green-600');
    expect(getRiskColor('critical')).toContain('text-red-600');
    expect(getRiskColor('does-not-exist')).toContain('text-gray-600');
  });

  it('isWeekend detects Sat/Sun using local-constructed dates', () => {
    expect(isWeekend(new Date(2024, 0, 6))).toBe(true); // Saturday
    expect(isWeekend(new Date(2024, 0, 7))).toBe(true); // Sunday
    expect(isWeekend(new Date(2024, 0, 8))).toBe(false); // Monday
  });
});
