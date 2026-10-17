import { describe, it, expect } from 'vitest';
import {
  isValidISODate,
  isValidDateOrder,
  isValidTimeOrder,
  timeOverlap,
  validateTerm,
  findTermConflict,
  findScheduleConflict,
  validateUserEdit,
  type ScheduleEntry,
  type TermLike,
} from './validation';

describe('validation', () => {
  it('validates ISO dates and ordering', () => {
    expect(isValidISODate('2024-02-29')).toBe(true); // leap year
    expect(isValidISODate('2024-13-40')).toBe(false);
    expect(isValidDateOrder('2024-01-01', '2024-12-31')).toBe(true);
    expect(isValidDateOrder('2024-12-31', '2024-01-01')).toBe(false);
    expect(isValidDateOrder('bad', '2024-01-01')).toBe(false);
  });

  it('validates time ordering and overlap', () => {
    expect(isValidTimeOrder('08:00', '09:00')).toBe(true);
    expect(isValidTimeOrder('09:00', '09:00')).toBe(false);
    expect(timeOverlap('08:00', '09:00', '08:30', '09:30')).toBe(true);
    expect(timeOverlap('08:00', '09:00', '09:00', '10:00')).toBe(false);
  });

  it('validates term fields and conflicts', () => {
    expect(validateTerm({ name: '', startDate: '', endDate: '' })).toEqual({
      name: 'Name is required',
      startDate: 'Valid start date required',
      endDate: 'Valid end date required',
    });
    expect(validateTerm({ name: 'T', startDate: '2024-05-01', endDate: '2024-01-01' })).toEqual({ endDate: 'End date must be after start date' });
    const terms: TermLike[] = [{ id: 't1', name: 'Term 1', startDate: '2024-01-01', endDate: '2024-04-30' }];
    expect(findTermConflict(terms, { name: 'Term 2', startDate: '2024-04-01', endDate: '2024-06-30' }).overlap?.id).toBe('t1');
    expect(findTermConflict(terms, { name: 'term 1', startDate: '2025-01-01', endDate: '2025-04-30' }).duplicate?.id).toBe('t1');
    expect(findTermConflict(terms, { name: 'X', startDate: '2025-01-01', endDate: '2025-04-30' })).toEqual({ overlap: undefined, duplicate: undefined });
  });

  it('detects schedule conflicts for same teacher or class on the same day', () => {
    const entries: ScheduleEntry[] = [{ id: 'e1', classId: 'c1', teacherId: 't1', day: 'Monday', start: '08:00', end: '09:00' }];
    expect(findScheduleConflict(entries, { id: 'e2', classId: 'c1', teacherId: 't2', day: 'Monday', start: '08:30', end: '09:30' })?.id).toBe('e1');
    expect(findScheduleConflict(entries, { id: 'e3', classId: 'c2', teacherId: 't1', day: 'Monday', start: '08:30', end: '09:30' })?.id).toBe('e1');
    expect(findScheduleConflict(entries, { id: 'e4', classId: 'c1', teacherId: 't2', day: 'Tuesday', start: '08:00', end: '09:00' })).toBeNull();
  });

  it('validates user edits', () => {
    expect(validateUserEdit({ name: '', email: '' })).toEqual({ name: 'Name is required', email: 'Email is required' });
    expect(validateUserEdit({ name: 'A', email: 'bad' })).toEqual({ email: 'Enter a valid email' });
    expect(validateUserEdit({ name: 'A', email: 'a@b.com' })).toEqual({});
  });
});