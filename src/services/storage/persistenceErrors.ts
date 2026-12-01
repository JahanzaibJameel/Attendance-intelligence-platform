export const DEMO_PERSISTENCE_ERROR_EVENT = 'demo-persistence-error';

export type DemoPersistenceErrorEvent = CustomEvent<{ message: string }>;

export const reportDemoPersistenceError = (storeName: string, error: unknown): void => {
  const detail = error instanceof Error ? error.message : 'Unknown storage error';
  const message = `Could not persist demo data in "${storeName}". Changes are available only until this page is reloaded.`;
  console.error(message, error);

  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent(DEMO_PERSISTENCE_ERROR_EVENT, {
      detail: { message: `${message} ${detail}` },
    }));
  }
};
