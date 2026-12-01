import React, { useState } from 'react';
import { CalendarRange, Plus, Pencil, Trash2 } from 'lucide-react';
import { AnimatedFade, AnimatedSlideUp } from '../../components/ui/animations';
import { toast } from 'sonner';
import { demoData, type Term } from '../../services/demoData';
import { validateTerm } from '../../services/validation';
import type { Holiday } from '../../types';
import { formatStoredDate } from '../../utils/settingsStore';
import { demoQueryKeys, useDemoDataMutation, useDemoDataQuery } from '../../hooks/useDemoData';
import { QueryErrorState } from '../../components/ui/QueryErrorState';
import { LoadingState } from '../../components/ui/LoadingStates';

const emptyTerm: Term = { id: '', name: '', startDate: '', endDate: '', status: 'upcoming' };
const emptyHoliday: Holiday = { id: '', date: '', name: '', type: 'national', recurring: false };

const AcademicPage: React.FC = () => {
  const academicQuery = useDemoDataQuery(demoQueryKeys.academics, async () => {
    const [terms, holidays] = await Promise.all([demoData.listTerms(), demoData.listHolidays()]);
    return { terms, holidays };
  });
  const terms = academicQuery.data?.terms ?? [];
  const holidays = academicQuery.data?.holidays ?? [];
  const saveTermMutation = useDemoDataMutation(
    ({ term, editing }: { term: Term; editing: boolean }) => editing && term.id
      ? demoData.updateTerm(term.id, term)
      : demoData.addTerm({ ...term, id: `term_${Date.now()}`, status: term.status ?? 'upcoming' }),
    [demoQueryKeys.academics],
  );
  const deleteTermMutation = useDemoDataMutation((id: string) => demoData.deleteTerm(id), [demoQueryKeys.academics]);
  const saveHolidayMutation = useDemoDataMutation(
    ({ holiday, editing }: { holiday: Holiday; editing: boolean }) => editing && holiday.id
      ? demoData.updateHoliday(holiday.id, holiday)
      : demoData.addHoliday({ ...holiday, id: `h_${Date.now()}` }),
    [demoQueryKeys.academics],
  );
  const deleteHolidayMutation = useDemoDataMutation((id: string) => demoData.deleteHoliday(id), [demoQueryKeys.academics]);
  const [termDraft, setTermDraft] = useState<Term>(emptyTerm);
  const [editingTerm, setEditingTerm] = useState(false);
  const [termErrors, setTermErrors] = useState<Record<string, string>>({});

  const [holidayDraft, setHolidayDraft] = useState<Holiday>(emptyHoliday);
  const [editingHoliday, setEditingHoliday] = useState(false);
  const [holidayError, setHolidayError] = useState('');

  const saveTerm = async () => {
    const errors = validateTerm(termDraft);
    setTermErrors(errors);
    try {
      const res = await saveTermMutation.mutateAsync({ term: termDraft, editing: editingTerm });
      if (!res.ok) { toast.error(res.error || 'Could not save term'); return; }
      toast.success('Term saved', { description: 'Changes persist locally in this browser.' });
      setTermDraft(emptyTerm); setEditingTerm(false); setTermErrors({});
    } catch (error) {
      toast.error('Could not save term', { description: error instanceof Error ? error.message : 'Please try again.' });
    }
  };
  const editTerm = (t: Term) => { setTermDraft(t); setEditingTerm(true); setTermErrors({}); };
  const removeTerm = async (id: string) => {
    try {
      const res = await deleteTermMutation.mutateAsync(id);
      if (!res.ok) { toast.error(res.error || 'Cannot delete'); return; }
      toast.success('Term deleted');
    } catch (error) {
      toast.error('Could not delete term', { description: error instanceof Error ? error.message : 'Please try again.' });
    }
  };

  const saveHoliday = async () => {
    setHolidayError('');
    try {
      const res = await saveHolidayMutation.mutateAsync({ holiday: holidayDraft, editing: editingHoliday });
      if (!res.ok) { setHolidayError(res.error || 'Could not save'); return; }
      toast.success('Holiday saved', { description: 'Changes persist locally in this browser.' });
      setHolidayDraft(emptyHoliday); setEditingHoliday(false);
    } catch (error) {
      setHolidayError(error instanceof Error ? error.message : 'Could not save');
    }
  };
  const editHoliday = (h: Holiday) => { setHolidayDraft(h); setEditingHoliday(true); setHolidayError(''); };
  const removeHoliday = async (id: string) => {
    try {
      const result = await deleteHolidayMutation.mutateAsync(id);
      if (!result.ok) { toast.error(result.error || 'Could not delete holiday'); return; }
      toast.success('Holiday deleted');
    } catch (error) {
      toast.error('Could not delete holiday', { description: error instanceof Error ? error.message : 'Please try again.' });
    }
  };

  return (
    <AnimatedFade>
      <div className="p-4 sm:p-6 lg:p-8 space-y-4 sm:space-y-6">
        <AnimatedSlideUp>
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold text-gray-900 dark:text-gray-100">Academic Administration</h1>
            <p className="text-sm sm:text-base text-gray-600 dark:text-gray-400 mt-1">Manage academic terms and holidays (browser-persistent demo).</p>
          </div>
        </AnimatedSlideUp>
        {academicQuery.error && <QueryErrorState error={academicQuery.error} onRetry={() => { void academicQuery.refetch(); }} isRetrying={academicQuery.isFetching} />}

        {/* Terms */}
        <AnimatedSlideUp delay={0.05}>
          <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl p-4 sm:p-6">
            <h2 className="text-base sm:text-lg font-semibold text-gray-900 dark:text-gray-100 mb-4 inline-flex items-center gap-2">
              <CalendarRange className="w-5 h-5" aria-hidden="true" /> Academic Terms
            </h2>

            <div className="grid grid-cols-1 md:grid-cols-4 gap-3 mb-4">
              <input aria-label="Term name" placeholder="Term name" value={termDraft.name} onChange={(e) => setTermDraft({ ...termDraft, name: e.target.value })} className="px-3 py-2 bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg text-gray-900 dark:text-gray-100" />
              <input aria-label="Start date" type="date" value={termDraft.startDate} onChange={(e) => setTermDraft({ ...termDraft, startDate: e.target.value })} className="px-3 py-2 bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg text-gray-900 dark:text-gray-100" />
              <input aria-label="End date" type="date" value={termDraft.endDate} onChange={(e) => setTermDraft({ ...termDraft, endDate: e.target.value })} className="px-3 py-2 bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg text-gray-900 dark:text-gray-100" />
              <button onClick={saveTerm} className="px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 inline-flex items-center justify-center gap-2">
                <Plus className="w-4 h-4" aria-hidden="true" /> {editingTerm ? 'Update' : 'Add'} term
              </button>
            </div>
            {(termErrors.name || termErrors.startDate || termErrors.endDate) && (
              <p role="alert" className="text-sm text-danger-600 dark:text-danger-400 mb-3">{termErrors.name || termErrors.startDate || termErrors.endDate}</p>
            )}

            <ul className="divide-y divide-gray-200 dark:divide-gray-800">
              {academicQuery.isLoading && <li><LoadingState message="Loading academic terms…" className="py-4" /></li>}
              {terms.map((t) => (
                <li key={t.id} className="flex items-center justify-between py-3">
                  <div>
                    <p className="text-sm font-medium text-gray-900 dark:text-gray-100">{t.name}</p>
                    <p className="text-xs text-gray-600 dark:text-gray-400">{formatStoredDate(t.startDate)} → {formatStoredDate(t.endDate)} · <span className="capitalize">{t.status}</span></p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button onClick={() => editTerm(t)} className="p-1.5 text-gray-600 dark:text-gray-400 hover:text-gray-900" aria-label={`Edit ${t.name}`}><Pencil className="w-4 h-4" /></button>
                    <button onClick={() => removeTerm(t.id)} className="p-1.5 text-gray-600 dark:text-gray-400 hover:text-danger-600" aria-label={`Delete ${t.name}`}><Trash2 className="w-4 h-4" /></button>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </AnimatedSlideUp>

        {/* Holidays */}
        <AnimatedSlideUp delay={0.1}>
          <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl p-4 sm:p-6">
            <h2 className="text-base sm:text-lg font-semibold text-gray-900 dark:text-gray-100 mb-4">Holidays &amp; Non-instructional Days</h2>

            <div className="grid grid-cols-1 md:grid-cols-4 gap-3 mb-4">
              <input aria-label="Holiday name" placeholder="Holiday name" value={holidayDraft.name} onChange={(e) => setHolidayDraft({ ...holidayDraft, name: e.target.value })} className="px-3 py-2 bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg text-gray-900 dark:text-gray-100" />
              <input aria-label="Holiday date" type="date" value={holidayDraft.date} onChange={(e) => setHolidayDraft({ ...holidayDraft, date: e.target.value })} className="px-3 py-2 bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg text-gray-900 dark:text-gray-100" />
              <select aria-label="Holiday type" value={holidayDraft.type} onChange={(e) => setHolidayDraft({ ...holidayDraft, type: e.target.value as Holiday['type'] })} className="px-3 py-2 bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg text-gray-900 dark:text-gray-100">
                <option value="national">National</option>
                <option value="academic">Academic</option>
                <option value="regional">Regional</option>
              </select>
              <button onClick={saveHoliday} className="px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 inline-flex items-center justify-center gap-2">
                <Plus className="w-4 h-4" aria-hidden="true" /> {editingHoliday ? 'Update' : 'Add'} holiday
              </button>
            </div>
            {holidayError && <p role="alert" className="text-sm text-danger-600 dark:text-danger-400 mb-3">{holidayError}</p>}

            <ul className="divide-y divide-gray-200 dark:divide-gray-800">
              {academicQuery.isLoading && <li><LoadingState message="Loading holidays…" className="py-4" /></li>}
              {holidays.map((h) => (
                <li key={h.id} className="flex items-center justify-between py-3">
                  <div>
                    <p className="text-sm font-medium text-gray-900 dark:text-gray-100">{h.name}</p>
                    <p className="text-xs text-gray-600 dark:text-gray-400">{formatStoredDate(h.date)} · {h.type}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button onClick={() => editHoliday(h)} className="p-1.5 text-gray-600 dark:text-gray-400 hover:text-gray-900" aria-label={`Edit ${h.name}`}><Pencil className="w-4 h-4" /></button>
                    <button onClick={() => removeHoliday(h.id)} className="p-1.5 text-gray-600 dark:text-gray-400 hover:text-danger-600" aria-label={`Delete ${h.name}`}><Trash2 className="w-4 h-4" /></button>
                  </div>
                </li>
              ))}
              {!academicQuery.isLoading && holidays.length === 0 && <li className="py-4 text-center text-gray-600 dark:text-gray-400">No holidays configured.</li>}
            </ul>
          </div>
        </AnimatedSlideUp>
      </div>
    </AnimatedFade>
  );
};

export default AcademicPage;