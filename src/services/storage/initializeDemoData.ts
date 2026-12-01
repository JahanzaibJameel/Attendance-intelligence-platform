import { hydrateDemoDataFromIndexedDb } from '../demoData';
import { initializeDemoDatabase } from './seed';

export const initializeDemoData = async (): Promise<string | null> => {
  try {
    const result = await initializeDemoDatabase();
    if (!result.ok) return result.error ?? 'Could not initialize browser storage.';
    await hydrateDemoDataFromIndexedDb();
    return null;
  } catch (error) {
    return error instanceof Error ? error.message : 'Could not initialize or load browser storage.';
  }
};
