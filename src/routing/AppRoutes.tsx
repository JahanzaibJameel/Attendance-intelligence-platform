import React, { Suspense } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';

// Layout Components
import AppLayout from '../layout/AppLayout';
import AuthLayout from '../layout/AuthLayout';

// Route Guards
import { ProtectedRoute, PublicRoute } from '../components/routing/ProtectedRoute';

// Page Components (Lazy Loaded)
const LoginPage = React.lazy(() => import('../pages/auth/LoginPage'));
const ForgotPasswordPage = React.lazy(() => import('../pages/auth/ForgotPasswordPage'));
const DashboardPage = React.lazy(() => import('../pages/dashboard/DashboardPage'));
const AnalyticsPage = React.lazy(() => import('../pages/analytics/AnalyticsPage'));
const StudentsPage = React.lazy(() => import('../pages/students/StudentsPage'));
const StudentDetailPage = React.lazy(() => import('../pages/students/StudentDetailPage'));
const TeachersPage = React.lazy(() => import('../pages/teachers/TeachersPage'));
const TeacherDetailPage = React.lazy(() => import('../pages/teachers/TeacherDetailPage'));
const AttendancePage = React.lazy(() => import('../pages/attendance/AttendancePage'));
const SubjectsPage = React.lazy(() => import('../pages/academics/SubjectsPage'));
const TimetablePage = React.lazy(() => import('../pages/academics/TimetablePage'));
const UsersPage = React.lazy(() => import('../pages/users/UsersPage'));
const AcademicPage = React.lazy(() => import('../pages/academics/AcademicPage'));
const NotificationsPage = React.lazy(() => import('../pages/notifications/NotificationsPage'));
const ClassesPage = React.lazy(() => import('../pages/classes/ClassesPage'));
const AlertsPage = React.lazy(() => import('../pages/alerts/AlertsPage'));
const InterventionsPage = React.lazy(() => import('../pages/alerts/InterventionsPage'));
const ReportsPage = React.lazy(() => import('../pages/reports/ReportsPage'));
const SettingsPage = React.lazy(() => import('../pages/settings/SettingsPage'));
const ProfilePage = React.lazy(() => import('../pages/profile/ProfilePage'));
const NotFoundPage = React.lazy(() => import('../pages/NotFoundPage'));

// Loading Component
const PageLoading: React.FC = () => (
  <div className="min-h-screen flex items-center justify-center">
    <div className="flex flex-col items-center space-y-4 animate-fade-in">
      <div className="w-12 h-12 border-4 border-primary-200 border-t-primary-600 rounded-full animate-spin"></div>
      <p role="status" aria-live="polite" className="text-gray-600 dark:text-gray-400 animate-pulse">Loading...</p>
    </div>
  </div>
);

// Animation Wrapper
const AnimatedPage: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <div className="animate-slide-up">{children}</div>
);

