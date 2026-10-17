import React, { useEffect, useCallback, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { CalendarDays, Plus, Pencil, Trash2 } from 'lucide-react';
import { AnimatedFade, AnimatedSlideUp } from '../../components/ui/animations';
import { toast } from 'sonner';
import { demoData, allClasses, allSubjects, allTeachers, type TimetableEntry } from '../../services/demoData';

const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'];

const emptyEntry: TimetableEntry = { id: '', classId: '', subjectId: '', teacherId: '', day: 'Monday', start: '08:00', end: '09:00', room: '' };

const TimetablePage: React.FC = () => {
  const [params] = useSearchParams();
  const [mode, setMode] = useState<'class' | 'teacher'>(params.get('teacher') ? 'teacher' : 'class');
  const [classId, setClassId] = useState(() => params.get('class') ?? allClasses[0]?.id ?? '');
  const [teacherId, setTeacherId] = useState(() => params.get('teacher') ?? allTeachers[0]?.id ?? '');

  const [entries, setEntries] = useState<TimetableEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState<string | null>(null);
  const [draft, setDraft] = useState<TimetableEntry>(emptyEntry);
  const [error, setError] = useState('');

  const refresh = useCallback(() => {
    let active = true;
    const load = async () => {
      const list = mode === 'class' ? await demoData.timetable(classId) : (await demoData.listTimetable()).filter((t) => t.teacherId === teacherId);
      if (active) { setEntries(list); setLoading(false); }
    };
    load();
    return () => { active = false; };
  }, [mode, classId, teacherId]);
  useEffect(() => refresh(), [refresh]);

  const subjectName = (id: string) => allSubjects.find((s) => s.id === id)?.name ?? '—';
  const teacherName = (id: string) => allTeachers.find((t) => t.id === id)?.name ?? '—';
  const contextLabel = (t: TimetableEntry) => (mode === 'class' ? teacherName(t.teacherId) : allClasses.find((c) => c.id === t.classId)?.name ? `Grade ${allClasses.find((c) => c.id === t.classId)!.grade}-${allClasses.find((c) => c.id === t.classId)!.section}` : '—');

  const startNew = () => {
    setError('');
    const classForNew = mode === 'class' ? classId : (allClasses[0]?.id ?? '');
    const defaultSubject = allSubjects.find((s) => s.classId === classForNew) ?? allSubjects[0];
    setDraft({ ...emptyEntry, classId: classForNew, teacherId: mode === 'teacher' ? teacherId : (allTeachers[0]?.id ?? ''), subjectId: defaultSubject?.id ?? '' });
    setEditing('new');
  };
  const startEdit = (t: TimetableEntry) => { setError(''); setDraft(t); setEditing(t.id); };

  const save = async () => {
    setError('');
    const res = editing === 'new' ? await demoData.addTimetableEntry(draft) : await demoData.updateTimetableEntry(editing as string, draft);
    if (!res.ok) { setError(res.error || 'Could not save'); return; }
    toast.success('Timetable updated', { description: 'Demo session only.' });
    setEditing(null);
    refresh();
  };
  const remove = async (id: string) => {
    await demoData.deleteTimetableEntry(id);
    toast.success('Lesson removed');
    refresh();
  };

  return (
    <AnimatedFade>
      <div className="p-4 sm:p-6 lg:p-8 space-y-4 sm:space-y-6">
        <AnimatedSlideUp>
          <div>
            <h1 className="text-xl sm:text-2xl font-bold text-gray-900 dark:text-gray-100">Timetable</h1>
            <p className="text-sm sm:text-base text-gray-600 dark:text-gray-400 mt-1">Weekly schedule by class or teacher (demo session)</p>
          </div>
        </AnimatedSlideUp>

        <div className="flex flex-col sm:flex-row gap-3 items-end bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl p-4">
          <div>
            <label htmlFor="tt-mode" className="block text-sm font-medium text-gray-600 dark:text-gray-400 mb-1">View</label>
            <select id="tt-mode" value={mode} onChange={(e) => { setLoading(true); setMode(e.target.value as 'class' | 'teacher'); }} className="px-3 py-2 bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg text-gray-900 dark:text-gray-100">
              <option value="class">By class</option>
              <option value="teacher">By teacher</option>
            </select>
          </div>
          {mode === 'class' ? (
            <div className="flex-1">
              <label htmlFor="tt-class" className="block text-sm font-medium text-gray-600 dark:text-gray-400 mb-1">Class</label>
              <select id="tt-class" value={classId} onChange={(e) => { setLoading(true); setClassId(e.target.value); }} className="w-full px-3 py-2 bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg text-gray-900 dark:text-gray-100">
                {allClasses.map((c) => (
                  <option key={c.id} value={c.id}>Grade {c.grade}-{c.section}</option>
                ))}
              </select>
            </div>
          ) : (
            <div className="flex-1">
              <label htmlFor="tt-teacher" className="block text-sm font-medium text-gray-600 dark:text-gray-400 mb-1">Teacher</label>
              <select id="tt-teacher" value={teacherId} onChange={(e) => { setLoading(true); setTeacherId(e.target.value); }} className="w-full px-3 py-2 bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg text-gray-900 dark:text-gray-100">
                {allTeachers.map((t) => (
                  <option key={t.id} value={t.id}>{t.name}</option>
                ))}
              </select>
            </div>
          )}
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
                  {allClasses.map((c) => (<option key={c.id} value={c.id}>Grade {c.grade}-{c.section}</option>))}
                </select>
              </div>
              <div>
                <label htmlFor="tt-e-subject" className="block text-xs text-gray-600 dark:text-gray-400 mb-1">Subject</label>
                <select id="tt-e-subject" value={draft.subjectId} onChange={(e) => setDraft({ ...draft, subjectId: e.target.value })} className="w-full px-3 py-2 bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg text-gray-900 dark:text-gray-100">
                  {allSubjects.map((s) => (<option key={s.id} value={s.id}>{s.name}</option>))}
                </select>
              </div>
              <div>
                <label htmlFor="tt-e-teacher" className="block text-xs text-gray-600 dark:text-gray-400 mb-1">Teacher</label>
                <select id="tt-e-teacher" value={draft.teacherId} onChange={(e) => setDraft({ ...draft, teacherId: e.target.value })} className="w-full px-3 py-2 bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg text-gray-900 dark:text-gray-100">
                  {allTeachers.map((t) => (<option key={t.id} value={t.id}>{t.name}</option>))}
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
          {loading && <div className="p-12 text-center text-gray-600 dark:text-gray-400">Loading timetable…</div>}
          {!loading && entries.length === 0 && (
            <div className="p-12 text-center text-gray-600 dark:text-gray-400">
              <CalendarDays className="w-10 h-10 mx-auto mb-3 text-gray-400" aria-hidden="true" />
              No scheduled periods.
            </div>
          )}
          {!loading && entries.length > 0 && (
            <div className="overflow-x-auto">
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
                          <button onClick={() => remove(t.id)} className="p-1.5 text-gray-600 dark:text-gray-400 hover:text-danger-600" aria-label={`Delete lesson`}><Trash2 className="w-4 h-4" /></button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </AnimatedFade>
  );
};

export default TimetablePage;
