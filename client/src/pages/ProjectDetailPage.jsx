import { useCallback, useEffect, useLayoutEffect, useMemo, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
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
import EmptyState from '../onboarding/EmptyState';
import InfoTip from '../onboarding/InfoTip';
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
const PAGE_SIZE = 25;

function createInitialFilters(searchParams) {
  return {
    task: {
      q: searchParams.get('q') || '',
      status: searchParams.get('status') || '',
      priority: searchParams.get('priority') || '',
      assignee: searchParams.get('assignee') || '',
      overdue: searchParams.get('overdue') === 'true',
      blocked: searchParams.get('blocked') === 'true',
      stalled: searchParams.get('stalled') === 'true'
    },
    bug: {
      q: searchParams.get('bugQ') || '',
      status: searchParams.get('bugStatus') || '',
      severity: searchParams.get('severity') || '',
      reopenedOnly: searchParams.get('reopenedOnly') === 'true'
    }
  };
}

function PaginationControls({ page, total, onChange }) {
  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  if (pages <= 1) return null;
  return (
    <div className="flex items-center justify-between border-t border-slate-200 px-5 py-3 text-xs">
      <span className="text-slate-500">
        Showing {(page - 1) * PAGE_SIZE + 1}–{Math.min(page * PAGE_SIZE, total)} of {total}
      </span>
      <div className="flex gap-2">
        <button type="button" disabled={page <= 1} onClick={() => onChange(page - 1)} className="px-3 py-1.5 rounded-lg border border-slate-200 disabled:opacity-40">Previous</button>
        <span className="self-center text-slate-600">Page {page} of {pages}</span>
        <button type="button" disabled={page >= pages} onClick={() => onChange(page + 1)} className="px-3 py-1.5 rounded-lg border border-slate-200 disabled:opacity-40">Next</button>
      </div>
    </div>
  );
}

function describeBlocker(blocker) {
  if (blocker.type === 'criteria') {
    return `Acceptance criteria (${blocker.unmetCount} unmet): ${blocker.unmet.join(', ')}`;
  }
  return `${blocker.ticketKey || blocker.type} — ${blocker.title} (${blocker.status})`;
}

function idMatches(a, b) {
  return Boolean(a && b && String(a._id || a) === String(b._id || b));
}

export default function ProjectDetailPage() {
  const { id: projectId } = useParams();
  const { user } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();

  const [activeTab, setActiveTab] = useState(() => TABS.some((tab) => tab.id === searchParams.get('tab')) ? searchParams.get('tab') : 'tasks');
  const [project, setProject] = useState(null);
  const [tasks, setTasks] = useState([]);
  const [taskOptions, setTaskOptions] = useState([]);
  const [bugs, setBugs] = useState([]);
  const initialFilters = createInitialFilters(searchParams);
  const [taskFilters, setTaskFilters] = useState(initialFilters.task);
  const [bugFilters, setBugFilters] = useState(initialFilters.bug);
  const [taskSearchDraft, setTaskSearchDraft] = useState(initialFilters.task.q);
  const [bugSearchDraft, setBugSearchDraft] = useState(initialFilters.bug.q);
  const [taskPage, setTaskPage] = useState(() => Math.max(1, Number(searchParams.get('page')) || 1));
  const [bugPage, setBugPage] = useState(() => Math.max(1, Number(searchParams.get('bugPage')) || 1));
  const [taskTotal, setTaskTotal] = useState(0);
  const [bugTotal, setBugTotal] = useState(0);
  const [tasksLoading, setTasksLoading] = useState(false);
  const [bugsLoading, setBugsLoading] = useState(false);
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
    dueDate: '',
    acceptanceCriteriaText: ''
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
  const [criteriaTask, setCriteriaTask] = useState(null);
  const [criterionDraft, setCriterionDraft] = useState('');
  const [editingCriterionId, setEditingCriterionId] = useState('');
  const [editingCriterionText, setEditingCriterionText] = useState('');
  const [criteriaError, setCriteriaError] = useState('');
  const [criteriaBusyId, setCriteriaBusyId] = useState('');

  useLayoutEffect(() => {
    const incoming = createInitialFilters(searchParams);
    setActiveTab((current) => {
      const requested = searchParams.get('tab') || 'tasks';
      return TABS.some((tab) => tab.id === requested) && current !== requested
        ? requested
        : current;
    });
    setTaskFilters((current) => (
      Object.keys(incoming.task).every((key) => current[key] === incoming.task[key])
        ? current
        : incoming.task
    ));
    setBugFilters((current) => (
      Object.keys(incoming.bug).every((key) => current[key] === incoming.bug[key])
        ? current
        : incoming.bug
    ));
    setTaskSearchDraft((current) => current === incoming.task.q ? current : incoming.task.q);
    setBugSearchDraft((current) => current === incoming.bug.q ? current : incoming.bug.q);
    const nextTaskPage = Math.max(1, Number(searchParams.get('page')) || 1);
    const nextBugPage = Math.max(1, Number(searchParams.get('bugPage')) || 1);
    setTaskPage((current) => current === nextTaskPage ? current : nextTaskPage);
    setBugPage((current) => current === nextBugPage ? current : nextBugPage);
  }, [searchParams]);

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
        const [projRes, taskOptionsRes, revRes, relRes, logRes] = await Promise.all([
          api.get(`/projects/${projectId}`),
          api.get(`/tasks?projectId=${projectId}`),
          api.get(`/reviews?projectId=${projectId}`),
          api.get(`/releases?projectId=${projectId}`),
          api.get(`/activity-logs/project/${projectId}`)
        ]);
        if (active) {
          setProject(projRes.data.project);
          setTaskOptions(taskOptionsRes.data?.tasks || []);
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

  useEffect(() => {
    const timer = setTimeout(() => {
      if (taskFilters.q !== taskSearchDraft) {
        setTaskFilters((previous) => ({ ...previous, q: taskSearchDraft }));
        setTaskPage(1);
      }
    }, 300);
    return () => clearTimeout(timer);
  }, [taskSearchDraft]);

  useEffect(() => {
    const timer = setTimeout(() => {
      if (bugFilters.q !== bugSearchDraft) {
        setBugFilters((previous) => ({ ...previous, q: bugSearchDraft }));
        setBugPage(1);
      }
    }, 300);
    return () => clearTimeout(timer);
  }, [bugSearchDraft]);

  useEffect(() => {
    let active = true;
    async function loadTasks() {
      setTasksLoading(true);
      try {
        const params = {
          projectId,
          page: taskPage,
          limit: PAGE_SIZE
        };
        Object.entries(taskFilters).forEach(([key, value]) => {
          if (typeof value === 'boolean' ? value : Boolean(value)) params[key] = value;
        });
        const response = await api.get('/tasks', { params });
        if (active) {
          setTasks(response.data?.tasks || []);
          setTaskTotal(Number(response.headers['x-total-count'] || response.data?.count || 0));
        }
      } catch (err) {
        if (active) setError(parseApiError(err, 'Failed to load tasks.').message);
      } finally {
        if (active) setTasksLoading(false);
      }
    }
    loadTasks();
    return () => { active = false; };
  }, [projectId, taskFilters, taskPage]);

  useEffect(() => {
    let active = true;
    async function loadBugs() {
      setBugsLoading(true);
      try {
        const params = {
          projectId,
          page: bugPage,
          limit: PAGE_SIZE
        };
        Object.entries(bugFilters).forEach(([key, value]) => {
          if (typeof value === 'boolean' ? value : Boolean(value)) {
            params[key === 'q' ? 'q' : key] = value;
          }
        });
        const response = await api.get('/bugs', { params });
        if (active) {
          setBugs(response.data?.bugs || []);
          setBugTotal(Number(response.headers['x-total-count'] || response.data?.count || 0));
        }
      } catch (err) {
        if (active) setError(parseApiError(err, 'Failed to load bugs.').message);
      } finally {
        if (active) setBugsLoading(false);
      }
    }
    loadBugs();
    return () => { active = false; };
  }, [projectId, bugFilters, bugPage]);

  useEffect(() => {
    const next = new URLSearchParams();
    if (activeTab !== 'tasks') next.set('tab', activeTab);
    Object.entries(taskFilters).forEach(([key, value]) => {
      if (typeof value === 'boolean' ? value : Boolean(value)) next.set(key, String(value));
    });
    Object.entries(bugFilters).forEach(([key, value]) => {
      if (typeof value === 'boolean' ? value : Boolean(value)) {
        next.set(key === 'q' ? 'bugQ' : key === 'status' ? 'bugStatus' : key, String(value));
      }
    });
    if (taskPage > 1) next.set('page', String(taskPage));
    if (bugPage > 1) next.set('bugPage', String(bugPage));
    if (next.toString() !== searchParams.toString()) {
      setSearchParams(next, { replace: true });
    }
  }, [activeTab, taskFilters, bugFilters, taskPage, bugPage, searchParams, setSearchParams]);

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
      return taskOptions.map((t) => ({ id: t._id, label: t.title }));
    }
    if (commentTarget.entityType === 'bug') {
      return bugs.map((b) => ({ id: b._id, label: b.title }));
    }
    return releases.map((r) => ({ id: r._id, label: `${r.version} — ${r.title}` }));
  }, [commentTarget.entityType, taskOptions, bugs, releases]);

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
  function syncUpdatedTask(task) {
    setTasks((previous) => previous.map((item) => item._id === task._id ? task : item));
    setTaskOptions((previous) => previous.map((item) => item._id === task._id ? task : item));
    setCriteriaTask(task);
  }

  async function handleAddCriterion(event) {
    event.preventDefault();
    if (!criteriaTask || !criterionDraft.trim()) return;
    setCriteriaError('');
    setCriteriaBusyId('new');
    try {
      const response = await api.post(`/tasks/${criteriaTask._id}/criteria`, {
        text: criterionDraft.trim()
      });
      syncUpdatedTask(response.data.task);
      setCriterionDraft('');
      refreshLogs();
    } catch (err) {
      setCriteriaError(parseApiError(err, 'Failed to add acceptance criterion.').message);
    } finally {
      setCriteriaBusyId('');
    }
  }

  async function handleUpdateCriterion(criterionId, updates) {
    if (!criteriaTask) return;
    setCriteriaError('');
    setCriteriaBusyId(criterionId);
    try {
      const response = await api.patch(
        `/tasks/${criteriaTask._id}/criteria/${criterionId}`,
        updates
      );
      syncUpdatedTask(response.data.task);
      setEditingCriterionId('');
      setEditingCriterionText('');
      refreshLogs();
    } catch (err) {
      setCriteriaError(parseApiError(err, 'Failed to update acceptance criterion.').message);
    } finally {
      setCriteriaBusyId('');
    }
  }

  async function handleDeleteCriterion(criterionId) {
    if (!criteriaTask) return;
    setCriteriaError('');
    setCriteriaBusyId(criterionId);
    try {
      const response = await api.delete(
        `/tasks/${criteriaTask._id}/criteria/${criterionId}`
      );
      syncUpdatedTask(response.data.task);
      refreshLogs();
    } catch (err) {
      setCriteriaError(parseApiError(err, 'Failed to remove acceptance criterion.').message);
    } finally {
      setCriteriaBusyId('');
    }
  }

  async function handleCreateTask(event) {
    event.preventDefault();
    setModalError('');
    const acceptanceCriteria = taskForm.acceptanceCriteriaText
      .split(/\r?\n/)
      .map((text) => text.trim())
      .filter(Boolean);
    if (acceptanceCriteria.length > 20 || acceptanceCriteria.some((text) => text.length > 300)) {
      setModalError('Enter no more than 20 acceptance criteria, with at most 300 characters each.');
      return;
    }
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
        dueDate: taskForm.dueDate,
        acceptanceCriteria: acceptanceCriteria.map((text) => ({ text }))
      });
      setTasks((prev) => [res.data.task, ...prev]);
      setTaskOptions((prev) => [res.data.task, ...prev]);
      setTaskTotal((previous) => previous + 1);
      setTaskForm({
        title: '',
        description: '',
        assignedTo: '',
        priority: 'medium',
        status: 'todo',
        estimatedHours: 4,
        dueDate: '',
        acceptanceCriteriaText: ''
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
      setTaskOptions((prev) => prev.map((t) => (t._id === taskId ? res.data.task : t)));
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
      setTaskOptions((prev) => prev.map((task) => (task._id === blockTarget._id ? res.data.task : task)));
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
      setBugTotal((previous) => previous + 1);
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
          <section
            data-tour="project-overview"
            className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs mb-6"
          >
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
          <div
            data-tour="project-tabs"
            className="flex flex-wrap gap-2 mb-6 border-b border-slate-200 pb-3"
          >
            {TABS.map((tab) => {
              const Icon = tab.icon;
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  data-tour={
                    tab.id === 'bugs' ? 'project-bugs-tab' :
                      tab.id === 'releases' ? 'project-releases-tab' :
                        tab.id === 'activity' ? 'project-activity-tab' : undefined
                  }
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
                  Tasks ({taskTotal})
                </h3>
                {isAdminOrManager && (
                  <button
                    data-tour="project-new-task"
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
              <div data-tour="project-task-filters" className="p-4 border-b border-slate-200 bg-slate-50/60 space-y-3">
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2">
                  <input
                    type="search"
                    aria-label="Search tasks"
                    maxLength={100}
                    value={taskSearchDraft}
                    onChange={(event) => setTaskSearchDraft(event.target.value)}
                    placeholder="Search title or ticket key..."
                    className="px-3 py-2 rounded-lg border border-slate-300 bg-white text-sm"
                  />
                  <select aria-label="Filter tasks by status" value={taskFilters.status} onChange={(event) => { setTaskFilters((prev) => ({ ...prev, status: event.target.value })); setTaskPage(1); }} className="px-3 py-2 rounded-lg border border-slate-300 bg-white text-sm">
                    <option value="">All statuses</option>
                    {TASK_STATUSES.map((status) => <option key={status} value={status}>{status.replace(/_/g, ' ')}</option>)}
                  </select>
                  <select aria-label="Filter tasks by priority" value={taskFilters.priority} onChange={(event) => { setTaskFilters((prev) => ({ ...prev, priority: event.target.value })); setTaskPage(1); }} className="px-3 py-2 rounded-lg border border-slate-300 bg-white text-sm">
                    <option value="">All priorities</option>
                    {['low', 'medium', 'high', 'critical'].map((priority) => <option key={priority} value={priority}>{priority}</option>)}
                  </select>
                  <select aria-label="Filter tasks by assignee" value={taskFilters.assignee} onChange={(event) => { setTaskFilters((prev) => ({ ...prev, assignee: event.target.value })); setTaskPage(1); }} className="px-3 py-2 rounded-lg border border-slate-300 bg-white text-sm">
                    <option value="">All assignees</option>
                    {(project?.teamMembers || []).map((member) => <option key={member._id} value={member._id}>{member.name}</option>)}
                  </select>
                </div>
                <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-slate-600">
                  {[
                    ['overdue', 'Overdue'],
                    ['blocked', 'Blocked'],
                    ['stalled', 'Stalled']
                  ].map(([key, label]) => (
                    <label key={key} className="inline-flex items-center gap-1.5">
                      <input type="checkbox" checked={taskFilters[key]} onChange={(event) => { setTaskFilters((prev) => ({ ...prev, [key]: event.target.checked })); setTaskPage(1); }} />
                      {label}
                    </label>
                  ))}
                  <button type="button" onClick={() => { setTaskSearchDraft(''); setTaskFilters({ q: '', status: '', priority: '', assignee: '', overdue: false, blocked: false, stalled: false }); setTaskPage(1); }} className="ml-auto text-indigo-700 font-semibold">Clear</button>
                  <span>{tasksLoading ? 'Loading…' : `${taskTotal} result${taskTotal === 1 ? '' : 's'}`}</span>
                </div>
              </div>
              {tasksLoading ? (
                <div className="p-8 text-center text-sm text-slate-500">Loading tasks...</div>
              ) : tasks.length === 0 ? (
                <EmptyState
                  message={taskTotal === 0 ? 'No tasks match these filters.' : 'There are no tasks on this page.'}
                  primaryAction={{
                    label: 'Clear filters',
                    onClick: () => {
                      setTaskSearchDraft('');
                      setTaskFilters({ q: '', status: '', priority: '', assignee: '', overdue: false, blocked: false, stalled: false });
                      setTaskPage(1);
                    }
                  }}
                />
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="border-b border-slate-200 text-xs font-semibold uppercase text-slate-500 bg-slate-50/70">
                        <th className="px-6 py-3">Task</th>
                        <th className="px-6 py-3">Assignee</th>
                        <th className="px-6 py-3">Priority</th>
                        <th className="px-6 py-3">Due</th>
                        <th className="px-6 py-3">
                          <span className="inline-flex items-center gap-1">
                            Status
                            <InfoTip termId="Definition-of-Done guard" />
                          </span>
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200 text-sm">
                      {tasks.map((task, index) => {
                        const canUpdateStatus =
                          isAdminOrManager ||
                          (user?.role === 'developer' &&
                            idMatches(task.assignedTo, user._id));
                        return (
                          <tr key={task._id} className="hover:bg-slate-50/70">
                            <td className="px-6 py-3.5">
                              <div className="font-medium text-slate-900 flex items-center gap-2">
                                <span data-tour="project-ticket-key">
                                  <TicketKeyBadge ticketKey={task.ticketKey} />
                                </span>
                                <button type="button" onClick={() => { setCriteriaTask(task); setCriteriaError(''); }} className="text-left hover:text-indigo-700">{task.title}</button>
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
                              {task.criteriaProgress?.total > 0 && (
                                <p className="text-[11px] text-slate-500 mt-1">
                                  Acceptance criteria: {task.criteriaProgress.completed}/{task.criteriaProgress.total}
                                  <InfoTip termId="Acceptance criteria" />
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
                                  data-tour="project-task-status"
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
                              {(task.isBlocked || task.status !== 'done') &&
                                (isAdminOrManager || (user?.role === 'developer' && idMatches(task.assignedTo, user._id))) && (
                                  <span className="ml-2 inline-flex items-center gap-1">
                                    <button
                                      data-tour="project-flag-blocker"
                                      type="button"
                                      onClick={() => {
                                        setBlockReason(task.blockedReason || '');
                                        setBlockTarget(task);
                                      }}
                                      className="px-2 py-1 rounded-lg border border-slate-200 text-[11px] text-slate-600"
                                    >
                                      {task.isBlocked ? 'Unblock' : 'Flag Blocker'}
                                    </button>
                                    {!task.isBlocked && (
                                      <InfoTip
                                        termId="Flag blocker"
                                        showHint={index === tasks.findIndex((item) =>
                                          !item.isBlocked &&
                                          item.status !== 'done' &&
                                          (isAdminOrManager || (user?.role === 'developer' && idMatches(item.assignedTo, user._id)))
                                        )}
                                      />
                                    )}
                                  </span>
                                )}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
              <PaginationControls page={taskPage} total={taskTotal} onChange={setTaskPage} />
            </section>
          )}

          {/* 2. Bugs Tab */}
          {activeTab === 'bugs' && (
            <section className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
              <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
                <h3 className="text-base font-semibold text-slate-900">
                  Bugs & Regressions ({bugTotal})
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
              <div className="p-4 border-b border-slate-200 bg-slate-50/60 space-y-3">
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2">
                  <input type="search" aria-label="Search bugs" maxLength={100} value={bugSearchDraft} onChange={(event) => setBugSearchDraft(event.target.value)} placeholder="Search title or ticket key..." className="px-3 py-2 rounded-lg border border-slate-300 bg-white text-sm" />
                  <select aria-label="Filter bugs by status" value={bugFilters.status} onChange={(event) => { setBugFilters((prev) => ({ ...prev, status: event.target.value })); setBugPage(1); }} className="px-3 py-2 rounded-lg border border-slate-300 bg-white text-sm">
                    <option value="">All statuses</option>
                    {['open', 'in_progress', 'resolved', 'closed', 'reopened'].map((status) => <option key={status} value={status}>{status.replace(/_/g, ' ')}</option>)}
                  </select>
                  <select aria-label="Filter bugs by severity" value={bugFilters.severity} onChange={(event) => { setBugFilters((prev) => ({ ...prev, severity: event.target.value })); setBugPage(1); }} className="px-3 py-2 rounded-lg border border-slate-300 bg-white text-sm">
                    <option value="">All severities</option>
                    {['low', 'medium', 'high', 'critical'].map((severity) => <option key={severity} value={severity}>{severity}</option>)}
                  </select>
                  <label className="inline-flex items-center gap-2 px-3 py-2 rounded-lg border border-slate-300 bg-white text-sm text-slate-700">
                    <input type="checkbox" checked={bugFilters.reopenedOnly} onChange={(event) => { setBugFilters((prev) => ({ ...prev, reopenedOnly: event.target.checked })); setBugPage(1); }} />
                    Reopened only
                  </label>
                </div>
                <div className="flex items-center justify-between text-xs text-slate-600">
                  <span>{bugsLoading ? 'Loading…' : `${bugTotal} result${bugTotal === 1 ? '' : 's'}`}</span>
                  <button type="button" onClick={() => { setBugSearchDraft(''); setBugFilters({ q: '', status: '', severity: '', reopenedOnly: false }); setBugPage(1); }} className="text-indigo-700 font-semibold">Clear</button>
                </div>
              </div>
              {bugsLoading ? (
                <div className="p-8 text-center text-sm text-slate-500">Loading bugs...</div>
              ) : bugs.length === 0 ? (
                <EmptyState
                  message="No bugs match these filters."
                  primaryAction={{
                    label: 'Clear filters',
                    onClick: () => {
                      setBugSearchDraft('');
                      setBugFilters({ q: '', status: '', severity: '', reopenedOnly: false });
                      setBugPage(1);
                    }
                  }}
                />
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
                            <span data-tour="project-ticket-key">
                              <TicketKeyBadge ticketKey={bug.ticketKey} />
                            </span>
                            <PriorityBadge severity={bug.severity} />
                            <StatusBadge status={bug.status} />
                            {bug.reopenCount > 0 && (
                              <>
                                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-orange-100 text-orange-800 border border-orange-200">
                                  <RotateCcw className="w-3 h-3" />
                                  Reopened ×{bug.reopenCount}
                                </span>
                                <InfoTip termId="Reopen count" />
                              </>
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
                            <span className="inline-flex items-center gap-1">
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
                              <InfoTip termId="Reopen bug" showHint />
                            </span>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
              <PaginationControls page={bugPage} total={bugTotal} onChange={setBugPage} />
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
                <EmptyState message="No code reviews have been submitted for this project yet." />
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
                              <span className="inline-flex items-center gap-1">
                                <span className="text-xs px-2 py-0.5 rounded-full bg-slate-100 text-slate-700 font-medium">
                                  Turnaround: {review.turnaroundHours}h
                                </span>
                                <InfoTip termId="Review turnaround" />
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
                <EmptyState
                  message={isAdminOrManager ? 'No releases are planned for this project yet.' : 'The project team has not planned a release yet.'}
                  primaryAction={isAdminOrManager ? {
                    label: 'Create release',
                    onClick: () => {
                      setModalError('');
                      setReleaseModalOpen(true);
                    }
                  } : undefined}
                />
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
                            <span className="inline-flex items-center gap-1 text-slate-500">
                              Readiness
                              <InfoTip termId="Release readiness" />
                            </span>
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
                  <EmptyState message="No project activity has been recorded yet." />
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
                    <EmptyState message="Select a task, bug, or release to view its comments." />
                  ) : commentsLoading ? (
                    <p className="text-sm text-slate-500 text-center py-6">
                      Loading comments...
                    </p>
                  ) : comments.length === 0 ? (
                    <EmptyState message="No comments yet on this item. Start the discussion with a comment below." />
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
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Acceptance Criteria (one per line, up to 20)
            </label>
            <textarea
              rows={3}
              maxLength={6000}
              value={taskForm.acceptanceCriteriaText}
              onChange={(e) => setTaskForm((p) => ({ ...p, acceptanceCriteriaText: e.target.value }))}
              placeholder="Each line becomes a checklist item"
              className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
            />
            <p className="mt-1 text-xs text-slate-500">Each item can contain up to 300 characters.</p>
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
                {taskOptions.map((t) => (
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
              {taskOptions.map((t) => (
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
      <Modal
        isOpen={Boolean(criteriaTask)}
        onClose={() => {
          setCriteriaTask(null);
          setCriteriaError('');
          setEditingCriterionId('');
        }}
        title={`${criteriaTask?.ticketKey ? `${criteriaTask.ticketKey} — ` : ''}${criteriaTask?.title || 'Task details'}`}
      >
        {criteriaError && (
          <div className="mb-4 p-3 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 text-sm">
            {criteriaError}
          </div>
        )}
        {criteriaTask && (
          <div className="space-y-5">
            {criteriaTask.description && (
              <p className="text-sm text-slate-600 whitespace-pre-wrap">{criteriaTask.description}</p>
            )}
            {(() => {
              const criteria = criteriaTask.acceptanceCriteria || [];
              const completedCount = criteria.filter((criterion) => criterion.completed).length;
              const canToggle = isAdminOrManager ||
                (user?.role === 'developer' && idMatches(criteriaTask.assignedTo, user._id));
              return (
                <section>
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center gap-1">
                      <h4 className="text-sm font-semibold text-slate-900">Acceptance criteria</h4>
                      <InfoTip termId="Acceptance criteria" />
                    </div>
                    <span className="text-xs text-slate-500">{completedCount}/{criteria.length} complete</span>
                  </div>
                  <div
                    className="w-full h-2 rounded-full bg-slate-100 overflow-hidden mb-4"
                    role="progressbar"
                    aria-label="Acceptance criteria progress"
                    aria-valuemin={0}
                    aria-valuemax={criteria.length}
                    aria-valuenow={completedCount}
                  >
                    <div className="h-full bg-emerald-500 transition-all" style={{ width: `${criteria.length ? (completedCount / criteria.length) * 100 : 0}%` }} />
                  </div>
                  {criteria.length === 0 ? (
                    <p className="text-sm text-slate-500">No acceptance criteria have been added.</p>
                  ) : (
                    <ul className="space-y-2">
                      {criteria.map((criterion) => (
                        <li key={criterion._id} className="flex items-start gap-2 rounded-lg border border-slate-200 p-3">
                          <input
                            type="checkbox"
                            aria-label={`Complete criterion: ${criterion.text}`}
                            checked={Boolean(criterion.completed)}
                            disabled={!canToggle || criteriaBusyId === criterion._id}
                            onChange={(event) => handleUpdateCriterion(criterion._id, { completed: event.target.checked })}
                            className="mt-1"
                          />
                          {editingCriterionId === criterion._id ? (
                            <div className="flex-1 flex flex-wrap gap-2">
                              <input
                                type="text"
                                maxLength={300}
                                value={editingCriterionText}
                                onChange={(event) => setEditingCriterionText(event.target.value)}
                                className="flex-1 min-w-40 px-2 py-1 rounded border border-slate-300 text-sm"
                              />
                              <button type="button" disabled={criteriaBusyId === criterion._id || !editingCriterionText.trim()} onClick={() => handleUpdateCriterion(criterion._id, { text: editingCriterionText.trim() })} className="text-xs font-semibold text-indigo-700">Save</button>
                              <button type="button" onClick={() => setEditingCriterionId('')} className="text-xs text-slate-500">Cancel</button>
                            </div>
                          ) : (
                            <span className={`flex-1 text-sm ${criterion.completed ? 'text-slate-500 line-through' : 'text-slate-800'}`}>{criterion.text}</span>
                          )}
                          {isAdminOrManager && editingCriterionId !== criterion._id && (
                            <div className="flex gap-2">
                              <button type="button" onClick={() => { setEditingCriterionId(criterion._id); setEditingCriterionText(criterion.text); }} className="text-xs font-medium text-indigo-700">Edit</button>
                              <button type="button" disabled={criteriaBusyId === criterion._id} onClick={() => handleDeleteCriterion(criterion._id)} className="text-xs font-medium text-rose-700">Remove</button>
                            </div>
                          )}
                        </li>
                      ))}
                    </ul>
                  )}
                  {isAdminOrManager && criteria.length < 20 && (
                    <form onSubmit={handleAddCriterion} className="mt-4 flex gap-2">
                      <input
                        type="text"
                        required
                        minLength={1}
                        maxLength={300}
                        value={criterionDraft}
                        onChange={(event) => setCriterionDraft(event.target.value)}
                        placeholder="Add an acceptance criterion"
                        className="flex-1 min-w-0 px-3 py-2 rounded-lg border border-slate-300 text-sm"
                      />
                      <button type="submit" disabled={criteriaBusyId === 'new' || !criterionDraft.trim()} className="px-3 py-2 rounded-lg bg-indigo-600 text-white text-sm font-semibold disabled:opacity-50">
                        Add
                      </button>
                    </form>
                  )}
                </section>
              );
            })()}
          </div>
        )}
      </Modal>
    </Layout>
  );
}
