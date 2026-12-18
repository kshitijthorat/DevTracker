import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertCircle,
  Bug,
  CheckCircle2,
  FolderKanban,
  PackageCheck,
  Plus
} from 'lucide-react';
import api, { parseApiError } from '../api/axios';
import Layout from '../components/Layout';
import EmptyState from '../onboarding/EmptyState';
import GettingStartedChecklist from '../onboarding/GettingStartedChecklist';
import InfoTip from '../onboarding/InfoTip';
import { PriorityBadge, StatusBadge } from '../components/ui/Badges';
import Modal from '../components/ui/Modal';
import TicketKeyBadge from '../components/ui/TicketKeyBadge';
import { useAuth } from '../context/AuthContext';

export default function ClientDashboard() {
  const { user } = useAuth();
  const [projects, setProjects] = useState([]);
  const [releases, setReleases] = useState([]);
  const [bugs, setBugs] = useState([]);
  const [projectTasks, setProjectTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [bugModalOpen, setBugModalOpen] = useState(false);
  const [bugForm, setBugForm] = useState({
    projectId: '',
    title: '',
    description: '',
    severity: 'medium',
    linkedTaskId: ''
  });
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    let active = true;

    async function loadData() {
      try {
        const [projRes, relRes, bugRes] = await Promise.all([
          api.get('/projects'),
          api.get('/releases'),
          api.get('/bugs')
        ]);
        if (active) {
          const loadedProjects = projRes.data?.projects || [];
          setProjects(loadedProjects);
          setReleases(relRes.data?.releases || []);
          setBugs(bugRes.data?.bugs || []);
          if (loadedProjects.length > 0) {
            setBugForm((prev) =>
              prev.projectId ? prev : { ...prev, projectId: loadedProjects[0]._id }
            );
          }
          setError('');
        }
      } catch (err) {
        if (active) {
          setError(parseApiError(err, 'Failed to load client portal.').message);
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

  useEffect(() => {
    if (!bugForm.projectId) return;
    let active = true;
    api.get('/tasks', { params: { projectId: bugForm.projectId } })
      .then((res) => {
        if (active) setProjectTasks(res.data?.tasks || []);
      })
      .catch(() => {
        if (active) setProjectTasks([]);
      });
    return () => { active = false; };
  }, [bugForm.projectId]);

  async function handleReportBug(event) {
    event.preventDefault();
    setFormError('');
    setSubmitting(true);
    try {
      const res = await api.post('/bugs', {
        projectId: bugForm.projectId,
        title: bugForm.title.trim(),
        description: bugForm.description.trim(),
        severity: bugForm.severity,
        linkedTaskId: bugForm.linkedTaskId || null
      });
      setBugs((prev) => [res.data.bug, ...prev]);
      setBugForm((prev) => ({
        ...prev,
        title: '',
        description: '',
        severity: 'medium',
        linkedTaskId: ''
      }));
      setBugModalOpen(false);
    } catch (err) {
      setFormError(parseApiError(err, 'Failed to submit bug report.').message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Layout
      title="Client Portal"
      subtitle="Review sponsored projects, release readiness, and submit defect reports"
    >
      {error && (
        <div className="mb-6 p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-sm flex items-center gap-2.5">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <GettingStartedChecklist
        role="client"
        loading={loading}
        data={{ projects, releases, bugs, userId: user?._id }}
      />

      {/* Sponsored Projects */}
      <div
        data-tour="client-projects"
        data-tour-ready={loading ? 'false' : 'true'}
        className="flex items-center justify-between mb-4"
      >
        <div className="flex items-center gap-2">
          <FolderKanban className="w-5 h-5 text-indigo-600" />
          <h2 className="text-lg font-semibold text-slate-900">Sponsored Projects</h2>
        </div>
        {projects.length > 0 && (
          <button
            data-tour="client-report-bug"
            type="button"
            onClick={() => {
              setFormError('');
              setBugModalOpen(true);
            }}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold transition-colors cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Report Issue / Bug</span>
          </button>
        )}
      </div>

      {loading ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center text-sm text-slate-500 mb-8">
          Loading portal data...
        </div>
      ) : projects.length === 0 ? (
        <div data-tour="client-project-card" className="mb-8 rounded-2xl border border-slate-200 bg-white">
          <EmptyState message="No projects are sponsored by your account yet. Ask your project contact to add you as the client sponsor." />
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5 mb-8">
          {projects.map((project) => (
            <Link
              key={project._id}
              to={`/projects/${project._id}`}
              data-tour="client-project-card"
              className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs hover:border-indigo-300 hover:shadow-md transition-all"
            >
              <div className="flex items-center justify-between mb-2.5">
                <span className="text-xs font-mono font-semibold px-2.5 py-0.5 rounded bg-slate-100 text-slate-700">
                  {project.key}
                </span>
                <StatusBadge status={project.status} />
              </div>
              <h3 className="font-semibold text-slate-900 mb-1">{project.name}</h3>
              <p className="text-xs text-slate-500 line-clamp-2 mb-3">{project.description}</p>
              <div className="text-xs text-slate-600 flex items-center justify-between pt-3 border-t border-slate-100">
                <span>Manager: {project.managerId?.name || '—'}</span>
                <span>Due {new Date(project.deadline).toLocaleDateString()}</span>
              </div>
            </Link>
          ))}
        </div>
      )}

      {/* Releases & Readiness */}
      <section
        id="releases"
        data-tour="client-releases"
        className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden mb-8"
      >
        <div className="px-6 py-4 border-b border-slate-200 flex items-center gap-2">
          <PackageCheck className="w-5 h-5 text-emerald-600" />
          <h2 className="text-base font-semibold text-slate-900">Releases & Readiness</h2>
          <InfoTip termId="Release readiness" />
        </div>
        {releases.length === 0 ? (
          <EmptyState message="No releases have been published for your sponsored projects yet. Your project team manages release plans." />
        ) : (
          <div className="divide-y divide-slate-200">
            {releases.map((rel) => {
              const snap = rel.readinessSnapshot || {};
              return (
                <div key={rel._id} className="p-6 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-2.5">
                      <span className="text-xs font-mono font-semibold px-2.5 py-0.5 rounded bg-indigo-50 text-indigo-700 border border-indigo-200">
                        {rel.version}
                      </span>
                      <h3 className="font-semibold text-slate-900">{rel.title}</h3>
                      <StatusBadge status={rel.status} />
                    </div>
                    <div className="text-xs text-slate-500">
                      {rel.projectId?.name} • Target{' '}
                      {new Date(rel.targetDate).toLocaleDateString()}
                    </div>
                  </div>

                  {rel.releaseNotes && (
                    <p className="text-sm text-slate-600">{rel.releaseNotes}</p>
                  )}

                  <div className="flex flex-wrap items-center gap-3 text-xs">
                    <span
                      className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg font-medium border ${
                        snap.isReady
                          ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                          : 'bg-amber-50 text-amber-800 border-amber-200'
                      }`}
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      {snap.isReady ? 'Ready for Release' : 'Pending Gates'}
                    </span>
                    <InfoTip termId="Release readiness" />
                    <span className="text-slate-600">
                      Critical Bugs: <strong>{snap.openCriticalBugs ?? 0}</strong>
                    </span>
                    <span className="text-slate-600">
                      High Bugs: <strong>{snap.openHighBugs ?? 0}</strong>
                    </span>
                    <span className="text-slate-600">
                      Incomplete Tasks: <strong>{snap.incompleteTasks ?? 0}</strong>
                    </span>
                    <span className="text-slate-600">
                      Pending Reviews: <strong>{snap.pendingReviews ?? 0}</strong>
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Reported Issues */}
      <section
        id="bugs"
        className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden"
      >
        <div className="px-6 py-4 border-b border-slate-200 flex items-center gap-2">
          <Bug className="w-5 h-5 text-rose-600" />
          <h2 className="text-base font-semibold text-slate-900">Project Issues & Bugs</h2>
        </div>
        {bugs.length === 0 ? (
          <EmptyState
            message="No bugs have been reported for your projects yet."
            primaryAction={projects.length > 0 ? {
              label: 'Report an issue',
              onClick: () => setBugModalOpen(true)
            } : undefined}
          />
        ) : (
          <div className="divide-y divide-slate-200">
            {bugs.map((bug) => (
              <div key={bug._id} className="px-6 py-4 flex items-center justify-between gap-4">
                <div>
                  <div className="flex items-center gap-2 mb-1">
                    <TicketKeyBadge ticketKey={bug.ticketKey} />
                    <PriorityBadge severity={bug.severity} />
                    <StatusBadge status={bug.status} />
                    {bug.reopenCount > 0 && (
                      <>
                        <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-orange-100 text-orange-800 border border-orange-200">
                          Reopened ×{bug.reopenCount}
                        </span>
                        <InfoTip termId="Reopen count" />
                      </>
                    )}
                  </div>
                  <p className="text-sm font-medium text-slate-900">{bug.title}</p>
                  <p className="text-xs text-slate-500">
                    {bug.projectId?.name || 'Project'} •{' '}
                    {new Date(bug.createdAt).toLocaleDateString()}
                  </p>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Report Issue Modal */}
      <Modal
        isOpen={bugModalOpen}
        onClose={() => setBugModalOpen(false)}
        title="Report Issue / Bug"
      >
        {formError && (
          <div className="mb-4 p-3 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 text-sm">
            {formError}
          </div>
        )}
        <form onSubmit={handleReportBug} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Project</label>
            <select
              required
              value={bugForm.projectId}
              onChange={(e) => setBugForm((p) => ({ ...p, projectId: e.target.value }))}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm bg-white"
            >
              {projects.map((p) => (
                <option key={p._id} value={p._id}>
                  {p.key} — {p.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Linked Task (Optional)</label>
            <select
              value={bugForm.linkedTaskId}
              onChange={(e) => setBugForm((p) => ({ ...p, linkedTaskId: e.target.value }))}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm bg-white"
            >
              <option value="">None</option>
              {projectTasks.map((task) => (
                <option key={task._id} value={task._id}>
                  {task.ticketKey ? `${task.ticketKey} — ` : ''}{task.title}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Issue Title
            </label>
            <input
              type="text"
              required
              minLength={3}
              maxLength={160}
              value={bugForm.title}
              onChange={(e) => setBugForm((p) => ({ ...p, title: e.target.value }))}
              placeholder="Briefly describe the issue"
              className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Severity</label>
            <select
              value={bugForm.severity}
              onChange={(e) => setBugForm((p) => ({ ...p, severity: e.target.value }))}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm bg-white"
            >
              <option value="low">Low</option>
              <option value="medium">Medium</option>
              <option value="high">High</option>
              <option value="critical">Critical</option>
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Description
            </label>
            <textarea
              required
              rows={4}
              maxLength={3000}
              value={bugForm.description}
              onChange={(e) => setBugForm((p) => ({ ...p, description: e.target.value }))}
              placeholder="Steps to reproduce, expected vs. actual behavior..."
              className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setBugModalOpen(false)}
              className="px-4 py-2 rounded-lg text-sm font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-4 py-2 rounded-lg text-sm font-semibold text-white bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 cursor-pointer"
            >
              {submitting ? 'Submitting...' : 'Submit Bug'}
            </button>
          </div>
        </form>
      </Modal>
    </Layout>
  );
}
