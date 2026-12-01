import React, { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { CalendarDays, Plus, Pencil, Trash2 } from 'lucide-react';
import { AnimatedFade, AnimatedSlideUp } from '../../components/ui/animations';
import { toast } from 'sonner';
import { demoData, getDemoDataSnapshot, type TimetableEntry } from '../../services/demoData';
import { AccessibleDialog } from '../../components/ui/AccessibleDialog';
import { demoQueryKeys, useDemoDataMutation, useDemoDataQuery } from '../../hooks/useDemoData';
import { QueryErrorState } from '../../components/ui/QueryErrorState';
import { LoadingState } from '../../components/ui/LoadingStates';

const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'];

const emptyEntry: TimetableEntry = { id: '', classId: '', subjectId: '', teacherId: '', day: 'Monday', start: '08:00', end: '09:00', room: '' };

const TimetablePage: React.FC = () => {
  const { classes, subjects, teachers } = getDemoDataSnapshot();
  const [params] = useSearchParams();
  const [mode, setMode] = useState<'class' | 'teacher'>(params.get('teacher') ? 'teacher' : 'class');
  const [classId, setClassId] = useState(() => params.get('class') ?? classes[0]?.id ?? '');
  const [teacherId, setTeacherId] = useState(() => params.get('teacher') ?? teachers[0]?.id ?? '');

  const timetableQuery = useDemoDataQuery(
    demoQueryKeys.timetable(mode, mode === 'class' ? classId : teacherId),
    () => mode === 'class'
      ? classId ? demoData.timetable(classId) : Promise.resolve([])
      : demoData.listTimetable().then((items) => items.filter((item) => item.teacherId === teacherId)),
  );
  const entries = timetableQuery.data ?? [];
  const saveTimetableMutation = useDemoDataMutation(
    ({ id, value }: { id: string | null; value: TimetableEntry }) => id ? demoData.updateTimetableEntry(id, value) : demoData.addTimetableEntry(value),
    [demoQueryKeys.timetableRoot],
  );
  const deleteTimetableMutation = useDemoDataMutation((id: string) => demoData.deleteTimetableEntry(id), [demoQueryKeys.timetableRoot]);
  const [editing, setEditing] = useState<string | null>(null);
  const [draft, setDraft] = useState<TimetableEntry>(emptyEntry);
  const [error, setError] = useState('');
  const [pendingDelete, setPendingDelete] = useState<TimetableEntry | null>(null);
  const [displayMode, setDisplayMode] = useState<'list' | 'week'>('week');

  const subjectName = (id: string) => subjects.find((s) => s.id === id)?.name ?? '—';
  const teacherName = (id: string) => teachers.find((t) => t.id === id)?.name ?? '—';
  const contextLabel = (t: TimetableEntry) => (mode === 'class' ? teacherName(t.teacherId) : classes.find((c) => c.id === t.classId)?.name ? `Grade ${classes.find((c) => c.id === t.classId)!.grade}-${classes.find((c) => c.id === t.classId)!.section}` : '—');

  const startNew = () => {
    setError('');
    const classForNew = mode === 'class' ? classId : (classes[0]?.id ?? '');
    const defaultSubject = subjects.find((s) => s.classId === classForNew) ?? subjects[0];
    setDraft({ ...emptyEntry, classId: classForNew, teacherId: mode === 'teacher' ? teacherId : (teachers[0]?.id ?? ''), subjectId: defaultSubject?.id ?? '' });
    setEditing('new');
  };
  const startEdit = (t: TimetableEntry) => { setError(''); setDraft(t); setEditing(t.id); };

  const save = async () => {
    setError('');
    try {
      const res = await saveTimetableMutation.mutateAsync({ id: editing === 'new' ? null : editing, value: draft });
      if (!res.ok) { setError(res.error || 'Could not save'); return; }
      toast.success('Timetable updated', { description: 'Changes persist locally in this browser.' });
      setEditing(null);
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : 'Could not save');
    }
  };
  const remove = async () => {
    if (!pendingDelete) return;
    try {
      await deleteTimetableMutation.mutateAsync(pendingDelete.id);
      toast.success('Lesson removed');
      setPendingDelete(null);
    } catch (deleteError) {
      toast.error('Could not remove lesson', { description: deleteError instanceof Error ? deleteError.message : 'Please try again.' });
    }
  };

  return (
    <AnimatedFade>
      <div className="p-4 sm:p-6 lg:p-8 space-y-4 sm:space-y-6">
        <AnimatedSlideUp>
          <div>
            <h1 className="text-xl sm:text-2xl font-bold text-gray-900 dark:text-gray-100">Timetable</h1>
            <p className="text-sm sm:text-base text-gray-600 dark:text-gray-400 mt-1">Weekly schedule by class or teacher (browser-persistent demo)</p>
          </div>
        </AnimatedSlideUp>

        <div className="flex flex-col sm:flex-row gap-3 items-end bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl p-4">
          <div>
            <label htmlFor="tt-mode" className="block text-sm font-medium text-gray-600 dark:text-gray-400 mb-1">View</label>
            <select id="tt-mode" value={mode} onChange={(e) => setMode(e.target.value as 'class' | 'teacher')} className="px-3 py-2 bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg text-gray-900 dark:text-gray-100">
              <option value="class">By class</option>
              <option value="teacher">By teacher</option>
            </select>
          </div>
          {mode === 'class' ? (
            <div className="flex-1">
              <label htmlFor="tt-class" className="block text-sm font-medium text-gray-600 dark:text-gray-400 mb-1">Class</label>
              <select id="tt-class" value={classId} onChange={(e) => setClassId(e.target.value)} className="w-full px-3 py-2 bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg text-gray-900 dark:text-gray-100">
                {classes.map((c) => (
                  <option key={c.id} value={c.id}>Grade {c.grade}-{c.section}</option>
                ))}
              </select>
            </div>
          ) : (
            <div className="flex-1">
              <label htmlFor="tt-teacher" className="block text-sm font-medium text-gray-600 dark:text-gray-400 mb-1">Teacher</label>
              <select id="tt-teacher" value={teacherId} onChange={(e) => setTeacherId(e.target.value)} className="w-full px-3 py-2 bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg text-gray-900 dark:text-gray-100">
                {teachers.map((t) => (
                  <option key={t.id} value={t.id}>{t.name}</option>
                ))}
              </select>
            </div>
          )}
          <div>
            <label htmlFor="tt-display" className="block text-sm font-medium text-gray-600 dark:text-gray-400 mb-1">Layout</label>
            <select id="tt-display" value={displayMode} onChange={(event) => setDisplayMode(event.target.value as 'list' | 'week')} className="px-3 py-2 bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg text-gray-900 dark:text-gray-100">
              <option value="week">Week grid</option>
              <option value="list">List</option>
            </select>
          </div>
          <button onClick={startNew} className="px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 inline-flex items-center gap-2">
            <Plus className="w-4 h-4" aria-hidden="true" /> Add lesson
          </button>
        </div>

        {editing && (
          <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl p-4 sm:p-6">
            <h2 className="text-base font-semibold text-gray-900 dark:text-gray-100 mb-3">{editing === 'new' ? 'New lesson' : 'Edit lesson'}</h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <div>
                <label htmlFor="tt-e-class" className="block text-xs text-gray-600 dark:text-gray-400 mb-1">Class</label>
                <select id="tt-e-class" value={draft.classId} onChange={(e) => setDraft({ ...draft, classId: e.target.value })} className="w-full px-3 py-2 bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg text-gray-900 dark:text-gray-100">
                  {classes.map((c) => (<option key={c.id} value={c.id}>Grade {c.grade}-{c.section}</option>))}
                </select>
              </div>
              <div>
                <label htmlFor="tt-e-subject" className="block text-xs text-gray-600 dark:text-gray-400 mb-1">Subject</label>
                <select id="tt-e-subject" value={draft.subjectId} onChange={(e) => setDraft({ ...draft, subjectId: e.target.value })} className="w-full px-3 py-2 bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg text-gray-900 dark:text-gray-100">
                  {subjects.map((s) => (<option key={s.id} value={s.id}>{s.name}</option>))}
                </select>
              </div>
              <div>
                <label htmlFor="tt-e-teacher" className="block text-xs text-gray-600 dark:text-gray-400 mb-1">Teacher</label>
                <select id="tt-e-teacher" value={draft.teacherId} onChange={(e) => setDraft({ ...draft, teacherId: e.target.value })} className="w-full px-3 py-2 bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg text-gray-900 dark:text-gray-100">
                  {teachers.map((t) => (<option key={t.id} value={t.id}>{t.name}</option>))}
                </select>
              </div>
              <div>
                <label htmlFor="tt-e-day" className="block text-xs text-gray-600 dark:text-gray-400 mb-1">Day</label>
                <select id="tt-e-day" value={draft.day} onChange={(e) => setDraft({ ...draft, day: e.target.value })} className="w-full px-3 py-2 bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg text-gray-900 dark:text-gray-100">
                  {DAYS.map((d) => (<option key={d} value={d}>{d}</option>))}
                </select>
              </div>
              <div>
                <label htmlFor="tt-e-start" className="block text-xs text-gray-600 dark:text-gray-400 mb-1">Start</label>
                <input id="tt-e-start" type="time" value={draft.start} onChange={(e) => setDraft({ ...draft, start: e.target.value })} className="w-full px-3 py-2 bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg text-gray-900 dark:text-gray-100" />
              </div>
              <div>
                <label htmlFor="tt-e-end" className="block text-xs text-gray-600 dark:text-gray-400 mb-1">End</label>
                <input id="tt-e-end" type="time" value={draft.end} onChange={(e) => setDraft({ ...draft, end: e.target.value })} className="w-full px-3 py-2 bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg text-gray-900 dark:text-gray-100" />
              </div>
              <div>
                <label htmlFor="tt-e-room" className="block text-xs text-gray-600 dark:text-gray-400 mb-1">Room</label>
                <input id="tt-e-room" value={draft.room} onChange={(e) => setDraft({ ...draft, room: e.target.value })} className="w-full px-3 py-2 bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg text-gray-900 dark:text-gray-100" />
              </div>
            </div>
            {error && <p role="alert" className="mt-3 text-sm text-danger-600 dark:text-danger-400">{error}</p>}
            <div className="flex items-center gap-2 mt-3">
              <button onClick={save} className="px-3 py-1.5 text-sm bg-primary-600 text-white rounded-lg hover:bg-primary-700">Save</button>
              <button onClick={() => setEditing(null)} className="px-3 py-1.5 text-sm border border-gray-300 dark:border-gray-600 rounded-lg text-gray-700 dark:text-gray-300">Cancel</button>
            </div>
          </div>
        )}

        <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-lg overflow-hidden">
          {timetableQuery.isLoading && <LoadingState message="Loading timetable…" className="p-12" />}
          {timetableQuery.error && <QueryErrorState error={timetableQuery.error} onRetry={() => { void timetableQuery.refetch(); }} isRetrying={timetableQuery.isFetching} className="m-4" />}
          {!timetableQuery.isLoading && !timetableQuery.error && entries.length === 0 && (
            <div className="p-12 text-center text-gray-600 dark:text-gray-400">
              <CalendarDays className="w-10 h-10 mx-auto mb-3 text-gray-400" aria-hidden="true" />
              No scheduled periods.
            </div>
          )}
          {!timetableQuery.isLoading && !timetableQuery.error && entries.length > 0 && (
            <React.Fragment>
            {displayMode === 'week' ? (
              <div className="overflow-x-auto p-3 sm:p-4">
                <div className="min-w-[760px]">
                  <div className="grid grid-cols-[72px_repeat(5,minmax(128px,1fr))] gap-px overflow-hidden rounded-lg border border-gray-200 bg-gray-200 dark:border-gray-700 dark:bg-gray-700">
                    <div className="bg-gray-50 p-2 text-xs font-semibold text-gray-600 dark:bg-gray-800 dark:text-gray-400">Time</div>
                    {DAYS.map((day) => (
                      <div key={day} className="bg-gray-50 p-2 text-center text-xs font-semibold text-gray-700 dark:bg-gray-800 dark:text-gray-300">{day.slice(0, 3)}</div>
                    ))}
                    {['08:00', '09:00', '10:00', '11:00', '12:00', '13:00', '14:00', '15:00'].map((time) => (
                      <React.Fragment key={time}>
                        <div className="min-h-24 bg-white p-2 text-xs text-gray-500 dark:bg-gray-900 dark:text-gray-400">{time}</div>
                        {DAYS.map((day) => {
                          const lessons = entries.filter((entry) => entry.day === day && entry.start === time);
                          return (
                            <div key={`${day}-${time}`} className="min-h-24 bg-white p-1.5 dark:bg-gray-900">
                              {lessons.map((lesson) => (
                                <button
                                  type="button"
                                  key={lesson.id}
                                  onClick={() => startEdit(lesson)}
                                  className="w-full rounded-lg border border-primary-200 bg-primary-50 p-2 text-left text-xs text-primary-900 hover:bg-primary-100 dark:border-primary-900 dark:bg-primary-950/30 dark:text-primary-200 dark:hover:bg-primary-900/40"
                                  aria-label={`Edit ${subjectName(lesson.subjectId)} ${lesson.start} to ${lesson.end} on ${lesson.day}`}
                                >
                                  <span className="block font-semibold">{subjectName(lesson.subjectId)}</span>
                                  <span className="block text-[11px]">{lesson.start}–{lesson.end}</span>
                                  <span className="block truncate text-[11px]">{lesson.room || contextLabel(lesson)}</span>
                                </button>
                              ))}
                            </div>
                          );
                        })}
                      </React.Fragment>
                    ))}
                  </div>
                </div>
              </div>
            ) : (
            <React.Fragment>
            <div className="hidden overflow-x-auto md:block">
              <table className="min-w-full">
                <thead className="bg-gray-50 dark:bg-gray-800">
                  <tr>
                    {['Day', 'Start', 'End', 'Room', 'Subject', mode === 'teacher' ? 'Class' : 'Teacher', 'Actions'].map((h) => (
                      <th key={h} className="px-3 sm:px-6 py-3 text-left text-xs font-medium text-gray-600 dark:text-gray-400 uppercase tracking-wider">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200 dark:divide-gray-800">
                  {entries.map((t) => (
                    <tr key={t.id} className="hover:bg-gray-50 dark:hover:bg-gray-800">
                      <td className="px-3 sm:px-6 py-4 text-sm text-gray-900 dark:text-gray-100">{t.day}</td>
                      <td className="px-3 sm:px-6 py-4 text-sm text-gray-900 dark:text-gray-100">{t.start}</td>
                      <td className="px-3 sm:px-6 py-4 text-sm text-gray-900 dark:text-gray-100">{t.end}</td>
                      <td className="px-3 sm:px-6 py-4 text-sm text-gray-900 dark:text-gray-100">{t.room}</td>
                      <td className="px-3 sm:px-6 py-4 text-sm text-gray-900 dark:text-gray-100">{subjectName(t.subjectId)}</td>
                      <td className="px-3 sm:px-6 py-4 text-sm text-gray-900 dark:text-gray-100">{contextLabel(t)}</td>
                      <td className="px-3 sm:px-6 py-4">
                        <div className="flex items-center gap-2">
                          <button onClick={() => startEdit(t)} className="p-1.5 text-gray-600 dark:text-gray-400 hover:text-gray-900" aria-label={`Edit lesson`}><Pencil className="w-4 h-4" /></button>
                          <button onClick={() => setPendingDelete(t)} className="p-1.5 text-gray-600 dark:text-gray-400 hover:text-danger-600" aria-label={`Delete lesson`}><Trash2 className="w-4 h-4" /></button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="divide-y divide-gray-200 dark:divide-gray-800 md:hidden">
              {entries.map((t) => (
                <article key={t.id} className="space-y-3 p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <h2 className="font-semibold text-gray-900 dark:text-gray-100">{subjectName(t.subjectId)}</h2>
                      <p className="text-sm text-gray-600 dark:text-gray-400">{t.day} · {t.start}–{t.end}</p>
                    </div>
                    <div className="flex gap-1">
                      <button onClick={() => startEdit(t)} className="p-2 text-gray-600 dark:text-gray-400" aria-label={`Edit ${subjectName(t.subjectId)} lesson`}><Pencil className="h-4 w-4" /></button>
                      <button onClick={() => setPendingDelete(t)} className="p-2 text-danger-600" aria-label={`Delete ${subjectName(t.subjectId)} lesson`}><Trash2 className="h-4 w-4" /></button>
                    </div>
                  </div>
                  <dl className="grid grid-cols-2 gap-3 text-sm">
                    <div><dt className="text-xs text-gray-500">Room</dt><dd className="text-gray-900 dark:text-gray-100">{t.room || 'Not set'}</dd></div>
                    <div><dt className="text-xs text-gray-500">{mode === 'teacher' ? 'Class' : 'Teacher'}</dt><dd className="text-gray-900 dark:text-gray-100">{contextLabel(t)}</dd></div>
                  </dl>
                </article>
              ))}
            </div>
            </React.Fragment>
            )}
            </React.Fragment>
          )}
        </div>
      </div>
      {pendingDelete && (
        <AccessibleDialog title="Delete lesson?" description={`${pendingDelete.day}, ${pendingDelete.start}–${pendingDelete.end}. This removes the timetable entry from this browser.`} onClose={() => setPendingDelete(null)}>
          <div className="flex justify-end gap-2">
            <button onClick={() => setPendingDelete(null)} className="rounded-lg border border-gray-300 px-4 py-2 text-sm text-gray-700 dark:border-gray-600 dark:text-gray-300">Cancel</button>
            <button onClick={() => void remove()} className="rounded-lg bg-danger-600 px-4 py-2 text-sm font-medium text-white hover:bg-danger-700">Delete lesson</button>
          </div>
        </AccessibleDialog>
      )}
    </AnimatedFade>
  );
};

export default TimetablePage;
