import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertCircle,
  AlertTriangle,
  Bug,
  CheckCircle2,
  ExternalLink,
  FolderKanban,
  GitPullRequest
} from 'lucide-react';
import api, { parseApiError } from '../api/axios';
import Layout from '../components/Layout';
import EmptyState from '../onboarding/EmptyState';
import GettingStartedChecklist from '../onboarding/GettingStartedChecklist';
import InfoTip from '../onboarding/InfoTip';
import { BlockedBadge, PriorityBadge, StalledBadge, StatusBadge } from '../components/ui/Badges';
import TicketKeyBadge from '../components/ui/TicketKeyBadge';
import Modal from '../components/ui/Modal';
import { useAuth } from '../context/AuthContext';

const TASK_STATUSES = ['todo', 'in_progress', 'in_review', 'done'];
const EDITABLE_BUG_STATUSES = ['open', 'in_progress', 'resolved', 'closed'];

function describeBlocker(blocker) {
  if (blocker.type === 'criteria') {
    return `Acceptance criteria (${blocker.unmetCount} unmet): ${blocker.unmet.join(', ')}`;
  }
  return `${blocker.ticketKey || blocker.type} — ${blocker.title} (${blocker.status})`;
}

export default function DeveloperDashboard() {
  const { user } = useAuth();
  const [tasks, setTasks] = useState([]);
  const [bugs, setBugs] = useState([]);
  const [reviews, setReviews] = useState([]);
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [busyId, setBusyId] = useState('');
  const [impactRange, setImpactRange] = useState('90d');
  const [impact, setImpact] = useState(null);
  const [blockTarget, setBlockTarget] = useState(null);
  const [blockReason, setBlockReason] = useState('');

  useEffect(() => {
    let active = true;

    async function loadData() {
      try {
        const [tasksRes, bugsRes, reviewsRes, projectsRes] = await Promise.all([
          api.get('/tasks/my-tasks'),
          api.get('/bugs'),
          api.get('/reviews'),
          api.get('/projects')
        ]);
        if (active) {
          setTasks(tasksRes.data?.tasks || []);
          setBugs(bugsRes.data?.bugs || []);
          setReviews(reviewsRes.data?.reviews || []);
          setProjects(projectsRes.data?.projects || []);
          setError('');
        }
      } catch (err) {
        if (active) {
          setError(parseApiError(err, 'Failed to load developer workbench.').message);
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
    let active = true;
    async function loadImpact() {
      try {
        const rangeParam = impactRange === 'all' ? 'all' : impactRange;
        const res = await api.get('/analytics/my-impact', { params: { range: rangeParam } });
        if (active) setImpact(res.data);
      } catch {
        if (active) setImpact(null);
      }
    }
    loadImpact();
    return () => { active = false; };
  }, [impactRange]);

  const assignedBugs = useMemo(() => {
    return bugs.filter(
      (bug) => String(bug.assignedTo?._id || bug.assignedTo) === String(user?._id)
    );
  }, [bugs, user]);

  const pendingReviews = useMemo(() => {
    return reviews.filter(
      (rev) =>
        rev.status === 'pending' &&
        String(rev.reviewerId?._id || rev.reviewerId) === String(user?._id)
    );
  }, [reviews, user]);
  const firstBlockerTaskIndex = tasks.findIndex(
    (task) => !task.isBlocked && task.status !== 'done'
  );

  async function handleTaskStatusChange(taskId, status) {
    setBusyId(taskId);
    setError('');
    try {
      const res = await api.patch(`/tasks/${taskId}/status`, { status });
      setTasks((prev) => prev.map((t) => (t._id === taskId ? res.data.task : t)));
    } catch (err) {
      const parsed = parseApiError(err, 'Failed to update task status.');
      const blockers = err?.response?.data?.blockers;
      if (err?.response?.status === 409 && Array.isArray(blockers)) {
        setError(`${parsed.message}: ${blockers.map(describeBlocker).join('; ')}`);
      } else {
        setError(parsed.message);
      }
    } finally {
      setBusyId('');
    }
  }

  async function handleToggleBlocker() {
    if (!blockTarget) return;
    setBusyId(blockTarget._id);
    try {
      const res = await api.patch(`/tasks/${blockTarget._id}/block`, {
        isBlocked: !blockTarget.isBlocked,
        reason: !blockTarget.isBlocked ? blockReason.trim() : undefined
      });
      setTasks((prev) => prev.map((task) => (task._id === blockTarget._id ? res.data.task : task)));
      setBlockTarget(null);
      setBlockReason('');
    } catch (err) {
      setError(parseApiError(err, 'Failed to update blocker.').message);
    } finally {
      setBusyId('');
    }
  }

  async function handleExportImpact() {
    try {
      const res = await api.get('/analytics/my-impact/export', {
        params: { range: impactRange },
        responseType: 'blob'
      });
      const url = window.URL.createObjectURL(res.data);
      const link = document.createElement('a');
      link.href = url;
      link.download = `my-impact-${impactRange}.csv`;
      link.click();
      window.URL.revokeObjectURL(url);
    } catch (err) {
      setError(parseApiError(err, 'Failed to export My Impact.').message);
    }
  }

  async function handleBugStatusChange(bugId, status) {
    setBusyId(bugId);
    setError('');
    try {
      const res = await api.patch(`/bugs/${bugId}`, { status });
      setBugs((prev) => prev.map((b) => (b._id === bugId ? res.data.bug : b)));
    } catch (err) {
      setError(parseApiError(err, 'Failed to update bug status.').message);
    } finally {
      setBusyId('');
    }
  }

  async function handleReviewDecision(reviewId, status) {
    setBusyId(reviewId);
    setError('');
    try {
      const res = await api.patch(`/reviews/${reviewId}/decision`, { status });
      setReviews((prev) => prev.map((r) => (r._id === reviewId ? res.data.review : r)));
    } catch (err) {
      setError(parseApiError(err, 'Failed to submit review decision.').message);
    } finally {
      setBusyId('');
    }
  }

  return (
    <Layout
      title="Developer Workbench"
      subtitle="Track assigned deliverables, bugs, and pending code reviews"
    >
      {error && (
        <div className="mb-6 p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-sm flex items-center gap-2.5">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <GettingStartedChecklist
        role="developer"
        loading={loading}
        data={{ tasks, bugs: assignedBugs, reviews: pendingReviews, impact }}
      />

      {impact && (
        <section data-tour="developer-impact" className="mb-8 bg-white rounded-2xl border border-slate-200 p-5 shadow-xs">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
            <div>
              <div className="flex items-center gap-1">
                <h2 className="text-base font-semibold text-slate-900">My Impact</h2>
                <InfoTip termId="My Impact" />
              </div>
              <p className="text-xs text-slate-500">Personal delivery summary</p>
            </div>
            <div className="flex items-center gap-2">
              <select
                value={impactRange}
                onChange={(e) => setImpactRange(e.target.value)}
                className="px-3 py-1.5 rounded-lg border border-slate-300 bg-white text-xs"
              >
                <option value="30d">30d</option>
                <option value="90d">90d</option>
                <option value="all">All Time</option>
              </select>
              <button type="button" onClick={handleExportImpact} className="px-3 py-1.5 rounded-lg bg-indigo-600 text-white text-xs font-semibold">
                Export CSV
              </button>
            </div>
          </div>
          <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
            {[
              ['Tasks Completed', impact.tasksCompleted],
              ['On-Time', `${impact.onTimePercent}%`],
              ['Bugs Resolved', impact.bugsResolved],
              ['Reviews Completed', impact.reviewsCompleted],
              ['Avg Turnaround', `${impact.avgReviewTurnaroundHours}h`]
            ].map(([label, value]) => (
              <div key={label} className="rounded-xl border border-slate-100 bg-slate-50 p-3">
                <p className="text-[11px] text-slate-500">{label}</p>
                <p className="text-xl font-bold text-slate-900">{value}</p>
              </div>
            ))}
          </div>
          {impact.recentItems?.length > 0 && (
            <div className="mt-4 divide-y divide-slate-100">
              {impact.recentItems.slice(0, 5).map((item, index) => (
                <div key={`${item.type}-${item.ticketKey}-${index}`} className="py-2 flex items-center gap-2 text-xs">
                  <TicketKeyBadge ticketKey={item.ticketKey} />
                  <span className="font-medium text-slate-800">{item.title}</span>
                  <span className="ml-auto text-slate-400">{new Date(item.date).toLocaleDateString()}</span>
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {/* Summary Row */}
      <section
        data-tour="developer-summary"
        data-tour-ready={loading ? 'false' : 'true'}
        className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-8"
      >
        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs">
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm font-medium text-slate-500">My Tasks</span>
            <CheckCircle2 className="w-5 h-5 text-indigo-600" />
          </div>
          <p className="text-2xl font-bold text-slate-900">{tasks.length}</p>
        </div>
        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs">
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm font-medium text-slate-500">Assigned Bugs</span>
            <Bug className="w-5 h-5 text-rose-600" />
          </div>
          <p className="text-2xl font-bold text-slate-900">{assignedBugs.length}</p>
        </div>
        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs">
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm font-medium text-slate-500">Pending Reviews</span>
            <GitPullRequest className="w-5 h-5 text-amber-600" />
          </div>
          <p className="text-2xl font-bold text-slate-900">{pendingReviews.length}</p>
        </div>
      </section>

      {/* My Assigned Tasks */}
      <section
        id="tasks"
        data-tour="developer-tasks"
        className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden mb-8"
      >
        <div className="px-6 py-4 border-b border-slate-200">
          <h2 className="text-base font-semibold text-slate-900">My Assigned Tasks</h2>
        </div>
        {loading ? (
          <div className="p-8 text-center text-sm text-slate-500">Loading tasks...</div>
        ) : tasks.length === 0 ? (
        <EmptyState message="No tasks are currently assigned to you. Ask your Manager to assign work to your project team." />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 text-xs font-semibold uppercase tracking-wider text-slate-500 bg-slate-50/70">
                  <th className="px-6 py-3">Task</th>
                  <th className="px-6 py-3">Project</th>
                  <th className="px-6 py-3">Priority</th>
                  <th className="px-6 py-3">Due Date</th>
                  <th className="px-6 py-3">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 text-sm">
                {tasks.map((task, index) => (
                  <tr key={task._id} className="hover:bg-slate-50/70">
                    <td className="px-6 py-3.5">
                      <div
                        data-tour={index === 0 ? 'developer-task-ticket' : undefined}
                        className="font-medium text-slate-900 flex items-center gap-2"
                      >
                        <TicketKeyBadge ticketKey={task.ticketKey} />
                        <span>{task.title}</span>
                        {task.isBlocked ? (
                          <BlockedBadge reason={task.blockedReason} />
                        ) : task.isStalled ? (
                          <StalledBadge hours={task.stalledHours} />
                        ) : null}
                        {task.isOverdue && (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-rose-100 text-rose-700 border border-rose-200">
                            <AlertTriangle className="w-3 h-3" />
                            Overdue
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="px-6 py-3.5 text-xs">
                      {task.projectId?._id ? (
                        <Link
                          to={`/projects/${task.projectId._id}`}
                          className="font-medium text-indigo-600 hover:underline"
                        >
                          {task.projectId.key} • {task.projectId.name}
                        </Link>
                      ) : (
                        '—'
                      )}
                    </td>
                    <td className="px-6 py-3.5">
                      <PriorityBadge priority={task.priority} />
                    </td>
                    <td className="px-6 py-3.5 text-xs text-slate-600">
                      {new Date(task.dueDate).toLocaleDateString()}
                    </td>
                    <td className="px-6 py-3.5">
                      <select
                        data-tour={index === 0 ? 'developer-task-status' : undefined}
                        aria-label={`Status for ${task.title}`}
                        value={task.status}
                        disabled={busyId === task._id}
                        onChange={(e) => handleTaskStatusChange(task._id, e.target.value)}
                        className="px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white text-xs font-medium text-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                      >
                        {TASK_STATUSES.map((s) => (
                          <option key={s} value={s}>
                            {s.replace(/_/g, ' ')}
                          </option>
                        ))}
                      </select>
                      {(task.isBlocked || task.status !== 'done') && (
                        <span className="ml-2 inline-flex items-center gap-1">
                          <button
                            data-tour={index === firstBlockerTaskIndex ? 'developer-flag-blocker' : undefined}
                            type="button"
                            onClick={() => {
                              setBlockReason(task.blockedReason || '');
                              setBlockTarget(task);
                            }}
                            className="px-2 py-1 rounded-lg border border-slate-200 text-[11px] text-slate-600 hover:bg-slate-50"
                          >
                            {task.isBlocked ? 'Unblock' : 'Flag Blocker'}
                          </button>
                          {!task.isBlocked && <InfoTip termId="Flag blocker" showHint={index === firstBlockerTaskIndex} />}
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
        {/* Assigned Bugs */}
        <section
          id="bugs"
          className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden"
        >
          <div className="px-6 py-4 border-b border-slate-200">
            <h2 className="text-base font-semibold text-slate-900">Assigned Bugs</h2>
          </div>
          {assignedBugs.length === 0 ? (
            <EmptyState message="No bugs are assigned to you right now." />
          ) : (
            <div className="divide-y divide-slate-200">
              {assignedBugs.map((bug) => (
                <div key={bug._id} className="p-5 flex items-start justify-between gap-4">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2 mb-1">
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
                    <p className="font-medium text-sm text-slate-900">{bug.title}</p>
                    <p className="text-xs text-slate-500 mt-0.5">
                      {bug.projectId?.key || 'Project'} • Reported by{' '}
                      {bug.reportedBy?.name || 'User'}
                    </p>
                  </div>
                  <select
                    aria-label={`Bug status for ${bug.title}`}
                    value={bug.status === 'reopened' ? '' : bug.status}
                    disabled={busyId === bug._id}
                    onChange={(e) => handleBugStatusChange(bug._id, e.target.value)}
                    className="px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white text-xs font-medium text-slate-700 shrink-0"
                  >
                    {bug.status === 'reopened' && (
                      <option value="" disabled>
                        reopened
                      </option>
                    )}
                    {EDITABLE_BUG_STATUSES.map((s) => (
                      <option key={s} value={s}>
                        {s.replace(/_/g, ' ')}
                      </option>
                    ))}
                  </select>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Pending Code Reviews */}
        <section
          id="reviews"
          className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden"
        >
          <div className="px-6 py-4 border-b border-slate-200">
            <div className="flex items-center gap-1">
              <h2 className="text-base font-semibold text-slate-900">Pending Code Reviews</h2>
              <InfoTip termId="Review queue" />
            </div>
          </div>
          {pendingReviews.length === 0 ? (
            <EmptyState message="No pending reviews are awaiting your decision." />
          ) : (
            <div className="divide-y divide-slate-200">
              {pendingReviews.map((review) => (
                <div key={review._id} className="p-5 space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="font-medium text-sm text-slate-900">
                        {review.taskId?.title || 'Task Review'}
                      </p>
                      <p className="text-xs text-slate-500">
                        {review.projectId?.key} • Requested by{' '}
                        {review.requestedBy?.name || 'Developer'}
                      </p>
                    </div>
                    <a
                      href={review.prLink}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 text-xs font-medium text-indigo-600 hover:underline shrink-0"
                    >
                      <span>Open PR</span>
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  </div>
                  {review.summary && (
                    <p className="text-xs text-slate-600 bg-slate-50 rounded-lg p-2.5">
                      {review.summary}
                    </p>
                  )}
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      disabled={busyId === review._id}
                      onClick={() => handleReviewDecision(review._id, 'approved')}
                      className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-emerald-600 hover:bg-emerald-700 text-white cursor-pointer"
                    >
                      Approve
                    </button>
                    <button
                      type="button"
                      disabled={busyId === review._id}
                      onClick={() =>
                        handleReviewDecision(review._id, 'changes_requested')
                      }
                      className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-orange-50 text-orange-700 border border-orange-200 hover:bg-orange-100 cursor-pointer"
                    >
                      Request Changes
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>

      {/* My Projects */}
      <section>
        <div className="flex items-center gap-2 mb-4">
          <FolderKanban className="w-5 h-5 text-indigo-600" />
          <h2 className="text-base font-semibold text-slate-900">My Projects</h2>
        </div>
        {projects.length === 0 ? (
          <EmptyState message="You are not assigned to a project yet. Ask your Manager to add you to a project team." className="rounded-2xl border border-slate-200 bg-white" />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {projects.map((project) => (
              <Link
                key={project._id}
                to={`/projects/${project._id}`}
                className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs hover:border-indigo-300 hover:shadow-md transition-all"
              >
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-mono font-semibold px-2 py-0.5 rounded bg-slate-100 text-slate-700">
                    {project.key}
                  </span>
                  <StatusBadge status={project.status} />
                </div>
                <h3 className="font-semibold text-slate-900 mb-1">{project.name}</h3>
                <p className="text-xs text-slate-500 line-clamp-2">{project.description}</p>
              </Link>
            ))}
          </div>
        )}
      </section>
      <Modal
        isOpen={Boolean(blockTarget)}
        onClose={() => setBlockTarget(null)}
        title={blockTarget?.isBlocked ? 'Unblock Task' : 'Flag Task Blocker'}
      >
        {blockTarget?.isBlocked ? (
          <p className="text-sm text-slate-600 mb-4">Clear the blocker for {blockTarget.title}?</p>
        ) : (
          <textarea
            rows={3}
            minLength={5}
            maxLength={500}
            value={blockReason}
            onChange={(e) => setBlockReason(e.target.value)}
            placeholder="Describe the blocker (minimum 5 characters)"
            className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm mb-4"
          />
        )}
        <div className="flex justify-end gap-2">
          <button type="button" onClick={() => setBlockTarget(null)} className="px-3 py-2 rounded-lg bg-slate-100 text-sm">Cancel</button>
          <button type="button" disabled={busyId === blockTarget?._id || (!blockTarget?.isBlocked && blockReason.trim().length < 5)} onClick={handleToggleBlocker} className="px-3 py-2 rounded-lg bg-indigo-600 text-white text-sm font-semibold">
            {blockTarget?.isBlocked ? 'Unblock' : 'Flag Blocker'}
          </button>
        </div>
      </Modal>
    </Layout>
  );
}
