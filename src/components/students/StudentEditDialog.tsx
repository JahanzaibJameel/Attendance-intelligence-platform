import React, { useState } from 'react';
import { AccessibleDialog } from '../ui/AccessibleDialog';
import { demoData, getDemoDataSnapshot } from '../../services/demoData';
import type { RiskLevel, Student, StudentStatus } from '../../types';
import { demoQueryKeys, useDemoDataMutation } from '../../hooks/useDemoData';

interface StudentEditDialogProps {
  student: Student;
  onClose: () => void;
  onSaved: (student: Student) => void;
}

type StudentEdit = Partial<Pick<Student, 'name' | 'email' | 'phone' | 'classId' | 'status' | 'riskLevel'>>;

export const StudentEditDialog: React.FC<StudentEditDialogProps> = ({ student, onClose, onSaved }) => {
  const { classes } = getDemoDataSnapshot();
  const [draft, setDraft] = useState({
    name: student.name,
    email: student.email,
    phone: student.phone ?? '',
    classId: student.classId,
    status: student.status,
    riskLevel: student.riskLevel,
  });
  const updateStudentMutation = useDemoDataMutation(
    ({ id, value }: { id: string; value: StudentEdit }) => demoData.updateStudent(id, value),
    [demoQueryKeys.students, demoQueryKeys.classes, demoQueryKeys.dashboardStats],
  );
  const [error, setError] = useState('');
  const saving = updateStudentMutation.isPending;

  const save = async (event: React.FormEvent) => {
    event.preventDefault();
    setError('');
    try {
      const result = await updateStudentMutation.mutateAsync({ id: student.id, value: draft });
      if (!result.ok || !result.student) {
        setError(result.error ?? 'Could not save this student.');
        return;
      }
      onSaved(result.student);
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : 'Could not save this student.');
    }
  };

  return (
    <AccessibleDialog title="Edit student" description="Changes persist locally in this browser." onClose={onClose}>
      <form onSubmit={save} className="space-y-4">
        <div>
          <label htmlFor="student-edit-name" className="mb-1 block text-sm font-medium text-gray-700 dark:text-gray-300">Name</label>
          <input id="student-edit-name" required value={draft.name} onChange={(event) => setDraft({ ...draft, name: event.target.value })} className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-gray-900 dark:border-gray-600 dark:bg-gray-800 dark:text-gray-100" />
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="student-edit-email" className="mb-1 block text-sm font-medium text-gray-700 dark:text-gray-300">Email</label>
            <input id="student-edit-email" type="email" required value={draft.email} onChange={(event) => setDraft({ ...draft, email: event.target.value })} className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-gray-900 dark:border-gray-600 dark:bg-gray-800 dark:text-gray-100" />
          </div>
          <div>
            <label htmlFor="student-edit-phone" className="mb-1 block text-sm font-medium text-gray-700 dark:text-gray-300">Phone</label>
            <input id="student-edit-phone" type="tel" value={draft.phone} onChange={(event) => setDraft({ ...draft, phone: event.target.value })} className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-gray-900 dark:border-gray-600 dark:bg-gray-800 dark:text-gray-100" />
          </div>
        </div>
        <div className="grid gap-4 sm:grid-cols-3">
          <div>
            <label htmlFor="student-edit-class" className="mb-1 block text-sm font-medium text-gray-700 dark:text-gray-300">Class</label>
            <select id="student-edit-class" value={draft.classId} onChange={(event) => setDraft({ ...draft, classId: event.target.value })} className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-gray-900 dark:border-gray-600 dark:bg-gray-800 dark:text-gray-100">
              {classes.map((classItem) => <option key={classItem.id} value={classItem.id}>Grade {classItem.grade}-{classItem.section}</option>)}
            </select>
          </div>
          <div>
            <label htmlFor="student-edit-status" className="mb-1 block text-sm font-medium text-gray-700 dark:text-gray-300">Status</label>
            <select id="student-edit-status" value={draft.status} onChange={(event) => setDraft({ ...draft, status: event.target.value as StudentStatus })} className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-gray-900 dark:border-gray-600 dark:bg-gray-800 dark:text-gray-100">
              {(['active', 'inactive', 'suspended', 'graduated'] as StudentStatus[]).map((status) => <option key={status} value={status}>{status}</option>)}
            </select>
          </div>
          <div>
            <label htmlFor="student-edit-risk" className="mb-1 block text-sm font-medium text-gray-700 dark:text-gray-300">Risk level</label>
            <select id="student-edit-risk" value={draft.riskLevel} onChange={(event) => setDraft({ ...draft, riskLevel: event.target.value as RiskLevel })} className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-gray-900 dark:border-gray-600 dark:bg-gray-800 dark:text-gray-100">
              {(['low', 'medium', 'high', 'critical'] as RiskLevel[]).map((risk) => <option key={risk} value={risk}>{risk}</option>)}
            </select>
          </div>
        </div>
        {error && <p role="alert" className="text-sm text-danger-600 dark:text-danger-400">{error}</p>}
        <div className="flex justify-end gap-2 pt-2">
          <button type="button" onClick={onClose} className="rounded-lg border border-gray-300 px-4 py-2 text-sm text-gray-700 dark:border-gray-600 dark:text-gray-300">Cancel</button>
          <button type="submit" disabled={saving} className="rounded-lg bg-primary-600 px-4 py-2 text-sm font-medium text-white hover:bg-primary-700 disabled:opacity-50">{saving ? 'Saving…' : 'Save student'}</button>
        </div>
      </form>
    </AccessibleDialog>
  );
};
