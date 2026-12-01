import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, Mail, GraduationCap } from 'lucide-react';
import { AnimatedFade, AnimatedSlideUp } from '../../components/ui/animations';
import { demoData } from '../../services/demoData';
import { filterTeachers } from '../../services/queryUtils';
import { demoQueryKeys, useDemoDataQuery } from '../../hooks/useDemoData';
import { QueryErrorState } from '../../components/ui/QueryErrorState';

const TeachersPage: React.FC = () => {
  const navigate = useNavigate();
  const teachersQuery = useDemoDataQuery(demoQueryKeys.teachers, () => demoData.listTeachers());
  const teachers = useMemo(() => teachersQuery.data ?? [], [teachersQuery.data]);
  const [query, setQuery] = useState('');
  const [subject, setSubject] = useState('all');

  const subjects = useMemo(() => Array.from(new Set(teachers.map((t) => t.subject))).sort(), [teachers]);
  const visible = filterTeachers(teachers, { query, subject });

  return (
    <AnimatedFade>
      <div className="p-4 sm:p-6 lg:p-8 space-y-4 sm:space-y-6">
        <AnimatedSlideUp>
          <div>
            <h1 className="text-xl sm:text-2xl font-bold text-gray-900 dark:text-gray-100">Teachers</h1>
            <p className="text-sm sm:text-base text-gray-600 dark:text-gray-400 mt-1">
              Faculty directory and class assignments
            </p>
          </div>
        </AnimatedSlideUp>

        <AnimatedSlideUp delay={0.05}>
          <div className="flex flex-col sm:flex-row gap-4 items-center justify-between bg-white dark:bg-gray-900 rounded-xl p-4 border border-gray-200 dark:border-gray-800">
            <div className="relative flex-1 max-w-md w-full">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" aria-hidden="true" />
              <input
                type="text"
                aria-label="Search teachers"
                placeholder="Search by name, subject, or email..."
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                className="w-full pl-10 pr-4 py-2 bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg text-gray-900 dark:text-gray-100 placeholder-gray-500 dark:placeholder-gray-400 focus:ring-2 focus:ring-primary-500 focus:border-transparent"
              />
            </div>
            <select aria-label="Filter by subject" value={subject} onChange={(e) => setSubject(e.target.value)} className="px-3 py-2 bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg text-gray-900 dark:text-gray-100">
              <option value="all">All Subjects</option>
              {subjects.map((s) => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>
          </div>
        </AnimatedSlideUp>

        <AnimatedSlideUp delay={0.1}>
          <h2 className="text-lg font-semibold text-gray-900 dark:text-gray-100">
            All Teachers {visible.length > 0 && <span className="text-gray-500 dark:text-gray-400 font-normal">({visible.length})</span>}
          </h2>
          <div className="mt-4 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6">
            {teachersQuery.isLoading &&
              <div role="status" aria-live="polite" className="contents">
                <span className="sr-only">Loading teachers…</span>
                {Array.from({ length: 6 }).map((_, i) => (
                  <div key={i} className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl p-5 animate-pulse h-32" />
                ))}
              </div>}
            {!teachersQuery.isLoading && !teachersQuery.error && visible.map((t) => (
              <div key={t.id} className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl p-5 hover:shadow-lg transition-shadow">
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 bg-gradient-to-br from-primary-500 to-secondary-500 rounded-full flex items-center justify-center text-white font-bold">
                    {t.name.split(' ').map((n) => n[0]).slice(1, 3).join('')}
                  </div>
                  <div className="min-w-0">
                    <h3 className="text-base font-semibold text-gray-900 dark:text-gray-100 truncate">{t.name}</h3>
                    <p className="text-sm text-gray-600 dark:text-gray-400 truncate">{t.subject} · {t.department}</p>
                  </div>
                </div>
                <div className="mt-4 flex items-center justify-between">
                  <span className="inline-flex items-center gap-1 text-sm text-gray-600 dark:text-gray-400">
                    <Mail className="w-4 h-4" aria-hidden="true" /> {t.classesCount} {t.classesCount === 1 ? 'class' : 'classes'}
                  </span>
                  <button onClick={() => navigate(`/teachers/${t.id}`)} className="px-3 py-1.5 text-sm bg-primary-50 dark:bg-primary-900/20 text-primary-600 dark:text-primary-400 rounded-lg hover:bg-primary-100 dark:hover:bg-primary-900/30 transition-colors">
                    View profile
                  </button>
                </div>
              </div>
            ))}
            {teachersQuery.error && <QueryErrorState error={teachersQuery.error} onRetry={() => { void teachersQuery.refetch(); }} isRetrying={teachersQuery.isFetching} className="col-span-full" />}
            {!teachersQuery.isLoading && !teachersQuery.error && visible.length === 0 && (
              <div className="col-span-full text-center py-12 text-gray-600 dark:text-gray-400">
                <GraduationCap className="w-12 h-12 mx-auto mb-3 text-gray-400" aria-hidden="true" />
                No teachers match your filters.
              </div>
            )}
          </div>
        </AnimatedSlideUp>
      </div>
    </AnimatedFade>
  );
};

export default TeachersPage;
