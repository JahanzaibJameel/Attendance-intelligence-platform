import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, BookOpen, Plus, Pencil, Trash2, Check, X } from 'lucide-react';
import { AnimatedFade, AnimatedSlideUp } from '../../components/ui/animations';
import { toast } from 'sonner';
import { demoData, allClasses, allTeachers, type Subject } from '../../services/demoData';

const emptySubject: Subject = { id: '', name: '', code: '', classId: '', teacherId: '' };

const SubjectsPage: React.FC = () => {
  const navigate = useNavigate();
  const [subjects, setSubjects] = useState<Subject[] | null>(null);
  const [query, setQuery] = useState('');
  const [draft, setDraft] = useState<Subject>(emptySubject);
  const [editing, setEditing] = useState<string | null>(null);
  const [error, setError] = useState('');
  const [pendingDelete, setPendingDelete] = useState<string | null>(null);

  const refresh = () => { let active = true; demoData.listSubjects().then((s) => active && setSubjects(s)); return () => { active = false; }; };
  useEffect(() => refresh(), []);

  const classLabel = (id: string) => { const c = allClasses.find((x) => x.id === id); return c ? `Grade ${c.grade}-${c.section}` : id; };
  const teacherName = (id: string) => allTeachers.find((t) => t.id === id)?.name ?? id;

  const visible = useMemo(() => {
    const term = query.trim().toLowerCase();
    return (subjects ?? []).filter((s) => `${s.name} ${s.code}`.toLowerCase().includes(term));
  }, [subjects, query]);

  const save = async () => {
    setError('');
    const res = editing && editing !== 'new' ? await demoData.updateSubject(editing, draft) : await demoData.addSubject({ ...draft, id: `subject_${Date.now()}` });
    if (!res.ok) { setError(res.error || 'Could not save'); return; }
    toast.success(editing && editing !== 'new' ? 'Subject updated' : 'Subject created', { description: 'Demo session only.' });
    setEditing(null);
    setDraft(emptySubject);
    refresh();
  };
  const remove = async (id: string) => {
    const res = await demoData.deleteSubject(id);
    if (!res.ok) { setPendingDelete(null); toast.error(res.error || 'Cannot delete'); return; }
    toast.success('Subject deleted');
    setPendingDelete(null);
    refresh();
  };

  return (
    <AnimatedFade>
      <div className="p-4 sm:p-6 lg:p-8 space-y-4 sm:space-y-6">
        <AnimatedSlideUp>
          <div>
            <h1 className="text-xl sm:text-2xl font-bold text-gray-900 dark:text-gray-100">Subjects</h1>
            <p className="text-sm sm:text-base text-gray-600 dark:text-gray-400 mt-1">Subject catalogue and their class assignments</p>
          </div>
        </AnimatedSlideUp>

        <div className="flex flex-col sm:flex-row gap-3 items-center bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl p-4">
          <div className="relative flex-1 w-full">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" aria-hidden="true" />
            <input type="text" aria-label="Search subjects" placeholder="Search by subject or code..." value={query} onChange={(e) => setQuery(e.target.value)} className="w-full pl-10 pr-4 py-2 bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg text-gray-900 dark:text-gray-100 placeholder-gray-500 dark:placeholder-gray-400 focus:ring-2 focus:ring-primary-500" />
          </div>
          <button onClick={() => { setEditing('new'); setDraft(emptySubject); setError(''); }} className="px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 inline-flex items-center gap-2">
            <Plus className="w-4 h-4" aria-hidden="true" /> Add subject
          </button>
        </div>

        {editing && (
          <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl p-4 sm:p-6">
            <h2 className="text-base font-semibold text-gray-900 dark:text-gray-100 mb-3">{editing === 'new' ? 'New subject' : 'Edit subject'}</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div>
                <label htmlFor="sub-name" className="block text-xs text-gray-600 dark:text-gray-400 mb-1">Name</label>
                <input id="sub-name" value={draft.name} onChange={(e) => setDraft({ ...draft, name: e.target.value })} className="w-full px-3 py-2 bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg text-gray-900 dark:text-gray-100" />
              </div>
              <div>
                <label htmlFor="sub-code" className="block text-xs text-gray-600 dark:text-gray-400 mb-1">Code</label>
                <input id="sub-code" value={draft.code} onChange={(e) => setDraft({ ...draft, code: e.target.value })} className="w-full px-3 py-2 bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg text-gray-900 dark:text-gray-100" />
              </div>
              <div>
                <label htmlFor="sub-class" className="block text-xs text-gray-600 dark:text-gray-400 mb-1">Class</label>
                <select id="sub-class" value={draft.classId} onChange={(e) => setDraft({ ...draft, classId: e.target.value })} className="w-full px-3 py-2 bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg text-gray-900 dark:text-gray-100">
                  <option value="">Select a class</option>
                  {allClasses.map((c) => (<option key={c.id} value={c.id}>Grade {c.grade}-{c.section}</option>))}
                </select>
              </div>
              <div>
                <label htmlFor="sub-teacher" className="block text-xs text-gray-600 dark:text-gray-400 mb-1">Teacher</label>
                <select id="sub-teacher" value={draft.teacherId} onChange={(e) => setDraft({ ...draft, teacherId: e.target.value })} className="w-full px-3 py-2 bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg text-gray-900 dark:text-gray-100">
                  <option value="">Select a teacher</option>
                  {allTeachers.map((t) => (<option key={t.id} value={t.id}>{t.name}</option>))}
                </select>
              </div>
            </div>
            {error && <p role="alert" className="mt-3 text-sm text-danger-600 dark:text-danger-400">{error}</p>}
            <div className="flex items-center gap-2 mt-3">
              <button onClick={save} className="px-3 py-1.5 text-sm bg-primary-600 text-white rounded-lg hover:bg-primary-700 inline-flex items-center gap-1"><Check className="w-4 h-4" aria-hidden="true" /> Save</button>
              <button onClick={() => setEditing(null)} className="px-3 py-1.5 text-sm border border-gray-300 dark:border-gray-600 rounded-lg text-gray-700 dark:text-gray-300 inline-flex items-center gap-1"><X className="w-4 h-4" aria-hidden="true" /> Cancel</button>
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6">
          {subjects === null && Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl p-5 animate-pulse h-32" />
          ))}
          {subjects !== null && visible.map((s) => (
            <div key={s.id} className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl p-5 hover:shadow-lg transition-shadow">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-primary-100 dark:bg-primary-900/20 rounded-lg flex items-center justify-center">
                  <BookOpen className="w-5 h-5 text-primary-600 dark:text-primary-400" aria-hidden="true" />
                </div>
                <div className="min-w-0">
                  <h2 className="text-base font-semibold text-gray-900 dark:text-gray-100 truncate">{s.name}</h2>
                  <p className="text-sm text-gray-600 dark:text-gray-400">{s.code} · {classLabel(s.classId)}</p>
                </div>
              </div>
              <p className="mt-3 text-sm text-gray-600 dark:text-gray-400">Teacher: {teacherName(s.teacherId)}</p>
              <div className="mt-4 flex items-center gap-2">
                <button onClick={() => navigate(`/timetable?class=${s.classId}`)} className="flex-1 px-3 py-1.5 text-sm bg-primary-50 dark:bg-primary-900/20 text-primary-600 dark:text-primary-400 rounded-lg hover:bg-primary-100 dark:hover:bg-primary-900/30">
                  View timetable
                </button>
                <button onClick={() => { setEditing(s.id); setDraft(s); setError(''); }} className="p-1.5 text-gray-600 dark:text-gray-400 hover:text-gray-900" aria-label={`Edit ${s.name}`}><Pencil className="w-4 h-4" /></button>
                <button onClick={() => setPendingDelete(s.id)} className="p-1.5 text-gray-600 dark:text-gray-400 hover:text-danger-600" aria-label={`Delete ${s.name}`}><Trash2 className="w-4 h-4" /></button>
              </div>
              {pendingDelete === s.id && (
                <div role="alertdialog" aria-label={`Confirm delete ${s.name}`} className="mt-3 p-3 rounded-lg bg-danger-50 dark:bg-danger-900/20 border border-danger-200 dark:border-danger-800">
                  <p className="text-sm text-gray-800 dark:text-gray-200">Delete “{s.name}”? This is blocked if it is used in the timetable.</p>
                  <div className="flex items-center gap-2 mt-2">
                    <button onClick={() => remove(s.id)} className="px-3 py-1 text-sm bg-danger-600 text-white rounded-lg hover:bg-danger-700">Delete</button>
                    <button onClick={() => setPendingDelete(null)} className="px-3 py-1 text-sm border border-gray-300 dark:border-gray-600 rounded-lg text-gray-700 dark:text-gray-300">Cancel</button>
                  </div>
                </div>
              )}
            </div>
          ))}
          {subjects !== null && visible.length === 0 && (
            <div className="col-span-full text-center py-12 text-gray-600 dark:text-gray-400">No subjects match your search.</div>
          )}
        </div>
      </div>
    </AnimatedFade>
  );
};

export default SubjectsPage;
