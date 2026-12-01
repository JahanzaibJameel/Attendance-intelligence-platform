import React, { useState } from 'react';
import { Bell, Globe, Calendar, Save, RotateCcw, Check, Database } from 'lucide-react';
import { AnimatedFade } from '../../components/ui/animations';
import { toast } from 'sonner';
import { DEFAULT_PREFERENCES, loadPreferences, savePreferences, resetPreferences, type Preferences } from '../../utils/settingsStore';
import { AccessibleDialog } from '../../components/ui/AccessibleDialog';
import { resetAndSeedDemoDatabase } from '../../services/storage/seed';

const Toggle: React.FC<{ id: string; label: string; description: string; checked: boolean; onChange: (v: boolean) => void }> = ({ id, label, description, checked, onChange }) => (
  <div className="flex items-center justify-between p-3 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-800">
    <label htmlFor={id} className="cursor-pointer">
      <span className="block text-sm font-medium text-gray-900 dark:text-gray-100">{label}</span>
      <span className="block text-xs text-gray-600 dark:text-gray-400">{description}</span>
    </label>
    <input id={id} type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} className="w-5 h-5 accent-primary-600" />
  </div>
);

const SettingsPage: React.FC = () => {
  const [draft, setDraft] = useState<Preferences>(() => loadPreferences());
  const [saved, setSaved] = useState<Preferences>(() => loadPreferences());
  const [confirmDemoReset, setConfirmDemoReset] = useState(false);
  const [resettingDemo, setResettingDemo] = useState(false);
  const dirty = JSON.stringify(draft) !== JSON.stringify(saved);

  const save = () => {
    savePreferences(draft);
    setSaved(draft);
    toast.success('Preferences saved', { description: 'Stored locally in this browser (demo).' });
  };
  const cancel = () => {
    setDraft(saved);
    toast.info('Changes discarded');
  };
  const reset = () => {
    resetPreferences();
    const def = { ...DEFAULT_PREFERENCES };
    setDraft(def);
    setSaved(def);
    toast.success('Preferences reset to defaults');
  };
  const resetDemoData = async () => {
    setResettingDemo(true);
    const result = await resetAndSeedDemoDatabase();
    setResettingDemo(false);
    if (!result.ok) {
      toast.error('Could not reset demo data', { description: result.error });
      return;
    }
    localStorage.removeItem('attendance-demo-interventions');
    setConfirmDemoReset(false);
    toast.success('Demo data reset', { description: 'The original seed is restoring.' });
    window.location.reload();
  };

  return (
    <AnimatedFade>
      <div className="p-4 sm:p-6 lg:p-8 space-y-4 sm:space-y-6">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-gray-900 dark:text-gray-100">Settings</h1>
          <p className="text-sm sm:text-base text-gray-600 dark:text-gray-400 mt-1">
            Application preferences are saved locally in this browser (demo-only; not synced to a server).
          </p>
        </div>

        <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl p-4 sm:p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-base sm:text-lg font-semibold text-gray-900 dark:text-gray-100 inline-flex items-center gap-2">
              <Bell className="w-5 h-5" aria-hidden="true" /> Notifications
            </h2>
            {dirty && <span className="text-xs text-warning-600 dark:text-warning-400">Unsaved changes</span>}
          </div>
          <div className="divide-y divide-gray-100 dark:divide-gray-800">
            <Toggle id="pref-email" label="Email notifications" description="Receive attendance summaries by email" checked={draft.emailNotifications} onChange={(v) => setDraft({ ...draft, emailNotifications: v })} />
            <Toggle id="pref-attendance" label="Attendance alerts" description="Alert me when attendance drops" checked={draft.attendanceAlerts} onChange={(v) => setDraft({ ...draft, attendanceAlerts: v })} />
            <Toggle id="pref-weekly" label="Weekly reports" description="Send a weekly digest report" checked={draft.weeklyReports} onChange={(v) => setDraft({ ...draft, weeklyReports: v })} />
          </div>
        </div>

        <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl p-4 sm:p-6">
          <h2 className="text-base sm:text-lg font-semibold text-gray-900 dark:text-gray-100 mb-4 inline-flex items-center gap-2">
            <Globe className="w-5 h-5" aria-hidden="true" /> Regional
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label htmlFor="set-lang" className="block text-sm font-medium text-gray-600 dark:text-gray-400 mb-1">Language</label>
              <select id="set-lang" value={draft.language} onChange={(e) => setDraft({ ...draft, language: e.target.value as Preferences['language'] })} className="w-full px-3 py-2 bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg text-gray-900 dark:text-gray-100">
                <option value="en">English</option>
              </select>
            </div>
            <div>
              <label htmlFor="set-date" className="block text-sm font-medium text-gray-600 dark:text-gray-400 mb-1">Date format</label>
              <select id="set-date" value={draft.dateFormat} onChange={(e) => setDraft({ ...draft, dateFormat: e.target.value as Preferences['dateFormat'] })} className="w-full px-3 py-2 bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg text-gray-900 dark:text-gray-100">
                <option value="MM/DD/YYYY">MM/DD/YYYY</option>
                <option value="DD/MM/YYYY">DD/MM/YYYY</option>
                <option value="YYYY-MM-DD">YYYY-MM-DD</option>
              </select>
            </div>
          </div>
          <p className="mt-3 text-xs text-gray-600 dark:text-gray-400 inline-flex items-center gap-1">
            <Calendar className="w-3 h-3" aria-hidden="true" /> Theme is controlled from the header toggle.
          </p>
        </div>

        <div className="rounded-xl border border-gray-200 bg-white p-4 sm:p-6 dark:border-gray-800 dark:bg-gray-900">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="inline-flex items-center gap-2 text-base font-semibold text-gray-900 dark:text-gray-100 sm:text-lg">
                <Database className="h-5 w-5" aria-hidden="true" /> Demo data
              </h2>
              <p className="mt-1 text-sm text-gray-600 dark:text-gray-400">
                Restore the original sample records and remove locally stored demo interventions.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setConfirmDemoReset(true)}
              disabled={resettingDemo}
              className="inline-flex items-center justify-center gap-2 rounded-lg border border-danger-300 px-4 py-2 text-sm font-medium text-danger-700 hover:bg-danger-50 disabled:opacity-50 dark:border-danger-800 dark:text-danger-300 dark:hover:bg-danger-900/20"
            >
              <RotateCcw className="h-4 w-4" aria-hidden="true" /> Reset demo data
            </button>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row gap-3">
          <button onClick={save} disabled={!dirty} className="flex-1 sm:flex-none px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 disabled:opacity-50 inline-flex items-center justify-center gap-2">
            <Save className="w-4 h-4" aria-hidden="true" /> Save
          </button>
          <button onClick={cancel} disabled={!dirty} className="flex-1 sm:flex-none px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800 disabled:opacity-50 inline-flex items-center justify-center gap-2">
            <Check className="w-4 h-4" aria-hidden="true" /> Cancel
          </button>
          <button onClick={reset} className="flex-1 sm:flex-none px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800 inline-flex items-center justify-center gap-2">
            <RotateCcw className="w-4 h-4" aria-hidden="true" /> Reset to defaults
          </button>
        </div>
      </div>
      {confirmDemoReset && (
        <AccessibleDialog
          title="Reset demo data?"
          description="This restores the original sample records and removes locally stored demo interventions. Theme and preference settings are not changed."
          onClose={() => !resettingDemo && setConfirmDemoReset(false)}
        >
          <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
            <button
              type="button"
              onClick={() => setConfirmDemoReset(false)}
              disabled={resettingDemo}
              className="rounded-lg border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50 dark:border-gray-600 dark:text-gray-300 dark:hover:bg-gray-800"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={() => void resetDemoData()}
              disabled={resettingDemo}
              className="rounded-lg bg-danger-600 px-4 py-2 text-sm font-medium text-white hover:bg-danger-700 disabled:opacity-50"
            >
              {resettingDemo ? 'Resetting…' : 'Reset demo data'}
            </button>
          </div>
        </AccessibleDialog>
      )}
    </AnimatedFade>
  );
};

export default SettingsPage;