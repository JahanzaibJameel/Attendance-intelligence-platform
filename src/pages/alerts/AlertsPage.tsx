import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, Bell, ShieldCheck, Check, X, Eye } from 'lucide-react';
import { AnimatedFade } from '../../components/ui/animations';
import { toast } from 'sonner';
import { demoData } from '../../services/demoData';
import type { AlertStatus, DerivedAlert } from '../../services/demoData';
import { StatusBadge, type StatusBadgeTone } from '../../components/ui/StatusBadge';
import { demoQueryKeys, useDemoDataMutation, useDemoDataQuery } from '../../hooks/useDemoData';
import { QueryErrorState } from '../../components/ui/QueryErrorState';
import { LoadingState } from '../../components/ui/LoadingStates';

const severityBadgeTone: Record<DerivedAlert['severity'], StatusBadgeTone> = {
  high: 'danger',
  medium: 'warning',
  low: 'neutral',
};
const alertStatusBadgeTone: Record<AlertStatus, StatusBadgeTone> = {
  active: 'info',
  acknowledged: 'success',
  dismissed: 'neutral',
};

const AlertsPage: React.FC = () => {
  const navigate = useNavigate();
  const alertsQuery = useDemoDataQuery(demoQueryKeys.alerts, () => demoData.listAlerts());
  const alerts = useMemo(() => alertsQuery.data ?? [], [alertsQuery.data]);
  const setAlertStatusMutation = useDemoDataMutation(
    ({ id, status }: { id: string; status: AlertStatus }) => demoData.setAlertStatus(id, status),
    [demoQueryKeys.alerts, demoQueryKeys.dashboardRiskAlerts, demoQueryKeys.dashboardActivity],
  );
  const acknowledgeAllMutation = useDemoDataMutation(() => demoData.setAllAlertsStatus('acknowledged'), [demoQueryKeys.alerts, demoQueryKeys.dashboardRiskAlerts, demoQueryKeys.dashboardActivity]);
  const [query, setQuery] = useState('');
  const [severity, setSeverity] = useState('all');
  const [status, setStatus] = useState('all');
  const [expanded, setExpanded] = useState<string | null>(null);

  const setStatusFor = async (id: string, next: AlertStatus) => {
    try {
      await setAlertStatusMutation.mutateAsync({ id, status: next });
      toast.success(next === 'dismissed' ? 'Alert dismissed' : next === 'acknowledged' ? 'Alert acknowledged' : 'Alert reactivated', { description: 'Status persists locally in this browser.' });
    } catch (error) {
      toast.error('Could not update alert', { description: error instanceof Error ? error.message : 'Please try again.' });
    }
  };

  const counts = useMemo(() => {
    const list = alerts;
    return {
      total: list.length,
      active: list.filter((a) => a.status === 'active').length,
      acknowledged: list.filter((a) => a.status === 'acknowledged').length,
      dismissed: list.filter((a) => a.status === 'dismissed').length,
      critical: list.filter((a) => a.severity === 'high' && a.status !== 'dismissed').length,
    };
  }, [alerts]);

  const visible = useMemo(() => {
    const term = query.trim().toLowerCase();
    return alerts.filter((a) => {
      if (term && !`${a.title} ${a.message}`.toLowerCase().includes(term)) return false;
      if (severity !== 'all' && a.severity !== severity) return false;
      if (status !== 'all' && a.status !== status) return false;
      return true;
    });
  }, [alerts, query, severity, status]);

  return (
    <AnimatedFade>
      <div className="p-4 sm:p-6 lg:p-8 space-y-4 sm:space-y-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold text-gray-900 dark:text-gray-100">Attendance Alerts</h1>
            <p className="text-sm sm:text-base text-gray-600 dark:text-gray-400 mt-1">
              Risk alerts derived from student attendance ({counts.total} total).
            </p>
          </div>
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 sm:gap-3">
            <button
              onClick={() => navigate('/interventions')}
              className="w-full sm:w-auto px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-800 text-sm inline-flex items-center justify-center gap-2"
            >
              Open interventions
            </button>
            <button
              onClick={async () => {
                try {
                  await acknowledgeAllMutation.mutateAsync(undefined);
                  toast.success('All alerts acknowledged (demo).');
                } catch (error) {
                  toast.error('Could not acknowledge alerts', { description: error instanceof Error ? error.message : 'Please try again.' });
                }
              }}
              disabled={acknowledgeAllMutation.isPending}
              className="w-full sm:w-auto px-4 py-2 bg-gray-50 dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-600 text-sm inline-flex items-center justify-center gap-2"
            >
              <ShieldCheck className="w-4 h-4" aria-hidden="true" /> Acknowledge all
            </button>
          </div>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
          {[
            { label: 'Active', value: counts.active, tone: 'text-blue-600' },
            { label: 'Critical', value: counts.critical, tone: 'text-red-600' },
            { label: 'Acknowledged', value: counts.acknowledged, tone: 'text-green-600' },
            { label: 'Dismissed', value: counts.dismissed, tone: 'text-gray-600' },
          ].map((s) => (
            <div key={s.label} className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-lg p-4 sm:p-6">
              <p className="text-sm text-gray-600 dark:text-gray-400">{s.label}</p>
              <p className={`text-2xl font-bold mt-1 ${s.tone}`}>{s.value}</p>
            </div>
          ))}
        </div>

        <div className="flex flex-col sm:flex-row gap-3 items-center bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl p-4">
          <div className="relative flex-1 w-full">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" aria-hidden="true" />
            <input
              type="text"
              aria-label="Search alerts"
              placeholder="Search alerts..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              className="w-full pl-10 pr-4 py-2 bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg text-gray-900 dark:text-gray-100 placeholder-gray-500 dark:placeholder-gray-400 focus:ring-2 focus:ring-primary-500"
            />
          </div>
          <select aria-label="Filter by severity" value={severity} onChange={(e) => setSeverity(e.target.value)} className="px-3 py-2 bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg text-gray-900 dark:text-gray-100">
            <option value="all">All severity</option>
            <option value="high">High</option>
            <option value="medium">Medium</option>
          </select>
          <select aria-label="Filter by status" value={status} onChange={(e) => setStatus(e.target.value)} className="px-3 py-2 bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg text-gray-900 dark:text-gray-100">
            <option value="all">All status</option>
            <option value="active">Active</option>
            <option value="acknowledged">Acknowledged</option>
            <option value="dismissed">Dismissed</option>
          </select>
        </div>

        <div className="space-y-3">
          {alertsQuery.isLoading && <LoadingState message="Loading alerts…" className="p-12" />}
          {alertsQuery.error && <QueryErrorState error={alertsQuery.error} onRetry={() => { void alertsQuery.refetch(); }} isRetrying={alertsQuery.isFetching} />}
          {!alertsQuery.isLoading && !alertsQuery.error && visible.length === 0 && (
            <div className="p-12 text-center text-gray-600 dark:text-gray-400">
              <Bell className="w-10 h-10 mx-auto mb-3 text-gray-400" aria-hidden="true" />
              No alerts match your filters.
            </div>
          )}
          {!alertsQuery.isLoading && !alertsQuery.error && visible.map((a) => {
            const isOpen = expanded === a.id;
            return (
              <div key={a.id} className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl p-4">
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <StatusBadge tone={severityBadgeTone[a.severity]}>{a.severity}</StatusBadge>
                      <StatusBadge tone={alertStatusBadgeTone[a.status]}>{a.status}</StatusBadge>
                    </div>
                    <h2 className="mt-2 text-base font-semibold text-gray-900 dark:text-gray-100">{a.title}</h2>
                    <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">{a.message}</p>
                  </div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <button onClick={() => setStatusFor(a.id, 'acknowledged')} disabled={a.status === 'acknowledged'} className="px-3 py-1.5 text-sm border border-gray-300 dark:border-gray-600 rounded-lg text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800 disabled:opacity-50 inline-flex items-center gap-1">
                      <Check className="w-4 h-4" aria-hidden="true" /> Acknowledge
                    </button>
                    <button onClick={() => setStatusFor(a.id, 'dismissed')} disabled={a.status === 'dismissed'} className="px-3 py-1.5 text-sm border border-gray-300 dark:border-gray-600 rounded-lg text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800 disabled:opacity-50 inline-flex items-center gap-1">
                      <X className="w-4 h-4" aria-hidden="true" /> Dismiss
                    </button>
                    <button aria-expanded={isOpen} onClick={() => setExpanded(isOpen ? null : a.id)} className="px-3 py-1.5 text-sm border border-gray-300 dark:border-gray-600 rounded-lg text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800 inline-flex items-center gap-1">
                      <Eye className="w-4 h-4" aria-hidden="true" /> Details
                    </button>
                  </div>
                </div>

                {isOpen && (
                  <dl className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-4 pt-4 border-t border-gray-200 dark:border-gray-800 text-sm">
                    <div><dt className="text-gray-600 dark:text-gray-400">Class</dt><dd className="text-gray-900 dark:text-gray-100">{a.evidence.className}</dd></div>
                    <div><dt className="text-gray-600 dark:text-gray-400">Attendance</dt><dd className="text-gray-900 dark:text-gray-100">{a.evidence.attendance}</dd></div>
                    <div><dt className="text-gray-600 dark:text-gray-400">Risk</dt><dd className="text-gray-900 dark:text-gray-100 capitalize">{a.evidence.riskLevel}</dd></div>
                    <div><dt className="text-gray-600 dark:text-gray-400">Last seen</dt><dd className="text-gray-900 dark:text-gray-100">{a.evidence.lastSeen}</dd></div>
                    {a.studentId && (
                      <div className="col-span-2 sm:col-span-4">
                        <button onClick={() => navigate(`/students/${a.studentId}`)} className="text-primary-600 dark:text-primary-400 hover:underline text-sm">
                          Open student profile
                        </button>
                        <button onClick={() => navigate(`/interventions?alert=${encodeURIComponent(a.id)}`)} className="ml-4 text-primary-600 dark:text-primary-400 hover:underline text-sm">
                          Create follow-up
                        </button>
                      </div>
                    )}
                  </dl>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </AnimatedFade>
  );
};

export default AlertsPage;