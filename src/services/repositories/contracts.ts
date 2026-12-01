import type { AttendanceRecord, Class, Notification, Student } from '../../types';
import type { StudentQuery, Page } from '../queryUtils';
import type { Subject, Term, TimetableEntry } from '../demoData';
import type { Holiday } from '../../types';

export interface EntityWithId {
  id: string;
}

export interface CrudRepository<T extends EntityWithId> {
  getAll(): Promise<T[]>;
  getById(id: string): Promise<T | undefined>;
  create(record: T): Promise<T>;
  update(id: string, patch: T): Promise<T>;
  delete(id: string): Promise<void>;
  replaceAll(records: readonly T[]): Promise<void>;
}

export interface StudentRepository extends CrudRepository<Student> {
  search(query: StudentQuery): Promise<Page<Student>>;
}

export type ClassRepository = CrudRepository<Class>;
export type SubjectRepository = CrudRepository<Subject>;
export type TimetableRepository = CrudRepository<TimetableEntry>;
export type AttendanceRepository = CrudRepository<AttendanceRecord>;
export type NotificationRepository = CrudRepository<Notification>;
export type AcademicRepository = CrudRepository<Term | Holiday>;
