import React, { useMemo, useState } from 'react';
import { Search, UserCog, Shield } from 'lucide-react';
import { AnimatedFade } from '../../components/ui/animations';
import { toast } from 'sonner';
import { useApp } from '../../hooks/useApp';
import { demoData, type UserRow } from '../../services/demoData';
import { validateUserEdit } from '../../services/validation';
import { StatusBadge, type StatusBadgeTone } from '../../components/ui/StatusBadge';
import { demoQueryKeys, useDemoDataMutation, useDemoDataQuery } from '../../hooks/useDemoData';
import { QueryErrorState } from '../../components/ui/QueryErrorState';
import { LoadingState } from '../../components/ui/LoadingStates';

const roleBadgeTone: Record<UserRow['role'], StatusBadgeTone> = {
  admin: 'danger',
  teacher: 'info',
  student: 'success',
  parent: 'neutral',
};

const UsersPage: React.FC = () => {
  const { user: currentUser } = useApp();
  const usersQuery = useDemoDataQuery(demoQueryKeys.users, () => demoData.listUsers());
  const users = useMemo(() => usersQuery.data ?? [], [usersQuery.data]);
  const updateUserMutation = useDemoDataMutation(
    ({ id, value }: { id: string; value: Pick<UserRow, 'name' | 'email' | 'role' | 'status'> }) => demoData.updateUser(id, value),
    [demoQueryKeys.users],
  );
  const [query, setQuery] = useState('');
  const [role, setRole] = useState('all');
  const [status, setStatus] = useState('all');
  const [editing, setEditing] = useState<string | null>(null);
  const [draft, setDraft] = useState<{ name: string; email: string; role: UserRow['role']; status: UserRow['status'] }>({ name: '', email: '', role: 'teacher', status: 'active' });
  const [errors, setErrors] = useState<Record<string, string>>({});

  const isSelf = (u: UserRow) => !!currentUser && u.email === currentUser.email;

  const visible = useMemo(() => {
    const term = query.trim().toLowerCase();
    return (users ?? []).filter((u) => {
      if (term && !`${u.name} ${u.email}`.toLowerCase().includes(term)) return false;
      if (role !== 'all' && u.role !== role) return false;
      if (status !== 'all' && u.status !== status) return false;
      return true;
    });
  }, [users, query, role, status]);

  const startEdit = (u: UserRow) => {
    setErrors({});
    setDraft({ name: u.name, email: u.email, role: u.role, status: u.status });
    setEditing(u.id);
  };
  const save = async (u: UserRow) => {
    const errs = validateUserEdit({ name: draft.name, email: draft.email });
    setErrors(errs);
    if (Object.keys(errs).length) { toast.error('Please fix the highlighted fields'); return; }
    try {
      await updateUserMutation.mutateAsync({
        id: u.id,
        value: { name: draft.name.trim(), email: draft.email.trim(), role: draft.role, status: draft.status },
      });
      toast.success('User updated', { description: 'Changes persist locally in this browser.' });
      setEditing(null);
    } catch (error) {
      toast.error('Could not update user', { description: error instanceof Error ? error.message : 'Please try again.' });
    }
  };

  return (
    <AnimatedFade>
      <div className="p-4 sm:p-6 lg:p-8 space-y-4 sm:space-y-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold text-gray-900 dark:text-gray-100">Users &amp; Roles</h1>
            <p className="text-sm sm:text-base text-gray-600 dark:text-gray-400 mt-1">
              Demo user directory. Role and status changes persist locally and are not real authorization.
            </p>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row gap-3 items-center bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl p-4">
          <div className="relative flex-1 w-full">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" aria-hidden="true" />
            <input type="text" aria-label="Search users" placeholder="Search users..." value={query} onChange={(e) => setQuery(e.target.value)} className="w-full pl-10 pr-4 py-2 bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg text-gray-900 dark:text-gray-100 placeholder-gray-500 dark:placeholder-gray-400 focus:ring-2 focus:ring-primary-500" />
          </div>
          <select aria-label="Filter by role" value={role} onChange={(e) => setRole(e.target.value)} className="px-3 py-2 bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg text-gray-900 dark:text-gray-100">
            <option value="all">All roles</option>
            <option value="admin">Admin</option>
            <option value="teacher">Teacher</option>
            <option value="student">Student</option>
          </select>
          <select aria-label="Filter by status" value={status} onChange={(e) => setStatus(e.target.value)} className="px-3 py-2 bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg text-gray-900 dark:text-gray-100">
            <option value="all">All status</option>
            <option value="active">Active</option>
            <option value="inactive">Inactive</option>
          </select>
        </div>

        <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-lg overflow-hidden">
          {usersQuery.isLoading && <LoadingState message="Loading users…" className="p-12" />}
          {usersQuery.error && <QueryErrorState error={usersQuery.error} onRetry={() => { void usersQuery.refetch(); }} isRetrying={usersQuery.isFetching} className="m-4" />}
          {!usersQuery.isLoading && !usersQuery.error && visible.length === 0 && <div className="p-12 text-center text-gray-600 dark:text-gray-400">No users match your filters.</div>}
          {!usersQuery.isLoading && !usersQuery.error && visible.length > 0 && (
            <React.Fragment>
            <div className="hidden overflow-x-auto md:block">
              <table className="min-w-full">
                <thead className="bg-gray-50 dark:bg-gray-800">
                  <tr>
                    {['User', 'Role', 'Status', 'Last active', 'Actions'].map((h) => (
                      <th key={h} className="px-3 sm:px-6 py-3 text-left text-xs font-medium text-gray-600 dark:text-gray-400 uppercase tracking-wider">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200 dark:divide-gray-800">
                  {visible.map((u) => (
                    <React.Fragment key={u.id}>
                      <tr className="hover:bg-gray-50 dark:hover:bg-gray-800">
                        <td className="px-3 sm:px-6 py-4">
                          <div className="text-sm font-medium text-gray-900 dark:text-gray-100">{u.name}{isSelf(u) && <span className="ml-2 text-xs text-primary-600 dark:text-primary-400">(you)</span>}</div>
                          <div className="text-xs text-gray-600 dark:text-gray-400">{u.email}</div>
                        </td>
                        <td className="px-3 sm:px-6 py-4"><StatusBadge tone={roleBadgeTone[u.role]}>{u.role}</StatusBadge></td>
                        <td className="px-3 sm:px-6 py-4">
                          <StatusBadge tone={u.status === 'active' ? 'success' : 'neutral'}>{u.status}</StatusBadge>
                        </td>
                        <td className="px-3 sm:px-6 py-4 text-sm text-gray-600 dark:text-gray-400">{u.lastActive}</td>
                        <td className="px-3 sm:px-6 py-4">
                          <button aria-label={`Edit ${u.name}`} onClick={() => (editing === u.id ? setEditing(null) : startEdit(u))} className="px-3 py-1 text-sm border border-gray-300 dark:border-gray-600 rounded-lg text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800 inline-flex items-center gap-1">
                            <UserCog className="w-4 h-4" aria-hidden="true" /> Edit
                          </button>
                        </td>
                      </tr>
                      {editing === u.id && (
                        <tr className="bg-gray-50 dark:bg-gray-800/50">
                          <td colSpan={5} className="px-3 sm:px-6 py-4">
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                              <div>
                                <label htmlFor={`u-name-${u.id}`} className="block text-xs text-gray-600 dark:text-gray-400 mb-1">Name</label>
                                <input id={`u-name-${u.id}`} value={draft.name} onChange={(e) => setDraft({ ...draft, name: e.target.value })} aria-invalid={errors.name ? 'true' : undefined} className="w-full px-3 py-2 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg text-gray-900 dark:text-gray-100" />
                                {errors.name && <p role="alert" className="text-xs text-danger-600 dark:text-danger-400 mt-1">{errors.name}</p>}
                              </div>
                              <div>
                                <label htmlFor={`u-email-${u.id}`} className="block text-xs text-gray-600 dark:text-gray-400 mb-1">Email</label>
                                <input id={`u-email-${u.id}`} value={draft.email} onChange={(e) => setDraft({ ...draft, email: e.target.value })} aria-invalid={errors.email ? 'true' : undefined} className="w-full px-3 py-2 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg text-gray-900 dark:text-gray-100" />
                                {errors.email && <p role="alert" className="text-xs text-danger-600 dark:text-danger-400 mt-1">{errors.email}</p>}
                              </div>
                              <div>
                                <label htmlFor={`u-role-${u.id}`} className="block text-xs text-gray-600 dark:text-gray-400 mb-1">Role</label>
                                <select id={`u-role-${u.id}`} disabled={isSelf(u)} value={draft.role} onChange={(e) => setDraft({ ...draft, role: e.target.value as UserRow['role'] })} className="w-full px-3 py-2 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg text-gray-900 dark:text-gray-100 disabled:opacity-60">
                                  <option value="admin">Admin</option>
                                  <option value="teacher">Teacher</option>
                                  <option value="student">Student</option>
                                </select>
                                {isSelf(u) && <p className="text-xs text-gray-600 dark:text-gray-400 mt-1">You can't change your own role.</p>}
                              </div>
                              <div>
                                <label htmlFor={`u-status-${u.id}`} className="block text-xs text-gray-600 dark:text-gray-400 mb-1">Status</label>
                                <select id={`u-status-${u.id}`} disabled={isSelf(u)} value={draft.status} onChange={(e) => setDraft({ ...draft, status: e.target.value as UserRow['status'] })} className="w-full px-3 py-2 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg text-gray-900 dark:text-gray-100 disabled:opacity-60">
                                  <option value="active">Active</option>
                                  <option value="inactive">Inactive</option>
                                </select>
                              </div>
                            </div>
                            <div className="flex items-center gap-2 mt-3">
                              <button onClick={() => save(u)} className="px-3 py-1.5 text-sm bg-primary-600 text-white rounded-lg hover:bg-primary-700 inline-flex items-center gap-1"><Shield className="w-4 h-4" aria-hidden="true" /> Save</button>
                              <button onClick={() => setEditing(null)} className="px-3 py-1.5 text-sm border border-gray-300 dark:border-gray-600 rounded-lg text-gray-700 dark:text-gray-300">Cancel</button>
                            </div>
                          </td>
                        </tr>
                      )}
                    </React.Fragment>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="divide-y divide-gray-200 dark:divide-gray-800 md:hidden">
              {visible.map((u) => (
                <article key={u.id} className="space-y-3 p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-gray-900 dark:text-gray-100">
                        {u.name}{isSelf(u) && <span className="ml-2 text-xs text-primary-600 dark:text-primary-400">(you)</span>}
                      </p>
                      <p className="truncate text-xs text-gray-600 dark:text-gray-400">{u.email}</p>
                    </div>
                    <StatusBadge tone={roleBadgeTone[u.role]}>{u.role}</StatusBadge>
                  </div>
                  <dl className="grid grid-cols-2 gap-3 text-sm">
                    <div>
                      <dt className="text-xs text-gray-500 dark:text-gray-400">Status</dt>
                      <dd className="mt-1"><StatusBadge tone={u.status === 'active' ? 'success' : 'neutral'}>{u.status}</StatusBadge></dd>
                    </div>
                    <div>
                      <dt className="text-xs text-gray-500 dark:text-gray-400">Last active</dt>
                      <dd className="mt-1 text-gray-900 dark:text-gray-100">{u.lastActive}</dd>
                    </div>
                  </dl>
                  {editing === u.id ? (
                    <div className="space-y-3 rounded-lg border border-gray-200 p-3 dark:border-gray-700">
                      <label className="block text-xs text-gray-600 dark:text-gray-400" htmlFor={`mobile-u-name-${u.id}`}>Name
                        <input id={`mobile-u-name-${u.id}`} value={draft.name} onChange={(event) => setDraft({ ...draft, name: event.target.value })} className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-900 dark:border-gray-600 dark:bg-gray-800 dark:text-gray-100" />
                      </label>
                      <label className="block text-xs text-gray-600 dark:text-gray-400" htmlFor={`mobile-u-email-${u.id}`}>Email
                        <input id={`mobile-u-email-${u.id}`} value={draft.email} onChange={(event) => setDraft({ ...draft, email: event.target.value })} className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-900 dark:border-gray-600 dark:bg-gray-800 dark:text-gray-100" />
                      </label>
                      <div className="flex gap-2">
                        <button onClick={() => void save(u)} className="flex-1 rounded-lg bg-primary-600 px-3 py-2 text-sm font-medium text-white">Save</button>
                        <button onClick={() => setEditing(null)} className="flex-1 rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-700 dark:border-gray-600 dark:text-gray-300">Cancel</button>
                      </div>
                    </div>
                  ) : (
                    <div className="flex justify-end">
                      <button aria-label={`Edit ${u.name}`} onClick={() => startEdit(u)} className="inline-flex items-center gap-1 rounded-lg border border-gray-300 px-3 py-1.5 text-sm text-gray-700 dark:border-gray-600 dark:text-gray-300">
                        <UserCog className="h-4 w-4" aria-hidden="true" /> Edit
                      </button>
                    </div>
                  )}
                </article>
              ))}
            </div>
            </React.Fragment>
          )}
        </div>
      </div>
    </AnimatedFade>
  );
};

export default UsersPage;