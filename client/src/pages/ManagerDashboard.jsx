import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertCircle,
  Calendar,
  FolderKanban,
  Plus,
  Users
} from 'lucide-react';
import api, { parseApiError } from '../api/axios';
import Layout from '../components/Layout';
import EmptyState from '../onboarding/EmptyState';
import GettingStartedChecklist from '../onboarding/GettingStartedChecklist';
import InfoTip from '../onboarding/InfoTip';
import { StatusBadge } from '../components/ui/Badges';
import Modal from '../components/ui/Modal';
import TicketKeyBadge from '../components/ui/TicketKeyBadge';

const INITIAL_PROJECT_FORM = {
  name: '',
  key: '',
  description: '',
  startDate: '',
  deadline: '',
  clientId: '',
  teamMembers: [],
  status: 'planning'
};

export default function ManagerDashboard() {
  const [projects, setProjects] = useState([]);
  const [developers, setDevelopers] = useState([]);
  const [clients, setClients] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [createOpen, setCreateOpen] = useState(false);
  const [projectForm, setProjectForm] = useState(INITIAL_PROJECT_FORM);
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [attentionTasks, setAttentionTasks] = useState([]);
  const [tasks, setTasks] = useState([]);
  const [releases, setReleases] = useState([]);
  const [reviewQueue, setReviewQueue] = useState(null);

  useEffect(() => {
    let active = true;

    async function loadData() {
      try {
        const [projRes, devRes, clientRes, taskRes, qualityRes, releaseRes] = await Promise.all([
          api.get('/projects'),
          api.get('/users?role=developer&isActive=true'),
          api.get('/users?role=client&isActive=true'),
          api.get('/tasks'),
          api.get('/analytics/quality'),
          api.get('/releases')
        ]);
        if (active) {
          setProjects(projRes.data?.projects || []);
          setDevelopers(devRes.data?.users || []);
          setClients(clientRes.data?.users || []);
          const loadedTasks = taskRes.data?.tasks || [];
          setTasks(loadedTasks);
          setAttentionTasks(loadedTasks.filter((task) => task.isBlocked || task.isStalled));
          setReleases(releaseRes.data?.releases || []);
          setReviewQueue(qualityRes.data?.reviewQueue || null);
          setError('');
        }
      } catch (err) {
        if (active) {
          setError(parseApiError(err, 'Failed to load manager workspace.').message);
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

  const stats = useMemo(() => {
    const activeCount = projects.filter((p) => p.status === 'active').length;
    const uniqueMemberIds = new Set();
    projects.forEach((p) => {
      (p.teamMembers || []).forEach((m) => uniqueMemberIds.add(String(m._id || m)));
    });
    return {
      managedProjects: projects.length,
      activeProjects: activeCount,
      teamSize: uniqueMemberIds.size || developers.length
    };
  }, [projects, developers]);

  function toggleTeamMember(memberId) {
    setProjectForm((prev) => {
      const exists = prev.teamMembers.includes(memberId);
      return {
        ...prev,
        teamMembers: exists
          ? prev.teamMembers.filter((id) => id !== memberId)
          : [...prev.teamMembers, memberId]
      };
    });
  }

  async function handleCreateProject(event) {
    event.preventDefault();
    setFormError('');
    setSubmitting(true);
    try {
      const payload = {
        name: projectForm.name.trim(),
        key: projectForm.key.trim().toUpperCase(),
        description: projectForm.description.trim(),
        startDate: projectForm.startDate,
        deadline: projectForm.deadline,
        clientId: projectForm.clientId || null,
        teamMembers: projectForm.teamMembers,
        status: projectForm.status
      };
      const res = await api.post('/projects', payload);
      setProjects((prev) => [res.data.project, ...prev]);
      setProjectForm(INITIAL_PROJECT_FORM);
      setCreateOpen(false);
    } catch (err) {
      setFormError(parseApiError(err, 'Failed to create project.').message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Layout
      title="Manager Workspace"
      subtitle="Plan delivery timelines, assign developers, and track project health"
    >
      {error && (
        <div className="mb-6 p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-sm flex items-center gap-2.5">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <GettingStartedChecklist
        role="manager"
        loading={loading}
        data={{ projects, tasks, releases }}
      />

      {/* Summary Cards */}
      <section
        data-tour="manager-overview"
        data-tour-ready={loading ? 'false' : 'true'}
        className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-8"
      >
        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs">
          <div className="flex items-center justify-between mb-3">
            <span className="text-sm font-medium text-slate-500">Managed Projects</span>
            <FolderKanban className="w-5 h-5 text-indigo-600" />
          </div>
          <p className="text-2xl font-bold text-slate-900">{stats.managedProjects}</p>
        </div>
        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs">
          <div className="flex items-center justify-between mb-3">
            <span className="text-sm font-medium text-slate-500">Active Projects</span>
            <FolderKanban className="w-5 h-5 text-emerald-600" />
          </div>
          <p className="text-2xl font-bold text-slate-900">{stats.activeProjects}</p>
        </div>
        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs">
          <div className="flex items-center justify-between mb-3">
            <span className="text-sm font-medium text-slate-500">Team Size</span>
            <Users className="w-5 h-5 text-sky-600" />
          </div>
          <p className="text-2xl font-bold text-slate-900">{stats.teamSize}</p>
        </div>
      </section>

      <section className="grid grid-cols-1 lg:grid-cols-2 gap-4 mb-8">
        <div data-tour="manager-attention" className="bg-white rounded-2xl border border-slate-200 p-5">
          <h2 className="text-base font-semibold text-slate-900 mb-3">Needs Attention</h2>
          {attentionTasks.length === 0 ? (
            <p className="text-sm text-slate-500">No blocked or stalled tasks.</p>
          ) : (
            <div className="divide-y divide-slate-100">
              {attentionTasks.slice(0, 8).map((task) => (
                <div key={task._id} className="py-3 flex items-start gap-3">
                  <TicketKeyBadge ticketKey={task.ticketKey} />
                  <div className="min-w-0">
                    <Link to={`/projects/${task.projectId?._id || task.projectId}`} className="text-sm font-medium text-slate-900 hover:text-indigo-600">{task.title}</Link>
                    <p className="text-xs text-slate-500">{task.assignedTo?.name || 'Unassigned'} • {task.isBlocked ? task.blockedReason : `${task.stalledHours || 0}h stalled`}</p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
        <div data-tour="manager-review-queue" className="bg-white rounded-2xl border border-slate-200 p-5">
          <div className="mb-3 flex items-center gap-1">
            <h2 className="text-base font-semibold text-slate-900">Review Queue Aging</h2>
            <InfoTip termId="Review queue" />
          </div>
          <div className="grid grid-cols-3 gap-2 mb-3">
            <div className="rounded-lg bg-slate-50 p-3"><p className="text-xs text-slate-500">Pending</p><p className="text-xl font-bold">{reviewQueue?.pendingCount ?? 0}</p></div>
            <div className="rounded-lg bg-slate-50 p-3"><p className="text-xs text-slate-500">Avg Age</p><p className="text-xl font-bold">{reviewQueue?.avgPendingAgeHours ?? 0}h</p></div>
            <div className="rounded-lg bg-rose-50 p-3"><p className="text-xs text-rose-600">Slow &gt;24h</p><p className="text-xl font-bold text-rose-700">{reviewQueue?.slowPendingCount ?? 0}</p></div>
          </div>
          {reviewQueue?.items?.slice(0, 5).map((item) => (
            <div key={item.id} className="flex items-center gap-2 py-1.5 text-xs">
              <TicketKeyBadge ticketKey={item.ticketKey} />
              <span className="font-medium text-slate-800 truncate">{item.taskTitle}</span>
              <span className={`ml-auto ${item.isSlow ? 'text-rose-700 font-semibold' : 'text-slate-500'}`}>{item.ageHours}h</span>
            </div>
          ))}
        </div>
      </section>

      {/* Projects Header */}
      <div id="projects" data-tour="manager-projects" className="flex items-center justify-between mb-4">
        <div>
          <h2 className="text-lg font-semibold text-slate-900">Managed Projects</h2>
          <p className="text-xs text-slate-500">
            Select a project card to manage tasks, bugs, reviews, and releases
          </p>
        </div>
        <button
          data-tour="manager-create-project"
          type="button"
          onClick={() => {
            setFormError('');
            setCreateOpen(true);
          }}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold transition-colors cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>Create Project</span>
        </button>
      </div>

      {loading ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center text-sm text-slate-500">
          Loading projects...
        </div>
      ) : projects.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 bg-white">
          <EmptyState
            message="No projects yet. Create one, choose its client sponsor, and assign a developer team."
            primaryAction={{
              label: 'Create project',
              onClick: () => {
                setFormError('');
                setCreateOpen(true);
              }
            }}
          />
        </div>
      ) : (
        <div data-tour="manager-project-list" className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {projects.map((project) => (
            <Link
              key={project._id}
              to={`/projects/${project._id}`}
              className="group bg-white rounded-2xl border border-slate-200 p-5 shadow-xs hover:border-indigo-300 hover:shadow-md transition-all flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between gap-2 mb-3">
                  <span className="text-xs font-mono font-semibold px-2.5 py-0.5 rounded-md bg-slate-100 text-slate-700">
                    {project.key}
                  </span>
                  <StatusBadge status={project.status} />
                </div>
                <h3 className="text-base font-semibold text-slate-900 group-hover:text-indigo-600 transition-colors mb-1.5">
                  {project.name}
                </h3>
                <p className="text-xs text-slate-500 line-clamp-2 mb-4">
                  {project.description}
                </p>
              </div>

              <div className="pt-3 border-t border-slate-100 space-y-1.5 text-xs text-slate-600">
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-1.5 text-slate-500">
                    <Calendar className="w-3.5 h-3.5" />
                    Deadline
                  </span>
                  <span className="font-medium text-slate-800">
                    {new Date(project.deadline).toLocaleDateString()}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-500">Client</span>
                  <span className="font-medium text-slate-800">
                    {project.clientId?.name || 'Internal'}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-500">Team Members</span>
                  <span className="font-medium text-slate-800">
                    {project.teamMembers?.length || 0} developers
                  </span>
                </div>
              </div>
            </Link>
          ))}
        </div>
      )}

      {/* Create Project Modal */}
      <Modal
        isOpen={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Create Project"
        maxWidthClass="max-w-xl"
      >
        {formError && (
          <div className="mb-4 p-3 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 text-sm">
            {formError}
          </div>
        )}
        <form onSubmit={handleCreateProject} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="sm:col-span-2">
              <label className="block text-sm font-medium text-slate-700 mb-1">
                Project Name
              </label>
              <input
                type="text"
                required
                minLength={3}
                maxLength={120}
                value={projectForm.name}
                onChange={(e) => setProjectForm((p) => ({ ...p, name: e.target.value }))}
                placeholder="e.g. Payment Gateway v2"
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                Key (2-8 chars)
              </label>
              <input
                type="text"
                required
                minLength={2}
                maxLength={8}
                value={projectForm.key}
                onChange={(e) =>
                  setProjectForm((p) => ({ ...p, key: e.target.value.toUpperCase() }))
                }
                placeholder="PAYV2"
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm font-mono uppercase"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Description
            </label>
            <textarea
              required
              rows={3}
              maxLength={2000}
              value={projectForm.description}
              onChange={(e) =>
                setProjectForm((p) => ({ ...p, description: e.target.value }))
              }
              className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                Start Date
              </label>
              <input
                type="date"
                required
                value={projectForm.startDate}
                onChange={(e) =>
                  setProjectForm((p) => ({ ...p, startDate: e.target.value }))
                }
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                Deadline
              </label>
              <input
                type="date"
                required
                value={projectForm.deadline}
                onChange={(e) =>
                  setProjectForm((p) => ({ ...p, deadline: e.target.value }))
                }
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                Client (Optional)
              </label>
              <select
                value={projectForm.clientId}
                onChange={(e) =>
                  setProjectForm((p) => ({ ...p, clientId: e.target.value }))
                }
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm bg-white"
              >
                <option value="">No external client</option>
                {clients.map((client) => (
                  <option key={client._id} value={client._id}>
                    {client.name} ({client.email})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Status</label>
              <select
                value={projectForm.status}
                onChange={(e) =>
                  setProjectForm((p) => ({ ...p, status: e.target.value }))
                }
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm bg-white"
              >
                <option value="planning">Planning</option>
                <option value="active">Active</option>
                <option value="on_hold">On Hold</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1.5">
              Team Members ({projectForm.teamMembers.length} selected)
            </label>
            <div className="max-h-40 overflow-y-auto rounded-xl border border-slate-200 divide-y divide-slate-100">
              {developers.length === 0 ? (
                <p className="p-3 text-xs text-slate-500">No active developers available.</p>
              ) : (
                developers.map((dev) => {
                  const checked = projectForm.teamMembers.includes(dev._id);
                  return (
                    <label
                      key={dev._id}
                      className="flex items-center gap-3 px-3 py-2 hover:bg-slate-50 cursor-pointer text-sm"
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => toggleTeamMember(dev._id)}
                        className="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                      />
                      <span className="font-medium text-slate-800">{dev.name}</span>
                      <span className="text-xs text-slate-400 ml-auto">{dev.email}</span>
                    </label>
                  );
                })
              )}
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
              {submitting ? 'Creating...' : 'Create Project'}
            </button>
          </div>
        </form>
      </Modal>
    </Layout>
  );
}
