import React, { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { ClipboardCheck, Plus } from 'lucide-react';
import { toast } from 'sonner';
import { AnimatedFade } from '../../components/ui/animations';
import { demoData } from '../../services/demoData';
import { loadInterventions, saveInterventions, type Intervention, type InterventionStatus } from '../../services/interventions';
import { formatStoredDate } from '../../utils/settingsStore';
import { demoQueryKeys, useDemoDataQuery } from '../../hooks/useDemoData';
import { QueryErrorState } from '../../components/ui/QueryErrorState';
import { LoadingState } from '../../components/ui/LoadingStates';

const today = () => new Date().toISOString().slice(0, 10);

const InterventionsPage: React.FC = () => {
  const [params] = useSearchParams();
  const alertsQuery = useDemoDataQuery(demoQueryKeys.alerts, () => demoData.listAlerts());
  const alerts = alertsQuery.data ?? [];
  const [storedInterventions] = useState(loadInterventions);
  const [items, setItems] = useState<Intervention[]>(storedInterventions.items);
  const [alertId, setAlertId] = useState('');
  const [note, setNote] = useState('');
  const [owner, setOwner] = useState('');
  const [dueDate, setDueDate] = useState('');
  const [error, setError] = useState(storedInterventions.error ?? '');
  const [draggedId, setDraggedId] = useState<string | null>(null);
  const studentId = params.get('studentId');
  const requestedAlert = params.get('alert');
  const suggestedAlert = alerts.find((alert) => alert.studentId === studentId || alert.id === requestedAlert);
  const selectedAlertId = alertId || suggestedAlert?.id || (studentId ? '' : alerts[0]?.id ?? '');

  const persist = (next: Intervention[]) => {
    try {
      saveInterventions(next);
      setItems(next);
      setError('');
      return true;
    } catch (saveError) {
      setError(saveError instanceof Error ? `Could not save intervention: ${saveError.message}` : 'Could not save intervention.');
      return false;
    }
  };

  const add = (event: React.FormEvent) => {
    event.preventDefault();
    const alert = alerts.find((item) => item.id === selectedAlertId);
    if (!alert) {
      setError('Select an alert to link to this intervention.');
      return;
    }
    if (!note.trim()) {
      setError('A follow-up note is required.');
      return;
    }
    if (dueDate && dueDate < today()) {
      setError('Due date cannot be in the past.');
      return;
    }
    const intervention: Intervention = {
      id: `intervention_${Date.now()}`,
      alertId: alert.id,
      studentId: alert.studentId ?? '',
      studentName: alert.evidence.className ? alert.title.split(' — ')[0] : 'Student',
      note: note.trim(),
      owner: owner.trim() || 'Unassigned',
      dueDate,
      status: 'open',
      createdAt: new Date().toISOString(),
    };
    if (persist([intervention, ...items])) {
      setNote('');
      setOwner('');
      setDueDate('');
      toast.success('Intervention added', { description: 'Saved locally in this browser.' });
    }
  };

  const updateStatus = (id: string, status: InterventionStatus) => {
    const next = items.map((item) => item.id === id ? { ...item, status } : item);
    if (persist(next)) toast.success('Intervention updated');
  };

  const columns: Array<{ status: InterventionStatus; title: string; tone: string }> = [
    { status: 'open', title: 'Open', tone: 'border-primary-200 bg-primary-50/40 dark:border-primary-900 dark:bg-primary-950/20' },
    { status: 'in_progress', title: 'In progress', tone: 'border-amber-200 bg-amber-50/40 dark:border-amber-900 dark:bg-amber-950/20' },
    { status: 'resolved', title: 'Resolved', tone: 'border-emerald-200 bg-emerald-50/40 dark:border-emerald-900 dark:bg-emerald-950/20' },
  ];

  return (
    <AnimatedFade>
      <main className="space-y-5 p-4 sm:p-6 lg:p-8">
        <header>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-gray-100">Intervention workspace</h1>
          <p className="mt-1 text-sm text-gray-600 dark:text-gray-400">Track follow-ups for attendance risk alerts. Notes are stored only in this browser.</p>
        </header>
        <form onSubmit={add} className="grid gap-4 rounded-xl border border-gray-200 bg-white p-4 dark:border-gray-800 dark:bg-gray-900 sm:grid-cols-2 lg:grid-cols-5">
          <div className="sm:col-span-2 lg:col-span-2">
            <label htmlFor="intervention-alert" className="mb-1 block text-sm font-medium text-gray-700 dark:text-gray-300">Linked alert</label>
            <select id="intervention-alert" required value={selectedAlertId} onChange={(event) => setAlertId(event.target.value)} className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-gray-900 dark:border-gray-600 dark:bg-gray-800 dark:text-gray-100">
              {alerts.map((alert) => <option key={alert.id} value={alert.id}>{alert.title}</option>)}
            </select>
          </div>
          <div>
            <label htmlFor="intervention-owner" className="mb-1 block text-sm font-medium text-gray-700 dark:text-gray-300">Owner</label>
            <input id="intervention-owner" value={owner} onChange={(event) => setOwner(event.target.value)} placeholder="Optional" className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-gray-900 dark:border-gray-600 dark:bg-gray-800 dark:text-gray-100" />
          </div>
          <div>
            <label htmlFor="intervention-due" className="mb-1 block text-sm font-medium text-gray-700 dark:text-gray-300">Due date</label>
            <input id="intervention-due" type="date" min={today()} value={dueDate} onChange={(event) => setDueDate(event.target.value)} className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-gray-900 dark:border-gray-600 dark:bg-gray-800 dark:text-gray-100" />
          </div>
          <div className="sm:col-span-2 lg:col-span-5">
            <label htmlFor="intervention-note" className="mb-1 block text-sm font-medium text-gray-700 dark:text-gray-300">Follow-up note</label>
            <div className="flex flex-col gap-3 sm:flex-row">
              <textarea id="intervention-note" required rows={2} value={note} onChange={(event) => setNote(event.target.value)} className="min-w-0 flex-1 rounded-lg border border-gray-300 bg-white px-3 py-2 text-gray-900 dark:border-gray-600 dark:bg-gray-800 dark:text-gray-100" />
              <button type="submit" disabled={!alerts.length || alertsQuery.isLoading} className="inline-flex items-center justify-center gap-2 self-start rounded-lg bg-primary-600 px-4 py-2 font-medium text-white hover:bg-primary-700 disabled:opacity-50">
                <Plus className="h-4 w-4" aria-hidden="true" /> Add follow-up
              </button>
            </div>
          </div>
          {error && <p className="sm:col-span-2 lg:col-span-5 text-danger-600 dark:text-danger-400" role="alert">{error}</p>}
          {alertsQuery.error && <QueryErrorState error={alertsQuery.error} onRetry={() => { void alertsQuery.refetch(); }} isRetrying={alertsQuery.isFetching} className="sm:col-span-2 lg:col-span-5" />}
        </form>

        <section aria-labelledby="interventions-list-title" className="space-y-3">
          <h2 id="interventions-list-title" className="text-lg font-semibold text-gray-900 dark:text-gray-100">Follow-ups ({items.length})</h2>
          {alertsQuery.isLoading ? (
            <LoadingState message="Loading alerts…" className="rounded-xl border border-gray-200 bg-white dark:border-gray-800 dark:bg-gray-900" />
          ) : items.length === 0 ? (
            <div className="rounded-xl border border-dashed border-gray-300 p-8 text-center text-gray-600 dark:border-gray-700 dark:text-gray-400">No follow-ups yet. Add one from an active attendance alert.</div>
          ) : (
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
              {columns.map((column) => {
                const columnItems = items.filter((item) => item.status === column.status);
                return (
                  <section
                    key={column.status}
                    aria-label={`${column.title} interventions`}
                    onDragOver={(event) => event.preventDefault()}
                    onDrop={(event) => {
                      event.preventDefault();
                      if (draggedId) {
                        updateStatus(draggedId, column.status);
                        setDraggedId(null);
                      }
                    }}
                    className={`min-h-48 rounded-xl border p-3 ${column.tone}`}
                  >
                    <div className="mb-3 flex items-center justify-between">
                      <h3 className="font-semibold text-gray-900 dark:text-gray-100">{column.title}</h3>
                      <span className="rounded-full bg-white px-2 py-1 text-xs font-medium text-gray-600 dark:bg-gray-800 dark:text-gray-300">{columnItems.length}</span>
                    </div>
                    <div className="space-y-3">
                      {columnItems.length === 0 ? (
                        <p className="rounded-lg border border-dashed border-gray-300 p-4 text-center text-sm text-gray-500 dark:border-gray-700 dark:text-gray-400">Drop a follow-up here</p>
                      ) : columnItems.map((item) => (
                        <article
                          key={item.id}
                          draggable
                          onDragStart={() => setDraggedId(item.id)}
                          onDragEnd={() => setDraggedId(null)}
                          className="cursor-grab rounded-lg border border-gray-200 bg-white p-4 shadow-sm active:cursor-grabbing dark:border-gray-700 dark:bg-gray-900"
                        >
                          <div className="flex gap-3">
                            <ClipboardCheck className="mt-0.5 h-5 w-5 shrink-0 text-primary-600" aria-hidden="true" />
                            <div className="min-w-0">
                              <h4 className="font-semibold text-gray-900 dark:text-gray-100">{item.studentName}</h4>
                              <p className="mt-1 text-sm text-gray-700 dark:text-gray-300">{item.note}</p>
                              <p className="mt-2 text-xs text-gray-600 dark:text-gray-400">Owner: {item.owner} · Due: {item.dueDate ? formatStoredDate(item.dueDate) : 'No date'} · Added {formatStoredDate(new Date(item.createdAt))}</p>
                            </div>
                          </div>
                          <label className="mt-3 block text-xs text-gray-600 dark:text-gray-400">
                            Status
                            <select
                              aria-label={`Status for ${item.studentName} intervention`}
                              value={item.status}
                              onChange={(event) => updateStatus(item.id, event.target.value as InterventionStatus)}
                              className="mt-1 w-full rounded-lg border border-gray-300 bg-white px-2 py-1.5 text-sm text-gray-900 dark:border-gray-600 dark:bg-gray-800 dark:text-gray-100"
                            >
                              <option value="open">Open</option>
                              <option value="in_progress">In progress</option>
                              <option value="resolved">Resolved</option>
                            </select>
                          </label>
                        </article>
                      ))}
                    </div>
                  </section>
                );
              })}
            </div>
          )}
        </section>
      </main>
    </AnimatedFade>
  );
};

export default InterventionsPage;
