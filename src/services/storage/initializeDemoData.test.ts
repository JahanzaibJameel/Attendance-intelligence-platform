import { beforeEach, describe, expect, it, vi } from 'vitest';
import { hydrateDemoDataFromIndexedDb } from '../demoData';
import { initializeDemoDatabase } from './seed';
import { initializeDemoData } from './initializeDemoData';

vi.mock('../demoData', () => ({
  hydrateDemoDataFromIndexedDb: vi.fn(),
}));

vi.mock('./seed', () => ({
  initializeDemoDatabase: vi.fn(),
}));

const initializeDatabase = vi.mocked(initializeDemoDatabase);
const hydrateData = vi.mocked(hydrateDemoDataFromIndexedDb);

describe('initializeDemoData', () => {
  beforeEach(() => {
    vi.resetAllMocks();
  });

  it('initializes storage and completes hydration before reporting ready', async () => {
    const calls: string[] = [];
    initializeDatabase.mockImplementation(async () => {
      calls.push('initialize');
      return { ok: true, reseeded: false };
    });
    hydrateData.mockImplementation(async () => {
      calls.push('hydrate');
    });

    await expect(initializeDemoData()).resolves.toBeNull();
    expect(calls).toEqual(['initialize', 'hydrate']);
  });

  it('returns initialization errors without hydrating partial storage', async () => {
    initializeDatabase.mockResolvedValue({ ok: false, reseeded: false, error: 'Storage unavailable' });

    await expect(initializeDemoData()).resolves.toBe('Storage unavailable');
    expect(hydrateData).not.toHaveBeenCalled();
  });

  it('converts an initialization rejection into a surfaced startup error', async () => {
    initializeDatabase.mockRejectedValue(new Error('Open failed'));

    await expect(initializeDemoData()).resolves.toBe('Open failed');
    expect(hydrateData).not.toHaveBeenCalled();
  });

  it('surfaces hydration failures to the bootstrap caller', async () => {
    initializeDatabase.mockResolvedValue({ ok: true, reseeded: false });
    hydrateData.mockRejectedValue(new Error('Read failed'));

    await expect(initializeDemoData()).resolves.toBe('Read failed');
  });
});
