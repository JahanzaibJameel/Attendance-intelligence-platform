import { describe, it, expect } from 'vitest';
import type { Student, Teacher, AttendanceRecord } from '../types';
import { filterStudents, sortStudents, paginate, paginateWithHeader, filterTeachers, summarizeAttendance, buildCsv, summarizeByClass, filterByDateRange } from './queryUtils';

const mkStudent = (over: Partial<Student>): Student => ({
  id: 's1', name: 'John Doe', email: 'john@school.edu', rollNumber: 'R001',
  classId: 'class_10a', class: '10', enrollmentDate: '2024-01-15', status: 'active',
  attendanceRate: 90, attendance: '90%', riskLevel: 'low', lastSeen: '1 days ago',
  createdAt: '', updatedAt: '', ...over,
});

const students: Student[] = [
  mkStudent({ id: 's1', name: 'Aisha Khan', rollNumber: 'R001', classId: 'class_10a', class: '10', attendanceRate: 92, riskLevel: 'low', status: 'active', email: 'aisha@school.edu' }),
  mkStudent({ id: 's2', name: 'Bilal Ahmed', rollNumber: 'R002', classId: 'class_10b', class: '10', attendanceRate: 58, riskLevel: 'high', status: 'active', email: 'bilal@school.edu' }),
  mkStudent({ id: 's3', name: 'Sara Shah', rollNumber: 'R003', classId: 'class_11a', class: '11', attendanceRate: 74, riskLevel: 'medium', status: 'suspended', email: 'sara@school.edu' }),
];

describe('queryUtils — filterStudents', () => {
  it('matches name/roll/email (case-insensitive)', () => {
    expect(filterStudents(students, { query: 'aisha' }).map((s) => s.id)).toEqual(['s1']);
    expect(filterStudents(students, { query: 'R003' }).map((s) => s.id)).toEqual(['s3']);
    expect(filterStudents(students, { query: 'BILAL@' }).map((s) => s.id)).toEqual(['s2']);
  });
  it('filters by class, risk, status', () => {
    expect(filterStudents(students, { classId: 'class_10a' }).map((s) => s.id)).toEqual(['s1']);
    expect(filterStudents(students, { risk: 'high' }).map((s) => s.id)).toEqual(['s2']);
    expect(filterStudents(students, { status: 'active' }).map((s) => s.id)).toEqual(['s1', 's2']);
  });
});

describe('queryUtils — sortStudents', () => {
  it('sorts ascending and descending by attendanceRate', () => {
    expect(sortStudents(students, 'attendanceRate', 'asc').map((s) => s.attendanceRate)).toEqual([58, 74, 92]);
    expect(sortStudents(students, 'attendanceRate', 'desc').map((s) => s.attendanceRate)).toEqual([92, 74, 58]);
  });
});

describe('queryUtils — paginate', () => {
  it('slices and clamps out-of-range pages', () => {
    const p1 = paginate(students, 1, 2);
    expect(p1.items.map((s) => s.id)).toEqual(['s1', 's2']);
    expect(p1.totalPages).toBe(2);
    const p9 = paginate(students, 9, 2);
    expect(p9.page).toBe(2); // clamped
  });
});

describe('queryUtils — paginateWithHeader', () => {
  it('keeps the header outside pagination and returns the correct data rows', () => {
    const rows = [['Name'], ...Array.from({ length: 11 }, (_, index) => [`Student ${index + 1}`])];
    const secondPage = paginateWithHeader(rows, 2, 10);
    expect(secondPage.header).toEqual(['Name']);
    expect(secondPage.total).toBe(11);
    expect(secondPage.totalPages).toBe(2);
    expect(secondPage.items).toEqual([['Student 11']]);
  });
});

describe('queryUtils — filterTeachers', () => {
  const teachers: Teacher[] = [
    { id: 't1', name: 'Sarah Johnson', email: 's@school.edu', subject: 'Mathematics', department: 'Mathematics', status: 'active', classesCount: 2, joinedDate: '2020-08-01' },
    { id: 't2', name: 'David Lee', email: 'd@school.edu', subject: 'Physics', department: 'Science', status: 'active', classesCount: 1, joinedDate: '2021-01-10' },
  ];
  it('matches term and subject', () => {
    expect(filterTeachers(teachers, { query: 'sarah' }).map((t) => t.id)).toEqual(['t1']);
    expect(filterTeachers(teachers, { subject: 'Physics' }).map((t) => t.id)).toEqual(['t2']);
  });
});

describe('queryUtils — summarizeAttendance', () => {
  it('counts statuses and computes the rate excluding excused from the denominator', () => {
    const recs: Array<Pick<AttendanceRecord, 'status'>> = [
      { status: 'present' }, { status: 'present' }, { status: 'late' },
      { status: 'absent' }, { status: 'excused' },
    ];
    const s = summarizeAttendance(recs);
    expect(s).toMatchObject({ present: 2, absent: 1, late: 1, excused: 1, marked: 5 });
    // rule: (present + late) / (present + absent + late) = (2 + 1) / 4 = 75 (excused excluded)
    expect(s.rate).toBe(75);
  });
  it('does not penalize excused absences in the rate', () => {
    const s = summarizeAttendance([{ status: 'present' }, { status: 'present' }, { status: 'excused' }, { status: 'excused' }]);
    expect(s).toMatchObject({ present: 2, excused: 2, marked: 4 });
    expect(s.rate).toBe(100); // only present/late are applicable; excused not counted against
  });
  it('returns rate 0 when nothing is marked or everyone is excused', () => {
    expect(summarizeAttendance([]).rate).toBe(0);
    expect(summarizeAttendance([{ status: 'excused' }, { status: 'excused' }]).rate).toBe(0);
  });
});

describe('buildCsv (RFC 4180)', () => {
  it('joins rows with CRLF and fields with commas', () => {
    expect(buildCsv([['a', 'b'], ['1', '2']])).toBe('a,b\r\n1,2');
  });
  it('quotes fields containing commas, quotes and newlines; escapes quotes', () => {
    const out = buildCsv([['has,comma', 'has "quote"', 'line\nbreak', 'plain']]);
    expect(out).toBe('"has,comma","has ""quote""","line\nbreak",plain');
  });
});

describe('summarizeByClass', () => {
  it('groups records by classId and summarizes each', () => {
    const recs = [
      { classId: 'c1', status: 'present' as const },
      { classId: 'c1', status: 'absent' as const },
      { classId: 'c2', status: 'late' as const },
      { classId: 'c2', status: 'present' as const },
    ];
    const out = summarizeByClass(recs);
    expect(out.c1).toMatchObject({ present: 1, absent: 1, marked: 2, rate: 50 });
    expect(out.c2).toMatchObject({ present: 1, late: 1, marked: 2, rate: 100 });
  });
});

describe('filterByDateRange', () => {
  it('keeps records inclusively within the ISO range', () => {
    const recs = [{ date: '2024-01-01', x: 1 }, { date: '2024-06-15', x: 2 }, { date: '2024-12-31', x: 3 }];
    const out = filterByDateRange(recs, '2024-06-01', '2024-12-01');
    expect(out.map((r) => r.x)).toEqual([2]);
  });
});
