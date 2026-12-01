export const DATABASE_NAME = 'attendance-intelligence-demo';
export const DATABASE_VERSION = 3;

export const OBJECT_STORES = [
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
] as const;

export type ObjectStoreName = (typeof OBJECT_STORES)[number];

export const INDEXES: Partial<Record<ObjectStoreName, Array<{ name: string; keyPath: string | string[]; options?: IDBIndexParameters }>>> = {
  students: [{ name: 'classId', keyPath: 'classId' }, { name: 'status', keyPath: 'status' }, { name: 'riskLevel', keyPath: 'riskLevel' }],
  classes: [{ name: 'status', keyPath: 'status' }],
  subjects: [{ name: 'classId', keyPath: 'classId' }, { name: 'teacherId', keyPath: 'teacherId' }],
  attendance: [{ name: 'classId', keyPath: 'classId' }, { name: 'date', keyPath: 'date' }, { name: 'studentId', keyPath: 'studentId' }],
  timetable: [{ name: 'classId', keyPath: 'classId' }, { name: 'teacherId', keyPath: 'teacherId' }, { name: 'day', keyPath: 'day' }],
  alerts: [{ name: 'studentId', keyPath: 'studentId' }, { name: 'status', keyPath: 'status' }],
  interventions: [{ name: 'alertId', keyPath: 'alertId' }, { name: 'status', keyPath: 'status' }],
  notifications: [{ name: 'read', keyPath: 'read' }, { name: 'type', keyPath: 'type' }],
  users: [{ name: 'role', keyPath: 'role' }, { name: 'status', keyPath: 'status' }],
  academics: [{ name: 'kind', keyPath: 'kind' }, { name: 'date', keyPath: 'date' }],
  auditHistory: [{ name: 'studentId', keyPath: 'studentId' }, { name: 'date', keyPath: 'date' }],
};
