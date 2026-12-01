import React, { useEffect, useMemo, useState } from 'react';
import { Bookmark, Download, Play, RefreshCw, Printer, Trash2 } from 'lucide-react';
import { AnimatedFade, AnimatedSlideUp } from '../../components/ui/animations';
import { demoData, getDemoDataSnapshot } from '../../services/demoData';
import { downloadCsv } from '../../utils/csv';
import { paginateWithHeader } from '../../services/queryUtils';
import { deleteRecord, getAllRecords, putRecords } from '../../services/storage/database';
import { demoQueryKeys, useDemoDataQuery } from '../../hooks/useDemoData';
import { QueryErrorState } from '../../components/ui/QueryErrorState';

type Row = Array<string | number>;
type ReportType = 'daily' | 'classSummary' | 'studentHistory';
interface SavedReportConfig {
  id: string;
  name: string;
  type: ReportType;
  classId: string;
  studentId: string;
  date: string;
  updatedAt: string;
}

const createReportConfigId = () => `report_config_${Date.now()}`;

const ReportsPage: React.FC = () => {
  const { classes } = getDemoDataSnapshot();
  const studentsQuery = useDemoDataQuery(demoQueryKeys.reportStudents, async () =>
    (await demoData.listStudents({ pageSize: 100 })).items,
  );
  const students = studentsQuery.data ?? [];
  const [type, setType] = useState<ReportType>('classSummary');
  const [classId, setClassId] = useState(classes[0]?.id ?? '');
  const [studentId, setStudentId] = useState('');
  const [date, setDate] = useState(() => new Date().toISOString().split('T')[0]);
  const [rows, setRows] = useState<Row[]>([]);
  const [status, setStatus] = useState<'idle' | 'loading' | 'done' | 'empty'>('idle');
  const [message, setMessage] = useState('');
  const [generatedCount, setGeneratedCount] = useState(0);
  const [page, setPage] = useState(1);
  const [sortCol, setSortCol] = useState<number | null>(null);
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('asc');
  const [savedName, setSavedName] = useState('');
  const [savedConfigs, setSavedConfigs] = useState<SavedReportConfig[]>([]);
  const [saveError, setSaveError] = useState('');

  useEffect(() => {
    let active = true;
    getAllRecords<SavedReportConfig>('reportConfigs')
      .then((configs) => active && setSavedConfigs(configs.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))))
      .catch(() => active && setSaveError('Could not load saved report configurations.'));
    return () => {
      active = false;
    };
  }, []);

  const invalidClass = type === 'daily' && !classId;
  const selectedStudentId = studentId || students[0]?.id || '';
  const invalidStudent = type === 'studentHistory' && !selectedStudentId;
  const invalidDate = type === 'daily' && !/^\d{4}-\d{2}-\d{2}$/.test(date);

  const saveConfiguration = async () => {
    setSaveError('');
    const name = savedName.trim();
    if (!name) {
      setSaveError('Enter a name for this report configuration.');
      return;
    }
    if (invalidClass || invalidStudent || invalidDate) {
      setSaveError('Complete the report fields before saving.');
      return;
    }
    const config: SavedReportConfig = {
      id: createReportConfigId(),
      name,
      type,
      classId,
      studentId: selectedStudentId,
      date,
      updatedAt: new Date().toISOString(),
    };
    try {
      await putRecords('reportConfigs', [config]);
      setSavedConfigs((current) => [config, ...current]);
      setSavedName('');
    } catch {
      setSaveError('Could not save this report configuration.');
    }
  };

  const applyConfiguration = (config: SavedReportConfig) => {
    setType(config.type);
    setClassId(config.classId);
    setStudentId(config.studentId);
    setDate(config.date);
    setSaveError('');
  };

  const deleteConfiguration = async (id: string) => {
    try {
      await deleteRecord('reportConfigs', id);
      setSavedConfigs((current) => current.filter((config) => config.id !== id));
    } catch {
      setSaveError('Could not delete this report configuration.');
    }
  };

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
        const res = await demoData.reportStudentHistory(selectedStudentId, 14);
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
    return paginateWithHeader(sorted, page, 10);
  }, [sorted, page]);

  const download = () => {
    if (rows.length > 1) downloadCsv(`report-${type}-${Date.now()}`, sorted);
  };

  const printAsPdf = () => {
    if (rows.length > 1) window.print();
  };

  const toggleSort = (col: number) => {
    if (sortCol === col) setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'));
    else { setSortCol(col); setSortDir('asc'); }
  };

  const header = pageData.header;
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
              { label: 'Classes', value: classes.length },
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
        {studentsQuery.error && <QueryErrorState error={studentsQuery.error} onRetry={() => { void studentsQuery.refetch(); }} isRetrying={studentsQuery.isFetching} />}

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
                    {classes.map((c) => (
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
                  {studentsQuery.isLoading && <p role="status" className="mb-1 text-xs text-gray-600 dark:text-gray-400">Loading students…</p>}
                  <select id="rep-student" value={selectedStudentId} onChange={(e) => setStudentId(e.target.value)} className="w-full px-3 py-2 bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg text-gray-900 dark:text-gray-100">
                    {students.map((s) => (
                      <option key={s.id} value={s.id}>{s.name} ({s.rollNumber})</option>
                    ))}
                  </select>
                </div>
              )}

              <div className="flex min-w-0 flex-col gap-2 sm:flex-row sm:items-end">
                <button onClick={generate} disabled={status === 'loading' || invalidClass || invalidStudent || invalidDate} className="w-full px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 disabled:opacity-50 inline-flex items-center justify-center gap-2 sm:w-auto sm:flex-1">
                  <Play className="w-4 h-4 shrink-0" aria-hidden="true" /> Generate
                </button>
                <div className="grid w-full grid-cols-2 gap-2 sm:w-auto">
                  <button onClick={download} disabled={dataRows.length === 0} className="min-w-0 px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800 disabled:opacity-50 inline-flex items-center justify-center gap-2">
                    <Download className="w-4 h-4 shrink-0" aria-hidden="true" /> CSV
                  </button>
                  <button onClick={printAsPdf} disabled={dataRows.length === 0} className="min-w-0 px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800 disabled:opacity-50 inline-flex items-center justify-center gap-2 text-center">
                    <Printer className="w-4 h-4 shrink-0" aria-hidden="true" /> <span>Print / Save PDF</span>
                  </button>
                </div>
              </div>
            </div>
            {(invalidClass || invalidStudent || invalidDate) && (
              <p className="mt-3 text-sm text-danger-600 dark:text-danger-400">Please complete the selected report's fields.</p>
            )}
            <div className="mt-4 border-t border-gray-200 pt-4 dark:border-gray-800">
              <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_auto]">
                <div>
                  <label htmlFor="saved-report-name" className="mb-1 block text-sm font-medium text-gray-600 dark:text-gray-400">Saved configuration name</label>
                  <input
                    id="saved-report-name"
                    value={savedName}
                    onChange={(event) => setSavedName(event.target.value)}
                    placeholder="e.g. Daily Grade 10A"
                    className="w-full rounded-lg border border-gray-200 bg-gray-50 px-3 py-2 text-gray-900 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-100"
                  />
                </div>
                <button
                  type="button"
                  onClick={() => void saveConfiguration()}
                  className="mt-auto inline-flex min-h-10 items-center justify-center gap-2 rounded-lg border border-primary-300 px-4 py-2 text-sm font-medium text-primary-700 hover:bg-primary-50 dark:border-primary-800 dark:text-primary-300 dark:hover:bg-primary-900/20"
                >
                  <Bookmark className="h-4 w-4" aria-hidden="true" /> Save configuration
                </button>
              </div>
              {saveError && <p role="alert" className="mt-2 text-sm text-danger-600 dark:text-danger-400">{saveError}</p>}
            </div>
          </div>
        </AnimatedSlideUp>

        {savedConfigs.length > 0 && (
          <AnimatedSlideUp delay={0.12}>
            <section className="rounded-xl border border-gray-200 bg-white p-4 dark:border-gray-800 dark:bg-gray-900 sm:p-6" aria-labelledby="saved-reports-title">
              <h2 id="saved-reports-title" className="mb-3 text-base font-semibold text-gray-900 dark:text-gray-100">Saved configurations</h2>
              <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
                {savedConfigs.map((config) => (
                  <article key={config.id} className="flex items-center justify-between gap-3 rounded-lg border border-gray-200 p-3 dark:border-gray-700">
                    <button type="button" onClick={() => applyConfiguration(config)} className="min-w-0 flex-1 text-left">
                      <span className="block truncate text-sm font-medium text-gray-900 dark:text-gray-100">{config.name}</span>
                      <span className="mt-1 block text-xs capitalize text-gray-600 dark:text-gray-400">{config.type === 'classSummary' ? 'Class summary' : config.type === 'daily' ? 'Daily attendance' : 'Student history'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => void deleteConfiguration(config.id)}
                      aria-label={`Delete saved report ${config.name}`}
                      className="rounded-lg p-2 text-gray-500 hover:bg-danger-50 hover:text-danger-600 dark:hover:bg-danger-900/20"
                    >
                      <Trash2 className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </article>
                ))}
              </div>
            </section>
          </AnimatedSlideUp>
        )}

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
                      {pageData.items.map((row, ri) => (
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
        {status === 'done' && (
          <section className="print-report-only" aria-label="Printable report" aria-hidden="true">
            <h1 className="text-2xl font-bold">Attendance Intelligence Platform</h1>
            <h2 className="mt-2 text-xl font-semibold">{type === 'daily' ? 'Daily attendance report' : type === 'studentHistory' ? 'Student attendance history' : 'Class attendance summary'}</h2>
            <p className="mt-2">{message}</p>
            <table className="mt-5 w-full border-collapse">
              <thead><tr>{header.map((cell, index) => <th key={index}>{String(cell)}</th>)}</tr></thead>
              <tbody>{sorted.slice(1).map((row, rowIndex) => <tr key={rowIndex}>{row.map((cell, cellIndex) => <td key={cellIndex}>{String(cell)}</td>)}</tr>)}</tbody>
            </table>
            <p className="mt-4 text-sm">Generated {new Date().toLocaleString()} · Demo data</p>
          </section>
        )}
      </div>
    </AnimatedFade>
  );
};

export default ReportsPage;
