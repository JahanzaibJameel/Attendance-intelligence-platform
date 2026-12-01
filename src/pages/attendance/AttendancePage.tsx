import React, { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Save, CheckCheck, CalendarDays, FileEdit } from 'lucide-react';
import { AnimatedFade, AnimatedSlideUp } from '../../components/ui/animations';
import { toast } from 'sonner';
import { demoData, getDemoDataSnapshot, type AttendanceCorrection } from '../../services/demoData';
import { summarizeAttendance } from '../../services/queryUtils';
import type { AttendanceStatus, Student } from '../../types';
import { demoQueryKeys, useDemoDataMutation, useDemoDataQuery } from '../../hooks/useDemoData';
import { QueryErrorState } from '../../components/ui/QueryErrorState';
import { LoadingState } from '../../components/ui/LoadingStates';

const STATUSES: AttendanceStatus[] = ['present', 'absent', 'late', 'excused'];
const statusLabel: Record<string, string> = { present: 'Present', absent: 'Absent', late: 'Late', excused: 'Excused' };

const activeBtn = (on: boolean) =>
  on
    ? 'bg-primary-600 text-white border-primary-600'
    : 'bg-white dark:bg-gray-800 text-gray-700 dark:text-gray-300 border-gray-300 dark:border-gray-600';

interface Row {
  student: Student;
  status: AttendanceStatus;
}

