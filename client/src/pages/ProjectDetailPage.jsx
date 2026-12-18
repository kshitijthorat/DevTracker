import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  Activity,
  AlertCircle,
  AlertTriangle,
  ArrowLeft,
  Bug,
  Calendar,
  CheckCircle2,
  ExternalLink,
  GitPullRequest,
  ListTodo,
  MessageSquare,
  PackageCheck,
  Plus,
  RefreshCw,
  RotateCcw,
  Send
} from 'lucide-react';
import api, { parseApiError } from '../api/axios';
import Layout from '../components/Layout';
import { BlockedBadge, PriorityBadge, RoleBadge, StalledBadge, StatusBadge } from '../components/ui/Badges';
import TicketKeyBadge from '../components/ui/TicketKeyBadge';
import Modal from '../components/ui/Modal';
import { getRoleHomePath, useAuth } from '../context/AuthContext';

const TABS = [
  { id: 'tasks', label: 'Tasks', icon: ListTodo },
  { id: 'bugs', label: 'Bugs', icon: Bug },
  { id: 'reviews', label: 'Code Reviews', icon: GitPullRequest },
  { id: 'releases', label: 'Releases', icon: PackageCheck },
  { id: 'activity', label: 'Activity Log', icon: Activity }
];

const TASK_STATUSES = ['todo', 'in_progress', 'in_review', 'done'];
const EDITABLE_BUG_STATUSES = ['open', 'in_progress', 'resolved', 'closed'];
const RELEASE_STATUSES = ['draft', 'ready_for_review', 'approved', 'released', 'blocked'];

function idMatches(a, b) {
  return Boolean(a && b && String(a._id || a) === String(b._id || b));
}

