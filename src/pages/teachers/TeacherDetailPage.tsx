import React from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Mail, Phone, CalendarDays, GraduationCap } from 'lucide-react';
import { AnimatedFade } from '../../components/ui/animations';
import { demoData } from '../../services/demoData';
import type { Class } from '../../types';
import { demoQueryKeys, useDemoDataQuery } from '../../hooks/useDemoData';
import { QueryErrorState } from '../../components/ui/QueryErrorState';
import { LoadingState } from '../../components/ui/LoadingStates';

const TeacherDetailPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const teacherQuery = useDemoDataQuery(demoQueryKeys.teacher(id ?? ''), async () => {
    if (!id) return { teacher: null, classes: [] as Class[] };
    const teacher = await demoData.getTeacher(id);
    const classes = teacher ? await demoData.teacherClasses(teacher.id) : [];
    return { teacher: teacher ?? null, classes };
  });
  const teacher = teacherQuery.data?.teacher ?? null;
  const classes = teacherQuery.data?.classes ?? [];

  if (teacherQuery.isLoading) {
    return <LoadingState message="Loading teacher…" className="min-h-48" />;
  }
  if (teacherQuery.error) {
    return <div className="p-8"><QueryErrorState error={teacherQuery.error} onRetry={() => { void teacherQuery.refetch(); }} isRetrying={teacherQuery.isFetching} /></div>;
  }
  if (!teacher) {
    return (
      <div className="p-8">
        <p className="text-gray-700 dark:text-gray-300">Teacher not found.</p>
        <button onClick={() => navigate('/teachers')} className="mt-4 px-4 py-2 bg-primary-600 text-white rounded-lg">Back to Teachers</button>
      </div>
    );
  }

  return (
    <AnimatedFade>
      <div className="p-4 sm:p-6 lg:p-8 space-y-4 sm:space-y-6">
        <button onClick={() => navigate('/teachers')} className="flex items-center gap-2 text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-100">
          <ArrowLeft className="w-5 h-5" aria-hidden="true" /> Back to Teachers
        </button>

        <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl p-4 sm:p-6">
          <div className="flex flex-col sm:flex-row sm:items-center gap-4">
            <div className="w-16 h-16 bg-gradient-to-br from-primary-500 to-secondary-500 rounded-full flex items-center justify-center text-white text-xl font-bold">
              {teacher.name.split(' ').map((n) => n[0]).slice(1, 3).join('')}
            </div>
            <div className="flex-1">
              <h1 className="text-xl sm:text-2xl font-bold text-gray-900 dark:text-gray-100">{teacher.name}</h1>
              <p className="text-gray-600 dark:text-gray-400 mt-1">{teacher.subject} · {teacher.department}</p>
              <span className={`inline-block mt-2 px-2 py-1 text-xs font-medium rounded-full ${teacher.status === 'active' ? 'bg-green-100 text-green-800 dark:bg-green-900/20 dark:text-green-400' : 'bg-gray-100 text-gray-700 dark:bg-gray-700 dark:text-gray-300'}`}>
                {teacher.status}
              </span>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-6">
          <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl p-4 sm:p-6">
            <h2 className="text-lg font-semibold text-gray-900 dark:text-gray-100 mb-4">Contact</h2>
            <ul className="space-y-3 text-sm">
              <li className="flex items-center gap-2 text-gray-700 dark:text-gray-300"><Mail className="w-4 h-4 text-gray-400" aria-hidden="true" /> {teacher.email}</li>
              <li className="flex items-center gap-2 text-gray-700 dark:text-gray-300"><Phone className="w-4 h-4 text-gray-400" aria-hidden="true" /> {teacher.phone ?? '—'}</li>
              <li className="flex items-center gap-2 text-gray-700 dark:text-gray-300"><CalendarDays className="w-4 h-4 text-gray-400" aria-hidden="true" /> Joined {teacher.joinedDate}</li>
            </ul>
          </div>

          <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl p-4 sm:p-6">
            <h2 className="text-lg font-semibold text-gray-900 dark:text-gray-100 mb-4">Assigned Classes</h2>
            {classes.length === 0 ? (
              <p className="text-gray-600 dark:text-gray-400">No classes assigned.</p>
            ) : (
              <ul className="space-y-2">
                {classes.map((c) => (
                  <li key={c.id}>
                    <button onClick={() => navigate(`/attendance?class=${c.id}`)} className="w-full flex items-center justify-between p-3 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-800 text-left">
                      <span className="flex items-center gap-2 text-gray-900 dark:text-gray-100 font-medium">
                        <GraduationCap className="w-4 h-4 text-gray-400" aria-hidden="true" /> Grade {c.grade}-{c.section}
                      </span>
                      <span className="text-sm text-gray-600 dark:text-gray-400">{c.currentEnrollment} students</span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </div>
    </AnimatedFade>
  );
};

export default TeacherDetailPage;
