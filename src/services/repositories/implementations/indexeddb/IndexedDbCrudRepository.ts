import type { CrudRepository, EntityWithId } from '../../contracts';
import type { ObjectStoreName } from '../../../storage/migrations';
import { deleteRecord, getAllRecords, getRecord, putRecords, replaceStore } from '../../../storage/database';

export class IndexedDbCrudRepository<T extends EntityWithId> implements CrudRepository<T> {
  constructor(private readonly storeName: ObjectStoreName) {}

  async getAll(): Promise<T[]> {
    return getAllRecords<T>(this.storeName);
  }

  async getById(id: string): Promise<T | undefined> {
    return getRecord<T>(this.storeName, id);
  }

  async create(record: T): Promise<T> {
    await putRecords(this.storeName, [record]);
    return { ...record };
  }

  async update(id: string, patch: T): Promise<T> {
    const updated = { ...patch, id };
    await putRecords(this.storeName, [updated]);
    return updated;
  }

  async delete(id: string): Promise<void> {
    await deleteRecord(this.storeName, id);
  }

  async replaceAll(records: readonly T[]): Promise<void> {
    await replaceStore(this.storeName, [...records]);
  }
}
