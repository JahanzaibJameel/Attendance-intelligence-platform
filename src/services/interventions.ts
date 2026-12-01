export type InterventionStatus = 'open' | 'in_progress' | 'resolved';

export interface Intervention {
  id: string;
  alertId: string;
  studentId: string;
  studentName: string;
  note: string;
  owner: string;
  dueDate: string;
  status: InterventionStatus;
  createdAt: string;
}

const STORAGE_KEY = 'attendance-demo-interventions';

const isIntervention = (value: unknown): value is Intervention => {
  if (!value || typeof value !== 'object') return false;
  const item = value as Record<string, unknown>;
  return typeof item.id === 'string'
    && typeof item.alertId === 'string'
    && typeof item.studentId === 'string'
    && typeof item.studentName === 'string'
    && typeof item.note === 'string'
    && typeof item.owner === 'string'
    && typeof item.dueDate === 'string'
    && ['open', 'in_progress', 'resolved'].includes(String(item.status))
    && typeof item.createdAt === 'string';
};

export function loadInterventions(): { items: Intervention[]; error?: string } {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (!stored) return { items: [] };
    const parsed: unknown = JSON.parse(stored);
    if (!Array.isArray(parsed) || !parsed.every(isIntervention)) {
      return { items: [], error: 'Saved intervention data is invalid. Add a new item to replace it.' };
    }
    return { items: parsed };
  } catch (error) {
    return {
      items: [],
      error: error instanceof Error ? `Could not read saved interventions: ${error.message}` : 'Could not read saved interventions.',
    };
  }
}

export function saveInterventions(items: Intervention[]): void {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
}
