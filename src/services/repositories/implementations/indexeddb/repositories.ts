import type { AttendanceRecord, Class, Notification } from '../../../../types';
import type { Subject, Term, TimetableEntry } from '../../../demoData';
import type { Holiday } from '../../../../types';
import type { EntityWithId, CrudRepository } from '../../contracts';
import type { ObjectStoreName } from '../../../storage/migrations';
import { IndexedDbCrudRepository } from './IndexedDbCrudRepository';
import { IndexedDbStudentRepository } from './StudentRepository';

export const indexedDbRepositories = {
  students: new IndexedDbStudentRepository(),
  classes: new IndexedDbCrudRepository<Class>('classes'),
  subjects: new IndexedDbCrudRepository<Subject>('subjects'),
  timetable: new IndexedDbCrudRepository<TimetableEntry>('timetable'),
  attendance: new IndexedDbCrudRepository<AttendanceRecord>('attendance'),
  notifications: new IndexedDbCrudRepository<Notification>('notifications'),
  academics: new IndexedDbCrudRepository<Term | Holiday>('academics'),
};

export const createIndexedDbRepository = <T extends EntityWithId>(
  storeName: ObjectStoreName,
): CrudRepository<T> => new IndexedDbCrudRepository<T>(storeName);
