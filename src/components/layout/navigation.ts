import {
  LayoutDashboard,
  BarChart3,
  Users,
  GraduationCap,
  Bell,
  FileText,
  Settings,
  CalendarCheck,
  UserCog,
  Inbox,
  BookOpen,
  CalendarClock,
  CalendarRange,
  ShieldCheck,
  User,
} from 'lucide-react';
import type { ComponentType } from 'react';
import type { UserRole } from '../../types';

export interface NavItem {
  id: string;
  label: string;
  icon: ComponentType<{ className?: string }>;
  path: string;
  roles: readonly UserRole[];
  badge?: number;
}

export const navItems: readonly NavItem[] = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard, path: '/dashboard', roles: ['admin', 'teacher', 'student', 'parent'] },
  { id: 'attendance', label: 'Attendance', icon: CalendarCheck, path: '/attendance', roles: ['admin', 'teacher'] },
  { id: 'students', label: 'Students', icon: Users, path: '/students', roles: ['admin', 'teacher'] },
  { id: 'teachers', label: 'Teachers', icon: UserCog, path: '/teachers', roles: ['admin', 'teacher'] },
  { id: 'classes', label: 'Classes', icon: GraduationCap, path: '/classes', roles: ['admin', 'teacher'] },
  { id: 'subjects', label: 'Subjects', icon: BookOpen, path: '/subjects', roles: ['admin', 'teacher'] },
  { id: 'timetable', label: 'Timetable', icon: CalendarClock, path: '/timetable', roles: ['admin', 'teacher'] },
  { id: 'analytics', label: 'Analytics', icon: BarChart3, path: '/analytics', roles: ['admin', 'teacher'] },
  { id: 'alerts', label: 'Alerts', icon: Bell, path: '/alerts', roles: ['admin', 'teacher', 'student', 'parent'] },
  { id: 'interventions', label: 'Interventions', icon: CalendarRange, path: '/interventions', roles: ['admin', 'teacher', 'student', 'parent'] },
  { id: 'reports', label: 'Reports', icon: FileText, path: '/reports', roles: ['admin', 'teacher'] },
  { id: 'notifications', label: 'Notifications', icon: Inbox, path: '/notifications', roles: ['admin', 'teacher', 'student', 'parent'] },
  { id: 'users', label: 'Users', icon: ShieldCheck, path: '/users', roles: ['admin'] },
  { id: 'academics', label: 'Academics', icon: CalendarRange, path: '/academics', roles: ['admin'] },
  { id: 'profile', label: 'Profile', icon: User, path: '/profile', roles: ['admin', 'teacher', 'student', 'parent'] },
  { id: 'settings', label: 'Settings', icon: Settings, path: '/settings', roles: ['admin', 'teacher', 'student', 'parent'] },
];

export const getNavigationForRole = (role?: UserRole) =>
  role ? navItems.filter((item) => item.roles.includes(role)) : navItems.filter((item) => item.roles.includes('student'));
