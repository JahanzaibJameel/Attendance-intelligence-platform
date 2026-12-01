// Students directory — functional against the demo data-service.
import React, { useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Search, Eye, Edit, Users, AlertTriangle, UserCheck, X } from 'lucide-react';
import { AnimatedFade, AnimatedSlideUp } from '../../components/ui/animations';
import { toast } from 'sonner';
import { demoData, getDemoDataSnapshot } from '../../services/demoData';
import { StudentEditDialog } from '../../components/students/StudentEditDialog';
import { useBulkActions } from '../../hooks/useBulkActions';
import type { BulkAction } from '../../types/bulk';
import type { Student, StudentStatus } from '../../types';
import { StatusBadge, type StatusBadgeTone } from '../../components/ui/StatusBadge';
import { demoQueryKeys, useDemoDataMutation, useDemoDataQuery } from '../../hooks/useDemoData';
import { QueryErrorState } from '../../components/ui/QueryErrorState';

const riskTone: Record<Student['riskLevel'], StatusBadgeTone> = {
  low: 'success',
  medium: 'warning',
  high: 'danger',
  critical: 'danger',
};

const PAGE_SIZE = 8;

const StudentsContent: React.FC = () => {
  const { students, classes } = getDemoDataSnapshot();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const { selectedItems, toggleItem, toggleAll, clearSelection, executeBulkAction, isExecuting } = useBulkActions();
  const [query, setQuery] = useState(() => params.get('q') ?? '');
  const [classId, setClassId] = useState(() => params.get('class') ?? 'all');
  const [risk, setRisk] = useState('all');
  const [status, setStatus] = useState('all');
  const [sort, setSort] = useState<'name' | 'rollNumber' | 'class' | 'attendanceRate'>('name');
  const [dir, setDir] = useState<'asc' | 'desc'>('asc');
  const [page, setPage] = useState(1);
  const studentListQuery = useDemoDataQuery(
    demoQueryKeys.studentList({ query, classId, risk, status, sort, dir, page, pageSize: PAGE_SIZE }),
    () => demoData.listStudents({ query, classId, risk, status, sort, dir, page, pageSize: PAGE_SIZE }),
  );
  const data = studentListQuery.data;
  const loading = studentListQuery.isLoading;
  const updateStudentStatusesMutation = useDemoDataMutation(
    ({ ids, nextStatus }: { ids: string[]; nextStatus: StudentStatus }) => demoData.updateStudentsStatus(ids, nextStatus),
    [demoQueryKeys.students, demoQueryKeys.classes, demoQueryKeys.dashboardStats],
  );
  const [editingStudent, setEditingStudent] = useState<Student | null>(null);

  const resetToFirstPage = (setter: () => void) => () => {
    setter();
    setPage(1);
  };

  const total = students.length;
  const stats = {
    total,
    active: students.filter((s) => s.status === 'active').length,
    atRisk: students.filter((s) => s.riskLevel === 'high' || s.riskLevel === 'critical').length,
    avg: total ? Math.round(students.reduce((a, s) => a + s.attendanceRate, 0) / total) : 0,
  };

  const visibleIds = data?.items.map((student) => student.id) ?? [];
  const allVisibleSelected = visibleIds.length > 0 && visibleIds.every((id) => selectedItems.has(id));
  const selectedVisibleCount = visibleIds.filter((id) => selectedItems.has(id)).length;

  const applyBulkStatus = async (nextStatus: StudentStatus) => {
    const action: BulkAction = {
      id: `student-status-${nextStatus}`,
      label: `Set status to ${nextStatus}`,
      icon: <UserCheck aria-hidden="true" />,
      variant: 'secondary',
      action: async (ids) => {
        const updated = await updateStudentStatusesMutation.mutateAsync({ ids, nextStatus });
        toast.success(`${updated} student${updated === 1 ? '' : 's'} updated`, { description: 'Changes persist locally in this browser.' });
      },
    };
    try {
      await executeBulkAction(action);
    } catch (actionError) {
      toast.error(actionError instanceof Error ? actionError.message : 'Could not update selected students.');
    }
  };

  return (
    <AnimatedFade>
      <div className="p-4 sm:p-6 lg:p-8 space-y-4 sm:space-y-6">
        <AnimatedSlideUp>
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <h1 className="text-xl sm:text-2xl font-bold text-gray-900 dark:text-gray-100">Students</h1>
              <p className="text-sm sm:text-base text-gray-600 dark:text-gray-400 mt-1">
                Browse, filter, and manage student records
              </p>
            </div>
            <div className="flex items-center gap-3 w-full md:w-auto">
              <button
                onClick={() => navigate('/attendance')}
                className="w-full md:w-auto px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition-colors flex items-center justify-center gap-2"
              >
                <UserCheck className="w-4 h-4" />
                Mark Attendance
              </button>
            </div>
          </div>
        </AnimatedSlideUp>

        <AnimatedSlideUp delay={0.05}>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
            {[
              { label: 'Total Students', value: stats.total, icon: Users, tone: 'text-blue-600' },
              { label: 'Active', value: stats.active, icon: UserCheck, tone: 'text-green-600' },
              { label: 'At Risk', value: stats.atRisk, icon: AlertTriangle, tone: 'text-red-600' },
              { label: 'Avg Attendance', value: `${stats.avg}%`, icon: Users, tone: 'text-primary-600' },
            ].map((s) => (
              <div key={s.label} className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-lg p-4 sm:p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <h2 className="text-sm font-medium text-gray-600 dark:text-gray-400">{s.label}</h2>
                    <p className={`text-2xl font-bold ${s.tone} mt-1`}>{s.value}</p>
                  </div>
                  <s.icon className={`w-6 h-6 ${s.tone}`} aria-hidden="true" />
                </div>
              </div>
            ))}
          </div>
        </AnimatedSlideUp>

        {/* Search & filters */}
        <AnimatedSlideUp delay={0.1}>
          <div className="flex flex-col sm:flex-row gap-4 items-center justify-between bg-white dark:bg-gray-900 rounded-xl p-4 border border-gray-200 dark:border-gray-800">
            <div className="relative flex-1 max-w-md w-full">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" aria-hidden="true" />
              <input
                type="text"
                aria-label="Search students"
                placeholder="Search by name, roll number, or email..."
                value={query}
                onChange={(e) => resetToFirstPage(() => setQuery(e.target.value))()}
                className="w-full pl-10 pr-4 py-2 bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg text-gray-900 dark:text-gray-100 placeholder-gray-500 dark:placeholder-gray-400 focus:ring-2 focus:ring-primary-500 focus:border-transparent"
              />
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <select aria-label="Filter by class" value={classId} onChange={(e) => resetToFirstPage(() => setClassId(e.target.value))()} className="px-3 py-2 bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg text-gray-900 dark:text-gray-100">
                <option value="all">All Classes</option>
                {classes.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.grade}-{c.section}
                  </option>
                ))}
              </select>
              <select aria-label="Filter by risk" value={risk} onChange={(e) => resetToFirstPage(() => setRisk(e.target.value))()} className="px-3 py-2 bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg text-gray-900 dark:text-gray-100">
                <option value="all">All Risk</option>
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
                <option value="critical">Critical</option>
              </select>
              <select aria-label="Filter by status" value={status} onChange={(e) => resetToFirstPage(() => setStatus(e.target.value))()} className="px-3 py-2 bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg text-gray-900 dark:text-gray-100">
                <option value="all">All Status</option>
                <option value="active">Active</option>
                <option value="inactive">Inactive</option>
                <option value="suspended">Suspended</option>
                <option value="graduated">Graduated</option>
              </select>
              <select aria-label="Sort students" value={`${sort}:${dir}`} onChange={(e) => { const [k, d] = e.target.value.split(':'); setSort(k as typeof sort); setDir(d as typeof dir); }} className="px-3 py-2 bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg text-gray-900 dark:text-gray-100">
                <option value="name:asc">Name A–Z</option>
                <option value="name:desc">Name Z–A</option>
                <option value="attendanceRate:desc">Attendance ↓</option>
                <option value="attendanceRate:asc">Attendance ↑</option>
              </select>
            </div>
          </div>
        </AnimatedSlideUp>

        {/* Table */}
        <AnimatedSlideUp delay={0.15}>
          <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-lg overflow-hidden">
            {studentListQuery.error && <QueryErrorState error={studentListQuery.error} onRetry={() => { void studentListQuery.refetch(); }} isRetrying={studentListQuery.isFetching} className="m-4" />}
            {loading && <span role="status" className="sr-only">Loading student records…</span>}
            {selectedVisibleCount > 0 && (
              <div className="flex flex-col gap-3 border-b border-gray-200 bg-primary-50 p-3 dark:border-gray-800 dark:bg-primary-900/10 sm:flex-row sm:items-center sm:justify-between">
                <p className="text-sm font-medium text-gray-800 dark:text-gray-200">{selectedItems.size} selected</p>
                <div className="flex flex-wrap items-center gap-2">
                  <button disabled={isExecuting} onClick={() => void applyBulkStatus('active')} className="rounded-lg border border-gray-300 px-3 py-1.5 text-sm text-gray-700 hover:bg-white disabled:opacity-50 dark:border-gray-700 dark:text-gray-300 dark:hover:bg-gray-800">Set active</button>
                  <button disabled={isExecuting} onClick={() => void applyBulkStatus('suspended')} className="rounded-lg border border-gray-300 px-3 py-1.5 text-sm text-gray-700 hover:bg-white disabled:opacity-50 dark:border-gray-700 dark:text-gray-300 dark:hover:bg-gray-800">Suspend</button>
                  <button disabled={isExecuting} onClick={() => void applyBulkStatus('inactive')} className="rounded-lg border border-gray-300 px-3 py-1.5 text-sm text-gray-700 hover:bg-white disabled:opacity-50 dark:border-gray-700 dark:text-gray-300 dark:hover:bg-gray-800">Set inactive</button>
                  <button onClick={clearSelection} aria-label="Clear student selection" className="rounded-lg p-2 text-gray-600 hover:bg-white dark:text-gray-300 dark:hover:bg-gray-800"><X className="h-4 w-4" aria-hidden="true" /></button>
                </div>
              </div>
            )}
            <div className="hidden overflow-x-auto md:block">
              <table className="min-w-full">
                <thead className="bg-gray-50 dark:bg-gray-800">
                  <tr>
                    {['Student', 'Class', 'Attendance', 'Risk', 'Status', 'Last seen', 'Actions'].map((h) => (
                      <th key={h} className="px-3 sm:px-6 py-3 text-left text-xs font-medium text-gray-600 dark:text-gray-400 uppercase tracking-wider">
                        {h === 'Student' && <input className="mr-2 align-middle" type="checkbox" aria-label="Select all students on this page" checked={allVisibleSelected} onChange={() => toggleAll(visibleIds)} />}
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200 dark:divide-gray-800">
                  {loading &&
                    Array.from({ length: 5 }).map((_, i) => (
                      <tr key={`sk-${i}`}>
                        {Array.from({ length: 7 }).map((__, j) => (
                          <td key={j} className="px-3 sm:px-6 py-4">
                            <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded animate-pulse" />
                          </td>
                        ))}
                      </tr>
                    ))}
                  {!loading && data?.items.map((s) => (
                    <tr key={s.id} className="hover:bg-gray-50 dark:hover:bg-gray-800">
                      <td className="px-3 sm:px-6 py-4">
                        <div className="flex items-center gap-3">
                          <input type="checkbox" aria-label={`Select ${s.name}`} checked={selectedItems.has(s.id)} onChange={() => toggleItem(s.id)} />
                          <div className="w-8 h-8 bg-primary-600 rounded-full flex items-center justify-center text-white text-xs font-bold">
                            {s.name.split(' ').map((n) => n[0]).join('')}
                          </div>
                          <div className="min-w-0">
                            <div className="text-sm font-medium text-gray-900 dark:text-gray-100 truncate">{s.name}</div>
                            <div className="text-xs text-gray-600 dark:text-gray-400 truncate">{s.rollNumber}</div>
                          </div>
                        </div>
                      </td>
                      <td className="px-3 sm:px-6 py-4 text-sm text-gray-900 dark:text-gray-100">
                        {s.class}-{s.section}
                      </td>
                      <td className="px-3 sm:px-6 py-4 text-sm font-medium text-gray-900 dark:text-gray-100">{s.attendance}</td>
                      <td className="px-3 sm:px-6 py-4">
                        <StatusBadge tone={riskTone[s.riskLevel]}>{s.riskLevel}</StatusBadge>
                      </td>
                      <td className="px-3 sm:px-6 py-4 text-sm text-gray-900 dark:text-gray-100 capitalize">{s.status}</td>
                      <td className="px-3 sm:px-6 py-4 text-sm text-gray-600 dark:text-gray-400">{s.lastSeen}</td>
                      <td className="px-3 sm:px-6 py-4">
                        <div className="flex items-center gap-2">
                          <button aria-label={`View ${s.name}`} onClick={() => navigate(`/students/${s.id}`)} className="p-1 text-gray-500 hover:text-gray-700 dark:hover:text-gray-300">
                            <Eye className="w-4 h-4" />
                          </button>
                          <button aria-label={`Edit ${s.name}`} onClick={() => setEditingStudent(s)} className="p-1 text-gray-500 hover:text-gray-700 dark:hover:text-gray-300">
                            <Edit className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                  {!loading && data && data.total === 0 && (
                    <tr>
                      <td colSpan={7} className="px-6 py-12 text-center text-gray-600 dark:text-gray-400">
                        No students match your filters.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            <div className="divide-y divide-gray-200 dark:divide-gray-800 md:hidden">
              {loading ? Array.from({ length: 4 }, (_, index) => <div key={index} className="h-28 animate-pulse bg-gray-100 p-4 dark:bg-gray-800" />) : data?.items.map((student) => (
                <article key={student.id} className="space-y-3 p-4">
                  <div className="flex items-start justify-between gap-3">
                    <label className="flex min-w-0 items-center gap-3">
                      <input type="checkbox" aria-label={`Select ${student.name}`} checked={selectedItems.has(student.id)} onChange={() => toggleItem(student.id)} />
                      <span className="min-w-0">
                        <span className="block truncate font-medium text-gray-900 dark:text-gray-100">{student.name}</span>
                        <span className="block text-xs text-gray-600 dark:text-gray-400">{student.rollNumber} · {student.class}-{student.section}</span>
                      </span>
                    </label>
                    <StatusBadge tone={riskTone[student.riskLevel]}>{student.riskLevel}</StatusBadge>
                  </div>
                  <dl className="grid grid-cols-2 gap-2 text-sm">
                    <div><dt className="text-xs text-gray-500 dark:text-gray-400">Attendance</dt><dd className="text-gray-900 dark:text-gray-100">{student.attendance}</dd></div>
                    <div><dt className="text-xs text-gray-500 dark:text-gray-400">Status</dt><dd className="capitalize text-gray-900 dark:text-gray-100">{student.status}</dd></div>
                  </dl>
                  <div className="flex justify-end gap-3">
                    <button onClick={() => navigate(`/students/${student.id}`)} className="text-sm font-medium text-primary-700 dark:text-primary-300">View</button>
                    <button onClick={() => setEditingStudent(student)} className="text-sm font-medium text-primary-700 dark:text-primary-300">Edit</button>
                  </div>
                </article>
              ))}
              {!loading && data?.total === 0 && <p className="p-8 text-center text-sm text-gray-600 dark:text-gray-400">No students match your filters.</p>}
            </div>

            {/* Pagination */}
            {!loading && data && data.total > 0 && (
              <div className="px-4 sm:px-6 py-4 border-t border-gray-200 dark:border-gray-800">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="text-sm text-gray-700 dark:text-gray-300">
                    Showing {(data.page - 1) * data.pageSize + 1}–{Math.min(data.page * data.pageSize, data.total)} of {data.total} students
                  </div>
                  <div className="flex items-center justify-center sm:justify-end gap-2">
                    <button disabled={data.page <= 1} onClick={() => setPage((p) => Math.max(1, p - 1))} className="px-3 py-1 text-sm border border-gray-300 dark:border-gray-600 rounded-lg disabled:opacity-50 disabled:cursor-not-allowed">
                      Previous
                    </button>
                    <span className="px-3 py-1 text-sm text-gray-700 dark:text-gray-300">
                      Page {data.page} of {data.totalPages}
                    </span>
                    <button disabled={data.page >= data.totalPages} onClick={() => setPage((p) => p + 1)} className="px-3 py-1 text-sm border border-gray-300 dark:border-gray-600 rounded-lg disabled:opacity-50 disabled:cursor-not-allowed">
                      Next
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        </AnimatedSlideUp>
      </div>
      {editingStudent && (
        <StudentEditDialog
          student={editingStudent}
          onClose={() => setEditingStudent(null)}
          onSaved={(student) => {
            setEditingStudent(null);
            toast.success(`${student.name} updated`, { description: 'Changes persist locally in this browser.' });
          }}
        />
      )}
    </AnimatedFade>
  );
};

const StudentsPage: React.FC = () => <StudentsContent />;

export default StudentsPage;
