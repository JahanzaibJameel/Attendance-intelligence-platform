import { DATABASE_NAME, DATABASE_VERSION, INDEXES, OBJECT_STORES, type ObjectStoreName } from './migrations';

export class DemoDatabaseError extends Error {
  constructor(message: string, public readonly cause?: unknown) {
    super(message);
    this.name = 'DemoDatabaseError';
  }
}

let databasePromise: Promise<IDBDatabase> | null = null;

export const openDemoDatabase = (): Promise<IDBDatabase> => {
  if (databasePromise) return databasePromise;

  const opening = new Promise<IDBDatabase>((resolve, reject) => {
    if (!globalThis.indexedDB) {
      reject(new DemoDatabaseError('IndexedDB is not available in this browser.'));
      return;
    }

    const request = indexedDB.open(DATABASE_NAME, DATABASE_VERSION);
    request.onupgradeneeded = () => {
      const database = request.result;
      for (const storeName of OBJECT_STORES) {
        const store = database.objectStoreNames.contains(storeName)
          ? request.transaction!.objectStore(storeName)
          : database.createObjectStore(storeName, { keyPath: 'id' });

        for (const index of INDEXES[storeName] ?? []) {
          if (!store.indexNames.contains(index.name)) {
            store.createIndex(index.name, index.keyPath, index.options);
          }
        }
      }
    };
    request.onsuccess = () => {
      const database = request.result;
      database.onversionchange = () => database.close();
      resolve(database);
    };
    request.onerror = () => reject(new DemoDatabaseError('Could not open the demo database.', request.error));
    request.onblocked = () => reject(new DemoDatabaseError('A database upgrade is blocked by another open tab.'));
  });

  databasePromise = opening.catch((error) => {
    databasePromise = null;
    throw error;
  });

  return databasePromise;
};

const runRequest = <T>(request: IDBRequest<T>): Promise<T> =>
  new Promise((resolve, reject) => {
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(new DemoDatabaseError('The IndexedDB operation failed.', request.error));
  });

export const getAllRecords = async <T>(storeName: ObjectStoreName): Promise<T[]> => {
  const database = await openDemoDatabase();
  const transaction = database.transaction(storeName, 'readonly');
  const result = await runRequest(transaction.objectStore(storeName).getAll());
  await new Promise<void>((resolve, reject) => {
    transaction.oncomplete = () => resolve();
    transaction.onerror = () => reject(new DemoDatabaseError('Could not complete the read transaction.', transaction.error));
  });
  return result as T[];
};

export const getRecord = async <T>(storeName: ObjectStoreName, id: string): Promise<T | undefined> => {
  const database = await openDemoDatabase();
  const transaction = database.transaction(storeName, 'readonly');
  const result = await runRequest(transaction.objectStore(storeName).get(id));
  return result as T | undefined;
};

export const putRecords = async <T extends { id: string }>(storeName: ObjectStoreName, records: T[]): Promise<void> => {
  const database = await openDemoDatabase();
  const transaction = database.transaction(storeName, 'readwrite');
  const store = transaction.objectStore(storeName);
  records.forEach((record) => store.put(record));
  await new Promise<void>((resolve, reject) => {
    transaction.oncomplete = () => resolve();
    transaction.onerror = () => reject(new DemoDatabaseError('Could not complete the write transaction.', transaction.error));
    transaction.onabort = () => reject(new DemoDatabaseError('The write transaction was aborted.', transaction.error));
  });
};

export const replaceStore = async <T extends { id: string }>(storeName: ObjectStoreName, records: T[]): Promise<void> => {
  const database = await openDemoDatabase();
  const transaction = database.transaction(storeName, 'readwrite');
  const store = transaction.objectStore(storeName);
  store.clear();
  records.forEach((record) => store.put(record));
  await new Promise<void>((resolve, reject) => {
    transaction.oncomplete = () => resolve();
    transaction.onerror = () => reject(new DemoDatabaseError('Could not complete the replacement transaction.', transaction.error));
    transaction.onabort = () => reject(new DemoDatabaseError('The replacement transaction was aborted.', transaction.error));
  });
};

export const deleteRecord = async (storeName: ObjectStoreName, id: string): Promise<void> => {
  const database = await openDemoDatabase();
  const transaction = database.transaction(storeName, 'readwrite');
  transaction.objectStore(storeName).delete(id);
  await new Promise<void>((resolve, reject) => {
    transaction.oncomplete = () => resolve();
    transaction.onerror = () => reject(new DemoDatabaseError('Could not complete the delete transaction.', transaction.error));
  });
};

export const resetDemoDatabase = async (): Promise<void> => {
  const database = await openDemoDatabase();
  const transaction = database.transaction([...OBJECT_STORES], 'readwrite');
  for (const storeName of OBJECT_STORES) transaction.objectStore(storeName).clear();
  await new Promise<void>((resolve, reject) => {
    transaction.oncomplete = () => resolve();
    transaction.onerror = () => reject(new DemoDatabaseError('Could not reset the demo database.', transaction.error));
    transaction.onabort = () => reject(new DemoDatabaseError('The database reset was aborted.', transaction.error));
  });
};