const AttendancePage: React.FC = () => {
  const { classes } = getDemoDataSnapshot();
  const [params, setParams] = useSearchParams();
  const initialClass = params.get('class') ?? (classes[0]?.id ?? '');
  const [classId, setClassId] = useState(initialClass);
  const [date, setDate] = useState(() => new Date().toISOString().split('T')[0]);
  const registerQuery = useDemoDataQuery(
    demoQueryKeys.register(classId, date),
    () => classId ? demoData.getRegister(classId, date) : Promise.resolve(null),
  );
  const correctionsQuery = useDemoDataQuery(demoQueryKeys.corrections, () => demoData.listCorrections());
  const [rowsDraft, setRowsDraft] = useState<Row[] | null>(null);
  const rows = rowsDraft ?? registerQuery.data ?? null;
  const [correcting, setCorrecting] = useState<string | null>(null);
  const [corrStatus, setCorrStatus] = useState<AttendanceStatus>('present');
  const [corrReason, setCorrReason] = useState('');
  const [corrError, setCorrError] = useState('');
  const corrections: AttendanceCorrection[] = correctionsQuery.data ?? [];
  const loadError = registerQuery.error ?? correctionsQuery.error;
  const saveRegisterMutation = useDemoDataMutation(
    ({ classId: targetClassId, date: targetDate, entries }: {
      classId: string;
      date: string;
      entries: Array<{ studentId: string; status: AttendanceStatus }>;
    }) => demoData.saveRegister(targetClassId, targetDate, entries),
    [demoQueryKeys.register(classId, date), demoQueryKeys.analyticsRoot, demoQueryKeys.dashboard],
  );
  const correctAttendanceMutation = useDemoDataMutation(
    ({ studentId, status, reason }: {
      studentId: string;
      status: AttendanceStatus;
      reason: string;
    }) => demoData.correctAttendance(classId, date, studentId, status, reason),
    [demoQueryKeys.register(classId, date), demoQueryKeys.corrections, demoQueryKeys.analyticsRoot, demoQueryKeys.dashboard],
  );

  const onClassChange = (id: string) => {
    setRowsDraft(null);
    setClassId(id);
    const next = new URLSearchParams(params);
    next.set('class', id);
    setParams(next, { replace: true });
  };

  const setStatus = (studentId: string, status: AttendanceStatus) =>
    setRowsDraft((rowsDraft ?? registerQuery.data ?? []).map((r) => (r.student.id === studentId ? { ...r, status } : r)));

  const markAllPresent = () => setRowsDraft((rowsDraft ?? registerQuery.data ?? []).map((r) => ({ ...r, status: 'present' })));

  const summary = useMemo(() => (rows ? summarizeAttendance(rows.map((r) => ({ status: r.status }))) : null), [rows]);

  const applyCorrection = async (studentId: string) => {
    setCorrError('');
    if (!corrReason.trim()) {
      setCorrError('A reason is required for a correction.');
      return;
    }
    try {
      const res = await correctAttendanceMutation.mutateAsync({ studentId, status: corrStatus, reason: corrReason.trim() });
      if (!res.ok) {
        setCorrError(res.error || 'Could not save the correction.');
        return;
      }
      toast.success('Attendance corrected', { description: 'Previous status: ' + (res.reason ?? '—') + '. Demo audit entry recorded (not immutable).' });
      setCorrecting(null);
      setCorrReason('');
      setRowsDraft(null);
    } catch (error) {
      setCorrError(error instanceof Error ? error.message : 'Could not save the correction.');
    }
  };

  const save = async () => {
    if (!rows) return;
    try {
      await saveRegisterMutation.mutateAsync({
        classId,
        date,
        entries: rows.map((r) => ({ studentId: r.student.id, status: r.status })),
      });
      toast.success('Attendance saved', { description: `Register for ${date} persists locally in this browser.` });
    } catch (error) {
      toast.error('Could not save attendance', { description: error instanceof Error ? error.message : 'Please try again.' });
    }
  };

  return (
    <AnimatedFade>
      <div className="p-4 sm:p-6 lg:p-8 space-y-4 sm:space-y-6">
        <AnimatedSlideUp>
          <div>
            <h1 className="text-xl sm:text-2xl font-bold text-gray-900 dark:text-gray-100">Attendance Register</h1>
            <p className="text-sm sm:text-base text-gray-600 dark:text-gray-400 mt-1">Mark and save attendance for a class</p>
          </div>
        </AnimatedSlideUp>

        <AnimatedSlideUp delay={0.05}>
          <div className="flex flex-col sm:flex-row gap-4 items-end bg-white dark:bg-gray-900 rounded-xl p-4 border border-gray-200 dark:border-gray-800">
            <div className="w-full sm:w-64">
              <label htmlFor="att-class" className="block text-sm font-medium text-gray-600 dark:text-gray-400 mb-1">
                Class
              </label>
              <select id="att-class" value={classId} onChange={(e) => onClassChange(e.target.value)} className="w-full px-3 py-2 bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg text-gray-900 dark:text-gray-100">
                {classes.map((c) => (
                  <option key={c.id} value={c.id}>
                    Grade {c.grade}-{c.section}
                  </option>
                ))}
              </select>
            </div>
            <div className="w-full sm:w-48">
              <label htmlFor="att-date" className="block text-sm font-medium text-gray-600 dark:text-gray-400 mb-1 inline-flex items-center gap-1">
                <CalendarDays className="w-4 h-4" aria-hidden="true" /> Date
              </label>
              <input id="att-date" type="date" value={date} onChange={(e) => { setRowsDraft(null); setDate(e.target.value); }} className="w-full px-3 py-2 bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg text-gray-900 dark:text-gray-100" />
            </div>
            <div className="flex items-center gap-2 sm:ml-auto">
              <button onClick={markAllPresent} className="px-3 py-2 text-sm border border-gray-300 dark:border-gray-600 rounded-lg text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800 inline-flex items-center gap-2">
                <CheckCheck className="w-4 h-4" aria-hidden="true" /> Mark all present
              </button>
              <button onClick={save} disabled={!rows || saveRegisterMutation.isPending} className="px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 disabled:opacity-50 inline-flex items-center gap-2">
                <Save className="w-4 h-4" aria-hidden="true" /> {saveRegisterMutation.isPending ? 'Saving…' : 'Save attendance'}
              </button>
            </div>
          </div>
        </AnimatedSlideUp>

        {summary && (
          <AnimatedSlideUp delay={0.1}>
            <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl p-4 sm:p-6">
              <div className="flex items-center justify-between mb-2">
                <h2 className="text-sm font-medium text-gray-600 dark:text-gray-400">Attendance rate ({summary.marked} marked)</h2>
                <span className="text-2xl font-bold text-primary-600">{summary.rate}%</span>
              </div>
              <div role="progressbar" aria-label="Attendance rate" aria-valuenow={summary.rate} aria-valuemin={0} aria-valuemax={100} className="w-full h-2 bg-gray-200 dark:bg-gray-600 rounded-full">
                <div className="bg-primary-500 h-2 rounded-full" style={{ width: `${summary.rate}%` }} />
              </div>
              <div className="mt-3 flex flex-wrap gap-2 text-sm">
                {(['present', 'late', 'absent', 'excused'] as const).map((s) => (
                  <span key={s} className="px-2 py-1 rounded-full bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300">
                    {statusLabel[s]}: {summary[s]}
                  </span>
                ))}
              </div>
            </div>
          </AnimatedSlideUp>
        )}

        <AnimatedSlideUp delay={0.15}>
          <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-lg overflow-hidden">
            {loadError && (
              <QueryErrorState
                error={loadError}
                onRetry={() => { void Promise.all([registerQuery.refetch(), correctionsQuery.refetch()]); }}
                isRetrying={registerQuery.isFetching || correctionsQuery.isFetching}
                className="m-4"
              />
            )}
            {registerQuery.isLoading && <LoadingState message="Loading attendance register…" className="p-12" />}
            {!registerQuery.isLoading && rows === null && (
              <div className="p-12 text-center text-gray-600 dark:text-gray-400">Select a class to load its register.</div>
            )}
            {!registerQuery.isLoading && rows !== null && rows.length === 0 && (
              <div className="p-12 text-center text-gray-600 dark:text-gray-400">No students in this class.</div>
            )}
            {!registerQuery.isLoading && rows !== null && rows.length > 0 && (
              <ul className="divide-y divide-gray-200 dark:divide-gray-800">
                {rows.map((r) => (
                  <li key={r.student.id} className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-8 h-8 bg-primary-600 rounded-full flex items-center justify-center text-white text-xs font-bold">
                        {r.student.name.split(' ').map((n) => n[0]).join('')}
                      </div>
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-gray-900 dark:text-gray-100 truncate">{r.student.name}</p>
                        <p className="text-xs text-gray-600 dark:text-gray-400 truncate">{r.student.rollNumber}</p>
                      </div>
                    </div>
                    <div className="flex flex-col items-stretch sm:items-end gap-2">
                      <div role="group" aria-label={`Attendance status for ${r.student.name}`} className="flex items-center gap-1 sm:gap-2">
                        {STATUSES.map((s) => (
                          <button
                            key={s}
                            aria-pressed={r.status === s}
                            onClick={() => setStatus(r.student.id, s)}
                            className={`px-3 py-1.5 text-xs sm:text-sm font-medium rounded-lg border transition-colors ${activeBtn(r.status === s)}`}
                          >
                            {statusLabel[s]}
                          </button>
                        ))}
                        <button
                          onClick={() => { setCorrecting(correcting === r.student.id ? null : r.student.id); setCorrStatus(r.status); setCorrReason(''); setCorrError(''); }}
                          aria-expanded={correcting === r.student.id}
                          className="px-3 py-1.5 text-xs font-medium rounded-lg border border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800 inline-flex items-center gap-1"
                        >
                          <FileEdit className="w-4 h-4" aria-hidden="true" /> Correct
                        </button>
                      </div>

                      {correcting === r.student.id && (
                        <div className="w-full sm:w-96 p-3 rounded-lg bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700">
                          <p className="text-sm font-medium text-gray-900 dark:text-gray-100 mb-2">Correct {r.student.name}'s record ({date})</p>
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                            <div>
                              <label htmlFor={`corr-status-${r.student.id}`} className="block text-xs text-gray-600 dark:text-gray-400 mb-1">New status</label>
                              <select id={`corr-status-${r.student.id}`} value={corrStatus} onChange={(e) => setCorrStatus(e.target.value as AttendanceStatus)} className="w-full px-3 py-2 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg text-gray-900 dark:text-gray-100">
                                {STATUSES.map((s) => (
                                  <option key={s} value={s}>{statusLabel[s]}</option>
                                ))}
                              </select>
                            </div>
                            <div>
                              <label htmlFor={`corr-reason-${r.student.id}`} className="block text-xs text-gray-600 dark:text-gray-400 mb-1">Reason</label>
                              <input id={`corr-reason-${r.student.id}`} value={corrReason} onChange={(e) => setCorrReason(e.target.value)} placeholder="e.g. Medical note" className="w-full px-3 py-2 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg text-gray-900 dark:text-gray-100" />
                            </div>
                          </div>
                          {corrError && <p role="alert" className="mt-2 text-xs text-danger-600 dark:text-danger-400">{corrError}</p>}
                          <div className="flex items-center gap-2 mt-3">
                            <button onClick={() => applyCorrection(r.student.id)} className="px-3 py-1.5 text-sm bg-primary-600 text-white rounded-lg hover:bg-primary-700">Save correction</button>
                            <button onClick={() => setCorrecting(null)} className="px-3 py-1.5 text-sm border border-gray-300 dark:border-gray-600 rounded-lg text-gray-700 dark:text-gray-300">Cancel</button>
                          </div>
                        </div>
                      )}
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </AnimatedSlideUp>

        {/* Demo audit trail for corrections (client-side, not immutable/secured) */}
        <AnimatedSlideUp delay={0.2}>
          <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-lg p-4 sm:p-6">
            <h2 className="text-base sm:text-lg font-semibold text-gray-900 dark:text-gray-100 mb-2">Recent corrections</h2>
            <p className="text-xs text-gray-600 dark:text-gray-400 mb-3">
              Client-side demo audit — not an immutable, server-verified trail.
            </p>
            {corrections.length === 0 ? (
              <p className="text-sm text-gray-600 dark:text-gray-400">No corrections yet.</p>
            ) : (
              <ul className="divide-y divide-gray-200 dark:divide-gray-800">
                {corrections.slice(0, 8).map((c) => (
                  <li key={c.id} className="flex flex-col sm:flex-row sm:items-center justify-between py-2 text-sm">
                    <span className="text-gray-900 dark:text-gray-100">{c.date} · {c.newStatus} (was {c.previousStatus})</span>
                    <span className="text-gray-600 dark:text-gray-400">"{c.reason}"</span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </AnimatedSlideUp>
      </div>
    </AnimatedFade>
  );
};

export default AttendancePage;
