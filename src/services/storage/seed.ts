import type { AttendanceRecord, Notification, Student, Teacher, Class, Holiday } from '../../types';
import type { Subject, Term, TimetableEntry, AttendanceCorrection, UserRow, DerivedAlert } from '../demoData';
import { demoData } from '../demoData';
import { getAllRecords, openDemoDatabase, putRecords, resetDemoDatabase } from './database';

export interface DemoSeedCollections {
  students: Student[];
  teachers: Teacher[];
  classes: Class[];
  subjects: Subject[];
  attendance: AttendanceRecord[];
  timetable: TimetableEntry[];
  alerts: DerivedAlert[];
  interventions: unknown[];
  notifications: Notification[];
  users: UserRow[];
  academics: Array<(Term & { kind: 'term' }) | (Holiday & { kind: 'holiday' })>;
  auditHistory: AttendanceCorrection[];
}

const metaStoreKey = 'seed';

export const createDemoSeedCollections = async (): Promise<DemoSeedCollections> => {
  const [students, teachers, classes, subjects, timetable, notifications, users, terms, holidays, alerts, corrections] =
    await Promise.all([
      demoData.listStudents({ pageSize: 100 }),
      demoData.listTeachers(),
      demoData.listClasses(),
      demoData.listSubjects(),
      demoData.listTimetable(),
      demoData.listNotifications(),
      demoData.listUsers(),
      demoData.listTerms(),
      demoData.listHolidays(),
      demoData.listAlerts(),
      demoData.listCorrections(),
    ]);

  return {
    students: students.items,
    teachers,
    classes,
    subjects,
    attendance: [],
    timetable,
    alerts,
    interventions: [],
    notifications,
    users,
    academics: [
      ...terms.map((term) => ({ ...term, kind: 'term' as const })),
      ...holidays.map((holiday) => ({ ...holiday, kind: 'holiday' as const })),
    ],
    auditHistory: corrections,
  };
};

export const initializeDemoDatabase = async (): Promise<{ ok: boolean; reseeded: boolean; error?: string }> => {
  try {
    await openDemoDatabase();
    const existingMeta = await getAllRecords<{ id: string; value: string }>('meta');
    if (existingMeta.some((meta) => meta.id === metaStoreKey)) {
      return { ok: true, reseeded: false };
    }

    const seed = await createDemoSeedCollections();
    await Promise.all([
      putRecords('students', seed.students),
      putRecords('teachers', seed.teachers),
      putRecords('classes', seed.classes),
      putRecords('subjects', seed.subjects),
      putRecords('attendance', seed.attendance),
      putRecords('timetable', seed.timetable),
      putRecords('alerts', seed.alerts),
      putRecords('interventions', seed.interventions as Array<{ id: string }>),
      putRecords('notifications', seed.notifications),
      putRecords('users', seed.users),
      putRecords('academics', seed.academics),
      putRecords('auditHistory', seed.auditHistory),
    ]);
    await putRecords('meta', [{ id: metaStoreKey, value: 'initialized' }]);
    return { ok: true, reseeded: true };
  } catch (error) {
    return { ok: false, reseeded: false, error: error instanceof Error ? error.message : 'Could not initialize demo storage.' };
  }
};

export const resetAndSeedDemoDatabase = async (): Promise<{ ok: boolean; reseeded: boolean; error?: string }> => {
  try {
    await resetDemoDatabase();
    return { ok: true, reseeded: true };
  } catch (error) {
    return { ok: false, reseeded: false, error: error instanceof Error ? error.message : 'Could not reset demo storage.' };
  }
};
