import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api, { parseApiError } from '../api/axios';
import EmptyState from '../onboarding/EmptyState';
import glossary from '../onboarding/glossary';
import helpContent from '../onboarding/helpContent';
import { getTourDefinition, getTourIdsForRole } from '../onboarding/tours';
import Layout from '../components/Layout';
import { getRoleHomePath, useAuth } from '../context/AuthContext';

function getGlossaryText(entry) {
  return typeof entry === 'string' ? entry : entry?.text || '';
}

export default function HelpPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [query, setQuery] = useState('');
  const [projects, setProjects] = useState([]);
  const [projectsError, setProjectsError] = useState('');
  const [projectsLoading, setProjectsLoading] = useState(true);
  const role = user?.role;
  const normalizedQuery = query.trim().toLowerCase();

  useEffect(() => {
    let active = true;
    api.get('/projects')
      .then((response) => {
        if (active) setProjects(response.data?.projects || []);
      })
      .catch((error) => {
        if (active) {
          setProjectsError(parseApiError(error, 'Could not load accessible projects.').message);
        }
      })
      .finally(() => {
        if (active) setProjectsLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const gettingStarted = helpContent.gettingStarted[role];
  const guides = useMemo(() => helpContent.guides
    .filter((guide) => guide.roles.includes(role))
    .map((guide) => ({
      ...guide,
      text: guide.textByRole?.[role] || guide.text
    }))
    .filter((guide) => (
      !normalizedQuery ||
      `${guide.title} ${guide.text}`.toLowerCase().includes(normalizedQuery)
    )), [normalizedQuery, role]);

  const glossaryEntries = useMemo(() => Object.entries(glossary)
    .filter(([, entry]) => !entry.roles || entry.roles.includes(role))
    .filter(([term, entry]) => (
      !normalizedQuery ||
      `${term} ${getGlossaryText(entry)}`.toLowerCase().includes(normalizedQuery)
    )), [normalizedQuery, role]);

  const tourEntries = useMemo(() => getTourIdsForRole(role)
    .map((tourId) => ({
      id: tourId,
      definition: getTourDefinition(tourId, role)
    }))
    .filter(({ definition }) => (
      !normalizedQuery ||
      definition.title.toLowerCase().includes(normalizedQuery)
    )), [normalizedQuery, role]);

  const showGettingStarted = gettingStarted && (
    !normalizedQuery ||
    `${gettingStarted.title} ${gettingStarted.text}`.toLowerCase().includes(normalizedQuery)
  );
  const hasResults = showGettingStarted || guides.length > 0 ||
    glossaryEntries.length > 0 || tourEntries.length > 0;

  function replayTour(tourId) {
    const path = tourId === 'analytics'
      ? '/analytics'
      : tourId === 'project-workspace'
        ? `/projects/${projects[0]?._id}`
        : getRoleHomePath(role);
    navigate(path, { state: { replayTour: tourId } });
  }

  return (
    <Layout title="Help Center" subtitle="Guides and definitions for your DevTrack workspace">
      <div className="mb-6">
        <label htmlFor="help-search" className="mb-2 block text-sm font-medium text-slate-700">
          Search help
        </label>
        <input
          id="help-search"
          type="search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Search guides and glossary..."
          className="w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500"
        />
      </div>

      {projectsError && (
        <p role="alert" className="mb-5 rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700">
          {projectsError}
        </p>
      )}

      {!hasResults && (
        <div className="rounded-2xl border border-slate-200 bg-white">
          <EmptyState
            message="No help content matches your search."
            primaryAction={{ label: 'Clear search', onClick: () => setQuery('') }}
          />
        </div>
      )}

      {showGettingStarted && (
        <section className="mb-6 rounded-2xl border border-indigo-100 bg-indigo-50/60 p-5">
          <h2 className="text-lg font-semibold text-slate-900">{gettingStarted.title}</h2>
          <p className="mt-2 text-sm leading-6 text-slate-700">{gettingStarted.text}</p>
        </section>
      )}

      {guides.length > 0 && (
        <section className="mb-6 rounded-2xl border border-slate-200 bg-white p-5">
          <h2 className="mb-4 text-lg font-semibold text-slate-900">How do I…?</h2>
          <div className="space-y-4">
            {guides.map((guide) => (
              <article key={guide.id} className="border-b border-slate-100 pb-4 last:border-0 last:pb-0">
                <h3 className="text-sm font-semibold text-slate-800">{guide.title}</h3>
                <p className="mt-1 text-sm leading-6 text-slate-600">{guide.text}</p>
              </article>
            ))}
          </div>
        </section>
      )}

      {glossaryEntries.length > 0 && (
        <section className="mb-6 rounded-2xl border border-slate-200 bg-white p-5">
          <h2 className="mb-4 text-lg font-semibold text-slate-900">Glossary</h2>
          <dl className="grid gap-4 sm:grid-cols-2">
            {glossaryEntries.map(([term, entry]) => (
              <div key={term} className="rounded-xl bg-slate-50 p-4">
                <dt className="text-sm font-semibold text-slate-800">{term}</dt>
                <dd className="mt-1 text-sm leading-6 text-slate-600">{getGlossaryText(entry)}</dd>
              </div>
            ))}
          </dl>
        </section>
      )}

      {tourEntries.length > 0 && (
        <section className="rounded-2xl border border-slate-200 bg-white p-5">
          <h2 className="mb-4 text-lg font-semibold text-slate-900">Replay tours</h2>
          <div className="flex flex-wrap gap-3">
            {tourEntries.map(({ id, definition }) => {
              const isProjectTour = id === 'project-workspace';
              const disabled = isProjectTour && (projectsLoading || projects.length === 0);
              return (
                <button
                  type="button"
                  key={id}
                  disabled={disabled}
                  onClick={() => replayTour(id)}
                  className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {definition.title}
                </button>
              );
            })}
          </div>
          {!projectsLoading && projects.length === 0 && tourEntries.some(({ id }) => id === 'project-workspace') && (
            <p className="mt-3 text-xs text-slate-500">
              A project workspace tour is available after you have access to a project.
            </p>
          )}
        </section>
      )}
    </Layout>
  );
}
