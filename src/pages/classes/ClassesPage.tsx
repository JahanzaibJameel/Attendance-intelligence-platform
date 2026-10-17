import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { GraduationCap, Users, Calendar, TrendingUp, Plus, Search } from 'lucide-react';
import { demoData } from '../../services/demoData';
import type { Teacher } from '../../types';

const ClassesPage: React.FC = () => {
  interface MappedClass {
    id: string;
    name: string;
    grade: string;
    section: string;
    teacherId?: string;
    totalStudents: number;
    academicYear: string;
    capacity: number;
    currentEnrollment: number;
    status: string;
    createdAt: string;
    updatedAt: string;
    teacher?: string;
    studentsCount?: number;
    performance?: string;
    attendance?: string;
    room?: string;
    schedule?: string;
  }

  const [classes, setClasses] = useState<MappedClass[]>([]);
  const [teachers, setTeachers] = useState<Teacher[]>([]);
  const [loading, setLoading] = useState(true);

  const getPerformanceColor = (performance: string) => {
    const colors: Record<string, string> = {
      'A': 'bg-green-100 text-green-800 dark:bg-green-900/20 dark:text-green-400',
      'A-': 'bg-green-100 text-green-800 dark:bg-green-900/20 dark:text-green-400',
      'B+': 'bg-blue-100 text-blue-800 dark:bg-blue-900/20 dark:text-blue-400',
      'B': 'bg-blue-100 text-blue-800 dark:bg-blue-900/20 dark:text-blue-400',
      'B-': 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/20 dark:text-yellow-400',
      'C+': 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/20 dark:text-yellow-400',
    };
    return colors[performance] || colors.B;
  };

  useEffect(() => {
    let active = true;
    const load = async () => {
      const [classList, teacherList] = await Promise.all([
        demoData.listClasses(),
        demoData.listTeachers(),
      ]);
      if (!active) return;
      const mapped = classList.map((c) => {
        const t = teacherList.find((x) => x.id === c.teacherId);
        return {
          ...c,
          teacher: t?.name,
          studentsCount: c.totalStudents ?? c.currentEnrollment,
          performance: 'B',
          attendance: '--',
          room: c.schedule?.[0]?.room,
          schedule: c.schedule?.[0] ? `${c.schedule[0].day} ${c.schedule[0].startTime}-${c.schedule[0].endTime}` : '--',
        };
      });
      setClasses(mapped);
      setTeachers(teacherList);
      setLoading(false);
    };
    load();
    return () => { active = false; };
  }, []);

  return (
    <div className="p-6 space-y-6">
      {/* Page Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-slate-900 dark:text-slate-100">
            Classes
          </h1>
          <p className="text-slate-600 dark:text-slate-400 mt-1">
            Manage and monitor all class activities and performance.
          </p>
        </div>
        <button className="px-4 py-2 bg-gradient-to-r from-primary-500 to-secondary-500 text-white rounded-lg hover:from-primary-600 hover:to-secondary-600 transition-all flex items-center space-x-2">
          <Plus className="w-4 h-4" />
          <span>Add Class</span>
        </button>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        {[
          { title: 'Total Classes', value: '48', change: '+4 this semester' },
          { title: 'Active Today', value: '46', change: '2 classes on leave' },
          { title: 'Avg Attendance', value: '92.3%', change: '+2.1% from last week' },
          { title: 'Total Students', value: '1,248', change: '+45 new enrollments' },
        ].map((stat, index) => (
          <motion.div
            key={stat.title}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: index * 0.1 }}
            className="bg-white dark:bg-slate-800 rounded-xl p-6 border border-slate-200 dark:border-slate-700"
          >
            <h3 className="text-sm font-medium text-slate-600 dark:text-slate-400">
              {stat.title}
            </h3>
            <p className="text-2xl font-bold text-slate-900 dark:text-slate-100 mt-1">
              {stat.value}
            </p>
            <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
              {stat.change}
            </p>
          </motion.div>
        ))}
      </div>

      {/* Search and Filters */}
      <div className="flex flex-col sm:flex-row gap-4 items-center justify-between bg-white dark:bg-slate-800 rounded-xl p-4 border border-slate-200 dark:border-slate-700">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-slate-400" />
          <input
            type="text"
            placeholder="Search classes..."
            className="w-full pl-10 pr-4 py-2 bg-slate-50 dark:bg-slate-700 border border-slate-300 dark:border-slate-600 rounded-lg text-slate-900 dark:text-slate-100 placeholder-slate-500 dark:placeholder-slate-400 focus:ring-2 focus:ring-primary-500 focus:border-transparent"
          />
        </div>
        <div className="flex items-center space-x-2">
          <select aria-label="Filter by teacher" className="px-4 py-2 bg-slate-50 dark:bg-slate-700 border border-slate-300 dark:border-slate-600 rounded-lg">
            <option value="">All Teachers</option>
            {teachers.map((t) => (
              <option key={t.id} value={t.name}>{t.name}</option>
            ))}
          </select>
        </div>
      </div>

      {/* Classes Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {loading ? (
          <div className="col-span-full flex items-center justify-center py-12 text-sm text-slate-600 dark:text-slate-400">
            Loading classes...
          </div>
        ) : classes.length === 0 ? (
          <div className="col-span-full flex flex-col items-center justify-center py-12 text-center text-slate-600 dark:text-slate-400">
            <GraduationCap className="w-12 h-12 mb-4 opacity-60" aria-hidden="true" />
            <h3 className="text-lg font-medium mb-1">No classes found</h3>
            <p className="text-sm">No classes are available in the system yet.</p>
          </div>
        ) : (
          <div>
            {classes.map((classItem, index) => (
              <motion.div
                key={classItem.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.1 }}
                className="bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 overflow-hidden hover:shadow-lg transition-shadow"
              >
            {/* Class Header */}
            <div className="p-6 border-b border-slate-200 dark:border-slate-700">
              <div className="flex items-center justify-between mb-4">
                <div className="w-12 h-12 bg-gradient-to-br from-primary-500 to-secondary-500 rounded-lg flex items-center justify-center">
                  <GraduationCap className="w-6 h-6 text-white" />
                </div>
                <span className={`px-2 py-1 text-xs font-medium rounded-full ${getPerformanceColor(classItem.performance ?? 'B')}`}>
                  {classItem.performance}
                </span>
              </div>
              <h3 className="text-xl font-bold text-slate-900 dark:text-slate-100">
                Class {classItem.name}
              </h3>
              <p className="text-slate-600 dark:text-slate-400 mt-1">
                {classItem.teacher}
              </p>
            </div>

            {/* Class Details */}
            <div className="p-6 space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-2">
                  <Users className="w-4 h-4 text-slate-400" />
                  <span className="text-sm text-slate-600 dark:text-slate-400">Students</span>
                </div>
                <span className="text-sm font-medium text-slate-900 dark:text-slate-100">
                  {classItem.studentsCount ?? classItem.totalStudents ?? classItem.currentEnrollment ?? 0}
                </span>
              </div>

              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-2">
                  <TrendingUp className="w-4 h-4 text-slate-400" />
                  <span className="text-sm text-slate-600 dark:text-slate-400">Attendance</span>
                </div>
                <span className="text-sm font-medium text-slate-900 dark:text-slate-100">
                  {classItem.attendance ?? '--'}
                </span>
              </div>

              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-2">
                  <Calendar className="w-4 h-4 text-slate-400" />
                  <span className="text-sm text-slate-600 dark:text-slate-400">Schedule</span>
                </div>
                <span className="text-sm font-medium text-slate-900 dark:text-slate-100">
                  {classItem.schedule ?? '--'}
                </span>
              </div>

              <div className="flex items-center justify-between">
                <span className="text-sm text-slate-600 dark:text-slate-400">Room</span>
                <span className="text-sm font-medium text-slate-900 dark:text-slate-100">
                  {classItem.room ?? '--'}
                </span>
              </div>
            </div>

            {/* Actions */}
            <div className="p-6 border-t border-slate-200 dark:border-slate-700">
              <div className="flex items-center space-x-3">
                <button className="flex-1 px-4 py-2 bg-primary-50 dark:bg-primary-900/20 text-primary-600 dark:text-primary-400 rounded-lg hover:bg-primary-100 dark:hover:bg-primary-900/30 transition-colors">
                  View Details
                </button>
                <button className="px-4 py-2 bg-slate-50 dark:bg-slate-700 text-slate-700 dark:text-slate-300 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-600 transition-colors">
                  Mark Attendance
                </button>
              </div>
            </div>
          </motion.div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default ClassesPage;
