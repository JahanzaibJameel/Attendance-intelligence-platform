import { describe, expect, it } from 'vitest';
import { DATABASE_NAME, DATABASE_VERSION, INDEXES, OBJECT_STORES } from './migrations';

describe('IndexedDB migrations', () => {
  it('defines a stable database identity and version', () => {
    expect(DATABASE_NAME).toBe('attendance-intelligence-demo');
    expect(DATABASE_VERSION).toBe(3);
  });

  it('defines all required application stores once', () => {
    expect(new Set(OBJECT_STORES).size).toBe(OBJECT_STORES.length);
    expect(OBJECT_STORES).toEqual(expect.arrayContaining([
      'students',
      'teachers',
      'classes',
      'subjects',
      'attendance',
      'timetable',
      'alerts',
      'interventions',
      'notifications',
      'users',
      'academics',
      'auditHistory',
      'meta',
      'avatars',
      'reportConfigs',
    ]));
  });

  it('adds stable indexes for frequently queried entities', () => {
    expect(INDEXES.students).toEqual(expect.arrayContaining([
      expect.objectContaining({ name: 'classId', keyPath: 'classId' }),
      expect.objectContaining({ name: 'status', keyPath: 'status' }),
    ]));
    expect(INDEXES.attendance).toEqual(expect.arrayContaining([
      expect.objectContaining({ name: 'classId', keyPath: 'classId' }),
      expect.objectContaining({ name: 'date', keyPath: 'date' }),
    ]));
  });
});