export default function ProjectDetailPage() {
  const { id: projectId } = useParams();
  const { user } = useAuth();

  const [activeTab, setActiveTab] = useState('tasks');
  const [project, setProject] = useState(null);
  const [tasks, setTasks] = useState([]);
  const [bugs, setBugs] = useState([]);
  const [reviews, setReviews] = useState([]);
  const [releases, setReleases] = useState([]);
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [busyId, setBusyId] = useState('');

  // Task modal
  const [taskModalOpen, setTaskModalOpen] = useState(false);
  const [taskForm, setTaskForm] = useState({
    title: '',
    description: '',
    assignedTo: '',
    priority: 'medium',
    status: 'todo',
    estimatedHours: 4,
    dueDate: ''
  });

  // Bug modals
  const [bugModalOpen, setBugModalOpen] = useState(false);
  const [bugForm, setBugForm] = useState({
    title: '',
    description: '',
    linkedTaskId: '',
    assignedTo: '',
    severity: 'medium'
  });
  const [reopenTarget, setReopenTarget] = useState(null);
  const [reopenReason, setReopenReason] = useState('');

  // Review modals
  const [reviewModalOpen, setReviewModalOpen] = useState(false);
  const [reviewForm, setReviewForm] = useState({
    taskId: '',
    reviewerId: '',
    prLink: '',
    summary: ''
  });
  const [decisionTarget, setDecisionTarget] = useState(null);
  const [decisionForm, setDecisionForm] = useState({
    status: 'approved',
    reviewNotes: ''
  });
  const [resubmitTarget, setResubmitTarget] = useState(null);
  const [resubmitForm, setResubmitForm] = useState({ prLink: '', summary: '' });

  // Release modal
  const [releaseModalOpen, setReleaseModalOpen] = useState(false);
  const [releaseForm, setReleaseForm] = useState({
    version: '',
    title: '',
    releaseNotes: '',
    targetDate: ''
  });

  // Comments state
  const [commentTarget, setCommentTarget] = useState({
    entityType: 'task',
    entityId: ''
  });
  const [comments, setComments] = useState([]);
  const [commentsLoading, setCommentsLoading] = useState(false);
  const [commentBody, setCommentBody] = useState('');

  const [modalError, setModalError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [blockTarget, setBlockTarget] = useState(null);
  const [blockReason, setBlockReason] = useState('');

  const isAdminOrManager = useMemo(() => {
    if (!user || !project) return false;
    return (
      user.role === 'admin' ||
      (user.role === 'manager' && idMatches(project.managerId, user._id))
    );
  }, [user, project]);

  useEffect(() => {
    let active = true;

    async function loadAll() {
      try {
        const [projRes, taskRes, bugRes, revRes, relRes, logRes] = await Promise.all([
          api.get(`/projects/${projectId}`),
          api.get(`/tasks?projectId=${projectId}`),
          api.get(`/bugs?projectId=${projectId}`),
          api.get(`/reviews?projectId=${projectId}`),
          api.get(`/releases?projectId=${projectId}`),
          api.get(`/activity-logs/project/${projectId}`)
        ]);
        if (active) {
          setProject(projRes.data.project);
          setTasks(taskRes.data?.tasks || []);
          setBugs(bugRes.data?.bugs || []);
          setReviews(revRes.data?.reviews || []);
          setReleases(relRes.data?.releases || []);
          setLogs(logRes.data?.logs || []);
          setError('');
        }
      } catch (err) {
        if (active) {
          setError(parseApiError(err, 'Failed to load project workspace.').message);
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    loadAll();
    return () => {
      active = false;
    };
  }, [projectId]);

  const refreshLogs = useCallback(async () => {
    try {
      const res = await api.get(`/activity-logs/project/${projectId}`);
      setLogs(res.data?.logs || []);
    } catch {
      // Non-critical background refresh
    }
  }, [projectId]);

  // Keep comment entity selection valid when lists load or entityType changes
  const entityOptions = useMemo(() => {
    if (commentTarget.entityType === 'task') {
      return tasks.map((t) => ({ id: t._id, label: t.title }));
    }
    if (commentTarget.entityType === 'bug') {
      return bugs.map((b) => ({ id: b._id, label: b.title }));
    }
    return releases.map((r) => ({ id: r._id, label: `${r.version} — ${r.title}` }));
  }, [commentTarget.entityType, tasks, bugs, releases]);

  const selectedCommentEntityId = useMemo(() => {
    const valid = entityOptions.some((o) => o.id === commentTarget.entityId);
    return valid ? commentTarget.entityId : entityOptions[0]?.id || '';
  }, [entityOptions, commentTarget.entityId]);

  useEffect(() => {
    if (!selectedCommentEntityId) {
      return undefined;
    }

    let active = true;
    async function fetchComments() {
      setCommentsLoading(true);
      try {
        const res = await api.get('/comments', {
          params: {
            projectId,
            entityType: commentTarget.entityType,
            entityId: selectedCommentEntityId
          }
        });
        if (active) {
          setComments(res.data?.comments || []);
        }
      } catch {
        if (active) setComments([]);
      } finally {
        if (active) setCommentsLoading(false);
      }
    }

    fetchComments();
    return () => {
      active = false;
    };
  }, [projectId, commentTarget.entityType, selectedCommentEntityId]);

  // Eligible reviewers: project manager + teamMembers excluding current user
  const reviewerCandidates = useMemo(() => {
    if (!project) return [];
    const candidates = [];
    if (project.managerId && !idMatches(project.managerId, user?._id)) {
      candidates.push(project.managerId);
    }
    (project.teamMembers || []).forEach((member) => {
      if (
        !idMatches(member, user?._id) &&
        !candidates.some((c) => idMatches(c, member))
      ) {
        candidates.push(member);
      }
    });
    return candidates;
  }, [project, user]);

  // --- Task Handlers ---
  async function handleCreateTask(event) {
    event.preventDefault();
    setModalError('');
    setSubmitting(true);
    try {
      const res = await api.post('/tasks', {
        title: taskForm.title.trim(),
        description: taskForm.description.trim(),
        projectId,
        assignedTo: taskForm.assignedTo || null,
        priority: taskForm.priority,
        status: taskForm.status,
        estimatedHours: Number(taskForm.estimatedHours) || 4,
        dueDate: taskForm.dueDate
      });
      setTasks((prev) => [res.data.task, ...prev]);
      setTaskForm({
        title: '',
        description: '',
        assignedTo: '',
        priority: 'medium',
        status: 'todo',
        estimatedHours: 4,
        dueDate: ''
      });
      setTaskModalOpen(false);
    } catch (err) {
      setModalError(parseApiError(err, 'Failed to create task.').message);
    } finally {
      setSubmitting(false);
    }
  }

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
        setError(`${parsed.message}: ${blockers.map((b) => `${b.ticketKey || b.type} — ${b.title} (${b.status})`).join('; ')}`);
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
      refreshLogs();
    } catch (err) {
      setModalError(parseApiError(err, 'Failed to update blocker.').message);
    } finally {
      setBusyId('');
    }
  }

  // --- Bug Handlers ---
  async function handleCreateBug(event) {
    event.preventDefault();
    setModalError('');
    setSubmitting(true);
    try {
      const res = await api.post('/bugs', {
        title: bugForm.title.trim(),
        description: bugForm.description.trim(),
        projectId,
        linkedTaskId: bugForm.linkedTaskId || null,
        assignedTo: bugForm.assignedTo || null,
        severity: bugForm.severity
      });
      setBugs((prev) => [res.data.bug, ...prev]);
      setBugForm({
        title: '',
        description: '',
        linkedTaskId: '',
        assignedTo: '',
        severity: 'medium'
      });
      setBugModalOpen(false);
      refreshLogs();
    } catch (err) {
      setModalError(parseApiError(err, 'Failed to report bug.').message);
    } finally {
      setSubmitting(false);
    }
  }

  async function handleBugStatusChange(bugId, status) {
    setBusyId(bugId);
    setError('');
    try {
      const res = await api.patch(`/bugs/${bugId}`, { status });
      setBugs((prev) => prev.map((b) => (b._id === bugId ? res.data.bug : b)));
      refreshLogs();
    } catch (err) {
      setError(parseApiError(err, 'Failed to update bug status.').message);
    } finally {
      setBusyId('');
    }
  }

  async function handleReopenBug(event) {
    event.preventDefault();
    if (!reopenTarget) return;
    setModalError('');
    setSubmitting(true);
    try {
      const res = await api.post(`/bugs/${reopenTarget._id}/reopen`, {
        reason: reopenReason.trim()
      });
      setBugs((prev) =>
        prev.map((b) => (b._id === reopenTarget._id ? res.data.bug : b))
      );
      setReopenTarget(null);
      setReopenReason('');
      refreshLogs();
    } catch (err) {
      setModalError(parseApiError(err, 'Failed to reopen bug.').message);
    } finally {
      setSubmitting(false);
    }
  }

  // --- Review Handlers ---
  async function handleCreateReview(event) {
    event.preventDefault();
    setModalError('');
    setSubmitting(true);
    try {
      const res = await api.post('/reviews', {
        taskId: reviewForm.taskId,
        reviewerId: reviewForm.reviewerId,
        prLink: reviewForm.prLink.trim(),
        summary: reviewForm.summary.trim()
      });
      setReviews((prev) => [res.data.review, ...prev]);
      setTasks((prev) =>
        prev.map((t) =>
          t._id === reviewForm.taskId && ['todo', 'in_progress'].includes(t.status)
            ? { ...t, status: 'in_review' }
            : t
        )
      );
      setReviewForm({ taskId: '', reviewerId: '', prLink: '', summary: '' });
      setReviewModalOpen(false);
      refreshLogs();
    } catch (err) {
      setModalError(parseApiError(err, 'Failed to request code review.').message);
    } finally {
      setSubmitting(false);
    }
  }

  async function handleSubmitDecision(event) {
    event.preventDefault();
    if (!decisionTarget) return;
    setModalError('');
    setSubmitting(true);
    try {
      const res = await api.patch(`/reviews/${decisionTarget._id}/decision`, {
        status: decisionForm.status,
        reviewNotes: decisionForm.reviewNotes.trim()
      });
      setReviews((prev) =>
        prev.map((r) => (r._id === decisionTarget._id ? res.data.review : r))
      );
      setDecisionTarget(null);
      setDecisionForm({ status: 'approved', reviewNotes: '' });
      refreshLogs();
    } catch (err) {
      setModalError(parseApiError(err, 'Failed to submit review decision.').message);
    } finally {
      setSubmitting(false);
    }
  }

  async function handleResubmitReview(event) {
    event.preventDefault();
    if (!resubmitTarget) return;
    setModalError('');
    setSubmitting(true);
    try {
      const res = await api.patch(`/reviews/${resubmitTarget._id}/resubmit`, {
        prLink: resubmitForm.prLink.trim(),
        summary: resubmitForm.summary.trim()
      });
      setReviews((prev) =>
        prev.map((r) => (r._id === resubmitTarget._id ? res.data.review : r))
      );
      setResubmitTarget(null);
      refreshLogs();
    } catch (err) {
      setModalError(parseApiError(err, 'Failed to resubmit review.').message);
    } finally {
      setSubmitting(false);
    }
  }

  // --- Release Handlers ---
  async function handleCreateRelease(event) {
    event.preventDefault();
    setModalError('');
    setSubmitting(true);
    try {
      const res = await api.post('/releases', {
        projectId,
        version: releaseForm.version.trim(),
        title: releaseForm.title.trim(),
        releaseNotes: releaseForm.releaseNotes.trim(),
        targetDate: releaseForm.targetDate
      });
      setReleases((prev) => [res.data.release, ...prev]);
      setReleaseForm({ version: '', title: '', releaseNotes: '', targetDate: '' });
      setReleaseModalOpen(false);
    } catch (err) {
      setModalError(parseApiError(err, 'Failed to create release.').message);
    } finally {
      setSubmitting(false);
    }
  }

  async function handleCheckReadiness(releaseId) {
    setBusyId(releaseId);
    setError('');
    try {
      const res = await api.get(`/releases/${releaseId}/readiness`);
      setReleases((prev) =>
        prev.map((r) => (r._id === releaseId ? res.data.release : r))
      );
    } catch (err) {
      setError(parseApiError(err, 'Failed to evaluate release readiness.').message);
    } finally {
      setBusyId('');
    }
  }

  async function handleReleaseStatusChange(releaseId, status) {
    setBusyId(releaseId);
    setError('');
    try {
      const res = await api.patch(`/releases/${releaseId}/status`, { status });
      setReleases((prev) =>
        prev.map((r) => (r._id === releaseId ? res.data.release : r))
      );
      refreshLogs();
    } catch (err) {
      setError(parseApiError(err, 'Failed to update release status.').message);
    } finally {
      setBusyId('');
    }
  }

  // --- Comment Handler ---
  async function handleAddComment(event) {
    event.preventDefault();
    if (!selectedCommentEntityId || !commentBody.trim()) return;
    setSubmitting(true);
    setError('');
    try {
      await api.post('/comments', {
        projectId,
        entityType: commentTarget.entityType,
        entityId: selectedCommentEntityId,
        body: commentBody.trim()
      });
      setCommentBody('');
      const refreshed = await api.get('/comments', {
        params: {
          projectId,
          entityType: commentTarget.entityType,
          entityId: selectedCommentEntityId
        }
      });
      setComments(refreshed.data?.comments || []);
    } catch (err) {
      setError(parseApiError(err, 'Failed to post comment.').message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Layout
      title={project ? `${project.key} — ${project.name}` : 'Project Workspace'}
      subtitle="Deliverables, defect accountability, code reviews, and release gates"
    >
      <div className="mb-4">
        <Link
          to={getRoleHomePath(user?.role)}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-indigo-600"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Dashboard</span>
        </Link>
      </div>

      {error && (
        <div className="mb-6 p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-sm flex items-center gap-2.5">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {loading ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center text-sm text-slate-500">
          Loading project details...
        </div>
      ) : !project ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center text-sm text-slate-500">
          Project unavailable or access denied.
        </div>
      ) : (
        <>
          {/* Project Header */}
          <section className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs mb-6">
            <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4">
              <div className="space-y-2 max-w-3xl">
                <div className="flex flex-wrap items-center gap-2.5">
                  <span className="text-xs font-mono font-semibold px-2.5 py-1 rounded-md bg-slate-100 text-slate-800">
                    {project.key}
                  </span>
                  <h2 className="text-xl font-bold text-slate-900">{project.name}</h2>
                  <StatusBadge status={project.status} />
                </div>
                <p className="text-sm text-slate-600">{project.description}</p>
              </div>

              <div className="flex items-center gap-2 text-xs text-slate-600 bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 shrink-0">
                <Calendar className="w-4 h-4 text-slate-500" />
                <span>
                  {new Date(project.startDate).toLocaleDateString()} →{' '}
                  <strong>{new Date(project.deadline).toLocaleDateString()}</strong>
                </span>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-5 pt-5 border-t border-slate-100 text-sm">
              <div>
                <p className="text-xs font-medium text-slate-400 uppercase tracking-wider mb-1">
                  Manager
                </p>
                <div className="flex items-center gap-2">
                  <span className="font-medium text-slate-800">
                    {project.managerId?.name || '—'}
                  </span>
                  {project.managerId && <RoleBadge role="manager" />}
                </div>
              </div>
              <div>
                <p className="text-xs font-medium text-slate-400 uppercase tracking-wider mb-1">
                  Client Sponsor
                </p>
                <span className="font-medium text-slate-800">
                  {project.clientId?.name || 'Internal Project'}
                </span>
              </div>
              <div>
                <p className="text-xs font-medium text-slate-400 uppercase tracking-wider mb-1">
                  Team Members ({project.teamMembers?.length || 0})
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {(project.teamMembers || []).length === 0 ? (
                    <span className="text-slate-500 text-xs">No developers assigned</span>
                  ) : (
                    project.teamMembers.map((member) => (
                      <span
                        key={member._id}
                        className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 text-xs font-medium"
                      >
                        {member.name}
                      </span>
                    ))
                  )}
                </div>
              </div>
            </div>
          </section>

          {/* Interactive Tabs */}
          <div className="flex flex-wrap gap-2 mb-6 border-b border-slate-200 pb-3">
            {TABS.map((tab) => {
              const Icon = tab.icon;
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-medium transition-colors cursor-pointer ${
                    isActive
                      ? 'bg-indigo-600 text-white shadow-xs'
                      : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>

          {/* 1. Tasks Tab */}
          {activeTab === 'tasks' && (
            <section className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
              <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
                <h3 className="text-base font-semibold text-slate-900">
                  Tasks ({tasks.length})
                </h3>
                {isAdminOrManager && (
                  <button
                    type="button"
                    onClick={() => {
                      setModalError('');
                      setTaskModalOpen(true);
                    }}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold cursor-pointer"
                  >
                    <Plus className="w-4 h-4" />
                    <span>New Task</span>
                  </button>
                )}
              </div>
              {tasks.length === 0 ? (
                <div className="p-8 text-center text-sm text-slate-500">
                  No tasks created for this project yet.
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="border-b border-slate-200 text-xs font-semibold uppercase text-slate-500 bg-slate-50/70">
                        <th className="px-6 py-3">Task</th>
                        <th className="px-6 py-3">Assignee</th>
                        <th className="px-6 py-3">Priority</th>
                        <th className="px-6 py-3">Due</th>
                        <th className="px-6 py-3">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200 text-sm">
                      {tasks.map((task) => {
                        const canUpdateStatus =
                          isAdminOrManager ||
                          (user?.role === 'developer' &&
                            idMatches(task.assignedTo, user._id));
                        return (
                          <tr key={task._id} className="hover:bg-slate-50/70">
                            <td className="px-6 py-3.5">
                              <div className="font-medium text-slate-900 flex items-center gap-2">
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
                              {task.description && (
                                <p className="text-xs text-slate-500 line-clamp-1">
                                  {task.description}
                                </p>
                              )}
                            </td>
                            <td className="px-6 py-3.5 text-xs text-slate-700">
                              {task.assignedTo?.name || 'Unassigned'}
                            </td>
                            <td className="px-6 py-3.5">
                              <PriorityBadge priority={task.priority} />
                            </td>
                            <td className="px-6 py-3.5 text-xs text-slate-600">
                              {new Date(task.dueDate).toLocaleDateString()}
                            </td>
                            <td className="px-6 py-3.5">
                              {canUpdateStatus ? (
                                <select
                                  value={task.status}
                                  disabled={busyId === task._id}
                                  onChange={(e) =>
                                    handleTaskStatusChange(task._id, e.target.value)
                                  }
                                  className="px-2.5 py-1 rounded-lg border border-slate-300 bg-white text-xs font-medium text-slate-700"
                                >
                                  {TASK_STATUSES.map((s) => (
                                    <option key={s} value={s}>
                                      {s.replace(/_/g, ' ')}
                                    </option>
                                  ))}
                                </select>
                              ) : (
                                <StatusBadge status={task.status} />
                              )}
                              {(task.isBlocked || task.status !== 'done') && (isAdminOrManager || (user?.role === 'developer' && idMatches(task.assignedTo, user._id))) && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    setBlockReason(task.blockedReason || '');
                                    setBlockTarget(task);
                                  }}
                                  className="ml-2 px-2 py-1 rounded-lg border border-slate-200 text-[11px] text-slate-600"
                                >
                                  {task.isBlocked ? 'Unblock' : 'Flag Blocker'}
                                </button>
                              )}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
          )}

          {/* 2. Bugs Tab */}
          {activeTab === 'bugs' && (
            <section className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
              <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
                <h3 className="text-base font-semibold text-slate-900">
                  Bugs & Regressions ({bugs.length})
                </h3>
                <button
                  type="button"
                  onClick={() => {
                    setModalError('');
                    setBugModalOpen(true);
                  }}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  <span>Report Bug</span>
                </button>
              </div>
              {bugs.length === 0 ? (
                <div className="p-8 text-center text-sm text-slate-500">
                  No bugs reported on this project.
                </div>
              ) : (
                <div className="divide-y divide-slate-200">
                  {bugs.map((bug) => {
                    const canUpdateBug =
                      isAdminOrManager ||
                      (user?.role === 'developer' &&
                        idMatches(bug.assignedTo, user._id));
                    const canReopen = ['resolved', 'closed'].includes(bug.status);

                    return (
                      <div
                        key={bug._id}
                        className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                      >
                        <div className="space-y-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <TicketKeyBadge ticketKey={bug.ticketKey} />
                            <PriorityBadge severity={bug.severity} />
                            <StatusBadge status={bug.status} />
                            {bug.reopenCount > 0 && (
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-orange-100 text-orange-800 border border-orange-200">
                                <RotateCcw className="w-3 h-3" />
                                Reopened ×{bug.reopenCount}
                              </span>
                            )}
                          </div>
                          <p className="font-medium text-sm text-slate-900">{bug.title}</p>
                          <p className="text-xs text-slate-600">{bug.description}</p>
                          <p className="text-xs text-slate-400">
                            Reported by {bug.reportedBy?.name || 'User'} • Assigned to{' '}
                            {bug.assignedTo?.name || 'Unassigned'}
                          </p>
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                          {canUpdateBug && (
                            <select
                              value={bug.status === 'reopened' ? '' : bug.status}
                              disabled={busyId === bug._id}
                              onChange={(e) =>
                                handleBugStatusChange(bug._id, e.target.value)
                              }
                              className="px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white text-xs font-medium text-slate-700"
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
                          )}
                          {canReopen && (
                            <button
                              type="button"
                              onClick={() => {
                                setModalError('');
                                setReopenReason('');
                                setReopenTarget(bug);
                              }}
                              className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-orange-50 text-orange-700 border border-orange-200 hover:bg-orange-100 cursor-pointer"
                            >
                              Reopen Bug
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>
          )}

          {/* 3. Code Reviews Tab */}
          {activeTab === 'reviews' && (
            <section className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
              <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
                <h3 className="text-base font-semibold text-slate-900">
                  Code Reviews ({reviews.length})
                </h3>
                <button
                  type="button"
                  disabled={tasks.length === 0 || reviewerCandidates.length === 0}
                  onClick={() => {
                    setModalError('');
                    setReviewForm({
                      taskId: tasks[0]?._id || '',
                      reviewerId: reviewerCandidates[0]?._id || '',
                      prLink: '',
                      summary: ''
                    });
                    setReviewModalOpen(true);
                  }}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white text-xs font-semibold cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  <span>Request Review</span>
                </button>
              </div>
              {reviews.length === 0 ? (
                <div className="p-8 text-center text-sm text-slate-500">
                  No code reviews submitted for this project yet.
                </div>
              ) : (
                <div className="divide-y divide-slate-200">
                  {reviews.map((review) => {
                    const canDecide =
                      isAdminOrManager || idMatches(review.reviewerId, user?._id);
                    const canResubmit =
                      review.status === 'changes_requested' &&
                      (isAdminOrManager || idMatches(review.requestedBy, user?._id));

                    return (
                      <div
                        key={review._id}
                        className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                      >
                        <div className="space-y-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <StatusBadge status={review.status} />
                            {review.turnaroundHours !== null &&
                              review.turnaroundHours !== undefined && (
                                <span className="text-xs px-2 py-0.5 rounded-full bg-slate-100 text-slate-700 font-medium">
                                  Turnaround: {review.turnaroundHours}h
                                </span>
                              )}
                          </div>
                          <p className="font-medium text-sm text-slate-900">
                            {review.taskId?.title || 'Task Review'}
                          </p>
                          <p className="text-xs text-slate-500">
                            Requested by {review.requestedBy?.name || 'User'} • Reviewer:{' '}
                            {review.reviewerId?.name || 'User'}
                          </p>
                          {review.summary && (
                            <p className="text-xs text-slate-600">{review.summary}</p>
                          )}
                          {review.reviewNotes && (
                            <p className="text-xs text-indigo-700 bg-indigo-50 px-2.5 py-1 rounded-lg inline-block mt-1">
                              Notes: {review.reviewNotes}
                            </p>
                          )}
                        </div>

                        <div className="flex flex-wrap items-center gap-2 shrink-0">
                          <a
                            href={review.prLink}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-medium bg-slate-100 text-slate-700 hover:bg-slate-200"
                          >
                            <span>PR Link</span>
                            <ExternalLink className="w-3.5 h-3.5" />
                          </a>
                          {canDecide && (
                            <button
                              type="button"
                              onClick={() => {
                                setModalError('');
                                setDecisionForm({
                                  status: 'approved',
                                  reviewNotes: review.reviewNotes || ''
                                });
                                setDecisionTarget(review);
                              }}
                              className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-emerald-600 hover:bg-emerald-700 text-white cursor-pointer"
                            >
                              Approve / Request Changes
                            </button>
                          )}
                          {canResubmit && (
                            <button
                              type="button"
                              onClick={() => {
                                setModalError('');
                                setResubmitForm({
                                  prLink: review.prLink,
                                  summary: review.summary || ''
                                });
                                setResubmitTarget(review);
                              }}
                              className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-indigo-50 text-indigo-700 border border-indigo-200 hover:bg-indigo-100 cursor-pointer"
                            >
                              Resubmit
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>
          )}

          {/* 4. Releases Tab */}
          {activeTab === 'releases' && (
            <section className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
              <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
                <h3 className="text-base font-semibold text-slate-900">
                  Releases ({releases.length})
                </h3>
                {isAdminOrManager && (
                  <button
                    type="button"
                    onClick={() => {
                      setModalError('');
                      setReleaseModalOpen(true);
                    }}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold cursor-pointer"
                  >
                    <Plus className="w-4 h-4" />
                    <span>Create Release</span>
                  </button>
                )}
              </div>
              {releases.length === 0 ? (
                <div className="p-8 text-center text-sm text-slate-500">
                  No releases planned for this project yet.
                </div>
              ) : (
                <div className="divide-y divide-slate-200">
                  {releases.map((rel) => {
                    const snap = rel.readinessSnapshot || {};
                    return (
                      <div key={rel._id} className="p-6 space-y-4">
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                          <div>
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="text-xs font-mono font-semibold px-2.5 py-0.5 rounded bg-indigo-50 text-indigo-700 border border-indigo-200">
                                {rel.version}
                              </span>
                              <h4 className="font-semibold text-slate-900">{rel.title}</h4>
                              <StatusBadge status={rel.status} />
                            </div>
                            <p className="text-xs text-slate-500 mt-1">
                              Target: {new Date(rel.targetDate).toLocaleDateString()}
                              {rel.releasedAt &&
                                ` • Released: ${new Date(rel.releasedAt).toLocaleDateString()}`}
                            </p>
                          </div>

                          <div className="flex flex-wrap items-center gap-2">
                            <button
                              type="button"
                              disabled={busyId === rel._id}
                              onClick={() => handleCheckReadiness(rel._id)}
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-slate-100 hover:bg-slate-200 text-slate-800 cursor-pointer"
                            >
                              <RefreshCw className="w-3.5 h-3.5" />
                              <span>Check Live Readiness</span>
                            </button>
                            {isAdminOrManager && (
                              <select
                                aria-label={`Release status for ${rel.version}`}
                                value={rel.status}
                                disabled={busyId === rel._id}
                                onChange={(e) =>
                                  handleReleaseStatusChange(rel._id, e.target.value)
                                }
                                className="px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white text-xs font-medium text-slate-700"
                              >
                                {RELEASE_STATUSES.map((s) => (
                                  <option key={s} value={s}>
                                    {s.replace(/_/g, ' ')}
                                  </option>
                                ))}
                              </select>
                            )}
                          </div>
                        </div>

                        {rel.releaseNotes && (
                          <p className="text-sm text-slate-600">{rel.releaseNotes}</p>
                        )}

                        <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 bg-slate-50 border border-slate-200 rounded-xl p-3 text-xs">
                          <div>
                            <span className="text-slate-500 block">Readiness</span>
                            <span
                              className={`inline-flex items-center gap-1 font-semibold mt-0.5 ${
                                snap.isReady ? 'text-emerald-700' : 'text-amber-700'
                              }`}
                            >
                              <CheckCircle2 className="w-3.5 h-3.5" />
                              {snap.isReady ? 'Ready' : 'Not Ready'}
                            </span>
                          </div>
                          <div>
                            <span className="text-slate-500 block">Critical Bugs</span>
                            <strong className="text-slate-900">
                              {snap.openCriticalBugs ?? 0}
                            </strong>
                          </div>
                          <div>
                            <span className="text-slate-500 block">High Bugs</span>
                            <strong className="text-slate-900">
                              {snap.openHighBugs ?? 0}
                            </strong>
                          </div>
                          <div>
                            <span className="text-slate-500 block">Incomplete Tasks</span>
                            <strong className="text-slate-900">
                              {snap.incompleteTasks ?? 0}
                            </strong>
                          </div>
                          <div>
                            <span className="text-slate-500 block">Pending Reviews</span>
                            <strong className="text-slate-900">
                              {snap.pendingReviews ?? 0}
                            </strong>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>
          )}

          {/* 5. Activity & Comments Tab */}
          {activeTab === 'activity' && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Activity Audit Feed */}
              <section className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
                <div className="px-6 py-4 border-b border-slate-200 flex items-center gap-2">
                  <Activity className="w-4 h-4 text-indigo-600" />
                  <h3 className="text-base font-semibold text-slate-900">
                    Project Audit Feed
                  </h3>
                </div>
                {logs.length === 0 ? (
                  <div className="p-8 text-center text-sm text-slate-500">
                    No activity recorded yet.
                  </div>
                ) : (
                  <div className="divide-y divide-slate-100 max-h-[520px] overflow-y-auto">
                    {logs.map((entry) => (
                      <div key={entry._id} className="px-6 py-3.5 text-sm">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-medium text-slate-900">
                            {entry.actorId?.name || 'System'}
                          </span>
                          <span className="text-xs text-slate-400">
                            {new Date(entry.createdAt).toLocaleString()}
                          </span>
                        </div>
                        <p className="text-xs text-slate-600 mt-0.5">
                          <span className="font-mono text-indigo-700">{entry.action}</span>{' '}
                          on <span className="capitalize">{entry.entityType}</span>
                        </p>
                      </div>
                    ))}
                  </div>
                )}
              </section>

              {/* Entity Comments Box */}
              <section className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden flex flex-col">
                <div className="px-6 py-4 border-b border-slate-200 flex items-center gap-2">
                  <MessageSquare className="w-4 h-4 text-indigo-600" />
                  <h3 className="text-base font-semibold text-slate-900">
                    Entity Comments
                  </h3>
                </div>

                <div className="px-6 py-3 bg-slate-50 border-b border-slate-200 grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <select
                    aria-label="Entity type"
                    value={commentTarget.entityType}
                    onChange={(e) =>
                      setCommentTarget({ entityType: e.target.value, entityId: '' })
                    }
                    className="px-3 py-2 rounded-lg border border-slate-300 bg-white text-xs font-medium text-slate-700"
                  >
                    <option value="task">Task</option>
                    <option value="bug">Bug</option>
                    <option value="release">Release</option>
                  </select>
                  <select
                    aria-label="Target entity"
                    value={selectedCommentEntityId}
                    onChange={(e) =>
                      setCommentTarget((prev) => ({ ...prev, entityId: e.target.value }))
                    }
                    className="px-3 py-2 rounded-lg border border-slate-300 bg-white text-xs font-medium text-slate-700"
                  >
                    {entityOptions.length === 0 ? (
                      <option value="">No items available</option>
                    ) : (
                      entityOptions.map((opt) => (
                        <option key={opt.id} value={opt.id}>
                          {opt.label}
                        </option>
                      ))
                    )}
                  </select>
                </div>

                <div className="flex-1 p-6 space-y-3 max-h-[340px] overflow-y-auto">
                  {!selectedCommentEntityId ? (
                    <p className="text-sm text-slate-500 text-center py-6">
                      Select a task, bug, or release to view comments.
                    </p>
                  ) : commentsLoading ? (
                    <p className="text-sm text-slate-500 text-center py-6">
                      Loading comments...
                    </p>
                  ) : comments.length === 0 ? (
                    <p className="text-sm text-slate-500 text-center py-6">
                      No comments yet on this item.
                    </p>
                  ) : (
                    comments.map((c) => (
                      <div
                        key={c._id}
                        className="p-3.5 rounded-xl bg-slate-50 border border-slate-200"
                      >
                        <div className="flex items-center justify-between gap-2 mb-1">
                          <div className="flex items-center gap-2">
                            <span className="text-xs font-semibold text-slate-900">
                              {c.authorId?.name || 'User'}
                            </span>
                            {c.authorId?.role && <RoleBadge role={c.authorId.role} />}
                          </div>
                          <span className="text-[11px] text-slate-400">
                            {new Date(c.createdAt).toLocaleString()}
                          </span>
                        </div>
                        <p className="text-sm text-slate-700">{c.body}</p>
                      </div>
                    ))
                  )}
                </div>

                <form
                  onSubmit={handleAddComment}
                  className="p-4 border-t border-slate-200 flex gap-2"
                >
                  <input
                    type="text"
                    required
                    disabled={!selectedCommentEntityId || submitting}
                    maxLength={2000}
                    value={commentBody}
                    onChange={(e) => setCommentBody(e.target.value)}
                    placeholder="Write a comment..."
                    className="flex-1 px-3.5 py-2 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                  <button
                    type="submit"
                    disabled={!selectedCommentEntityId || submitting}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white text-sm font-semibold cursor-pointer"
                  >
                    <Send className="w-4 h-4" />
                    <span>Post</span>
                  </button>
                </form>
              </section>
            </div>
          )}
        </>
      )}

      {/* New Task Modal */}
      <Modal
        isOpen={taskModalOpen}
        onClose={() => setTaskModalOpen(false)}
        title="Create New Task"
      >
        {modalError && (
          <div className="mb-4 p-3 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 text-sm">
            {modalError}
          </div>
        )}
        <form onSubmit={handleCreateTask} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Title</label>
            <input
              type="text"
              required
              minLength={3}
              maxLength={160}
              value={taskForm.title}
              onChange={(e) => setTaskForm((p) => ({ ...p, title: e.target.value }))}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Description
            </label>
            <textarea
              rows={3}
              maxLength={3000}
              value={taskForm.description}
              onChange={(e) =>
                setTaskForm((p) => ({ ...p, description: e.target.value }))
              }
              className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                Assign To (Team Member)
              </label>
              <select
                value={taskForm.assignedTo}
                onChange={(e) =>
                  setTaskForm((p) => ({ ...p, assignedTo: e.target.value }))
                }
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm bg-white"
              >
                <option value="">Unassigned</option>
                {(project?.teamMembers || []).map((m) => (
                  <option key={m._id} value={m._id}>
                    {m.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                Priority
              </label>
              <select
                value={taskForm.priority}
                onChange={(e) => setTaskForm((p) => ({ ...p, priority: e.target.value }))}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm bg-white"
              >
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
                <option value="critical">Critical</option>
              </select>
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                Due Date
              </label>
              <input
                type="date"
                required
                value={taskForm.dueDate}
                onChange={(e) => setTaskForm((p) => ({ ...p, dueDate: e.target.value }))}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                Estimated Hours
              </label>
              <input
                type="number"
                min={0.5}
                max={200}
                step={0.5}
                value={taskForm.estimatedHours}
                onChange={(e) =>
                  setTaskForm((p) => ({ ...p, estimatedHours: e.target.value }))
                }
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
              />
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setTaskModalOpen(false)}
              className="px-4 py-2 rounded-lg text-sm font-medium text-slate-700 bg-slate-100 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-4 py-2 rounded-lg text-sm font-semibold text-white bg-indigo-600 hover:bg-indigo-700 cursor-pointer"
            >
              {submitting ? 'Saving...' : 'Create Task'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Report Bug Modal */}
      <Modal
        isOpen={bugModalOpen}
        onClose={() => setBugModalOpen(false)}
        title="Report Bug"
      >
        {modalError && (
          <div className="mb-4 p-3 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 text-sm">
            {modalError}
          </div>
        )}
        <form onSubmit={handleCreateBug} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Title</label>
            <input
              type="text"
              required
              minLength={3}
              maxLength={160}
              value={bugForm.title}
              onChange={(e) => setBugForm((p) => ({ ...p, title: e.target.value }))}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Description
            </label>
            <textarea
              required
              rows={3}
              maxLength={3000}
              value={bugForm.description}
              onChange={(e) => setBugForm((p) => ({ ...p, description: e.target.value }))}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                Severity
              </label>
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
                Linked Task
              </label>
              <select
                value={bugForm.linkedTaskId}
                onChange={(e) =>
                  setBugForm((p) => ({ ...p, linkedTaskId: e.target.value }))
                }
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm bg-white"
              >
                <option value="">None</option>
                {tasks.map((t) => (
                  <option key={t._id} value={t._id}>
                    {t.ticketKey ? `${t.ticketKey} — ` : ''}{t.title}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                Assign To
              </label>
              <select
                value={bugForm.assignedTo}
                onChange={(e) =>
                  setBugForm((p) => ({ ...p, assignedTo: e.target.value }))
                }
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm bg-white"
              >
                <option value="">Unassigned</option>
                {(project?.teamMembers || []).map((m) => (
                  <option key={m._id} value={m._id}>
                    {m.name}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setBugModalOpen(false)}
              className="px-4 py-2 rounded-lg text-sm font-medium text-slate-700 bg-slate-100 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-4 py-2 rounded-lg text-sm font-semibold text-white bg-indigo-600 hover:bg-indigo-700 cursor-pointer"
            >
              {submitting ? 'Submitting...' : 'Report Bug'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Reopen Bug Modal */}
      <Modal
        isOpen={Boolean(reopenTarget)}
        onClose={() => setReopenTarget(null)}
        title={`Reopen Bug: ${reopenTarget?.title || ''}`}
      >
        {modalError && (
          <div className="mb-4 p-3 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 text-sm">
            {modalError}
          </div>
        )}
        <form onSubmit={handleReopenBug} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Reason for Reopening
            </label>
            <textarea
              required
              rows={3}
              maxLength={500}
              value={reopenReason}
              onChange={(e) => setReopenReason(e.target.value)}
              placeholder="Explain why this bug failed verification..."
              className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
            />
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setReopenTarget(null)}
              className="px-4 py-2 rounded-lg text-sm font-medium text-slate-700 bg-slate-100 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-4 py-2 rounded-lg text-sm font-semibold text-white bg-orange-600 hover:bg-orange-700 cursor-pointer"
            >
              {submitting ? 'Reopening...' : 'Confirm Reopen'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Request Code Review Modal */}
      <Modal
        isOpen={reviewModalOpen}
        onClose={() => setReviewModalOpen(false)}
        title="Request Code Review"
      >
        {modalError && (
          <div className="mb-4 p-3 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 text-sm">
            {modalError}
          </div>
        )}
        <form onSubmit={handleCreateReview} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Task</label>
            <select
              required
              value={reviewForm.taskId}
              onChange={(e) => setReviewForm((p) => ({ ...p, taskId: e.target.value }))}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm bg-white"
            >
              {tasks.map((t) => (
                <option key={t._id} value={t._id}>
                  {t.title}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Reviewer (Excluding Self)
            </label>
            <select
              required
              value={reviewForm.reviewerId}
              onChange={(e) =>
                setReviewForm((p) => ({ ...p, reviewerId: e.target.value }))
              }
              className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm bg-white"
            >
              {reviewerCandidates.map((c) => (
                <option key={c._id} value={c._id}>
                  {c.name} ({c.role})
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Pull Request URL
            </label>
            <input
              type="url"
              required
              value={reviewForm.prLink}
              onChange={(e) => setReviewForm((p) => ({ ...p, prLink: e.target.value }))}
              placeholder="https://github.com/org/repo/pull/12"
              className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Summary
            </label>
            <textarea
              rows={3}
              maxLength={1000}
              value={reviewForm.summary}
              onChange={(e) => setReviewForm((p) => ({ ...p, summary: e.target.value }))}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
            />
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setReviewModalOpen(false)}
              className="px-4 py-2 rounded-lg text-sm font-medium text-slate-700 bg-slate-100 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-4 py-2 rounded-lg text-sm font-semibold text-white bg-indigo-600 hover:bg-indigo-700 cursor-pointer"
            >
              {submitting ? 'Submitting...' : 'Submit Request'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Review Decision Modal */}
      <Modal
        isOpen={Boolean(decisionTarget)}
        onClose={() => setDecisionTarget(null)}
        title="Submit Review Decision"
      >
        {modalError && (
          <div className="mb-4 p-3 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 text-sm">
            {modalError}
          </div>
        )}
        <form onSubmit={handleSubmitDecision} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Decision
            </label>
            <select
              value={decisionForm.status}
              onChange={(e) =>
                setDecisionForm((p) => ({ ...p, status: e.target.value }))
              }
              className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm bg-white"
            >
              <option value="approved">Approve</option>
              <option value="changes_requested">Request Changes</option>
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Review Notes
            </label>
            <textarea
              rows={3}
              maxLength={1500}
              value={decisionForm.reviewNotes}
              onChange={(e) =>
                setDecisionForm((p) => ({ ...p, reviewNotes: e.target.value }))
              }
              className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
            />
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setDecisionTarget(null)}
              className="px-4 py-2 rounded-lg text-sm font-medium text-slate-700 bg-slate-100 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-4 py-2 rounded-lg text-sm font-semibold text-white bg-indigo-600 hover:bg-indigo-700 cursor-pointer"
            >
              {submitting ? 'Saving...' : 'Submit Decision'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Resubmit Review Modal */}
      <Modal
        isOpen={Boolean(resubmitTarget)}
        onClose={() => setResubmitTarget(null)}
        title="Resubmit Code Review"
      >
        {modalError && (
          <div className="mb-4 p-3 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 text-sm">
            {modalError}
          </div>
        )}
        <form onSubmit={handleResubmitReview} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Pull Request URL
            </label>
            <input
              type="url"
              required
              value={resubmitForm.prLink}
              onChange={(e) =>
                setResubmitForm((p) => ({ ...p, prLink: e.target.value }))
              }
              className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Updated Summary
            </label>
            <textarea
              rows={3}
              maxLength={1000}
              value={resubmitForm.summary}
              onChange={(e) =>
                setResubmitForm((p) => ({ ...p, summary: e.target.value }))
              }
              className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
            />
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setResubmitTarget(null)}
              className="px-4 py-2 rounded-lg text-sm font-medium text-slate-700 bg-slate-100 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-4 py-2 rounded-lg text-sm font-semibold text-white bg-indigo-600 hover:bg-indigo-700 cursor-pointer"
            >
              {submitting ? 'Resubmitting...' : 'Resubmit'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Create Release Modal */}
      <Modal
        isOpen={releaseModalOpen}
        onClose={() => setReleaseModalOpen(false)}
        title="Create Release"
      >
        {modalError && (
          <div className="mb-4 p-3 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 text-sm">
            {modalError}
          </div>
        )}
        <form onSubmit={handleCreateRelease} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                Version
              </label>
              <input
                type="text"
                required
                maxLength={30}
                value={releaseForm.version}
                onChange={(e) =>
                  setReleaseForm((p) => ({ ...p, version: e.target.value }))
                }
                placeholder="v1.0.0"
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm font-mono"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                Target Date
              </label>
              <input
                type="date"
                required
                value={releaseForm.targetDate}
                onChange={(e) =>
                  setReleaseForm((p) => ({ ...p, targetDate: e.target.value }))
                }
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
              />
            </div>
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Title</label>
            <input
              type="text"
              required
              maxLength={140}
              value={releaseForm.title}
              onChange={(e) => setReleaseForm((p) => ({ ...p, title: e.target.value }))}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Release Notes
            </label>
            <textarea
              rows={3}
              maxLength={3000}
              value={releaseForm.releaseNotes}
              onChange={(e) =>
                setReleaseForm((p) => ({ ...p, releaseNotes: e.target.value }))
              }
              className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
            />
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setReleaseModalOpen(false)}
              className="px-4 py-2 rounded-lg text-sm font-medium text-slate-700 bg-slate-100 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-4 py-2 rounded-lg text-sm font-semibold text-white bg-indigo-600 hover:bg-indigo-700 cursor-pointer"
            >
              {submitting ? 'Creating...' : 'Create Release'}
            </button>
          </div>
        </form>
      </Modal>
      <Modal
        isOpen={Boolean(blockTarget)}
        onClose={() => setBlockTarget(null)}
        title={blockTarget?.isBlocked ? 'Unblock Task' : 'Flag Task Blocker'}
      >
        {modalError && (
          <div className="mb-3 p-3 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 text-sm">{modalError}</div>
        )}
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