const AppRoutes: React.FC = () => {
  return (
    <Routes>
      {/* Public Routes */}
      <Route path="/login" element={
        <PublicRoute>
          <AuthLayout>
            <Suspense fallback={<PageLoading />}>
              <AnimatedPage>
                <LoginPage />
              </AnimatedPage>
            </Suspense>
          </AuthLayout>
        </PublicRoute>
      } />
      <Route path="/forgot-password" element={
        <PublicRoute>
          <AuthLayout>
            <Suspense fallback={<PageLoading />}>
              <AnimatedPage>
                <ForgotPasswordPage />
              </AnimatedPage>
            </Suspense>
          </AuthLayout>
        </PublicRoute>
      } />

      {/* Protected Routes */}
      <Route path="/" element={
        <ProtectedRoute>
          <AppLayout />
        </ProtectedRoute>
      }>
        {/* Default redirect */}
        <Route index element={<Navigate to="/dashboard" replace />} />

        {/* Dashboard - Any signed-in demo user */}
        <Route path="dashboard" element={
          <Suspense fallback={<PageLoading />}>
            <AnimatedPage>
              <DashboardPage />
            </AnimatedPage>
          </Suspense>
        } />

        {/* Analytics - Admin and Teacher only */}
        <Route path="analytics" element={
          <ProtectedRoute allowedRoles={['admin', 'teacher']}>
            <Suspense fallback={<PageLoading />}>
              <AnimatedPage>
                <AnalyticsPage />
              </AnimatedPage>
            </Suspense>
          </ProtectedRoute>
        } />

        {/* Students - Admin and Teacher only */}
        <Route path="students" element={
          <ProtectedRoute allowedRoles={['admin', 'teacher']}>
            <Suspense fallback={<PageLoading />}>
              <AnimatedPage>
                <StudentsPage />
              </AnimatedPage>
            </Suspense>
          </ProtectedRoute>
        } />

        {/* Student Detail - Admin and Teacher only */}
        <Route path="students/:id" element={
          <ProtectedRoute allowedRoles={['admin', 'teacher']}>
            <Suspense fallback={<PageLoading />}>
              <AnimatedPage>
                <StudentDetailPage />
              </AnimatedPage>
            </Suspense>
          </ProtectedRoute>
        } />

        {/* Classes - Admin and Teacher only */}
        <Route path="classes" element={
          <ProtectedRoute allowedRoles={['admin', 'teacher']}>
            <Suspense fallback={<PageLoading />}>
              <AnimatedPage>
                <ClassesPage />
              </AnimatedPage>
            </Suspense>
          </ProtectedRoute>
        } />

        {/* Users & Roles - Admin only */}
        <Route path="users" element={
          <ProtectedRoute requiredRole="admin">
            <Suspense fallback={<PageLoading />}>
              <AnimatedPage>
                <UsersPage />
              </AnimatedPage>
            </Suspense>
          </ProtectedRoute>
        } />

        {/* Academic Administration - Admin only */}
        <Route path="academics" element={
          <ProtectedRoute requiredRole="admin">
            <Suspense fallback={<PageLoading />}>
              <AnimatedPage>
                <AcademicPage />
              </AnimatedPage>
            </Suspense>
          </ProtectedRoute>
        } />

        {/* Alerts - Any signed-in demo user */}
        <Route path="alerts" element={
          <Suspense fallback={<PageLoading />}>
            <AnimatedPage>
              <AlertsPage />
            </AnimatedPage>
          </Suspense>
        } />
        <Route path="interventions" element={
          <Suspense fallback={<PageLoading />}>
            <AnimatedPage>
              <InterventionsPage />
            </AnimatedPage>
          </Suspense>
        } />

        {/* Attendance register - Admin and Teacher only */}
        <Route path="attendance" element={
          <ProtectedRoute allowedRoles={['admin', 'teacher']}>
            <Suspense fallback={<PageLoading />}>
              <AnimatedPage>
                <AttendancePage />
              </AnimatedPage>
            </Suspense>
          </ProtectedRoute>
        } />

        {/* Teachers - Admin and Teacher only */}
        <Route path="teachers" element={
          <ProtectedRoute allowedRoles={['admin', 'teacher']}>
            <Suspense fallback={<PageLoading />}>
              <AnimatedPage>
                <TeachersPage />
              </AnimatedPage>
            </Suspense>
          </ProtectedRoute>
        } />

        {/* Teacher Detail - Admin and Teacher only */}
        <Route path="teachers/:id" element={
          <ProtectedRoute allowedRoles={['admin', 'teacher']}>
            <Suspense fallback={<PageLoading />}>
              <AnimatedPage>
                <TeacherDetailPage />
              </AnimatedPage>
            </Suspense>
          </ProtectedRoute>
        } />

        {/* Notifications - Any signed-in demo user */}
        <Route path="notifications" element={
          <Suspense fallback={<PageLoading />}>
            <AnimatedPage>
              <NotificationsPage />
            </AnimatedPage>
          </Suspense>
        } />

        {/* Subjects - Admin and Teacher only */}
        <Route path="subjects" element={
          <ProtectedRoute allowedRoles={['admin', 'teacher']}>
            <Suspense fallback={<PageLoading />}>
              <AnimatedPage>
                <SubjectsPage />
              </AnimatedPage>
            </Suspense>
          </ProtectedRoute>
        } />

        {/* Timetable - Admin and Teacher only */}
        <Route path="timetable" element={
          <ProtectedRoute allowedRoles={['admin', 'teacher']}>
            <Suspense fallback={<PageLoading />}>
              <AnimatedPage>
                <TimetablePage />
              </AnimatedPage>
            </Suspense>
          </ProtectedRoute>
        } />

        {/* Reports - Admin and Teacher only */}
        <Route path="reports" element={
          <ProtectedRoute allowedRoles={['admin', 'teacher']}>
            <Suspense fallback={<PageLoading />}>
              <AnimatedPage>
                <ReportsPage />
              </AnimatedPage>
            </Suspense>
          </ProtectedRoute>
        } />

        {/* Settings - Any signed-in demo user */}
        <Route path="settings" element={
          <Suspense fallback={<PageLoading />}>
            <AnimatedPage>
              <SettingsPage />
            </AnimatedPage>
          </Suspense>
        } />

        {/* Profile - Any signed-in demo user */}
        <Route path="profile" element={
          <Suspense fallback={<PageLoading />}>
            <AnimatedPage>
              <ProfilePage />
            </AnimatedPage>
          </Suspense>
        } />
      </Route>

      {/* 404 Page */}
      <Route path="*" element={
        <Suspense fallback={<PageLoading />}>
          <NotFoundPage />
        </Suspense>
      } />
    </Routes>
  );
};

export default AppRoutes;
