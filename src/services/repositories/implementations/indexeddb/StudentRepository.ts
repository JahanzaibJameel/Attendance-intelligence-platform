import type { Student } from '../../../../types';
import type { StudentQuery, Page } from '../../../queryUtils';
import { filterStudents, paginate, sortStudents } from '../../../queryUtils';
import type { StudentRepository } from '../../contracts';
import { IndexedDbCrudRepository } from './IndexedDbCrudRepository';

export class IndexedDbStudentRepository extends IndexedDbCrudRepository<Student> implements StudentRepository {
  constructor() {
    super('students');
  }

  async search(query: StudentQuery = {}): Promise<Page<Student>> {
    const students = await this.getAll();
    const filtered = filterStudents(students, query);
    const sorted = sortStudents(filtered, query.sort, query.dir);
    return paginate(sorted, query.page, query.pageSize);
  }
}
