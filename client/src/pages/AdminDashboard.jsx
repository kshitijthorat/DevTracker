import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertCircle,
  FolderKanban,
  Plus,
  Search,
  UserCheck,
  Users
} from 'lucide-react';
import api, { parseApiError } from '../api/axios';
import Layout from '../components/Layout';
import EmptyState from '../onboarding/EmptyState';
import { RoleBadge, StatusBadge } from '../components/ui/Badges';
import Modal from '../components/ui/Modal';
import { useAuth } from '../context/AuthContext';

const ROLES = ['admin', 'manager', 'developer', 'client'];

const INITIAL_USER_FORM = {
  name: '',
  email: '',
  password: '',
  role: 'developer',
  designation: '',
  department: ''
};

export default function AdminDashboard() {
  const { user: currentUser } = useAuth();
  const [users, setUsers] = useState([]);
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [searchTerm, setSearchTerm] = useState('');
  const [roleFilter, setRoleFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');

  const [createOpen, setCreateOpen] = useState(false);
  const [userForm, setUserForm] = useState(INITIAL_USER_FORM);
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [busyUserId, setBusyUserId] = useState('');

  useEffect(() => {
    let active = true;

    async function loadData() {
      try {
        const [usersRes, projectsRes] = await Promise.all([
          api.get('/users'),
          api.get('/projects')
        ]);
        if (active) {
          setUsers(usersRes.data?.users || []);
          setProjects(projectsRes.data?.projects || []);
          setError('');
        }
      } catch (err) {
        if (active) {
          setError(parseApiError(err, 'Failed to load admin workspace.').message);
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    loadData();
    return () => {
      active = false;
    };
  }, []);

  const kpis = useMemo(() => {
    const activeUsers = users.filter((u) => u.isActive).length;
    const activeProjects = projects.filter((p) => p.status === 'active').length;
    return {
      totalUsers: users.length,
      activeUsers,
      totalProjects: projects.length,
      activeProjects
    };
  }, [users, projects]);

  const filteredUsers = useMemo(() => {
    const query = searchTerm.trim().toLowerCase();
    return users.filter((item) => {
      if (roleFilter && item.role !== roleFilter) return false;
      if (statusFilter === 'active' && !item.isActive) return false;
      if (statusFilter === 'inactive' && item.isActive) return false;
      if (query) {
        const matchesName = item.name?.toLowerCase().includes(query);
        const matchesEmail = item.email?.toLowerCase().includes(query);
        if (!matchesName && !matchesEmail) return false;
      }
      return true;
    });
  }, [users, searchTerm, roleFilter, statusFilter]);

  async function handleCreateUser(event) {
    event.preventDefault();
    setFormError('');
    setSubmitting(true);
    try {
      const payload = {
        name: userForm.name.trim(),
        email: userForm.email.trim(),
        password: userForm.password,
        role: userForm.role,
        profile: {
          designation: userForm.designation.trim(),
          department: userForm.department.trim()
        }
      };
      const res = await api.post('/users', payload);
      setUsers((prev) => [res.data.user, ...prev]);
      setUserForm(INITIAL_USER_FORM);
      setCreateOpen(false);
    } catch (err) {
      setFormError(parseApiError(err, 'Failed to create user.').message);
    } finally {
      setSubmitting(false);
    }
  }

  async function handleRoleChange(userId, nextRole) {
    setBusyUserId(userId);
    setError('');
    try {
      const res = await api.patch(`/users/${userId}`, { role: nextRole });
      setUsers((prev) => prev.map((u) => (u._id === userId ? res.data.user : u)));
    } catch (err) {
      setError(parseApiError(err, 'Failed to update user role.').message);
    } finally {
      setBusyUserId('');
    }
  }

  async function handleToggleStatus(targetUser) {
    setBusyUserId(targetUser._id);
    setError('');
    try {
      const res = await api.patch(`/users/${targetUser._id}/status`, {
        isActive: !targetUser.isActive
      });
      setUsers((prev) =>
        prev.map((u) => (u._id === targetUser._id ? res.data.user : u))
      );
    } catch (err) {
      setError(parseApiError(err, 'Failed to update user status.').message);
    } finally {
      setBusyUserId('');
    }
  }

  return (
    <Layout
      title="Admin Console"
      subtitle="Manage platform users, role permissions, and organization projects"
    >
      {error && (
        <div className="mb-6 p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-sm flex items-center gap-2.5">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* KPI Cards */}
      <section
        data-tour="admin-overview"
        data-tour-ready={loading ? 'false' : 'true'}
        className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8"
      >
        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs">
          <div className="flex items-center justify-between mb-3">
            <span className="text-sm font-medium text-slate-500">Total Users</span>
            <Users className="w-5 h-5 text-indigo-600" />
          </div>
          <p className="text-2xl font-bold text-slate-900">{kpis.totalUsers}</p>
        </div>
        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs">
          <div className="flex items-center justify-between mb-3">
            <span className="text-sm font-medium text-slate-500">Active Users</span>
            <UserCheck className="w-5 h-5 text-emerald-600" />
          </div>
          <p className="text-2xl font-bold text-slate-900">{kpis.activeUsers}</p>
        </div>
        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs">
          <div className="flex items-center justify-between mb-3">
            <span className="text-sm font-medium text-slate-500">Total Projects</span>
            <FolderKanban className="w-5 h-5 text-sky-600" />
          </div>
          <p className="text-2xl font-bold text-slate-900">{kpis.totalProjects}</p>
        </div>
        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs">
          <div className="flex items-center justify-between mb-3">
            <span className="text-sm font-medium text-slate-500">Active Projects</span>
            <FolderKanban className="w-5 h-5 text-violet-600" />
          </div>
          <p className="text-2xl font-bold text-slate-900">{kpis.activeProjects}</p>
        </div>
      </section>

      {/* User Management Table */}
      <section
        id="users"
        data-tour="admin-users"
        className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden mb-8"
      >
        <div className="px-6 py-4 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h2 className="text-base font-semibold text-slate-900">User Management</h2>
            <p className="text-xs text-slate-500">
              Search, assign roles, or activate/deactivate accounts
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              setFormError('');
              setCreateOpen(true);
            }}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold transition-colors cursor-pointer self-start sm:self-auto"
          >
            <Plus className="w-4 h-4" />
            <span>Create User</span>
          </button>
        </div>

        <div className="px-6 py-3 bg-slate-50 border-b border-slate-200 flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search by name or email..."
              className="w-full pl-9 pr-3 py-2 rounded-lg border border-slate-300 bg-white text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>
          <select
            value={roleFilter}
            onChange={(e) => setRoleFilter(e.target.value)}
            className="px-3 py-2 rounded-lg border border-slate-300 bg-white text-sm text-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-500"
          >
            <option value="">All Roles</option>
            {ROLES.map((r) => (
              <option key={r} value={r}>
                {r.charAt(0).toUpperCase() + r.slice(1)}
              </option>
            ))}
          </select>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-3 py-2 rounded-lg border border-slate-300 bg-white text-sm text-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-500"
          >
            <option value="">All Statuses</option>
            <option value="active">Active</option>
            <option value="inactive">Inactive</option>
          </select>
        </div>

        {loading ? (
          <div className="p-10 text-center text-sm text-slate-500">Loading users...</div>
        ) : filteredUsers.length === 0 ? (
          <EmptyState
            message="No users match the current search and filters."
            primaryAction={{
              label: 'Clear filters',
              onClick: () => {
                setSearchTerm('');
                setRoleFilter('');
                setStatusFilter('');
              }
            }}
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 text-xs font-semibold uppercase tracking-wider text-slate-500 bg-slate-50/70">
                  <th className="px-6 py-3">User</th>
                  <th className="px-6 py-3">Profile</th>
                  <th className="px-6 py-3">Role</th>
                  <th className="px-6 py-3">Status</th>
                  <th className="px-6 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 text-sm">
                {filteredUsers.map((item) => {
                  const isSelf = String(item._id) === String(currentUser?._id);
                  const isBusy = busyUserId === item._id;
                  return (
                    <tr key={item._id} className="hover:bg-slate-50/70">
                      <td className="px-6 py-3.5">
                        <div className="font-medium text-slate-900">{item.name}</div>
                        <div className="text-xs text-slate-500">{item.email}</div>
                      </td>
                      <td className="px-6 py-3.5 text-slate-600 text-xs">
                        <div>{item.profile?.designation || '—'}</div>
                        <div className="text-slate-400">{item.profile?.department || ''}</div>
                      </td>
                      <td className="px-6 py-3.5">
                        <div className="flex items-center gap-2">
                          <RoleBadge role={item.role} />
                          <select
                            aria-label={`Role for ${item.name}`}
                            value={item.role}
                            disabled={isBusy}
                            onChange={(e) => handleRoleChange(item._id, e.target.value)}
                            className="px-2 py-1 rounded-lg border border-slate-300 bg-white text-xs text-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                          >
                            {ROLES.map((r) => (
                              <option key={r} value={r}>
                                {r}
                              </option>
                            ))}
                          </select>
                        </div>
                      </td>
                      <td className="px-6 py-3.5">
                        <span
                          className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border ${
                            item.isActive
                              ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                              : 'bg-slate-100 text-slate-600 border-slate-200'
                          }`}
                        >
                          {item.isActive ? 'Active' : 'Inactive'}
                        </span>
                      </td>
                      <td className="px-6 py-3.5 text-right">
                        <button
                          data-tour={isSelf ? 'admin-self-deactivation' : undefined}
                          type="button"
                          disabled={isSelf || isBusy}
                          onClick={() => handleToggleStatus(item)}
                          title={
                            isSelf
                              ? 'You cannot deactivate your own account'
                              : item.isActive
                                ? 'Deactivate user'
                                : 'Activate user'
                          }
                          className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors ${
                            isSelf
                              ? 'bg-slate-100 text-slate-400 border-slate-200 cursor-not-allowed'
                              : item.isActive
                                ? 'bg-rose-50 text-rose-700 border-rose-200 hover:bg-rose-100 cursor-pointer'
                                : 'bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100 cursor-pointer'
                          }`}
                        >
                          {item.isActive ? 'Deactivate' : 'Activate'}
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Organization Projects */}
      <section
        id="projects"
        data-tour="admin-all-projects"
        className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden"
      >
        <div className="px-6 py-4 border-b border-slate-200">
          <h2 className="text-base font-semibold text-slate-900">All Projects</h2>
          <p className="text-xs text-slate-500">Open any project to inspect delivery details</p>
        </div>
        {projects.length === 0 ? (
          <EmptyState message="There are no projects in the organization yet." />
        ) : (
          <div className="divide-y divide-slate-200">
            {projects.map((project) => (
              <Link
                key={project._id}
                to={`/projects/${project._id}`}
                className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-6 py-4 hover:bg-slate-50 transition-colors"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-mono font-semibold px-2 py-0.5 rounded bg-slate-100 text-slate-700">
                      {project.key}
                    </span>
                    <span className="font-medium text-slate-900">{project.name}</span>
                    <StatusBadge status={project.status} />
                  </div>
                  <p className="text-xs text-slate-500 mt-1">
                    Manager: {project.managerId?.name || '—'} • Team:{' '}
                    {project.teamMembers?.length || 0} developers
                  </p>
                </div>
                <span className="text-xs font-medium text-indigo-600">View Project →</span>
              </Link>
            ))}
          </div>
        )}
      </section>

      {/* Create User Modal */}
      <Modal
        isOpen={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Create New User"
      >
        {formError && (
          <div className="mb-4 p-3 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 text-sm">
            {formError}
          </div>
        )}
        <form onSubmit={handleCreateUser} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Full Name</label>
            <input
              type="text"
              required
              minLength={2}
              value={userForm.name}
              onChange={(e) => setUserForm((p) => ({ ...p, name: e.target.value }))}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Email</label>
              <input
                type="email"
                required
                value={userForm.email}
                onChange={(e) => setUserForm((p) => ({ ...p, email: e.target.value }))}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Password</label>
              <input
                type="password"
                required
                minLength={6}
                value={userForm.password}
                onChange={(e) => setUserForm((p) => ({ ...p, password: e.target.value }))}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
              />
            </div>
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Role</label>
            <select
              value={userForm.role}
              onChange={(e) => setUserForm((p) => ({ ...p, role: e.target.value }))}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm bg-white"
            >
              {ROLES.map((r) => (
                <option key={r} value={r}>
                  {r.charAt(0).toUpperCase() + r.slice(1)}
                </option>
              ))}
            </select>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                Designation
              </label>
              <input
                type="text"
                value={userForm.designation}
                onChange={(e) => setUserForm((p) => ({ ...p, designation: e.target.value }))}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                Department
              </label>
              <input
                type="text"
                value={userForm.department}
                onChange={(e) => setUserForm((p) => ({ ...p, department: e.target.value }))}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
              />
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setCreateOpen(false)}
              className="px-4 py-2 rounded-lg text-sm font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-4 py-2 rounded-lg text-sm font-semibold text-white bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 cursor-pointer"
            >
              {submitting ? 'Creating...' : 'Create User'}
            </button>
          </div>
        </form>
      </Modal>
    </Layout>
  );
}
