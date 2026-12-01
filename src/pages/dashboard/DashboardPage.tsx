import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { useQuery } from '@tanstack/react-query';
import { 
  Users, 
  TrendingUp, 
  TrendingDown, 
  AlertTriangle, 
  BookOpen,
  Download,
  Calendar,
  Activity,
  Target
} from 'lucide-react';

// Import our advanced components
import { AttendanceTrendChart } from '../../components/charts';
import { Skeleton, DashboardSkeleton, TableSkeleton } from '../../components/ui/loading';
import { AnimatedFade, AnimatedSlideUp } from '../../components/ui/animations';
import { AdvancedSearch } from '../../components/search/AdvancedSearch';
import { toast } from 'sonner';
import { SearchFilters } from '../../components/search/AdvancedSearch';
import { useGamification } from '../../hooks/useGamification';
import { UserLevelDisplay, StreakDisplay, PointsDisplay } from '../../components/gamification/GamificationProvider';
import { AnalyticsDashboard } from '../../components/analytics/AdvancedAnalytics';
import { demoData, getDemoDataSnapshot } from '../../services/demoData';
import { summarizeAttendance } from '../../services/queryUtils';
import { downloadCsv } from '../../utils/csv';
import { AccessibleDialog } from '../../components/ui/AccessibleDialog';
import { demoQueryKeys } from '../../hooks/useDemoData';
import { QueryErrorState } from '../../components/ui/QueryErrorState';

// Types
interface KPICard {
  title: string;
  value: string | number;
  change?: string;
  trend?: 'up' | 'down' | 'stable';
  description: string;
  icon: React.ReactNode;
  color: string;
}

interface RecentActivity {
  id: string;
  message: string;
  time: string;
  type: 'attendance' | 'alert' | 'report' | 'student' | 'achievement';
  metadata?: Record<string, unknown>;
}

interface RiskAlert {
  id: string;
  studentId: string;
  studentName: string;
  class: string;
  risk: 'low' | 'medium' | 'high' | 'critical';
  attendance: string;
  lastSeen: string;
  riskScore: number;
}

// API service functions
const fetchDashboardStats = async (): Promise<{
  totalStudents: number;
  attendanceRate: number;
  riskStudents: number;
  activeClasses: number;
}> => {
  await new Promise((r) => setTimeout(r, 400));
  const { students, classes } = getDemoDataSnapshot();
  const total = students.length;
  const attendanceRate = total ? Math.round(students.reduce((a, s) => a + s.attendanceRate, 0) / total) : 0;
  const riskStudents = students.filter((s) => s.riskLevel === 'high' || s.riskLevel === 'critical').length;
  const activeClasses = classes.filter((c) => c.status === 'active').length;
  return { totalStudents: total, attendanceRate, riskStudents, activeClasses };
};

const fetchRecentActivity = async (): Promise<RecentActivity[]> => {
  await new Promise((r) => setTimeout(r, 300));
  const { students } = getDemoDataSnapshot();
  const corrs = await demoData.listCorrections();
  const alerts = await demoData.listAlerts();
  const items: RecentActivity[] = [];
  corrs.slice(0, 4).forEach((c) => {
    const s = students.find((x) => x.id === c.studentId);
    items.push({ id: c.id, message: (s ? s.name : 'Student') + ' attendance corrected to ' + c.newStatus, time: new Date(c.correctedAt).toLocaleString(), type: 'attendance', metadata: { reason: c.reason } });
  });
  alerts.filter((a) => a.status === 'active').slice(0, 4).forEach((a) => {
    const s = a.studentId ? students.find((x) => x.id === a.studentId) : undefined;
    items.push({ id: a.id, message: (s ? s.name : 'Student') + ' flagged (' + a.evidence.riskLevel + ' risk, ' + a.evidence.attendance + ')', time: 'recent', type: 'alert', metadata: { classId: a.classId } });
  });
  return items;
};

const fetchRiskAlerts = async (): Promise<RiskAlert[]> => {
  await new Promise((r) => setTimeout(r, 400));
  const { students } = getDemoDataSnapshot();
  const alerts = await demoData.listAlerts();
  return alerts.map((a) => {
    const s = a.studentId ? students.find((x) => x.id === a.studentId) : undefined;
    return {
      id: a.id,
      studentId: a.studentId ?? '',
      studentName: s ? s.name : 'Student',
      class: a.evidence.className,
      risk: a.severity,
      attendance: a.evidence.attendance,
      lastSeen: a.evidence.lastSeen,
      riskScore: 100 - a.evidence.attendanceRate
    };
  });
};

