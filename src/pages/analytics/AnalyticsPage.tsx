import React, { useMemo, useState } from 'react';
import { CalendarDays, TrendingUp, Users, CheckCircle, Clock, XCircle, ChevronRight, X } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { AnimatedFade } from '../../components/ui/animations';
import { demoData, getDemoDataSnapshot } from '../../services/demoData';
import { summarizeAttendance, summarizeByClass } from '../../services/queryUtils';
import { demoQueryKeys, useDemoDataQuery } from '../../hooks/useDemoData';
import { QueryErrorState } from '../../components/ui/QueryErrorState';

const isoDays = (n: number): string[] => {
  const out: string[] = [];
  const today = new Date();
  for (let i = n - 1; i >= 0; i--) {
    const d = new Date(today);
    d.setDate(today.getDate() - i);
    out.push(d.toISOString().split('T')[0]);
  }
  return out;
};

const AnalyticsPage: React.FC = () => {
  const classes = useMemo(() => getDemoDataSnapshot().classes, []);
  const navigate = useNavigate();
  const [classFilter, setClassFilter] = useState('all');
  const [date, setDate] = useState(() => new Date().toISOString().split('T')[0]);
  const [drillDown, setDrillDown] = useState<{ kind: 'class'; classId: string } | { kind: 'date'; date: string } | null>(null);

  const scopeIds = useMemo(() => (classFilter === 'all' ? classes.map((c) => c.id) : [classFilter]), [classFilter, classes]);
  const analyticsQuery = useDemoDataQuery(demoQueryKeys.analytics(classFilter, date), async () => {
    const dayRegisters = await Promise.all(scopeIds.map((classId) => demoData.getRegister(classId, date)));
    const dayRecords = dayRegisters.flat().map((record) => ({ classId: record.student.classId, status: record.status }));
    const summary = summarizeAttendance(dayRecords.map((record) => ({ status: record.status })));
    const byClass = summarizeByClass(dayRecords);
    const days = isoDays(7);
    const registersByDay = await Promise.all(
      days.map((day) => Promise.all(scopeIds.map((classId) => demoData.getRegister(classId, day)))),
    );
    const trend = days.map((day, index) => {
      const dailySummary = summarizeAttendance(registersByDay[index].flat().map((record) => ({ status: record.status })));
      return { date: day, rate: dailySummary.rate, marked: dailySummary.marked };
    });
    return { summary, byClass, trend };
  });
  const summary = analyticsQuery.data?.summary ?? summarizeAttendance([]);
  const byClass = analyticsQuery.data?.byClass ?? {};
  const trend = analyticsQuery.data?.trend ?? [];
  const loading = analyticsQuery.isLoading;
  const drilldownQuery = useDemoDataQuery(
    demoQueryKeys.analyticsDrilldown(drillDown, date, classFilter),
    async () => {
      if (!drillDown) return [];
      const classIds = drillDown.kind === 'class' ? [drillDown.classId] : scopeIds;
      const selectedDate = drillDown.kind === 'date' ? drillDown.date : date;
      const registers = await Promise.all(classIds.map((classId) => demoData.getRegister(classId, selectedDate)));
      return registers.flat();
    },
  );
  const drillRows = drilldownQuery.data ?? [];
  const classLabel = (id: string) => {
    const c = classes.find((x) => x.id === id);
    return c ? `${c.grade}-${c.section}` : id;
  };

  const openDrillDown = (selection: { kind: 'class'; classId: string } | { kind: 'date'; date: string }) => {
    setDrillDown(selection);
  };

  const closeDrillDown = () => {
    setDrillDown(null);
  };

  const statusBars = [
    { label: 'Present', value: summary.present, tone: 'bg-green-500', icon: CheckCircle },
    { label: 'Late', value: summary.late, tone: 'bg-yellow-500', icon: Clock },
    { label: 'Absent', value: summary.absent, tone: 'bg-red-500', icon: XCircle },
    { label: 'Excused', value: summary.excused, tone: 'bg-gray-400', icon: Users },
  ];

  return (
    <AnimatedFade>
      <div className="p-4 sm:p-6 lg:p-8 space-y-4 sm:space-y-6 lg:space-y-8">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl sm:text-3xl font-semibold text-gray-900 dark:text-gray-100">Analytics</h1>
            <p className="text-sm sm:text-base text-gray-600 dark:text-gray-400 mt-1">
              Attendance trends derived from the demo register data ({summary.marked} records on {date}).
            </p>
          </div>
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 sm:gap-3">
            <div className="flex items-center gap-2">
              <label htmlFor="an-class" className="text-sm text-gray-600 dark:text-gray-400">Class</label>
              <select id="an-class" value={classFilter} onChange={(e) => setClassFilter(e.target.value)} className="px-3 py-2 text-sm bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg text-gray-700 dark:text-gray-300">
                <option value="all">All classes</option>
                {classes.map((c) => (
                  <option key={c.id} value={c.id}>Grade {c.grade}-{c.section}</option>
                ))}
              </select>
            </div>
            <div className="flex items-center gap-2">
              <CalendarDays className="w-4 h-4 text-gray-400" aria-hidden="true" />
              <input type="date" aria-label="Report date" value={date} onChange={(e) => setDate(e.target.value)} className="px-3 py-2 text-sm bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg text-gray-700 dark:text-gray-300" />
            </div>
          </div>
        </div>

        {analyticsQuery.error && <QueryErrorState error={analyticsQuery.error} onRetry={() => { void analyticsQuery.refetch(); }} isRetrying={analyticsQuery.isFetching} />}

        {/* KPIs */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
          {[
            { label: "Today's attendance rate", value: `${summary.rate}%`, icon: TrendingUp },
            { label: 'Present / Late', value: `${summary.present + summary.late}`, icon: CheckCircle },
            { label: 'Absent', value: summary.absent, icon: XCircle },
            { label: 'Marked', value: summary.marked, icon: Users },
          ].map((k) => (
            <div key={k.label} className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-lg p-4 sm:p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-600 dark:text-gray-400">{k.label}</p>
                  <p className="text-2xl font-semibold text-gray-900 dark:text-gray-100 mt-2">{loading ? '…' : k.value}</p>
                </div>
                <k.icon className="w-6 h-6 text-primary-600 dark:text-primary-400" aria-hidden="true" />
              </div>
            </div>
          ))}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-6 lg:gap-8">
          {/* Status breakdown */}
          <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-lg p-4 sm:p-6">
            <h2 className="text-base sm:text-lg font-semibold text-gray-900 dark:text-gray-100 mb-4">Status breakdown ({date})</h2>
            {loading ? (
              <p className="text-gray-600 dark:text-gray-400">Loading…</p>
            ) : summary.marked === 0 ? (
              <p className="text-gray-600 dark:text-gray-400">No registers marked for this selection.</p>
            ) : (
              <ul className="space-y-4">
                {statusBars.map((s) => {
                  const pct = summary.marked ? Math.round((s.value / summary.marked) * 100) : 0;
                  return (
                    <li key={s.label}>
                      <div className="flex items-center justify-between mb-1">
                        <span className="inline-flex items-center gap-2 text-sm text-gray-700 dark:text-gray-300"><s.icon className="w-4 h-4" aria-hidden="true" /> {s.label}</span>
                        <span className="text-sm text-gray-600 dark:text-gray-400">{s.value} · {pct}%</span>
                      </div>
                      <div className="w-full h-2 bg-gray-200 dark:bg-gray-600 rounded-full" role="progressbar" aria-label={s.label} aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100}>
                        <div className={`${s.tone} h-2 rounded-full`} style={{ width: `${pct}%` }} />
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>

          {/* 7-day trend */}
          <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-lg p-4 sm:p-6">
            <h2 className="text-base sm:text-lg font-semibold text-gray-900 dark:text-gray-100 mb-4">7-day attendance trend</h2>
            {loading ? (
              <p className="text-gray-600 dark:text-gray-400">Loading…</p>
            ) : (
              <ul className="space-y-3">
                {trend.map((t) => (
                  <li key={t.date}>
                    <button
                      type="button"
                      aria-label={`Attendance on ${t.date}`}
                      onClick={() => openDrillDown({ kind: 'date', date: t.date })}
                      className="flex w-full items-center gap-3 rounded-lg px-1 py-1 text-left hover:bg-gray-50 dark:hover:bg-gray-800"
                    >
                    <span className="w-24 text-xs text-gray-600 dark:text-gray-400 shrink-0">{t.date.slice(5)}</span>
                    <div className="flex-1 h-2 bg-gray-200 dark:bg-gray-600 rounded-full" role="progressbar" aria-label={`Attendance on ${t.date}`} aria-valuenow={t.rate} aria-valuemin={0} aria-valuemax={100}>
                      <div className="bg-primary-500 h-2 rounded-full" style={{ width: `${t.rate}%` }} />
                    </div>
                    <span className="w-10 text-right text-sm text-gray-700 dark:text-gray-300">{t.rate}%</span>
                    <ChevronRight className="h-4 w-4 text-gray-400" aria-hidden="true" />
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>

        {/* Class performance */}
        <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-lg overflow-hidden">
          <div className="px-4 sm:px-6 py-4 border-b border-gray-200 dark:border-gray-800">
            <h2 className="text-base sm:text-lg font-semibold text-gray-900 dark:text-gray-100">Class performance ({date})</h2>
          </div>
          <div className="overflow-x-auto">
            <table className="min-w-full">
              <thead className="bg-gray-50 dark:bg-gray-800">
                <tr>
                  {['Class', 'Marked', 'Present', 'Late', 'Absent', 'Rate'].map((h) => (
                    <th key={h} className="px-3 sm:px-6 py-3 text-left text-xs font-medium text-gray-600 dark:text-gray-400 uppercase tracking-wider">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200 dark:divide-gray-800">
                {loading ? (
                  <tr><td colSpan={6} className="px-6 py-8 text-center text-gray-600 dark:text-gray-400">Loading…</td></tr>
                ) : Object.keys(byClass).length === 0 ? (
                  <tr><td colSpan={6} className="px-6 py-8 text-center text-gray-600 dark:text-gray-400">No data for this selection.</td></tr>
                ) : (
                  Object.entries(byClass).map(([cid, s]) => (
                    <tr
                      key={cid}
                      onClick={() => openDrillDown({ kind: 'class', classId: cid })}
                      className="cursor-pointer hover:bg-gray-50 dark:hover:bg-gray-800"
                    >
                      <td className="px-3 sm:px-6 py-4 text-sm font-medium text-gray-900 dark:text-gray-100">{classLabel(cid)}</td>
                      <td className="px-3 sm:px-6 py-4 text-sm text-gray-700 dark:text-gray-300">{s.marked}</td>
                      <td className="px-3 sm:px-6 py-4 text-sm text-green-700 dark:text-green-400">{s.present}</td>
                      <td className="px-3 sm:px-6 py-4 text-sm text-yellow-700 dark:text-yellow-400">{s.late}</td>
                      <td className="px-3 sm:px-6 py-4 text-sm text-red-700 dark:text-red-400">{s.absent}</td>
                      <td className="px-3 sm:px-6 py-4 text-sm font-medium text-gray-900 dark:text-gray-100">{s.rate}%</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        {drillDown && (
          <div className="fixed inset-0 z-[70]" role="presentation">
            <button type="button" aria-label="Close analytics drill-down" onClick={closeDrillDown} className="absolute inset-0 bg-black/40" />
            <aside
              role="dialog"
              aria-modal="true"
              aria-labelledby="analytics-drilldown-title"
              className="absolute right-0 top-0 h-full w-full max-w-md overflow-y-auto border-l border-gray-200 bg-white p-5 shadow-xl dark:border-gray-700 dark:bg-gray-900"
            >
              <div className="mb-5 flex items-start justify-between gap-3">
                <div>
                  <h2 id="analytics-drilldown-title" className="text-lg font-semibold text-gray-900 dark:text-gray-100">
                    {drillDown.kind === 'class' ? `Grade ${classLabel(drillDown.classId)} drill-down` : `Attendance on ${drillDown.date}`}
                  </h2>
                  <p className="mt-1 text-sm text-gray-600 dark:text-gray-400">{drillRows.length} student records</p>
                </div>
                <button type="button" aria-label="Close analytics details" onClick={closeDrillDown} className="rounded-lg p-2 text-gray-500 hover:bg-gray-100 dark:hover:bg-gray-800">
                  <X className="h-5 w-5" aria-hidden="true" />
                </button>
              </div>
              {drillRows.length === 0 ? (
                <p className="rounded-lg border border-dashed border-gray-300 p-8 text-center text-sm text-gray-600 dark:border-gray-700 dark:text-gray-400">No student records for this selection.</p>
              ) : (
                <ul className="divide-y divide-gray-200 dark:divide-gray-800">
                  {drillRows.map(({ student, status }) => (
                    <li key={student.id} className="flex items-center justify-between gap-3 py-3">
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium text-gray-900 dark:text-gray-100">{student.name}</p>
                        <p className="text-xs text-gray-600 dark:text-gray-400">{student.rollNumber}</p>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="capitalize text-sm text-gray-700 dark:text-gray-300">{status}</span>
                        <button type="button" onClick={() => navigate(`/students/${student.id}`)} className="rounded-lg border border-gray-300 px-2 py-1 text-xs text-primary-700 dark:border-gray-700 dark:text-primary-300">View</button>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </aside>
          </div>
        )}
      </div>
    </AnimatedFade>
  );
};

export default AnalyticsPage;