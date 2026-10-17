import React, { useEffect, useMemo, useState } from 'react';
import { Download, Play, RefreshCw } from 'lucide-react';
import { AnimatedFade, AnimatedSlideUp } from '../../components/ui/animations';
import { demoData, allClasses } from '../../services/demoData';
import { downloadCsv } from '../../utils/csv';
import { paginate } from '../../services/queryUtils';
import type { Student } from '../../types';

type ReportType = 'daily' | 'classSummary' | 'studentHistory';

type Row = Array<string | number>;

const ReportsPage: React.FC = () => {
  const [students, setStudents] = useState<Student[]>([]);
  const [type, setType] = useState<ReportType>('classSummary');
  const [classId, setClassId] = useState(allClasses[0]?.id ?? '');
  const [studentId, setStudentId] = useState('');
  const [date, setDate] = useState(() => new Date().toISOString().split('T')[0]);
  const [rows, setRows] = useState<Row[]>([]);
  const [status, setStatus] = useState<'idle' | 'loading' | 'done' | 'empty'>('idle');
  const [message, setMessage] = useState('');
  const [generatedCount, setGeneratedCount] = useState(0);
  const [page, setPage] = useState(1);
  const [sortCol, setSortCol] = useState<number | null>(null);
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('asc');

  useEffect(() => {
    let active = true;
    demoData.listStudents({ pageSize: 100 }).then((p) => {
      if (!active) return;
      setStudents(p.items);
      if (p.items[0]) setStudentId(p.items[0].id);
    });
    return () => {
      active = false;
    };
  }, []);

  const invalidClass = type === 'daily' && !classId;
  const invalidStudent = type === 'studentHistory' && !studentId;
  const invalidDate = type === 'daily' && !/^\d{4}-\d{2}-\d{2}$/.test(date);

  const generate = async () => {
    setStatus('loading');
    setMessage('');
    setPage(1);
    setSortCol(null);
    try {
      let nextRows: Row[] = [];
      if (type === 'daily') {
        const res = await demoData.reportDaily(classId, date);
        nextRows = res.rows;
        setMessage(`Daily attendance for ${date}`);
      } else if (type === 'classSummary') {
        nextRows = await demoData.reportClassSummary();
        setMessage('Class attendance summary (current rates)');
      } else {
        const res = await demoData.reportStudentHistory(studentId, 14);
        nextRows = res ? res.rows : [];
        setMessage(res ? `Last ${res.rows.length - 1} days for ${res.student.name}` : '');
      }
      setRows(nextRows);
      const dataRows = nextRows.length - 1;
      if (dataRows <= 0) {
        setStatus('empty');
        setMessage(nextRows.length ? 'No records for the selected filters.' : 'No data available.');
      } else {
        setStatus('done');
        setGeneratedCount((c) => c + 1);
      }
    } catch {
      setStatus('empty');
      setMessage('Could not generate the report.');
    }
  };

  const sorted = useMemo(() => {
    if (!rows.length || sortCol == null) return rows;
    const header = rows[0];
    const body = rows.slice(1);
    body.sort((a, b) => {
      const av = a[sortCol];
      const bv = b[sortCol];
      if (typeof av === 'number' && typeof bv === 'number') return av - bv;
      return String(av).localeCompare(String(bv));
    });
    return sortDir === 'desc' ? [header, ...body.reverse()] : [header, ...body];
  }, [rows, sortCol, sortDir]);

  const pageData = useMemo(() => {
    if (!sorted.length) return { items: [], page: 1, total: 0, totalPages: 1, pageSize: 10 };
    return paginate(sorted.slice(1).length ? [sorted[0], ...sorted.slice(1)] : sorted, page, 10);
  }, [sorted, page]);

  const download = () => {
    if (rows.length > 1) downloadCsv(`report-${type}-${Date.now()}`, sorted);
  };

  const toggleSort = (col: number) => {
    if (sortCol === col) setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'));
    else { setSortCol(col); setSortDir('asc'); }
  };

  const header = rows[0] ?? [];
  const dataRows = rows.slice(1);

  return (
    <AnimatedFade>
      <div className="p-4 sm:p-6 lg:p-8 space-y-4 sm:space-y-6">
        <AnimatedSlideUp>
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <h1 className="text-2xl sm:text-3xl font-bold text-gray-900 dark:text-gray-100">Reports</h1>
              <p className="text-sm sm:text-base text-gray-600 dark:text-gray-400 mt-1">
                Generate attendance reports from the demo data and export as CSV.
              </p>
            </div>
          </div>
        </AnimatedSlideUp>

        <AnimatedSlideUp delay={0.05}>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
            {[
              { label: 'Generated this session', value: generatedCount },
              { label: 'Classes', value: allClasses.length },
              { label: 'Students', value: students.length },
              { label: 'Report rows', value: dataRows.length },
            ].map((s) => (
              <div key={s.label} className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-lg p-4 sm:p-6">
                <p className="text-sm text-gray-600 dark:text-gray-400">{s.label}</p>
                <p className="text-2xl font-bold text-gray-900 dark:text-gray-100 mt-1">{s.value}</p>
              </div>
            ))}
          </div>
        </AnimatedSlideUp>

        <AnimatedSlideUp delay={0.1}>
          <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl p-4 sm:p-6">
            <h2 className="text-base sm:text-lg font-semibold text-gray-900 dark:text-gray-100 mb-4">Report generator</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
              <div>
                <label htmlFor="rep-type" className="block text-sm font-medium text-gray-600 dark:text-gray-400 mb-1">Report type</label>
                <select id="rep-type" value={type} onChange={(e) => setType(e.target.value as ReportType)} className="w-full px-3 py-2 bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg text-gray-900 dark:text-gray-100">
                  <option value="classSummary">Class summary</option>
                  <option value="daily">Daily attendance</option>
                  <option value="studentHistory">Student history</option>
                </select>
              </div>

              {type === 'daily' && (
                <div>
                  <label htmlFor="rep-class" className="block text-sm font-medium text-gray-600 dark:text-gray-400 mb-1">Class</label>
                  <select id="rep-class" value={classId} onChange={(e) => setClassId(e.target.value)} className="w-full px-3 py-2 bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg text-gray-900 dark:text-gray-100">
                    {allClasses.map((c) => (
                      <option key={c.id} value={c.id}>Grade {c.grade}-{c.section}</option>
                    ))}
                  </select>
                </div>
              )}
              {type === 'daily' && (
                <div>
                  <label htmlFor="rep-date" className="block text-sm font-medium text-gray-600 dark:text-gray-400 mb-1">Date</label>
                  <input id="rep-date" type="date" value={date} onChange={(e) => setDate(e.target.value)} className="w-full px-3 py-2 bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg text-gray-900 dark:text-gray-100" />
                </div>
              )}
              {type === 'studentHistory' && (
                <div>
                  <label htmlFor="rep-student" className="block text-sm font-medium text-gray-600 dark:text-gray-400 mb-1">Student</label>
                  <select id="rep-student" value={studentId} onChange={(e) => setStudentId(e.target.value)} className="w-full px-3 py-2 bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg text-gray-900 dark:text-gray-100">
                    {students.map((s) => (
                      <option key={s.id} value={s.id}>{s.name} ({s.rollNumber})</option>
                    ))}
                  </select>
                </div>
              )}

              <div className="flex items-end gap-2">
                <button onClick={generate} disabled={status === 'loading' || invalidClass || invalidStudent || invalidDate} className="flex-1 px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 disabled:opacity-50 inline-flex items-center justify-center gap-2">
                  <Play className="w-4 h-4" aria-hidden="true" /> Generate
                </button>
                <button onClick={download} disabled={dataRows.length === 0} className="px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800 disabled:opacity-50 inline-flex items-center gap-2">
                  <Download className="w-4 h-4" aria-hidden="true" /> CSV
                </button>
              </div>
            </div>
            {(invalidClass || invalidStudent || invalidDate) && (
              <p className="mt-3 text-sm text-danger-600 dark:text-danger-400">Please complete the selected report's fields.</p>
            )}
          </div>
        </AnimatedSlideUp>

        <AnimatedSlideUp delay={0.15}>
          <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-lg overflow-hidden">
            <div className="px-4 sm:px-6 py-4 border-b border-gray-200 dark:border-gray-800 flex items-center justify-between">
              <h2 className="text-base sm:text-lg font-semibold text-gray-900 dark:text-gray-100">Preview</h2>
              {status === 'done' && (
                <button onClick={() => { setRows([]); setStatus('idle'); setMessage(''); }} className="text-sm text-gray-600 dark:text-gray-400 hover:text-gray-900 inline-flex items-center gap-1">
                  <RefreshCw className="w-4 h-4" aria-hidden="true" /> Clear
                </button>
              )}
            </div>

            {status === 'idle' && <div className="p-12 text-center text-gray-600 dark:text-gray-400">Choose a report and click Generate.</div>}
            {status === 'loading' && <div className="p-12 text-center text-gray-600 dark:text-gray-400">Generating…</div>}
            {status === 'empty' && <div className="p-12 text-center text-gray-600 dark:text-gray-400" role="status">{message || 'No data available.'}</div>}

            {status === 'done' && (
              <>
                {message && <p className="px-4 sm:px-6 pt-4 text-sm text-gray-600 dark:text-gray-400">{message}</p>}
                <div className="overflow-x-auto">
                  <table className="min-w-full">
                    <thead className="bg-gray-50 dark:bg-gray-800">
                      <tr>
                        {header.map((h, i) => (
                          <th key={i} onClick={() => toggleSort(i)} className="px-3 sm:px-6 py-3 text-left text-xs font-medium text-gray-600 dark:text-gray-400 uppercase tracking-wider cursor-pointer select-none">
                            {String(h)}{sortCol === i ? (sortDir === 'asc' ? ' ▲' : ' ▼') : ''}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-200 dark:divide-gray-800">
                      {pageData.items.slice(1).map((row, ri) => (
                        <tr key={ri} className="hover:bg-gray-50 dark:hover:bg-gray-800">
                          {row.map((cell, ci) => (
                            <td key={ci} className="px-3 sm:px-6 py-4 text-sm text-gray-900 dark:text-gray-100">{String(cell)}</td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <div className="px-4 sm:px-6 py-4 border-t border-gray-200 dark:border-gray-800 flex items-center justify-between">
                  <span className="text-sm text-gray-600 dark:text-gray-400">{dataRows.length} rows</span>
                  <div className="flex items-center gap-2">
                    <button disabled={pageData.page <= 1} onClick={() => setPage((p) => Math.max(1, p - 1))} className="px-3 py-1 text-sm border border-gray-300 dark:border-gray-600 rounded-lg disabled:opacity-50">Prev</button>
                    <span className="text-sm text-gray-700 dark:text-gray-300">Page {pageData.page} / {pageData.totalPages}</span>
                    <button disabled={pageData.page >= pageData.totalPages} onClick={() => setPage((p) => p + 1)} className="px-3 py-1 text-sm border border-gray-300 dark:border-gray-600 rounded-lg disabled:opacity-50">Next</button>
                  </div>
                </div>
              </>
            )}
          </div>
        </AnimatedSlideUp>
      </div>
    </AnimatedFade>
  );
};

export default ReportsPage;
