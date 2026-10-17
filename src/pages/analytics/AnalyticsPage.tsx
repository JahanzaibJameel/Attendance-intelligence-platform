import React, { useEffect, useMemo, useState } from 'react';
import { CalendarDays, TrendingUp, Users, CheckCircle, Clock, XCircle } from 'lucide-react';
import { AnimatedFade } from '../../components/ui/animations';
import { demoData, allClasses } from '../../services/demoData';
import { summarizeAttendance, summarizeByClass } from '../../services/queryUtils';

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
  const [classFilter, setClassFilter] = useState('all');
  const [date, setDate] = useState(() => new Date().toISOString().split('T')[0]);
  const [loading, setLoading] = useState(true);
  const [summary, setSummary] = useState(() => summarizeAttendance([]));
  const [byClass, setByClass] = useState<Record<string, ReturnType<typeof summarizeAttendance>>>({});
  const [trend, setTrend] = useState<Array<{ date: string; rate: number; marked: number }>>([]);

  const scopeIds = useMemo(() => (classFilter === 'all' ? allClasses.map((c) => c.id) : [classFilter]), [classFilter]);
  const classLabel = (id: string) => {
    const c = allClasses.find((x) => x.id === id);
    return c ? `${c.grade}-${c.section}` : id;
  };

  useEffect(() => {
    let active = true;
    const load = async () => {
      const dayRegs = await Promise.all(scopeIds.map((cid) => demoData.getRegister(cid, date)));
      const dayRecords = dayRegs.flat().map((r) => ({ classId: r.student.classId, status: r.status }));
      const sum = summarizeAttendance(dayRecords.map((r) => ({ status: r.status })));
      const byC = summarizeByClass(dayRecords);

      const days = isoDays(7);
      const perDay = await Promise.all(
        days.map((d) => Promise.all(scopeIds.map((cid) => demoData.getRegister(cid, d)))),
      );
      const t = days.map((d, i) => {
        const s = summarizeAttendance(perDay[i].flat().map((r) => ({ status: r.status })));
        return { date: d, rate: s.rate, marked: s.marked };
      });

      if (active) {
        setSummary(sum);
        setByClass(byC);
        setTrend(t);
        setLoading(false);
      }
    };
    load();
    return () => {
      active = false;
    };
  }, [scopeIds, date]);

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
              <select id="an-class" value={classFilter} onChange={(e) => { setLoading(true); setClassFilter(e.target.value); }} className="px-3 py-2 text-sm bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg text-gray-700 dark:text-gray-300">
                <option value="all">All classes</option>
                {allClasses.map((c) => (
                  <option key={c.id} value={c.id}>Grade {c.grade}-{c.section}</option>
                ))}
              </select>
            </div>
            <div className="flex items-center gap-2">
              <CalendarDays className="w-4 h-4 text-gray-400" aria-hidden="true" />
              <input type="date" aria-label="Report date" value={date} onChange={(e) => { setLoading(true); setDate(e.target.value); }} className="px-3 py-2 text-sm bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg text-gray-700 dark:text-gray-300" />
            </div>
          </div>
        </div>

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
                  <li key={t.date} className="flex items-center gap-3">
                    <span className="w-24 text-xs text-gray-600 dark:text-gray-400 shrink-0">{t.date.slice(5)}</span>
                    <div className="flex-1 h-2 bg-gray-200 dark:bg-gray-600 rounded-full" role="progressbar" aria-label={`Attendance on ${t.date}`} aria-valuenow={t.rate} aria-valuemin={0} aria-valuemax={100}>
                      <div className="bg-primary-500 h-2 rounded-full" style={{ width: `${t.rate}%` }} />
                    </div>
                    <span className="w-10 text-right text-sm text-gray-700 dark:text-gray-300">{t.rate}%</span>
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
                    <tr key={cid} className="hover:bg-gray-50 dark:hover:bg-gray-800">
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
      </div>
    </AnimatedFade>
  );
};

export default AnalyticsPage;