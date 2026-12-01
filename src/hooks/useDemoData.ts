import { useMutation, useQuery, useQueryClient, type QueryKey } from '@tanstack/react-query';
import type { StudentQuery } from '../services/queryUtils';

export const demoQueryKeys = {
  all: ['demo-data'] as const,
  students: ['demo-data', 'students'] as const,
  studentList: (query: StudentQuery) => [...demoQueryKeys.students, 'list', query] as const,
  student: (id: string) => [...demoQueryKeys.students, 'detail', id] as const,
  classes: ['demo-data', 'classes'] as const,
  teachers: ['demo-data', 'teachers'] as const,
  teacher: (id: string) => ['demo-data', 'teachers', 'detail', id] as const,
  teacherClasses: (id: string) => ['demo-data', 'teachers', id, 'classes'] as const,
  subjects: ['demo-data', 'subjects'] as const,
  academics: ['demo-data', 'academics'] as const,
  users: ['demo-data', 'users'] as const,
  alerts: ['demo-data', 'alerts'] as const,
  reportStudents: ['demo-data', 'reports', 'students'] as const,
  notifications: ['demo-data', 'notifications'] as const,
  timetableRoot: ['demo-data', 'timetable'] as const,
  timetable: (scope: 'class' | 'teacher', id: string) => ['demo-data', 'timetable', scope, id] as const,
  register: (classId: string, date: string) => ['demo-data', 'attendance', 'register', classId, date] as const,
  corrections: ['demo-data', 'attendance', 'corrections'] as const,
  analyticsRoot: ['demo-data', 'analytics'] as const,
  analytics: (classFilter: string, date: string) => ['demo-data', 'analytics', classFilter, date] as const,
  analyticsDrilldown: (selection: unknown, date: string, classFilter: string) =>
    ['demo-data', 'analytics', 'drilldown', selection, date, classFilter] as const,
  dashboardStats: ['demo-data', 'dashboard', 'stats'] as const,
  dashboard: ['demo-data', 'dashboard'] as const,
  dashboardActivity: ['demo-data', 'dashboard', 'activity'] as const,
  dashboardRiskAlerts: ['demo-data', 'dashboard', 'risk-alerts'] as const,
  dashboardAttendanceChart: (days: number) => ['demo-data', 'dashboard', 'attendance-chart', days] as const,
};

export const useDemoDataQuery = <TData,>(queryKey: QueryKey, queryFn: () => Promise<TData>) =>
  useQuery({ queryKey, queryFn, staleTime: 30_000 });

const isFailedOperation = (result: unknown): result is { ok: false } =>
  typeof result === 'object' && result !== null && 'ok' in result && result.ok === false;

export const useDemoDataMutation = <TData, TVariables,>(
  mutationFn: (variables: TVariables) => Promise<TData>,
  invalidates: readonly QueryKey[] = [demoQueryKeys.all],
) => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn,
    onSuccess: async (result) => {
      if (isFailedOperation(result)) return;
      await Promise.all(invalidates.map((queryKey) => queryClient.invalidateQueries({ queryKey })));
    },
  });
};