const fetchChartData = async (days = 7) => {
  await new Promise((r) => setTimeout(r, 500));
  const { classes } = getDemoDataSnapshot();
  const dates: string[] = [];
  const today = new Date();
  for (let i = days - 1; i >= 0; i--) {
    const d = new Date(today);
    d.setDate(today.getDate() - i);
    dates.push(d.toISOString().split('T')[0]);
  }
  const perDay = await Promise.all(dates.map((date) => Promise.all(classes.map((c) => demoData.getRegister(c.id, date)))));
  const data = perDay.map((regs) => summarizeAttendance(regs.flat().map((r) => ({ status: r.status }))).rate);
  const labels = dates.map((d) => new Date(d + 'T00:00:00').toLocaleDateString('en-US', { weekday: 'short' }));
  return {
    labels,
    datasets: [
      { label: 'Attendance rate', data, borderColor: 'rgb(59, 130, 246)', backgroundColor: 'rgba(59, 130, 246, 0.1)', tension: 0.4, fill: true }
    ]
  };
};

const DashboardPage: React.FC = () => {
  const { classes } = getDemoDataSnapshot();
  const { userStats, addPoints } = useGamification();
  const navigate = useNavigate();
  const [searchFilters, setSearchFilters] = useState<SearchFilters>({
    query: '',
    dateRange: { start: '', end: '' },
    classes: [],
    students: [],
    status: 'all' as const,
    riskLevel: 'all' as const,
    attendanceRange: { min: 0, max: 100 }
  });
  const [chartDays, setChartDays] = useState(7);
  const [focusedRisk, setFocusedRisk] = useState<RiskAlert | null>(null);

  // Fetch data with React Query
  const { data: stats, isLoading: statsLoading, error: statsError, refetch: refetchStats, isFetching: statsFetching } = useQuery({
    queryKey: demoQueryKeys.dashboardStats,
    queryFn: fetchDashboardStats,
    staleTime: 5 * 60 * 1000, // 5 minutes
  });

  const { data: activity, isLoading: activityLoading, error: activityError, refetch: refetchActivity, isFetching: activityFetching } = useQuery({
    queryKey: demoQueryKeys.dashboardActivity,
    queryFn: fetchRecentActivity,
    refetchInterval: 30000, // Refresh every 30 seconds
  });

  const { data: riskAlerts, isLoading: risksLoading, error: risksError, refetch: refetchRisks, isFetching: risksFetching } = useQuery({
    queryKey: demoQueryKeys.dashboardRiskAlerts,
    queryFn: fetchRiskAlerts,
    refetchInterval: 60000, // Refresh every minute
  });

  const { data: chartData, isLoading: chartLoading, error: chartError, refetch: refetchChart, isFetching: chartFetching } = useQuery({
    queryKey: demoQueryKeys.dashboardAttendanceChart(chartDays),
    queryFn: () => fetchChartData(chartDays),
    staleTime: 10 * 60 * 1000, // 10 minutes
  });

  const dashboardError = statsError ?? activityError ?? risksError ?? chartError;
  const retryingDashboard = statsFetching || activityFetching || risksFetching || chartFetching;
  // Generate KPI cards
    const kpiCards: KPICard[] = stats ? [
    { title: 'Total Students', value: stats.totalStudents.toLocaleString(), description: 'Enrolled across classes', icon: <Users className="w-5 h-5" />, color: 'blue' },
    { title: 'Attendance Rate', value: stats.attendanceRate + '%', description: 'Average across students (term)', icon: <Target className="w-5 h-5" />, color: 'green' },
    { title: 'Risk Students', value: stats.riskStudents, description: 'Requires attention', icon: <AlertTriangle className="w-5 h-5" />, color: 'red' },
    { title: 'Active Classes', value: stats.activeClasses, description: 'Across grades', icon: <BookOpen className="w-5 h-5" />, color: 'purple' }
  ] : [];

  const handleExportReport = async () => {
    try {
      const rows = await demoData.reportClassSummary();
      downloadCsv(`attendance-class-summary-${new Date().toISOString().slice(0, 10)}`, rows);
      toast.success('Report downloaded as CSV');
      addPoints(10);
    } catch (error) {
      toast.error('Could not export the report', { description: error instanceof Error ? error.message : 'Please try again.' });
    }
  };

  const handleMarkAttendance = () => {
    navigate('/attendance');
  };

  const getActivityIcon = (type: string) => {
    switch (type) {
      case 'attendance': return <Activity className="w-4 h-4" />;
      case 'alert': return <AlertTriangle className="w-4 h-4" />;
      case 'report': return <Download className="w-4 h-4" />;
      case 'student': return <Users className="w-4 h-4" />;
      case 'achievement': return <Target className="w-4 h-4" />;
      default: return <Activity className="w-4 h-4" />;
    }
  };

  const getActivityColor = (type: string) => {
    switch (type) {
      case 'attendance': return 'bg-success-500';
      case 'alert': return 'bg-danger-500';
      case 'report': return 'bg-primary-500';
      case 'student': return 'bg-blue-500';
      case 'achievement': return 'bg-yellow-500';
      default: return 'bg-gray-500';
    }
  };

  const getRiskColor = (risk: string) => {
    switch (risk) {
      case 'low': return 'bg-success-100 text-success-800 dark:bg-success-900/20 dark:text-success-400';
      case 'medium': return 'bg-warning-100 text-warning-800 dark:bg-warning-900/20 dark:text-warning-400';
      case 'high': return 'bg-danger-100 text-danger-800 dark:bg-danger-900/20 dark:text-danger-400';
      case 'critical': return 'bg-red-100 text-red-800 dark:bg-red-900/20 dark:text-red-400';
      default: return 'bg-gray-100 text-gray-800 dark:bg-gray-900/20 dark:text-gray-400';
    }
  };

  const filteredRiskAlerts = (riskAlerts ?? []).filter((item) => {
    const term = searchFilters.query.trim().toLowerCase();
    const matchesText = !term || `${item.studentName} ${item.class} ${item.studentId}`.toLowerCase().includes(term);
    const classIds = classes.filter((c) => searchFilters.classes.includes(c.id)).map((c) => `${c.grade}-${c.section}`);
    const matchesClass = !searchFilters.classes.length || classIds.includes(item.class);
    const matchesStudent = !searchFilters.students.length || searchFilters.students.includes(item.studentId);
    const matchesRisk = searchFilters.riskLevel === 'all' || item.risk === searchFilters.riskLevel;
    const attendance = Number.parseFloat(item.attendance);
    const matchesAttendance = attendance >= searchFilters.attendanceRange.min && attendance <= searchFilters.attendanceRange.max;
    return matchesText && matchesClass && matchesStudent && matchesRisk && matchesAttendance;
  });

  if (statsLoading || activityLoading || risksLoading) {
    return <DashboardSkeleton />;
  }

  return (
    <AnimatedFade>
      <div className="space-y-6 lg:space-y-8">
        {dashboardError && (
          <QueryErrorState
            error={dashboardError}
            onRetry={() => { void Promise.all([refetchStats(), refetchActivity(), refetchRisks(), refetchChart()]); }}
            isRetrying={retryingDashboard}
          />
        )}
        {/* Gamification Bar */}
        <AnimatedSlideUp>
          <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl p-4 sm:p-6">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 sm:gap-6">
              <UserLevelDisplay userStats={userStats} />
              <StreakDisplay streak={userStats.streak} />
              <PointsDisplay points={userStats.points} />
            </div>
          </div>
        </AnimatedSlideUp>
        {focusedRisk && (
          <AccessibleDialog
            title={`${focusedRisk.studentName} risk details`}
            description={`${focusedRisk.class} · ${focusedRisk.attendance} attendance · ${focusedRisk.risk} risk`}
            onClose={() => setFocusedRisk(null)}
          >
            <dl className="grid grid-cols-2 gap-4">
              <div>
                <dt className="text-xs text-gray-500 dark:text-gray-400">Risk score</dt>
                <dd className="mt-1 font-semibold text-gray-900 dark:text-gray-100">{focusedRisk.riskScore}</dd>
              </div>
              <div>
                <dt className="text-xs text-gray-500 dark:text-gray-400">Last seen</dt>
                <dd className="mt-1 font-semibold text-gray-900 dark:text-gray-100">{focusedRisk.lastSeen}</dd>
              </div>
            </dl>
            <div className="mt-5 flex justify-end gap-2">
              <button type="button" onClick={() => setFocusedRisk(null)} className="rounded-lg border border-gray-300 px-4 py-2 text-sm text-gray-700 dark:border-gray-600 dark:text-gray-300">Close</button>
              <button type="button" onClick={() => navigate(`/students/${focusedRisk.studentId}`)} className="rounded-lg bg-primary-600 px-4 py-2 text-sm font-medium text-white hover:bg-primary-700">Open student profile</button>
            </div>
          </AccessibleDialog>
        )}

        {/* Page Header */}
        <AnimatedSlideUp delay={0.1}>
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div className="min-w-0">
              <h1 className="text-2xl sm:text-3xl font-bold text-gray-900 dark:text-gray-100 truncate">
                Dashboard
              </h1>
              <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">
                Welcome back! Here&apos;s what&apos;s happening with your attendance system today.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-3 w-full sm:w-auto">
              <button
                onClick={handleExportReport}
                className="px-4 py-2 text-sm font-medium text-gray-700 dark:text-gray-300 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors flex items-center gap-2"
              >
                <Download className="w-4 h-4" />
                <span className="hidden sm:inline">Export Report</span>
              </button>
              <button
                onClick={handleMarkAttendance}
                className="px-4 py-2 text-sm font-medium text-white bg-primary-600 hover:bg-primary-700 rounded-lg transition-colors flex items-center gap-2"
              >
                <Calendar className="w-4 h-4" />
                <span className="hidden sm:inline">Mark Attendance</span>
              </button>
            </div>
          </div>
        </AnimatedSlideUp>

        {/* Search and Filters */}
        <AnimatedSlideUp delay={0.2}>
          <AdvancedSearch
            options={{
              placeholder: 'Search students, classes, or activities...',
              showFilters: true,
              showDateRange: false,
              showClassFilter: true,
              showStudentFilter: true,
              showStatusFilter: false,
              showRiskFilter: true,
              showAttendanceRange: true
            }}
            filters={searchFilters}
            onFiltersChange={setSearchFilters}
            onSearch={(query) => setSearchFilters((current) => ({ ...current, query }))}
          />
        </AnimatedSlideUp>

        {/* KPI Cards */}
        <AnimatedSlideUp delay={0.3}>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 lg:gap-6">
            {kpiCards.map((stat, index) => (
              <motion.div
                key={stat.title}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.1 }}
                className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl p-4 sm:p-6 hover:shadow-lg transition-shadow"
              >
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-gray-600 dark:text-gray-400 truncate">
                      {stat.title}
                    </p>
                    <p className="text-xl sm:text-2xl font-bold text-gray-900 dark:text-gray-100 mt-1">
                      {stat.value}
                    </p>
                    <div className="flex flex-wrap items-center gap-2 mt-2">
                      {stat.trend && (
                        <div className="flex items-center gap-1">
                          {stat.trend === 'up' ? (
                            <TrendingUp className="w-4 h-4 text-success-500" />
                          ) : (
                            <TrendingDown className="w-4 h-4 text-danger-500" />
                          )}
                          <span className={`text-sm font-medium ${
                            stat.trend === 'up' ? 'text-success-700 dark:text-success-400' : 'text-danger-700 dark:text-danger-400'
                          }`}>
                            {stat.change}
                          </span>
                        </div>
                      )}
                      <span className="text-xs text-gray-600 dark:text-gray-400">
                        {stat.description}
                      </span>
                    </div>
                  </div>
                  <div className={`w-10 h-10 sm:w-12 sm:h-12 rounded-xl flex items-center justify-center flex-shrink-0 ${
                    stat.color === 'blue' ? 'bg-blue-100 dark:bg-blue-900/20' :
                    stat.color === 'green' ? 'bg-green-100 dark:bg-green-900/20' :
                    stat.color === 'red' ? 'bg-red-100 dark:bg-red-900/20' :
                    'bg-purple-100 dark:bg-purple-900/20'
                  }`}>
                    <div className={`${
                      stat.color === 'blue' ? 'text-blue-600 dark:text-blue-400' :
                      stat.color === 'green' ? 'text-green-600 dark:text-green-400' :
                      stat.color === 'red' ? 'text-red-600 dark:text-red-400' :
                      'text-purple-600 dark:text-purple-400'
                    }`}>
                      {stat.icon}
                    </div>
                  </div>
                </div>
              </motion.div>
            ))}
          </div>
        </AnimatedSlideUp>

        {/* Main Content Grid - Responsive Layout */}
        <AnimatedSlideUp delay={0.4}>
          <div className="space-y-6 lg:space-y-8">
            {/* Attendance Trends Chart - Full width on mobile, 2/3 on desktop */}
            <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl p-4 sm:p-6">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-4 sm:mb-6">
                <h2 className="text-lg font-semibold text-gray-900 dark:text-gray-100">
                  Attendance Trends
                </h2>
                <select aria-label="Chart time range" value={chartDays} onChange={(event) => setChartDays(Number(event.target.value))} className="px-3 py-2 text-sm border border-gray-200 dark:border-gray-700 rounded-lg bg-white dark:bg-gray-800 text-gray-700 dark:text-gray-300 w-full sm:w-auto">
                  <option value={7}>Last 7 days</option>
                  <option value={30}>Last 30 days</option>
                  <option value={90}>Last 90 days</option>
                </select>
              </div>
              {chartLoading ? (
                <div className="h-48 sm:h-64 flex items-center justify-center">
                  <Skeleton variant="rectangular" width="100%" height={200} />
                </div>
              ) : (
                <AttendanceTrendChart data={chartData || { labels: [], datasets: [] }} />
              )}
            </div>

            {/* Secondary Row: Recent Activity & Risk Alerts side by side on desktop */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Recent Activity */}
              <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl p-4 sm:p-6">
                <div className="flex items-center justify-between mb-4">
                  <h2 className="text-lg font-semibold text-gray-900 dark:text-gray-100">
                    Recent Activity
                  </h2>
                  <button onClick={() => navigate('/notifications')} className="text-sm text-primary-600 dark:text-primary-400 hover:text-primary-700 dark:hover:text-primary-300 hidden sm:inline">
                    View All
                  </button>
                </div>
                {/* eslint-disable-next-line jsx-a11y/no-noninteractive-tabindex -- scrollable feed must be keyboard-reachable (WCAG 2.1.1) */}
                <div className="space-y-3 max-h-80 overflow-y-auto" role="log" aria-label="Recent activity" tabIndex={0}>
                  {activity?.map((activity, index) => (
                    <motion.div
                      key={activity.id}
                      initial={{ opacity: 0, x: -20 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: index * 0.1 }}
                      className="flex items-start gap-3 p-3 hover:bg-gray-50 dark:hover:bg-gray-800 rounded-lg transition-colors cursor-pointer"
                    >
                      <div className={`w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 ${getActivityColor(activity.type)}`}>
                        <div className="text-white">
                          {getActivityIcon(activity.type)}
                        </div>
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm text-gray-900 dark:text-gray-100 truncate">
                          {activity.message}
                        </p>
                        <p className="text-xs text-gray-600 dark:text-gray-400">
                          {activity.time}
                        </p>
                      </div>
                    </motion.div>
                  ))}
                </div>
              </div>

              {/* Risk Alerts Table */}
              <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl overflow-hidden">
                <div className="px-4 sm:px-6 py-4 border-b border-gray-200 dark:border-gray-800">
                  <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                    <h2 className="text-lg font-semibold text-gray-900 dark:text-gray-100">
                      Risk Alerts
                    </h2>
                    <button onClick={() => navigate('/alerts')} className="text-sm text-primary-600 dark:text-primary-400 hover:text-primary-700 dark:hover:text-primary-300 w-full sm:w-auto text-center sm:text-left">
                      View All
                    </button>
                  </div>
                </div>
                <div className="overflow-x-auto">
                  {risksLoading ? (
                    <div className="p-8">
                      <TableSkeleton rows={3} />
                    </div>
                  ) : (
                    <table className="w-full">
                      <thead className="bg-gray-50 dark:bg-gray-800 hidden sm:table-header-group">
                        <tr>
                          <th className="px-4 py-3 text-left text-xs font-medium text-gray-600 dark:text-gray-400 uppercase tracking-wider">
                            Student
                          </th>
                          <th className="px-4 py-3 text-left text-xs font-medium text-gray-600 dark:text-gray-400 uppercase tracking-wider">
                            Class
                          </th>
                          <th className="px-4 py-3 text-left text-xs font-medium text-gray-600 dark:text-gray-400 uppercase tracking-wider">
                            Risk Level
                          </th>
                          <th className="px-4 py-3 text-left text-xs font-medium text-gray-600 dark:text-gray-400 uppercase tracking-wider">
                            Attendance
                          </th>
                          <th className="px-4 py-3 text-left text-xs font-medium text-gray-600 dark:text-gray-400 uppercase tracking-wider">
                            Last Seen
                          </th>
                          <th className="px-4 py-3 text-right text-xs font-medium text-gray-600 dark:text-gray-400 uppercase tracking-wider">
                            Actions
                          </th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-gray-200 dark:divide-gray-800">
                        {filteredRiskAlerts.map((student, index) => (
                          <motion.tr
                            key={student.id}
                            initial={{ opacity: 0, y: 20 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ delay: index * 0.1 }}
                            className="hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors"
                          >
                            <td className="px-4 py-3 whitespace-nowrap">
                              <div className="flex items-center gap-3">
                                <div className="w-8 h-8 bg-gradient-to-br from-primary-500 to-secondary-500 rounded-full flex items-center justify-center">
                                  <span className="text-white text-xs font-medium">
                                    {student.studentName.split(' ').map(n => n[0]).join('')}
                                  </span>
                                </div>
                                <div className="min-w-0">
                                  <div className="text-sm font-medium text-gray-900 dark:text-gray-100 truncate">
                                    {student.studentName}
                                  </div>
                                  <div className="text-xs text-gray-600 dark:text-gray-400">
                                    ID: {student.studentId}
                                  </div>
                                </div>
                              </div>
                            </td>
                            <td className="px-4 py-3 whitespace-nowrap hidden md:table-cell">
                              <span className="text-sm text-gray-600 dark:text-gray-400">{student.class}</span>
                            </td>
                            <td className="px-4 py-3 whitespace-nowrap">
                              <div className="flex items-center gap-2">
                                <span className={`px-2 py-1 text-xs font-medium rounded-full ${getRiskColor(student.risk)}`}>
                                  {student.risk}
                                </span>
                                <span className="text-xs text-gray-600 dark:text-gray-400 hidden sm:inline">
                                  Score: {student.riskScore}
                                </span>
                              </div>
                            </td>
                            <td className="px-4 py-3 whitespace-nowrap">
                              <div className="flex flex-col sm:flex-row sm:items-center gap-1">
                                <span className="text-sm text-gray-900 dark:text-gray-100">
                                  {student.attendance}
                                </span>
                                <div className="w-full sm:w-24 bg-gray-200 dark:bg-gray-600 rounded-full h-2">
                                  <div role="progressbar" aria-label="Attendance" aria-valuemin={0} aria-valuemax={100} aria-valuenow={parseFloat(student.attendance)} aria-valuetext={student.attendance} className="bg-primary-500 h-2 rounded-full" style={{ width: student.attendance }} />
                                </div>
                              </div>
                            </td>
                            <td className="px-4 py-3 whitespace-nowrap hidden lg:table-cell">
                              <span className="text-sm text-gray-600 dark:text-gray-400">{student.lastSeen}</span>
                            </td>
                            <td className="px-4 py-3 whitespace-nowrap text-right text-sm font-medium">
                              <button onClick={() => setFocusedRisk(student)} className="text-primary-600 dark:text-primary-400 hover:text-primary-700 dark:hover:text-primary-300 transition-colors">
                                View Details
                              </button>
                            </td>
                          </motion.tr>
                        ))}
                        {filteredRiskAlerts.length === 0 && (
                          <tr><td colSpan={6} className="px-4 py-8 text-center text-sm text-gray-600 dark:text-gray-400">No risk alerts match the selected filters.</td></tr>
                        )}
                      </tbody>
                    </table>
                  )}
                </div>
              </div>
            </div>
          </div>
        </AnimatedSlideUp>

        {/* Analytics Dashboard - Full width */}
        <AnimatedSlideUp delay={0.5}>
          <AnalyticsDashboard />
        </AnimatedSlideUp>
      </div>
    </AnimatedFade>
  );
};

export default DashboardPage;
