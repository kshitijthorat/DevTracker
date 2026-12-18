import { useEffect, useMemo, useState } from 'react';
import {
  Activity,
  AlertCircle,
  AlertTriangle,
  Bug,
  CheckCircle2,
  Clock,
  Info,
  ShieldAlert,
  Users
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis
} from 'recharts';
import api, { parseApiError } from '../api/axios';
import Layout from '../components/Layout';
import EmptyState from '../onboarding/EmptyState';
import InfoTip from '../onboarding/InfoTip';
import { useAuth } from '../context/AuthContext';

const BAND_STYLES = {
  Healthy: 'bg-emerald-100 text-emerald-800 border-emerald-200',
  'Moderate Risk': 'bg-amber-100 text-amber-800 border-amber-200',
  'At Risk': 'bg-rose-100 text-rose-800 border-rose-200',
  Baseline: 'bg-slate-100 text-slate-700 border-slate-200'
};

const TASK_STATUS_COLORS = {
  todo: '#94a3b8',
  in_progress: '#3b82f6',
  in_review: '#8b5cf6',
  done: '#10b981'
};

function getDhsBarColor(dhs, insufficientData) {
  if (insufficientData) return '#94a3b8';
  if (dhs >= 80) return '#10b981';
  if (dhs >= 60) return '#f59e0b';
  return '#f43f5e';
}

function formatDuration(hours) {
  if (hours === null || hours === undefined) return '—';
  if (hours < 24) return `${Number(hours.toFixed(1))}h`;
  const days = Math.floor(hours / 24);
  const remainingHours = Math.round(hours - days * 24);
  return remainingHours ? `${days}d ${remainingHours}h` : `${days}d`;
}

