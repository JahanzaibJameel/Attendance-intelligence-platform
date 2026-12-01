import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { GraduationCap, Users, Calendar, TrendingUp, Plus, Search, Pencil, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { AccessibleDialog } from '../../components/ui/AccessibleDialog';
import { demoData, getDemoDataSnapshot } from '../../services/demoData';
import { isValidTimeOrder } from '../../services/validation';
import type { Class } from '../../types';
import { demoQueryKeys, useDemoDataMutation, useDemoDataQuery } from '../../hooks/useDemoData';
import { QueryErrorState } from '../../components/ui/QueryErrorState';

interface ClassDraft {
  grade: string;
  section: string;
  teacherId: string;
  capacity: string;
  academicYear: string;
  status: Class['status'];
  room: string;
  day: string;
  startTime: string;
  endTime: string;
}

const blankDraft = (): ClassDraft => ({
  grade: '',
  section: '',
  teacherId: '',
  capacity: '30',
  academicYear: '2025-2026',
  status: 'active',
  room: '',
  day: 'Monday',
  startTime: '08:00',
  endTime: '09:00',
});

const ClassesPage: React.FC = () => {
  const { students } = getDemoDataSnapshot();
  const navigate = useNavigate();
  const classesQuery = useDemoDataQuery(demoQueryKeys.classes, () => demoData.listClasses());
  const teachersQuery = useDemoDataQuery(demoQueryKeys.teachers, () => demoData.listTeachers());
  const classes = useMemo(() => classesQuery.data ?? [], [classesQuery.data]);
  const teachers = useMemo(() => teachersQuery.data ?? [], [teachersQuery.data]);
  const loading = classesQuery.isLoading || teachersQuery.isLoading;
  const loadError = classesQuery.error ?? teachersQuery.error;
  const saveClassMutation = useDemoDataMutation(
    ({ id, value }: { id: string | null; value: Class }) => id ? demoData.updateClass(id, value) : demoData.addClass(value),
    [demoQueryKeys.classes, demoQueryKeys.teachers, demoQueryKeys.subjects],
  );
  const deleteClassMutation = useDemoDataMutation((id: string) => demoData.deleteClass(id), [demoQueryKeys.classes, demoQueryKeys.teachers, demoQueryKeys.subjects]);
  const [error, setError] = useState('');
  const [query, setQuery] = useState('');
  const [teacherFilter, setTeacherFilter] = useState('all');
  const [editing, setEditing] = useState<string | null>(null);
  const [draft, setDraft] = useState<ClassDraft>(blankDraft);
  const [pendingDelete, setPendingDelete] = useState<Class | null>(null);

  const visible = useMemo(() => {
    const term = query.trim().toLowerCase();
    return classes.filter((item) => {
      const teacher = teachers.find((entry) => entry.id === item.teacherId);
      const matchesText = `${item.grade} ${item.section} ${item.academicYear} ${teacher?.name ?? ''}`.toLowerCase().includes(term);
      return matchesText && (teacherFilter === 'all' || item.teacherId === teacherFilter);
    });
  }, [classes, teachers, query, teacherFilter]);

  const averageAttendance = students.length
    ? Math.round(students.reduce((sum, student) => sum + student.attendanceRate, 0) / students.length)
    : 0;

  const openNew = () => {
    setDraft(blankDraft());
    setEditing('new');
    setError('');
  };

  const openEdit = (item: Class) => {
    const schedule = item.schedule[0];
    setDraft({
      grade: item.grade,
      section: item.section,
      teacherId: item.teacherId ?? '',
      capacity: String(item.capacity),
      academicYear: item.academicYear,
      status: item.status,
      room: schedule?.room ?? '',
      day: schedule?.day ?? 'Monday',
      startTime: schedule?.startTime ?? '08:00',
      endTime: schedule?.endTime ?? '09:00',
    });
    setEditing(item.id);
    setError('');
  };

  const save = async (event: React.FormEvent) => {
    event.preventDefault();
    setError('');
    const grade = draft.grade.trim();
    const section = draft.section.trim().toUpperCase();
    const capacity = Number(draft.capacity);
    if (!grade || !section || !draft.academicYear.trim()) {
      setError('Grade, section, and academic year are required.');
      return;
    }
    if (!Number.isInteger(capacity) || capacity < 1) {
      setError('Capacity must be a positive whole number.');
      return;
    }
    if (draft.room.trim() && !isValidTimeOrder(draft.startTime, draft.endTime)) {
      setError('End time must be after start time.');
      return;
    }
    const current = classes.find((item) => item.id === editing);
    const now = new Date().toISOString();
    const next: Class = {
      id: current?.id ?? `class_${Date.now()}`,
      name: grade,
      grade,
      section,
      teacherId: draft.teacherId || undefined,
      totalStudents: current?.totalStudents ?? 0,
      academicYear: draft.academicYear.trim(),
      capacity,
      currentEnrollment: current?.currentEnrollment ?? 0,
      schedule: draft.room.trim() ? [{ day: draft.day, startTime: draft.startTime, endTime: draft.endTime, room: draft.room.trim() }] : [],
      status: draft.status,
      createdAt: current?.createdAt ?? now,
      updatedAt: now,
    };
    try {
      const result = await saveClassMutation.mutateAsync({ id: current?.id ?? null, value: next });
      if (!result.ok) {
        setError(result.error ?? 'Could not save this class.');
        return;
      }
      setEditing(null);
      toast.success(current ? 'Class updated' : 'Class created', { description: 'Changes persist locally in this browser.' });
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : 'Could not save this class.');
    }
  };

  const remove = async () => {
    if (!pendingDelete) return;
    try {
      const result = await deleteClassMutation.mutateAsync(pendingDelete.id);
      if (!result.ok) {
        toast.error(result.error ?? 'Could not delete this class.');
        return;
      }
      setPendingDelete(null);
      toast.success('Class deleted');
    } catch (deleteError) {
      toast.error(deleteError instanceof Error ? deleteError.message : 'Could not delete this class.');
    }
  };

  const stats = [
    { title: 'Total classes', value: classes.length, icon: GraduationCap },
    { title: 'Active classes', value: classes.filter((item) => item.status === 'active').length, icon: Calendar },
    { title: 'Enrolled students', value: classes.reduce((sum, item) => sum + item.currentEnrollment, 0), icon: Users },
    { title: 'Average attendance', value: `${averageAttendance}%`, icon: TrendingUp },
  ];

  return (
    <div className="space-y-5 p-4 sm:p-6 lg:p-8">
      <header className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-gray-100">Classes</h1>
          <p className="mt-1 text-sm text-gray-600 dark:text-gray-400">Manage class details and open related attendance registers.</p>
        </div>
        <button onClick={openNew} className="inline-flex items-center justify-center gap-2 rounded-lg bg-primary-600 px-4 py-2 text-white hover:bg-primary-700">
          <Plus className="h-4 w-4" aria-hidden="true" /> Add class
        </button>
      </header>

      <section aria-label="Class summary" className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {stats.map((stat) => (
          <div key={stat.title} className="rounded-xl border border-gray-200 bg-white p-4 dark:border-gray-800 dark:bg-gray-900 sm:p-5">
            <div className="flex items-center justify-between gap-2">
              <p className="text-sm text-gray-600 dark:text-gray-400">{stat.title}</p>
              <stat.icon className="h-5 w-5 shrink-0 text-primary-600" aria-hidden="true" />
            </div>
            <p className="mt-2 text-2xl font-bold text-gray-900 dark:text-gray-100">{stat.value}</p>
          </div>
        ))}
      </section>

      <section aria-label="Search and filter classes" className="flex flex-col gap-3 rounded-xl border border-gray-200 bg-white p-4 dark:border-gray-800 dark:bg-gray-900 sm:flex-row">
        <label className="relative min-w-0 flex-1">
          <span className="sr-only">Search classes</span>
          <Search className="absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-gray-400" aria-hidden="true" />
          <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search grade, section, year, or teacher…" className="w-full rounded-lg border border-gray-300 bg-gray-50 py-2 pl-10 pr-3 text-gray-900 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-100" />
        </label>
        <label>
          <span className="sr-only">Filter by teacher</span>
          <select aria-label="Filter by teacher" value={teacherFilter} onChange={(event) => setTeacherFilter(event.target.value)} className="w-full rounded-lg border border-gray-300 bg-gray-50 px-3 py-2 text-gray-900 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-100 sm:w-auto">
            <option value="all">All teachers</option>
            {teachers.map((teacher) => <option key={teacher.id} value={teacher.id}>{teacher.name}</option>)}
          </select>
        </label>
      </section>

      {loadError && (
        <QueryErrorState
          error={loadError}
          onRetry={() => { void Promise.all([classesQuery.refetch(), teachersQuery.refetch()]); }}
          isRetrying={classesQuery.isFetching || teachersQuery.isFetching}
        />
      )}
      {error && !editing && <p role="alert" className="rounded-lg bg-danger-50 p-3 text-sm text-danger-700 dark:bg-danger-900/20 dark:text-danger-300">{error}</p>}

      {loading ? (
        <div role="status" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {Array.from({ length: 3 }, (_, index) => <div key={index} className="h-56 animate-pulse rounded-xl border border-gray-200 bg-gray-100 dark:border-gray-800 dark:bg-gray-900" />)}
          <span className="sr-only">Loading classes…</span>
        </div>
      ) : visible.length === 0 ? (
        <div className="rounded-xl border border-dashed border-gray-300 p-10 text-center text-gray-600 dark:border-gray-700 dark:text-gray-400" role="status">
          {classes.length ? 'No classes match your search.' : 'No classes available. Add a class to get started.'}
        </div>
      ) : (
        <section aria-label="Classes" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {visible.map((item) => {
            const teacher = teachers.find((entry) => entry.id === item.teacherId);
            const schedule = item.schedule[0];
            return (
              <article key={item.id} className="flex flex-col rounded-xl border border-gray-200 bg-white dark:border-gray-800 dark:bg-gray-900">
                <div className="flex-1 space-y-4 p-5">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <div className="flex h-11 w-11 items-center justify-center rounded-lg bg-primary-100 text-primary-700 dark:bg-primary-900/30 dark:text-primary-300"><GraduationCap className="h-6 w-6" aria-hidden="true" /></div>
                      <div>
                        <h2 className="font-semibold text-gray-900 dark:text-gray-100">Grade {item.grade}-{item.section}</h2>
                        <p className="text-sm text-gray-600 dark:text-gray-400">{teacher?.name ?? 'No teacher assigned'}</p>
                      </div>
                    </div>
                    <span className="rounded-full bg-gray-100 px-2 py-1 text-xs capitalize text-gray-700 dark:bg-gray-800 dark:text-gray-300">{item.status}</span>
                  </div>
                  <dl className="grid grid-cols-2 gap-3 text-sm">
                    <div><dt className="text-gray-500 dark:text-gray-400">Students</dt><dd className="font-medium text-gray-900 dark:text-gray-100">{item.currentEnrollment} / {item.capacity}</dd></div>
                    <div><dt className="text-gray-500 dark:text-gray-400">Academic year</dt><dd className="font-medium text-gray-900 dark:text-gray-100">{item.academicYear}</dd></div>
                    <div><dt className="text-gray-500 dark:text-gray-400">Schedule</dt><dd className="font-medium text-gray-900 dark:text-gray-100">{schedule ? `${schedule.day}, ${schedule.startTime}–${schedule.endTime}` : 'Not set'}</dd></div>
                    <div><dt className="text-gray-500 dark:text-gray-400">Room</dt><dd className="font-medium text-gray-900 dark:text-gray-100">{schedule?.room || 'Not set'}</dd></div>
                  </dl>
                </div>
                <div className="flex flex-wrap gap-2 border-t border-gray-200 p-4 dark:border-gray-800">
                  <button onClick={() => navigate(`/students?class=${encodeURIComponent(item.id)}`)} className="min-h-10 flex-1 rounded-lg bg-primary-50 px-3 py-2 text-sm font-medium text-primary-700 hover:bg-primary-100 dark:bg-primary-900/20 dark:text-primary-300">View students</button>
                  <button onClick={() => navigate(`/attendance?class=${encodeURIComponent(item.id)}`)} className="min-h-10 flex-1 rounded-lg bg-gray-100 px-3 py-2 text-sm font-medium text-gray-700 hover:bg-gray-200 dark:bg-gray-800 dark:text-gray-200 dark:hover:bg-gray-700">Mark attendance</button>
                  <button onClick={() => openEdit(item)} aria-label={`Edit Grade ${item.grade}-${item.section}`} className="min-h-10 rounded-lg border border-gray-300 p-2 text-gray-700 hover:bg-gray-50 dark:border-gray-700 dark:text-gray-300 dark:hover:bg-gray-800"><Pencil className="h-4 w-4" aria-hidden="true" /></button>
                  <button onClick={() => setPendingDelete(item)} aria-label={`Delete Grade ${item.grade}-${item.section}`} className="min-h-10 rounded-lg border border-gray-300 p-2 text-danger-600 hover:bg-danger-50 dark:border-gray-700 dark:hover:bg-danger-900/20"><Trash2 className="h-4 w-4" aria-hidden="true" /></button>
                </div>
              </article>
            );
          })}
        </section>
      )}

      {editing && (
        <AccessibleDialog title={editing === 'new' ? 'Add class' : 'Edit class'} description="Class changes persist locally in this browser." onClose={() => setEditing(null)}>
          <form onSubmit={save} className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <label className="text-sm text-gray-700 dark:text-gray-300">Grade<input required value={draft.grade} onChange={(event) => setDraft({ ...draft, grade: event.target.value })} className="mt-1 w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-gray-900 dark:border-gray-600 dark:bg-gray-800 dark:text-gray-100" /></label>
              <label className="text-sm text-gray-700 dark:text-gray-300">Section<input required value={draft.section} onChange={(event) => setDraft({ ...draft, section: event.target.value })} className="mt-1 w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-gray-900 dark:border-gray-600 dark:bg-gray-800 dark:text-gray-100" /></label>
              <label className="text-sm text-gray-700 dark:text-gray-300">Teacher<select value={draft.teacherId} onChange={(event) => setDraft({ ...draft, teacherId: event.target.value })} className="mt-1 w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-gray-900 dark:border-gray-600 dark:bg-gray-800 dark:text-gray-100"><option value="">Unassigned</option>{teachers.map((teacher) => <option key={teacher.id} value={teacher.id}>{teacher.name}</option>)}</select></label>
              <label className="text-sm text-gray-700 dark:text-gray-300">Capacity<input type="number" min="1" required value={draft.capacity} onChange={(event) => setDraft({ ...draft, capacity: event.target.value })} className="mt-1 w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-gray-900 dark:border-gray-600 dark:bg-gray-800 dark:text-gray-100" /></label>
              <label className="text-sm text-gray-700 dark:text-gray-300">Academic year<input required value={draft.academicYear} onChange={(event) => setDraft({ ...draft, academicYear: event.target.value })} className="mt-1 w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-gray-900 dark:border-gray-600 dark:bg-gray-800 dark:text-gray-100" /></label>
              <label className="text-sm text-gray-700 dark:text-gray-300">Status<select value={draft.status} onChange={(event) => setDraft({ ...draft, status: event.target.value as Class['status'] })} className="mt-1 w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-gray-900 dark:border-gray-600 dark:bg-gray-800 dark:text-gray-100"><option value="active">Active</option><option value="inactive">Inactive</option><option value="archived">Archived</option></select></label>
              <label className="text-sm text-gray-700 dark:text-gray-300">Room<input value={draft.room} onChange={(event) => setDraft({ ...draft, room: event.target.value })} className="mt-1 w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-gray-900 dark:border-gray-600 dark:bg-gray-800 dark:text-gray-100" /></label>
              <label className="text-sm text-gray-700 dark:text-gray-300">Schedule day<select value={draft.day} onChange={(event) => setDraft({ ...draft, day: event.target.value })} className="mt-1 w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-gray-900 dark:border-gray-600 dark:bg-gray-800 dark:text-gray-100">{['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'].map((day) => <option key={day}>{day}</option>)}</select></label>
              <label className="text-sm text-gray-700 dark:text-gray-300">Start time<input type="time" value={draft.startTime} onChange={(event) => setDraft({ ...draft, startTime: event.target.value })} className="mt-1 w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-gray-900 dark:border-gray-600 dark:bg-gray-800 dark:text-gray-100" /></label>
              <label className="text-sm text-gray-700 dark:text-gray-300">End time<input type="time" value={draft.endTime} onChange={(event) => setDraft({ ...draft, endTime: event.target.value })} className="mt-1 w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-gray-900 dark:border-gray-600 dark:bg-gray-800 dark:text-gray-100" /></label>
            </div>
            {error && <p role="alert" className="text-sm text-danger-600 dark:text-danger-400">{error}</p>}
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setEditing(null)} className="rounded-lg border border-gray-300 px-4 py-2 text-sm text-gray-700 dark:border-gray-600 dark:text-gray-300">Cancel</button>
              <button type="submit" className="rounded-lg bg-primary-600 px-4 py-2 text-sm font-medium text-white hover:bg-primary-700">Save class</button>
            </div>
          </form>
        </AccessibleDialog>
      )}
      {pendingDelete && (
        <AccessibleDialog title="Delete class?" description={`Delete Grade ${pendingDelete.grade}-${pendingDelete.section}. Classes referenced by students, subjects, or timetable lessons cannot be removed.`} onClose={() => setPendingDelete(null)}>
          <div className="flex justify-end gap-2">
            <button onClick={() => setPendingDelete(null)} className="rounded-lg border border-gray-300 px-4 py-2 text-sm text-gray-700 dark:border-gray-600 dark:text-gray-300">Cancel</button>
            <button onClick={remove} className="rounded-lg bg-danger-600 px-4 py-2 text-sm font-medium text-white hover:bg-danger-700">Delete class</button>
          </div>
        </AccessibleDialog>
      )}
    </div>
  );
};

export default ClassesPage;
