import React, { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowLeft, Mail, Phone, Calendar, AlertTriangle, AlertCircle } from 'lucide-react';
import { demoData } from '../../services/demoData';
import { StudentEditDialog } from '../../components/students/StudentEditDialog';
import { toast } from 'sonner';
import type { Student } from '../../types';
import { demoQueryKeys, useDemoDataQuery } from '../../hooks/useDemoData';
import { QueryErrorState } from '../../components/ui/QueryErrorState';

const STATUS_TONE: Record<string, string> = {
  Present: 'bg-green-100 text-green-800 dark:bg-green-900/20 dark:text-green-400',
  Absent: 'bg-red-100 text-red-800 dark:bg-red-900/20 dark:text-red-400',
  Late: 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/20 dark:text-yellow-400',
  Excused: 'bg-gray-100 text-gray-700 dark:bg-gray-700 dark:text-gray-300',
};

const StudentDetailPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const studentQuery = useDemoDataQuery(demoQueryKeys.student(id ?? ''), async () => {
    if (!id) return { student: null, recentAttendance: [] };
    const found = await demoData.getStudent(id);
    if (!found) return { student: null, recentAttendance: [] };

    const dates: string[] = [];
    const today = new Date();
    for (let d = 0; d < 14; d++) {
      const dt = new Date(today);
      dt.setDate(today.getDate() - d);
      dates.push(dt.toISOString().split('T')[0]);
    }
    const rows = await Promise.all(dates.map(async (date) => {
      const register = await demoData.getRegister(found.classId, date);
      const record = register.find((item) => item.student.id === id);
      return record ? { date, status: record.status, markedBy: 'Class teacher' } : null;
    }));

    return {
      student: found,
      recentAttendance: rows.filter((row): row is NonNullable<typeof row> => row !== null).sort((a, b) => a.date.localeCompare(b.date)),
    };
  });
  const student = studentQuery.data?.student ?? null;
  const recentAttendance = studentQuery.data?.recentAttendance ?? [];
  const loading = studentQuery.isLoading;
  const notFound = !loading && !studentQuery.error && !student;
  const [editing, setEditing] = useState(false);

  if (notFound) {
    return (
      <div className="p-4 sm:p-6 lg:p-8 space-y-4 sm:space-y-6">
        <motion.button
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
          onClick={() => navigate('/students')}
          className="flex items-center space-x-2 text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 transition-colors"
        >
          <ArrowLeft className="w-5 h-5" />
          <span className="text-sm sm:text-base">Back to Students</span>
        </motion.button>
        <div className="bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 p-8 sm:p-12 text-center">
          <AlertCircle className="w-12 h-12 text-slate-400 mx-auto mb-4" aria-hidden="true" />
          <h2 className="text-xl font-bold text-slate-900 dark:text-slate-100 mb-2">Student not found</h2>
          <p className="text-slate-600 dark:text-slate-400 mb-6">
            No student record matches ID &ldquo;{id}&rdquo;. The student may have been removed or the link is stale.
          </p>
          <button
            onClick={() => navigate('/students')}
            className="px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition-colors"
          >
            Back to Students
          </button>
        </div>
      </div>
    );
  }

  if (loading || !student) {
    if (studentQuery.error) {
      return <div className="p-8"><QueryErrorState error={studentQuery.error} onRetry={() => { void studentQuery.refetch(); }} isRetrying={studentQuery.isFetching} /></div>;
    }
    return (
      <div className="p-4 sm:p-6 lg:p-8 space-y-4 sm:space-y-6">
        <div className="h-6 w-40 bg-slate-200 dark:bg-slate-700 rounded animate-pulse" />
        <div className="bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 p-4 sm:p-6">
          <div className="flex items-center gap-4">
            <div className="w-16 h-16 sm:w-20 sm:h-20 bg-slate-200 dark:bg-slate-700 rounded-full animate-pulse" />
            <div className="space-y-2">
              <div className="h-6 w-48 bg-slate-200 dark:bg-slate-700 rounded animate-pulse" />
              <div className="h-4 w-32 bg-slate-200 dark:bg-slate-700 rounded animate-pulse" />
            </div>
          </div>
        </div>
      </div>
    );
  }

  const getRiskColor = (risk: Student['riskLevel']) => {
    const colors: Record<string, string> = {
      low: 'bg-green-100 text-green-800 dark:bg-green-900/20 dark:text-green-400',
      medium: 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/20 dark:text-yellow-400',
      high: 'bg-red-100 text-red-800 dark:bg-red-900/20 dark:text-red-400',
      critical: 'bg-red-100 text-red-800 dark:bg-red-900/20 dark:text-red-400',
    };
    return colors[risk] || colors.low;
  };

  return (
    <div className="p-4 sm:p-6 lg:p-8 space-y-4 sm:space-y-6">
      {/* Back Button */}
      <motion.button
        initial={{ opacity: 0, x: -20 }}
        animate={{ opacity: 1, x: 0 }}
        onClick={() => navigate('/students')}
        className="flex items-center space-x-2 text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 transition-colors"
      >
        <ArrowLeft className="w-5 h-5" />
        <span className="text-sm sm:text-base">Back to Students</span>
      </motion.button>

      {/* Student Header */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 p-4 sm:p-6"
      >
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex flex-col sm:flex-row sm:items-center gap-4 sm:gap-6">
            <div className="w-16 h-16 sm:w-20 sm:h-20 bg-gradient-to-br from-primary-500 to-secondary-500 rounded-full flex items-center justify-center flex-shrink-0">
              <span className="text-white text-xl sm:text-2xl font-bold">
                {student.name.split(' ').map(n => n[0]).join('')}
              </span>
            </div>
            <div>
              <h1 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-slate-100">
                {student.name}
              </h1>
              <div className="flex flex-wrap items-center gap-2 sm:gap-4 mt-1">
                <span className="text-sm text-slate-600 dark:text-slate-400">
                  Class {student.class} • Roll No: {student.rollNumber}
                </span>
                <span className={`px-2 py-1 text-xs font-medium rounded-full ${getRiskColor(student.riskLevel)}`}>
                  {student.riskLevel} risk
                </span>
              </div>
            </div>
          </div>
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 sm:gap-3">
            <button onClick={() => setEditing(true)} className="px-4 py-2 bg-slate-50 dark:bg-slate-700 border border-slate-300 dark:border-slate-600 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-600 transition-colors text-sm sm:text-base">
              Edit Student
            </button>
            <button onClick={() => navigate(`/interventions?studentId=${encodeURIComponent(student.id)}`)} className="px-4 py-2 bg-gradient-to-r from-primary-500 to-secondary-500 text-white rounded-lg hover:from-primary-600 hover:to-secondary-600 transition-all text-sm sm:text-base">
              Create intervention
            </button>
          </div>
        </div>
      </motion.div>

      {editing && (
        <StudentEditDialog
          student={student}
          onClose={() => setEditing(false)}
          onSaved={() => {
            setEditing(false);
            toast.success('Student updated', { description: 'Changes persist locally in this browser.' });
          }}
        />
      )}

      {/* Stats Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
        {[
          { title: 'Attendance Rate', value: `${student.attendanceRate}%`, icon: Calendar, color: 'blue' },
          { title: 'Risk Level', value: student.riskLevel, icon: AlertTriangle, color: student.riskLevel === 'low' ? 'green' : student.riskLevel === 'medium' ? 'yellow' : 'red' },
          { title: 'Academic Score', value: student.academicPerformance ?? '—', icon: Calendar, color: 'purple' },
          { title: 'Last Seen', value: student.lastSeen, icon: Calendar, color: 'gray' },
        ].map((stat, index) => (
          <motion.div
            key={stat.title}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: index * 0.1 }}
            className="bg-white dark:bg-slate-800 rounded-xl p-4 sm:p-6 border border-slate-200 dark:border-slate-700"
          >
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-slate-600 dark:text-slate-400">
                  {stat.title}
                </p>
                <p className="text-2xl font-bold text-slate-900 dark:text-slate-100 mt-1">
                  {stat.value}
                </p>
              </div>
              <div className="w-12 h-12 bg-primary-50 dark:bg-primary-900/20 rounded-lg flex items-center justify-center">
                <stat.icon className="w-6 h-6 text-primary-600 dark:text-primary-400" />
              </div>
            </div>
          </motion.div>
        ))}
      </div>

      {/* Information Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Personal Information */}
        <motion.div
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
          className="bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 p-4 sm:p-6"
        >
          <h2 className="text-base sm:text-lg font-semibold text-slate-900 dark:text-slate-100 mb-4">
            Personal Information
          </h2>
          <div className="space-y-4">
            <div className="flex items-center space-x-3">
              <Mail className="w-5 h-5 text-slate-400" />
              <div>
                <p className="text-sm text-slate-600 dark:text-slate-400">Email</p>
                <p className="text-slate-900 dark:text-slate-100">{student.email}</p>
              </div>
            </div>
            <div className="flex items-center space-x-3">
              <Phone className="w-5 h-5 text-slate-400" />
              <div>
                <p className="text-sm text-slate-600 dark:text-slate-400">Phone</p>
                <p className="text-slate-900 dark:text-slate-100">{student.phone || '—'}</p>
              </div>
            </div>
            <div className="flex items-center space-x-3">
              <Calendar className="w-5 h-5 text-slate-400" />
              <div>
                <p className="text-sm text-slate-600 dark:text-slate-400">Enrollment Date</p>
                <p className="text-slate-900 dark:text-slate-100">{student.enrollmentDate}</p>
              </div>
            </div>
          </div>
        </motion.div>

        {/* Performance */}
        <motion.div
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          className="bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 p-4 sm:p-6"
        >
          <h2 className="text-base sm:text-lg font-semibold text-slate-900 dark:text-slate-100 mb-4">
            Performance
          </h2>
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-slate-600 dark:text-slate-400">Academic Score</span>
              <span className="font-medium text-slate-900 dark:text-slate-100">{student.academicPerformance ?? '—'}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-slate-600 dark:text-slate-400">Status</span>
              <span className="font-medium text-slate-900 dark:text-slate-100 capitalize">{student.status}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-slate-600 dark:text-slate-400">Last Seen</span>
              <span className="font-medium text-slate-900 dark:text-slate-100">{student.lastSeen}</span>
            </div>
          </div>
        </motion.div>
      </div>

      {/* Recent Attendance */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 p-4 sm:p-6"
      >
        <h2 className="text-base sm:text-lg font-semibold text-slate-900 dark:text-slate-100 mb-4">
          Recent Attendance
        </h2>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-slate-50 dark:bg-slate-700 border-b border-slate-200 dark:border-slate-600">
              <tr>
                <th className="px-3 sm:px-6 py-3 text-left text-xs font-medium text-slate-600 dark:text-slate-400 uppercase tracking-wider">
                  Date
                </th>
                <th className="px-3 sm:px-6 py-3 text-left text-xs font-medium text-slate-600 dark:text-slate-400 uppercase tracking-wider">
                  Status
                </th>
                <th className="px-3 sm:px-6 py-3 text-left text-xs font-medium text-slate-600 dark:text-slate-400 uppercase tracking-wider">
                  Marked By
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-700">
              {recentAttendance.length === 0 ? (
                <tr>
                  <td colSpan={3} className="px-3 sm:px-6 py-8 text-center text-slate-600 dark:text-slate-400">
                    No attendance records available for this student.
                  </td>
                </tr>
              ) : (
                recentAttendance.map((record, index) => (
                  <tr key={index} className="hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors">
                    <td className="px-3 sm:px-6 py-4 text-sm text-slate-900 dark:text-slate-100">
                      {record.date}
                    </td>
                    <td className="px-6 py-4">
                      <span className={`px-2 py-1 text-xs font-medium rounded-full ${STATUS_TONE[record.status] || STATUS_TONE.Present}`}>
                        {record.status}
                      </span>
                    </td>
                    <td className="px-3 sm:px-6 py-4 text-sm text-slate-900 dark:text-slate-100">
                      {record.markedBy}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </motion.div>
    </div>
  );
};

export default StudentDetailPage;