export default function AnalyticsPage() {
  const { user } = useAuth();
  const canViewWorkload = user?.role === 'admin' || user?.role === 'manager';

  const [selectedProjectId, setSelectedProjectId] = useState('');
  const [flowRange, setFlowRange] = useState('90d');
  const [dashboardData, setDashboardData] = useState(null);
  const [projectAnalytics, setProjectAnalytics] = useState(null);
  const [qualityData, setQualityData] = useState(null);
  const [workloadData, setWorkloadData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [flowLoading, setFlowLoading] = useState(true);
  const [error, setError] = useState('');

  // Initial load for all accessible projects
  useEffect(() => {
    let active = true;

    async function loadInitial() {
      try {
        const requests = [
          api.get('/analytics/quality')
        ];
        if (canViewWorkload) {
          requests.push(api.get('/analytics/workload'));
        }
        const [qualRes, workRes] = await Promise.all(requests);
        if (active) {
          setQualityData(qualRes.data);
          setWorkloadData(workRes ? workRes.data : null);
          setError('');
        }
      } catch (err) {
        if (active) {
          setError(parseApiError(err, 'Failed to load delivery analytics.').message);
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    loadInitial();
    return () => {
      active = false;
    };
  }, [canViewWorkload]);

  useEffect(() => {
    let active = true;

    async function loadFlowAnalytics() {
      setFlowLoading(true);
      try {
        if (selectedProjectId) {
          const response = await api.get(`/analytics/projects/${selectedProjectId}`, {
            params: { range: flowRange }
          });
          if (active) setProjectAnalytics(response.data);
        } else {
          const response = await api.get('/analytics/dashboard', {
            params: { range: flowRange }
          });
          if (active) setDashboardData(response.data);
        }
      } catch (err) {
        if (active) {
          setError(parseApiError(err, 'Failed to load flow metrics.').message);
        }
      } finally {
        if (active) setFlowLoading(false);
      }
    }

    loadFlowAnalytics();
    return () => {
      active = false;
    };
  }, [flowRange, selectedProjectId]);

  // Project filter handler (updates scoped quality/workload and project DHS)
  async function handleProjectFilterChange(nextProjectId) {
    setSelectedProjectId(nextProjectId);
    setProjectAnalytics(null);
    setError('');

    try {
      const params = nextProjectId ? { projectId: nextProjectId } : undefined;
      const requests = [
        api.get('/analytics/quality', { params }),
        canViewWorkload
          ? api.get('/analytics/workload', { params })
          : Promise.resolve(null)
      ];
      const [qualRes, workRes] = await Promise.all(requests);
      setQualityData(qualRes.data);
      if (canViewWorkload) {
        setWorkloadData(workRes ? workRes.data : null);
      }
    } catch (err) {
      setError(parseApiError(err, 'Failed to load project-scoped analytics.').message);
    }
  }

  const activeSummary = useMemo(() => {
    if (selectedProjectId && projectAnalytics) {
      const m = projectAnalytics.metrics;
      const completionRate =
        m.totalTasks === 0
          ? 0
          : Number(((m.completedTasks / m.totalTasks) * 100).toFixed(1));
      return {
        dhs: projectAnalytics.dhs,
        healthBand: projectAnalytics.healthBand,
        insufficientData: projectAnalytics.insufficientData,
        breakdown: projectAnalytics.breakdown,
        completionRate,
        completedTasks: m.completedTasks,
        totalTasks: m.totalTasks,
        tasksByStatus: m.tasksByStatus,
        avgTurnaroundHours: m.avgTurnaroundHours
      };
    }

    const ov = dashboardData?.overview;
    if (!ov) return null;
    return {
      dhs: ov.averageDhs,
      healthBand: ov.healthBand,
      insufficientData: ov.insufficientData,
      breakdown: ov.breakdown,
      completionRate: ov.completionRate,
      completedTasks: ov.completedTasks,
      totalTasks: ov.totalTasks,
      tasksByStatus: ov.tasksByStatus,
      avgTurnaroundHours: ov.avgReviewTurnaroundHours
    };
  }, [selectedProjectId, projectAnalytics, dashboardData]);

  const taskStatusChartData = useMemo(() => {
    const counts = activeSummary?.tasksByStatus || {
      todo: 0,
      in_progress: 0,
      in_review: 0,
      done: 0
    };
    return [
      { key: 'todo', name: 'To Do', count: counts.todo || 0 },
      { key: 'in_progress', name: 'In Progress', count: counts.in_progress || 0 },
      { key: 'in_review', name: 'In Review', count: counts.in_review || 0 },
      { key: 'done', name: 'Done', count: counts.done || 0 }
    ];
  }, [activeSummary]);

  const bugSeverityChartData = useMemo(() => {
    const dist = qualityData?.severityDistribution || {};
    const reopened = qualityData?.reopenedBySeverity || {};
    return ['low', 'medium', 'high', 'critical'].map((sev) => ({
      severity: sev.charAt(0).toUpperCase() + sev.slice(1),
      Total: dist[sev] || 0,
      Reopened: reopened[sev] || 0
    }));
  }, [qualityData]);

  const projectComparisonData = useMemo(() => {
    return (dashboardData?.projects || []).map((p) => ({
      key: p.key,
      name: p.name,
      dhs: p.dhs,
      insufficientData: p.insufficientData
    }));
  }, [dashboardData]);

  const workloadList = useMemo(() => workloadData?.workload || [], [workloadData]);
  const reviewQueueList = useMemo(() => qualityData?.reviewQueue?.items || [], [qualityData]);
  const flowMetrics = selectedProjectId ? projectAnalytics?.flow : dashboardData?.flow;

  const subScoreRows = useMemo(() => {
    const b = activeSummary?.breakdown || {
      taskScore: 0,
      onTimeScore: 0,
      bugScore: 0,
      reviewScore: 0
    };
    return [
      { label: 'Task Completion (40%)', score: b.taskScore, color: 'bg-indigo-600' },
      { label: 'On-Time Delivery (20%)', score: b.onTimeScore, color: 'bg-sky-500' },
      { label: 'Bug Stability (25%)', score: b.bugScore, color: 'bg-emerald-500' },
      { label: 'Review Speed (15%)', score: b.reviewScore, color: 'bg-violet-500' }
    ];
  }, [activeSummary]);

  return (
    <Layout
      title="Delivery Analytics & DHS"
      subtitle="Real-time delivery health score, defect quality, review turnaround, and team workload"
    >
      {error && (
        <div className="mb-6 p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-sm flex items-center gap-2.5">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Filter Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-6">
        <div>
          <h2 className="text-lg font-semibold text-slate-900">
            {selectedProjectId && projectAnalytics?.project
              ? `${projectAnalytics.project.key} — ${projectAnalytics.project.name}`
              : 'All Accessible Projects'}
          </h2>
          <p className="text-xs text-slate-500">
            All metrics are computed live from tasks, bugs, code reviews, and releases
          </p>
        </div>
        <div className="flex items-center gap-2">
          <label
            htmlFor="analytics-project-filter"
            className="text-xs font-medium text-slate-600"
          >
            Project Scope:
          </label>
          <select
            id="analytics-project-filter"
            data-tour="analytics-project-filter"
            value={selectedProjectId}
            onChange={(e) => handleProjectFilterChange(e.target.value)}
            className="px-3 py-2 rounded-xl border border-slate-300 bg-white text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500"
          >
            <option value="">All Accessible Projects</option>
            {(dashboardData?.projects || []).map((p) => (
              <option key={p._id} value={p._id}>
                {p.key} — {p.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      {loading || (selectedProjectId ? !projectAnalytics : !dashboardData) ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center text-sm text-slate-500">
          Computing delivery health metrics...
        </div>
      ) : (
        <>
          {/* Insufficient Data Notice */}
          {activeSummary?.insufficientData && (
            <div className="mb-6 p-4 rounded-xl bg-slate-100 border border-slate-200 text-slate-700 text-sm flex items-start gap-2.5">
              <Info className="w-4 h-4 mt-0.5 shrink-0 text-slate-500" />
              <span>
                <strong>Baseline / Insufficient Data:</strong> No tasks, bugs, or code
                reviews have been recorded in this scope yet. DHS defaults to a neutral
                baseline until delivery activity begins.
              </span>
            </div>
          )}

          {/* Top KPI Cards */}
          <section
            data-tour="analytics-health"
            className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8"
          >
            <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs">
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm font-medium text-slate-500">
                  Delivery Health Score
                </span>
                <InfoTip termId="Delivery Health Score" />
                <Activity className="w-5 h-5 text-indigo-600" />
              </div>
              <div className="flex items-baseline gap-2.5">
                <p className="text-3xl font-bold text-slate-900">
                  {activeSummary?.dhs ?? 0}
                </p>
                <span
                  className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border ${
                    BAND_STYLES[activeSummary?.healthBand] || BAND_STYLES.Baseline
                  }`}
                >
                  {activeSummary?.healthBand || 'Baseline'}
                </span>
                <InfoTip termId={activeSummary?.healthBand || 'Baseline'} />
              </div>
            </div>

            <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs">
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm font-medium text-slate-500">
                  Task Completion Rate
                </span>
                <CheckCircle2 className="w-5 h-5 text-emerald-600" />
              </div>
              <p className="text-3xl font-bold text-slate-900">
                {activeSummary?.completionRate ?? 0}%
              </p>
              <p className="text-xs text-slate-500 mt-1">
                {activeSummary?.completedTasks ?? 0} of {activeSummary?.totalTasks ?? 0}{' '}
                tasks done
              </p>
            </div>

            <div data-tour="analytics-quality" className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs">
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm font-medium text-slate-500">
                  Bug Reopen Rate
                </span>
                <InfoTip termId="Reopen count" />
                <Bug className="w-5 h-5 text-rose-600" />
              </div>
              <p className="text-3xl font-bold text-slate-900">
                {qualityData?.bugReopenRate ?? 0}%
              </p>
              <p className="text-xs text-slate-500 mt-1">
                {qualityData?.reopenedBugs ?? 0} reopened of{' '}
                {qualityData?.totalBugs ?? 0} total bugs
              </p>
            </div>

            <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs">
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm font-medium text-slate-500">
                  Avg Review Turnaround
                </span>
                <InfoTip termId="Review turnaround" />
                <Clock className="w-5 h-5 text-violet-600" />
              </div>
              <p className="text-3xl font-bold text-slate-900">
                {qualityData?.avgReviewTurnaroundHours ??
                  activeSummary?.avgTurnaroundHours ??
                  0}{' '}
                <span className="text-base font-medium text-slate-500">hrs</span>
              </p>
              <p className="text-xs text-slate-500 mt-1">
                {qualityData?.reviewStatusBreakdown?.approved ?? 0} approved /{' '}
                {qualityData?.reviewStatusBreakdown?.pending ?? 0} pending
              </p>
            </div>
          </section>

          <section
            data-tour="analytics-flow"
            className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs mb-8"
          >
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-5">
              <div>
                <h3 className="text-base font-semibold text-slate-900">Flow metrics</h3>
                <p className="text-xs text-slate-500">
                  Team-level task lead and cycle time; no individual cycle-time reporting.
                </p>
              </div>
              <label className="flex items-center gap-2 text-xs font-medium text-slate-600">
                Range
                <select
                  aria-label="Flow metrics range"
                  value={flowRange}
                  onChange={(event) => setFlowRange(event.target.value)}
                  className="px-3 py-2 rounded-lg border border-slate-300 bg-white text-sm text-slate-800"
                >
                  <option value="30d">Last 30 days</option>
                  <option value="90d">Last 90 days</option>
                  <option value="all">All time</option>
                </select>
              </label>
            </div>

            {flowMetrics?.insufficientData && (
              <p className="mb-4 p-3 rounded-lg bg-amber-50 border border-amber-200 text-amber-800 text-sm">
                Not enough completed work yet
              </p>
            )}
            {flowLoading && !flowMetrics ? (
              <p className="py-8 text-center text-sm text-slate-500">Loading flow metrics...</p>
            ) : (
              <>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-6">
                  {[
                    { label: 'Median lead time', data: flowMetrics?.leadTime, term: 'Lead time' },
                    { label: 'P85 lead time', data: flowMetrics?.leadTime, p85: true, term: 'Lead time' },
                    { label: 'Median cycle time', data: flowMetrics?.cycleTime, term: 'Cycle time' }
                  ].map((stat) => (
                    <div key={stat.label} className="rounded-xl bg-slate-50 border border-slate-100 p-4">
                      <p className="flex items-center gap-1 text-xs font-medium text-slate-500">
                        {stat.label}
                        <InfoTip termId={stat.term} />
                      </p>
                      <p className="mt-1 text-2xl font-bold text-slate-900">
                        {formatDuration(stat.p85 ? stat.data?.p85Hours : stat.data?.medianHours)}
                      </p>
                      <p className="text-xs text-slate-500">
                        {stat.p85
                          ? `${stat.data?.sampleSize || 0} completed tasks`
                          : `${stat.data?.sampleSize || 0} samples`}
                      </p>
                    </div>
                  ))}
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                  <div>
                    <h4 className="text-sm font-semibold text-slate-800 mb-1">Weekly median lead time</h4>
                    <div className="h-[240px]">
                      <ResponsiveContainer width="100%" height="100%">
                        <LineChart data={flowMetrics?.weekly || []}>
                          <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                          <XAxis
                            dataKey="weekStart"
                            tick={{ fontSize: 11 }}
                            tickFormatter={(value) => new Date(value).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}
                          />
                          <YAxis tick={{ fontSize: 11 }} />
                          <Tooltip
                            labelFormatter={(value) => new Date(value).toLocaleDateString()}
                            formatter={(value) => [formatDuration(value), 'Median lead time']}
                          />
                          <Line
                            type="monotone"
                            dataKey="medianLeadTimeHours"
                            name="Median lead time"
                            stroke="#4f46e5"
                            strokeWidth={2}
                            connectNulls={false}
                            dot={{ r: 3 }}
                          />
                        </LineChart>
                      </ResponsiveContainer>
                    </div>
                  </div>
                  <div>
                    <h4 className="text-sm font-semibold text-slate-800 mb-1">Weekly throughput</h4>
                    <div className="h-[240px]">
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={flowMetrics?.weekly || []}>
                          <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                          <XAxis
                            dataKey="weekStart"
                            tick={{ fontSize: 11 }}
                            tickFormatter={(value) => new Date(value).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}
                          />
                          <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                          <Tooltip />
                          <Bar dataKey="completedCount" name="Completed tasks" fill="#0ea5e9" radius={[5, 5, 0, 0]} />
                        </BarChart>
                      </ResponsiveContainer>
                    </div>
                  </div>
                </div>
              </>
            )}
          </section>

          <section className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs mb-8">
            <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
              <div>
                <h3 className="text-base font-semibold text-slate-900">Review Queue Aging</h3>
                <p className="text-xs text-slate-500">Open reviews older than 24 hours are slow</p>
              </div>
              <div className="flex gap-2 text-xs">
                <span className="px-3 py-1.5 rounded-lg bg-slate-100">Pending {qualityData?.reviewQueue?.pendingCount ?? 0}</span>
                <span className="px-3 py-1.5 rounded-lg bg-amber-50 text-amber-800">Avg {qualityData?.reviewQueue?.avgPendingAgeHours ?? 0}h</span>
                <span className="px-3 py-1.5 rounded-lg bg-rose-50 text-rose-700">Slow {qualityData?.reviewQueue?.slowPendingCount ?? 0}</span>
              </div>
            </div>
            {reviewQueueList.length === 0 ? (
              <EmptyState message="There are no pending reviews in this scope." />
            ) : (
              <div className="h-[220px]">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={reviewQueueList} layout="vertical" margin={{ left: 20, right: 20 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                    <XAxis type="number" tick={{ fontSize: 12 }} />
                    <YAxis type="category" dataKey="ticketKey" width={90} tick={{ fontSize: 11 }} />
                    <Tooltip />
                    <Bar dataKey="ageHours" name="Pending hours" radius={[0, 6, 6, 0]}>
                      {reviewQueueList.map((item) => (
                        <Cell key={item.id} fill={item.isSlow ? '#e11d48' : '#f59e0b'} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
          </section>

          {/* DHS Sub-Score Breakdown */}
          <section className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs mb-8">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-5">
              <div>
                <h3 className="text-base font-semibold text-slate-900">
                  DHS Sub-Score Breakdown
                </h3>
                <p className="text-xs text-slate-500">
                  Weighted composite across delivery execution, timeliness, defect
                  stability, and review speed
                </p>
              </div>
              <span className="inline-flex items-center gap-1.5 text-xs text-slate-600 bg-slate-100 px-3 py-1.5 rounded-lg">
                <Info className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                DHS is an internal project health indicator, not an individual employee
                rating.
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {subScoreRows.map((row) => (
                <div key={row.label} className="space-y-1.5">
                  <div className="flex items-center justify-between text-sm">
                    <span className="font-medium text-slate-700">{row.label}</span>
                    <span className="font-semibold text-slate-900">{row.score}/100</span>
                  </div>
                  <div className="w-full h-2.5 rounded-full bg-slate-100 overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all ${row.color}`}
                      style={{ width: `${Math.max(0, Math.min(100, row.score))}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </section>

          {/* Charts Grid */}
          <section className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
            {/* Task Status Distribution */}
            <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs">
              <h3 className="text-base font-semibold text-slate-900 mb-1">
                Task Status Distribution
              </h3>
              <p className="text-xs text-slate-500 mb-4">
                Workflow distribution across To Do, In Progress, In Review, and Done
              </p>
              <ResponsiveContainer width="100%" height={280}>
                <BarChart data={taskStatusChartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis dataKey="name" tick={{ fontSize: 12 }} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
                  <Tooltip />
                  <Bar dataKey="count" name="Tasks" radius={[6, 6, 0, 0]}>
                    {taskStatusChartData.map((entry) => (
                      <Cell
                        key={entry.key}
                        fill={TASK_STATUS_COLORS[entry.key] || '#6366f1'}
                      />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>

            {/* Bug Severity & Reopen Breakdown */}
            <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs">
              <h3 className="text-base font-semibold text-slate-900 mb-1">
                Bug Severity & Reopen Breakdown
              </h3>
              <p className="text-xs text-slate-500 mb-4">
                Total reported defects vs. reopened regressions by severity
              </p>
              <ResponsiveContainer width="100%" height={280}>
                <BarChart data={bugSeverityChartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis dataKey="severity" tick={{ fontSize: 12 }} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
                  <Tooltip />
                  <Legend />
                  <Bar dataKey="Total" fill="#6366f1" radius={[6, 6, 0, 0]} />
                  <Bar dataKey="Reopened" fill="#f97316" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </section>

          {/* Project Health Comparison */}
          <section className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs mb-8">
            <h3 className="text-base font-semibold text-slate-900 mb-1">
              Project Health Comparison
            </h3>
            <p className="text-xs text-slate-500 mb-4">
              Delivery Health Score (0–100) across your accessible projects
            </p>
            {projectComparisonData.length === 0 ? (
              <EmptyState message="There are no accessible projects to compare yet." />
            ) : (
              <ResponsiveContainer width="100%" height={280}>
                <BarChart data={projectComparisonData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis dataKey="key" tick={{ fontSize: 12 }} />
                  <YAxis domain={[0, 100]} tick={{ fontSize: 12 }} />
                  <Tooltip
                    formatter={(value) => [`${value} / 100`, 'DHS']}
                    labelFormatter={(label, payload) =>
                      payload?.[0]?.payload?.name
                        ? `${label} — ${payload[0].payload.name}`
                        : label
                    }
                  />
                  <Bar dataKey="dhs" name="DHS" radius={[6, 6, 0, 0]}>
                    {projectComparisonData.map((entry) => (
                      <Cell
                        key={entry.key}
                        fill={getDhsBarColor(entry.dhs, entry.insufficientData)}
                      />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            )}
          </section>

          {/* Developer Workload & Burnout Risk (Admin & Manager Only) */}
          {canViewWorkload && (
            <section data-tour="analytics-workload" className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
              <div className="px-6 py-5 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <div className="flex items-center gap-2">
                    <Users className="w-5 h-5 text-indigo-600" />
                    <h3 className="text-base font-semibold text-slate-900">
                      Developer Workload & Burnout Risk
                    </h3>
                    <InfoTip termId="Workload and overload" />
                  </div>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Overload threshold: &gt; 5 active items (tasks + bugs) or &gt; 30
                    estimated hours
                  </p>
                </div>
                {workloadData?.overloadedCount > 0 && (
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-rose-100 text-rose-800 border border-rose-200 self-start sm:self-auto">
                    <ShieldAlert className="w-3.5 h-3.5" />
                    {workloadData.overloadedCount} Overloaded
                  </span>
                )}
              </div>

              {workloadList.length === 0 ? (
                <EmptyState message="There are no active developers in this scope." />
              ) : (
                <>
                  <div className="p-6 border-b border-slate-200">
                    <ResponsiveContainer width="100%" height={280}>
                      <BarChart data={workloadList}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                        <XAxis dataKey="name" tick={{ fontSize: 12 }} />
                        <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
                        <Tooltip />
                        <Legend />
                        <Bar
                          dataKey="activeTasks"
                          name="Active Tasks"
                          fill="#4f46e5"
                          radius={[4, 4, 0, 0]}
                        />
                        <Bar
                          dataKey="activeBugs"
                          name="Active Bugs"
                          fill="#f43f5e"
                          radius={[4, 4, 0, 0]}
                        />
                        <Bar
                          dataKey="estimatedHours"
                          name="Estimated Hours"
                          fill="#0ea5e9"
                          radius={[4, 4, 0, 0]}
                        />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>

                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                      <thead>
                        <tr className="border-b border-slate-200 text-xs font-semibold uppercase text-slate-500 bg-slate-50/70">
                          <th className="px-6 py-3">Developer</th>
                          <th className="px-6 py-3">Active Tasks</th>
                          <th className="px-6 py-3">Active Bugs</th>
                          <th className="px-6 py-3">Estimated Hours</th>
                          <th className="px-6 py-3">Risk Status</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-200 text-sm">
                        {workloadList.map((dev) => (
                          <tr
                            key={dev.developerId}
                            className={
                              dev.isOverloaded ? 'bg-rose-50/60' : 'hover:bg-slate-50/70'
                            }
                          >
                            <td className="px-6 py-3.5">
                              <div className="font-medium text-slate-900">{dev.name}</div>
                              <div className="text-xs text-slate-500">{dev.email}</div>
                            </td>
                            <td className="px-6 py-3.5 font-medium text-slate-800">
                              {dev.activeTasks}
                            </td>
                            <td className="px-6 py-3.5 font-medium text-slate-800">
                              {dev.activeBugs}
                            </td>
                            <td className="px-6 py-3.5 font-medium text-slate-800">
                              {dev.estimatedHours} hrs
                            </td>
                            <td className="px-6 py-3.5">
                              {dev.isOverloaded ? (
                                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-rose-100 text-rose-800 border border-rose-200">
                                  <AlertTriangle className="w-3.5 h-3.5" />
                                  Overloaded ({dev.totalActiveItems} items)
                                </span>
                              ) : (
                                <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-emerald-50 text-emerald-700 border border-emerald-200">
                                  Balanced
                                </span>
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </>
              )}
            </section>
          )}
        </>
      )}
    </Layout>
  );
}
