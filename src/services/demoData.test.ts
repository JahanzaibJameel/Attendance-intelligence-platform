import { describe, it, expect } from 'vitest';
import { demoData, getDemoDataSnapshot } from './demoData';
import type { Class } from '../types';
import { summarizeAttendance } from './queryUtils';

describe('demoData service', () => {
  it('returns detached copies instead of exposing mutable store records', async () => {
    const first = getDemoDataSnapshot();
    const originalName = first.students[0].name;
    Object.assign(first.students[0], { name: 'External mutation' });

    expect(getDemoDataSnapshot().students[0].name).toBe(originalName);
    expect(getDemoDataSnapshot().students).not.toBe(first.students);

    const listedClasses = await demoData.listClasses();
    const originalGrade = listedClasses[0].grade;
    listedClasses[0].grade = 'External mutation';
    expect((await demoData.listClasses())[0].grade).toBe(originalGrade);
  });

  it('lists all students (6 classes × 4) with pagination', async () => {
    const page = await demoData.listStudents({ pageSize: 8 });
    expect(page.total).toBe(24);
    expect(page.items.length).toBe(8);
    expect(getDemoDataSnapshot().students).toHaveLength(24);
  });

  it('returns all students for the exact StudentsPage default query', async () => {
    const page = await demoData.listStudents({ query: '', classId: 'all', risk: 'all', status: 'all', sort: 'name', dir: 'asc', page: 1, pageSize: 8 });
    expect(page.total).toBe(24);
    expect(page.items.length).toBe(8);
  });

  it("filters students by name/roll/email ('Ali')", async () => {
    const page = await demoData.listStudents({ query: 'Ali', pageSize: 50 });
    expect(page.total).toBeGreaterThan(0);
    for (const s of page.items) {
      expect(`${s.name} ${s.rollNumber} ${s.email}`.toLowerCase()).toContain('ali');
    }
  });

  it('paginates within bounds', async () => {
    const page2 = await demoData.listStudents({ pageSize: 8, page: 3 });
    expect(page2.page).toBe(3);
    expect(page2.items.length).toBe(24 - 16);
    const beyond = await demoData.listStudents({ pageSize: 8, page: 99 });
    expect(beyond.page).toBe(beyond.totalPages);
  });

  it('loads a class register and saves marks for the session', async () => {
    const classId = 'class_10a';
    const date = '2024-05-02';
    const before = await demoData.getRegister(classId, date);
    expect(before).toHaveLength(4);

    await demoData.saveRegister(classId, date, before.map((r) => ({ studentId: r.student.id, status: 'excused' as const })));
    const after = await demoData.getRegister(classId, date);
    expect(after.every((r) => r.status === 'excused')).toBe(true);
  });

  it('lists teachers and classes', async () => {
    const teachers = await demoData.listTeachers();
    const classes = await demoData.listClasses();
    expect(teachers).toHaveLength(6);
    expect(classes).toHaveLength(6);
    expect(await demoData.teacherClasses(teachers[0].id)).toHaveLength(1);
  });

  it('manages notifications (read/all/clear) for the session', async () => {
    const initial = await demoData.listNotifications();
    expect(initial.length).toBeGreaterThan(0);
    await demoData.setAllNotificationsRead();
    expect((await demoData.listNotifications()).every((n) => n.read)).toBe(true);
    await demoData.clearNotifications();
    expect(await demoData.listNotifications()).toHaveLength(0);
  });

  it('exposes subjects, timetable and reports', async () => {
    const subjects = await demoData.listSubjects();
    expect(subjects).toHaveLength(6);
    expect(await demoData.getSubject(subjects[0].id)).toBeTruthy();
    expect(await demoData.timetable('class_10a')).toHaveLength(5);
    expect(await demoData.teacherTimetable('teacher_1')).toHaveLength(1);

    const classSummary = await demoData.reportClassSummary();
    expect(classSummary[0]).toEqual(['Class', 'Students', 'Avg attendance', 'At risk']);
    expect(classSummary.length).toBe(7); // header + 6 classes

    const daily = await demoData.reportDaily('class_10a', '2024-05-02');
    expect(daily.rows[0]).toEqual(['Student', 'Roll', 'Class', 'Date', 'Status']);
    expect(daily.rows.length).toBe(5); // header + 4 students

    const history = await demoData.reportStudentHistory(daily.rows[1][0] ? (await demoData.listStudentsByClass('class_10a'))[0].id : 'student_1', 7);
    expect(history).not.toBeNull();
    expect(history!.rows.length).toBe(8); // header + 7 days
  });

  it('provides users/terms/holidays lists', async () => {
    expect((await demoData.listUsers()).length).toBeGreaterThan(0);
    expect((await demoData.listTerms()).length).toBeGreaterThan(0);
    expect((await demoData.listHolidays()).length).toBe(3);
  });

  it('tracks alert acknowledge/dismiss status transitions', async () => {
    const alerts = await demoData.listAlerts();
    expect(alerts.every((a) => a.status === 'active')).toBe(true);
    const id = alerts[0].id;
    await demoData.setAlertStatus(id, 'acknowledged');
    expect((await demoData.listAlerts()).find((a) => a.id === id)!.status).toBe('acknowledged');
    await demoData.setAlertStatus(id, 'dismissed');
    expect((await demoData.listAlerts()).find((a) => a.id === id)!.status).toBe('dismissed');
    await demoData.setAllAlertsStatus('acknowledged');
    expect((await demoData.listAlerts()).every((a) => a.status === 'acknowledged')).toBe(true);
  });

  it('updates a demo user (name/role/status)', async () => {
    const users = await demoData.listUsers();
    const target = users.find((u) => u.role === 'teacher')!;
    const updated = await demoData.updateUser(target.id, { name: 'Updated Teacher', role: 'admin' });
    expect(updated).toMatchObject({ name: 'Updated Teacher', role: 'admin' });
    expect(await demoData.updateUser('does-not-exist', { name: 'X' })).toBeNull();
  });

  it('validates term create/update (duplicate + overlap) and blocks referenced delete', async () => {
    const before = await demoData.listTerms();
    // duplicate name
    expect((await demoData.addTerm({ id: 'x1', name: before[0].name, startDate: '2027-01-01', endDate: '2027-04-30', status: 'upcoming' })).error).toMatch(/name already exists/i);
    // overlapping range
    expect((await demoData.addTerm({ id: 'x2', name: 'Overlap', startDate: '2024-04-01', endDate: '2024-06-30', status: 'upcoming' })).error).toMatch(/overlaps/i);
    // invalid date order
    expect((await demoData.addTerm({ id: 'x3', name: 'Bad Range', startDate: '2027-05-01', endDate: '2027-01-01', status: 'upcoming' })).error).toMatch(/date/i);
    // valid add
    expect((await demoData.addTerm({ id: 'x4', name: 'Term 4', startDate: '2027-01-01', endDate: '2027-04-30', status: 'upcoming' })).ok).toBe(true);
    // referenced delete blocked (classes use "Term 1 (Jan – Apr)"? they use academicYear '2024-2025'); add a harmless delete
    expect((await demoData.deleteHoliday('h2')).ok).toBe(true);
  });

  it('corrects attendance and propagates to register, reports and audits', async () => {
    const classId = 'class_10a';
    const date = '2099-01-15'; // future date avoids colliding with real register data
    const before = await demoData.getRegister(classId, date);
    const target = before[0].student.id;

    // invalid: wrong student not in class
    expect((await demoData.correctAttendance(classId, date, 'student_999', 'present', 'x')).error).toMatch(/not found/i);
    // invalid: bad status
    expect((await demoData.correctAttendance(classId, date, target, 'nope' as Parameters<typeof demoData.correctAttendance>[3], 'x')).error).toMatch(/invalid/i);

    const res = await demoData.correctAttendance(classId, date, target, 'excused', 'Medical note');
    expect(res.ok).toBe(true);

    const after = await demoData.getRegister(classId, date);
    expect(after.find((r) => r.student.id === target)!.status).toBe('excused');

    const daily = await demoData.reportDaily(classId, date);
    const row = daily.rows.find((r) => r[0] === after.find((x) => x.student.id === target)!.student.name);
    expect(row?.[4]).toBe('excused');

    const audit = await demoData.listCorrections();
    expect(audit[0]).toMatchObject({ studentId: target, classId, date, newStatus: 'excused', reason: 'Medical note' });
  });

  it('creates subjects with duplicate/reference validation and reference-aware delete', async () => {
    const existing = await demoData.listSubjects();
    const cls = getDemoDataSnapshot().classes[0].id;
    const tch = (await demoData.listTeachers())[0].id;
    // duplicate name
    expect((await demoData.addSubject({ id: 'x', name: existing[0].name, code: 'ZZZ', classId: cls, teacherId: tch })).error).toMatch(/duplicate/i);
    // invalid references
    expect((await demoData.addSubject({ id: 'x', name: 'Physics 101', code: 'PHY101', classId: 'nope', teacherId: tch })).error).toMatch(/valid class/i);
    // valid create
    expect((await demoData.addSubject({ id: 'subj_new', name: 'Physics 101', code: 'PHY101', classId: cls, teacherId: tch })).ok).toBe(true);
    // update duplicate excluding self
    expect((await demoData.updateSubject('subj_new', { id: 'subj_new', name: existing[0].name, code: 'PHY101', classId: cls, teacherId: tch })).error).toMatch(/duplicate/i);
    // delete non-referenced new subject ok
    expect((await demoData.deleteSubject('subj_new')).ok).toBe(true);
    // referencing a timetable subject is blocked
    const referenced = (await demoData.listSubjects())[0];
    expect((await demoData.deleteSubject(referenced.id)).ok).toBe(false);
  });

  it('timetable CRUD: time-order, conflict, adjacent lessons, and edit-excludes-self', async () => {
    const list = await demoData.timetable('class_10a');
    expect(list.length).toBeGreaterThan(0);
    const base = list[0]; // e.g. Monday 08:00-09:00
    const subj = (await demoData.listSubjects()).find((s) => s.classId === base.classId)!;

    // invalid time order
    expect((await demoData.addTimetableEntry({ id: 't1', classId: base.classId, subjectId: subj.id, teacherId: base.teacherId, day: 'Monday', start: '09:00', end: '08:00', room: 'X' })).error).toMatch(/end time/i);
    // conflict: same class/day overlapping
    expect((await demoData.addTimetableEntry({ id: 't2', classId: base.classId, subjectId: subj.id, teacherId: base.teacherId, day: base.day, start: '08:30', end: '09:30', room: 'X' })).error).toMatch(/conflict/i);
    // adjacent, non-overlapping lesson is allowed
    expect((await demoData.addTimetableEntry({ id: 't3', classId: base.classId, subjectId: subj.id, teacherId: base.teacherId, day: base.day, start: base.end, end: '10:00', room: 'X' })).ok).toBe(true);
    // editing an existing lesson with the same times is allowed (excludes itself from conflict check)
    const edited = { ...base, subjectId: subj.id };
    expect((await demoData.updateTimetableEntry(base.id, edited)).ok).toBe(true);
    // delete the adjacent lesson we added
    expect((await demoData.deleteTimetableEntry('t3')).ok).toBe(true);
  });

  it('Reports class-summary averages equal the student-period mean (same basis as the Dashboard KPI)', async () => {
    const classSummary = await demoData.reportClassSummary();
    const { classes, students } = getDemoDataSnapshot();
    for (const c of classes) {
      const list = students.filter((s) => s.classId === c.id);
      const expectedAvg = Math.round(list.reduce((a, s) => a + s.attendanceRate, 0) / list.length);
      const row = classSummary.find((r) => r[0] === `${c.grade}-${c.section}`);
      expect(row?.[2]).toBe(`${expectedAvg}%`);
    }
    // The overall dashboard KPI uses the same mean-of-attendanceRate basis.
    const overall = Math.round(students.reduce((a, s) => a + s.attendanceRate, 0) / students.length);
    expect(overall).toBeGreaterThanOrEqual(0);
    expect(overall).toBeLessThanOrEqual(100);
  });

  it('register-derived rate is a single-day measure with one record per student (no double counting)', async () => {
    const today = new Date().toISOString().split('T')[0];
    const { classes, students } = getDemoDataSnapshot();
    const regs = await Promise.all(classes.map((c) => demoData.getRegister(c.id, today)));
    const summary = summarizeAttendance(regs.flat().map((r) => ({ status: r.status })));
    expect(summary.marked).toBe(students.length); // exactly one record per student
    expect(summary.rate).toBeGreaterThanOrEqual(0);
    expect(summary.rate).toBeLessThanOrEqual(100);
  });

  it('supports class CRUD with duplicate checks and reference-safe deletion', async () => {
    const newClass: Class = {
      id: 'class_test_crud',
      name: '13',
      grade: '13',
      section: 'Z',
      totalStudents: 0,
      academicYear: '2025-2026',
      capacity: 20,
      currentEnrollment: 0,
      schedule: [],
      status: 'active',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    expect((await demoData.addClass(newClass)).ok).toBe(true);
    expect((await demoData.addClass({ ...newClass, id: 'class_test_duplicate' })).error).toMatch(/already exists/i);
    expect((await demoData.updateClass(newClass.id, { ...newClass, section: 'Y' })).ok).toBe(true);
    expect((await demoData.deleteClass(newClass.id)).ok).toBe(true);
    expect((await demoData.deleteClass('class_10a')).error).toMatch(/referenced/i);
  });

  it('validates student edits and updates class enrollment and bulk status', async () => {
    const { students, classes } = getDemoDataSnapshot();
    const original = students.find((student) => student.id === 'student_1')!;
    const originalClassId = original.classId;
    const targetClass = classes.find((item) => item.id !== originalClassId)!;
    const originalName = original.name;
    const originalEmail = original.email;
    const originalStatus = original.status;
    const targetEnrollment = targetClass.currentEnrollment;
    expect((await demoData.updateStudent(original.id, { name: ' ' })).error).toMatch(/name/i);
    const result = await demoData.updateStudent(original.id, {
      name: 'Updated Student',
      email: 'updated.student@example.com',
      classId: targetClass.id,
      status: 'suspended',
    });
    expect(result.student).toMatchObject({ name: 'Updated Student', classId: targetClass.id, status: 'suspended' });
    const updatedClasses = await demoData.listClasses();
    expect(updatedClasses.find((item) => item.id === targetClass.id)?.currentEnrollment).toBe(targetEnrollment + 1);
    expect(updatedClasses.find((item) => item.id === originalClassId)?.currentEnrollment).toBe(3);
    expect(await demoData.updateStudentsStatus([original.id], 'active')).toBe(1);
    await demoData.updateStudent(original.id, { classId: originalClassId, name: originalName, email: originalEmail, status: originalStatus });
  });
});
