import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, BookOpen, Plus, Pencil, Trash2, Check, X } from 'lucide-react';
import { AnimatedFade, AnimatedSlideUp } from '../../components/ui/animations';
import { toast } from 'sonner';
import { demoData, getDemoDataSnapshot, type Subject } from '../../services/demoData';
import { AccessibleDialog } from '../../components/ui/AccessibleDialog';
import { demoQueryKeys, useDemoDataMutation, useDemoDataQuery } from '../../hooks/useDemoData';
import { QueryErrorState } from '../../components/ui/QueryErrorState';

const emptySubject: Subject = { id: '', name: '', code: '', classId: '', teacherId: '' };

const SubjectsPage: React.FC = () => {
  const { classes, teachers } = getDemoDataSnapshot();
  const navigate = useNavigate();
  const subjectsQuery = useDemoDataQuery(demoQueryKeys.subjects, () => demoData.listSubjects());
  const subjects = useMemo(() => subjectsQuery.data ?? [], [subjectsQuery.data]);
  const saveSubjectMutation = useDemoDataMutation(
    ({ id, value }: { id: string | null; value: Subject }) => id ? demoData.updateSubject(id, value) : demoData.addSubject(value),
    [demoQueryKeys.subjects],
  );
  const deleteSubjectMutation = useDemoDataMutation((id: string) => demoData.deleteSubject(id), [demoQueryKeys.subjects]);
  const [query, setQuery] = useState('');
  const [draft, setDraft] = useState<Subject>(emptySubject);
  const [editing, setEditing] = useState<string | null>(null);
  const [error, setError] = useState('');
  const [pendingDelete, setPendingDelete] = useState<string | null>(null);

  const classLabel = (id: string) => { const c = classes.find((x) => x.id === id); return c ? `Grade ${c.grade}-${c.section}` : id; };
  const teacherName = (id: string) => teachers.find((t) => t.id === id)?.name ?? id;

  const visible = useMemo(() => {
    const term = query.trim().toLowerCase();
    return (subjects ?? []).filter((s) => `${s.name} ${s.code}`.toLowerCase().includes(term));
  }, [subjects, query]);

  const save = async () => {
    setError('');
    try {
      const res = await saveSubjectMutation.mutateAsync({
        id: editing && editing !== 'new' ? editing : null,
        value: editing && editing !== 'new' ? draft : { ...draft, id: `subject_${Date.now()}` },
      });
      if (!res.ok) { setError(res.error || 'Could not save'); return; }
      toast.success(editing && editing !== 'new' ? 'Subject updated' : 'Subject created', { description: 'Changes persist locally in this browser.' });
      setEditing(null);
      setDraft(emptySubject);
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : 'Could not save');
    }
  };
  const remove = async (id: string) => {
    try {
      const res = await deleteSubjectMutation.mutateAsync(id);
      if (!res.ok) { setPendingDelete(null); toast.error(res.error || 'Cannot delete'); return; }
      toast.success('Subject deleted');
      setPendingDelete(null);
    } catch (deleteError) {
      toast.error('Could not delete subject', { description: deleteError instanceof Error ? deleteError.message : 'Please try again.' });
    }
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

        {subjectsQuery.error && <QueryErrorState error={subjectsQuery.error} onRetry={() => { void subjectsQuery.refetch(); }} isRetrying={subjectsQuery.isFetching} />}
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
                  {classes.map((c) => (<option key={c.id} value={c.id}>Grade {c.grade}-{c.section}</option>))}
                </select>
              </div>
              <div>
                <label htmlFor="sub-teacher" className="block text-xs text-gray-600 dark:text-gray-400 mb-1">Teacher</label>
                <select id="sub-teacher" value={draft.teacherId} onChange={(e) => setDraft({ ...draft, teacherId: e.target.value })} className="w-full px-3 py-2 bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg text-gray-900 dark:text-gray-100">
                  <option value="">Select a teacher</option>
                  {teachers.map((t) => (<option key={t.id} value={t.id}>{t.name}</option>))}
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
          {subjectsQuery.isLoading && (
            <div role="status" aria-live="polite" className="contents">
              <span className="sr-only">Loading subjects…</span>
              {Array.from({ length: 6 }).map((_, i) => (
                <div key={i} className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl p-5 animate-pulse h-32" />
              ))}
            </div>
          )}
          {!subjectsQuery.isLoading && visible.map((s) => (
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
                <AccessibleDialog title={`Delete ${s.name}?`} description="Deletion is blocked while this subject is used in the timetable." onClose={() => setPendingDelete(null)}>
                  <div className="flex justify-end gap-2">
                    <button onClick={() => setPendingDelete(null)} className="rounded-lg border border-gray-300 px-4 py-2 text-sm text-gray-700 dark:border-gray-600 dark:text-gray-300">Cancel</button>
                    <button onClick={() => remove(s.id)} className="rounded-lg bg-danger-600 px-4 py-2 text-sm font-medium text-white hover:bg-danger-700">Delete subject</button>
                  </div>
                </AccessibleDialog>
              )}
            </div>
          ))}
          {!subjectsQuery.isLoading && visible.length === 0 && (
            <div className="col-span-full text-center py-12 text-gray-600 dark:text-gray-400">No subjects match your search.</div>
          )}
        </div>
      </div>
    </AnimatedFade>
  );
};

export default SubjectsPage;
