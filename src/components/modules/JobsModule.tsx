import { useMemo, useState } from 'react';
import { AlertTriangle, Check, Loader2, Plus, Search } from 'lucide-react';
import { useCareerOS } from '../../context/CareerOSContext';
import type { JobListing } from '../../types/career';
import { computeJobMatch } from '../../utils/skillGraph';

export function JobsModule() {
  const {
    activeStudent,
    jobs,
    addMissingSkillsToRoadmap,
    applyToJob,
    recordRejectionFeedback,
    setActiveModule,
  } = useCareerOS();

  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<'all' | 'Internship' | 'Full-time' | 'high_fit'>('all');
  const [busyJobId, setBusyJobId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const matchedJobs = useMemo(() => {
    return jobs
      .map((job) => computeJobMatch(activeStudent, job))
      .filter((m) => {
        if (filter === 'Internship' && m.job.type !== 'Internship') return false;
        if (filter === 'Full-time' && m.job.type !== 'Full-time') return false;
        if (filter === 'high_fit' && m.fitScore < 70) return false;
        if (query.trim()) {
          const q = query.toLowerCase();
          return (
            m.job.title.toLowerCase().includes(q) ||
            m.job.company.toLowerCase().includes(q) ||
            m.job.domain.toLowerCase().includes(q)
          );
        }
        return true;
      })
      .sort((a, b) => b.fitScore - a.fitScore);
  }, [jobs, activeStudent, filter, query]);

  const handleSimulateRejection = async (
    job: JobListing,
    missingSkills: { skillId: string; skillName: string; current: number; required: number }[]
  ) => {
    setBusyJobId(job.id);
    setError(null);
    try {
      const res = await fetch('/api/ai/adaptive-rejection', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          student: activeStudent,
          job,
          missingSkills,
          rejectionReason:
            missingSkills.length > 0
              ? `Candidate fell short on ${missingSkills
                  .map((m) => `${m.skillName} (${m.current}/${m.required})`)
                  .join(', ')}.`
              : 'Final technical bar required deeper distributed architecture proof.',
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Failed to run adaptive rejection loop.');
      }
      recordRejectionFeedback(
        job,
        data.diagnosis,
        data.whyRejected,
        data.remediationItems || []
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Adaptive loop error.');
    } finally {
      setBusyJobId(null);
    }
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-6">
        <div>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Stage 06 · Apply — Job &amp; Internship Matching
          </p>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-100 tracking-tight mt-1">
            Explainable Job Fit Across {jobs.length} Opportunities
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-1 max-w-2xl">
            Every listing compares your Skill Graph against role thresholds—revealing exact gaps
            you can inject into your roadmap in one click.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setActiveModule('roadmap')}
          className="px-3.5 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 rounded-lg whitespace-nowrap self-start"
        >
          View Active Roadmap →
        </button>
      </div>

      {/* Filter & Search Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="relative flex-1 max-w-md">
          <Search
            className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2"
            aria-hidden="true"
          />
          <input
            type="text"
            placeholder="Search company, role, or domain..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="w-full pl-9 pr-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600"
          />
        </div>

        <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg self-start">
          {(
            [
              { id: 'all', label: `All (${jobs.length})` },
              { id: 'Internship', label: 'Internships' },
              { id: 'Full-time', label: 'Full-time' },
              { id: 'high_fit', label: 'Fit ≥ 70%' },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilter(tab.id)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                filter === tab.id
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-sm'
                  : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {error && (
        <div
          role="alert"
          className="p-4 rounded-xl border border-red-200 dark:border-red-900 bg-red-50 dark:bg-red-950/50 text-sm text-red-800 dark:text-red-200"
        >
          {error}
        </div>
      )}

      {matchedJobs.length === 0 ? (
        <div className="p-8 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-center text-sm text-slate-500 dark:text-slate-400">
          No roles match your current search or filter criteria.
        </div>
      ) : (
        <div className="space-y-4">
          {matchedJobs.map((m) => {
            const isApplied = activeStudent.appliedJobIds.includes(m.job.id);
            const isRejected = activeStudent.rejectedJobIds.includes(m.job.id);
            const isBusy = busyJobId === m.job.id;

            return (
              <div
                key={m.job.id}
                className="p-6 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-4"
              >
                <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
                  <div>
                    <div className="text-xs text-slate-500 dark:text-slate-400">
                      {m.job.company} · {m.job.type} · {m.job.location} ·{' '}
                      <span className="font-mono">{m.job.compensation}</span> · Posted{' '}
                      {m.job.postedDaysAgo}d ago
                    </div>
                    <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100 mt-1">
                      {m.job.title}
                    </h2>
                    <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
                      {m.job.description}
                    </p>
                  </div>

                  <div className="shrink-0 md:text-right">
                    <div className="text-xs text-slate-500 dark:text-slate-400">
                      Skill Graph Fit
                    </div>
                    <div
                      className={`text-2xl font-mono font-bold tabular-nums ${
                        m.fitScore >= 80
                          ? 'text-emerald-700 dark:text-emerald-400'
                          : m.fitScore >= 65
                          ? 'text-blue-700 dark:text-blue-400'
                          : 'text-amber-700 dark:text-amber-400'
                      }`}
                    >
                      {m.fitScore}%
                    </div>
                    <div className="text-xs font-mono text-slate-500 dark:text-slate-400 tabular-nums">
                      {m.matchedCount}/{m.totalRequired} skills met
                    </div>
                  </div>
                </div>

                <div className="p-3.5 rounded-lg bg-slate-50 dark:bg-slate-950/70 border border-slate-200/80 dark:border-slate-800 text-xs text-slate-700 dark:text-slate-300 leading-relaxed">
                  <strong className="font-medium text-slate-900 dark:text-slate-100">
                    Why this?{' '}
                  </strong>
                  {m.explanation}
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                  <div className="text-xs text-slate-500 dark:text-slate-400">
                    Matched:{' '}
                    {m.matchedSkills.length > 0
                      ? m.matchedSkills.map((s) => s.skillName).join(' · ')
                      : 'None yet'}
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {m.missingSkills.length > 0 && (
                      <button
                        type="button"
                        onClick={() =>
                          addMissingSkillsToRoadmap(m.job, m.missingSkills)
                        }
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-blue-700 dark:text-blue-300 bg-blue-50 dark:bg-blue-950/60 hover:bg-blue-100 dark:hover:bg-blue-900/60 border border-blue-200 dark:border-blue-800 rounded-lg transition-colors whitespace-nowrap"
                      >
                        <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                        Add missing skills to my roadmap
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() =>
                        handleSimulateRejection(m.job, m.missingSkills)
                      }
                      disabled={isBusy}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-amber-800 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/50 hover:bg-amber-100 dark:hover:bg-amber-900/50 border border-amber-200 dark:border-amber-800 rounded-lg transition-colors whitespace-nowrap"
                    >
                      {isBusy ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
                      ) : (
                        <AlertTriangle className="w-3.5 h-3.5" aria-hidden="true" />
                      )}
                      {isRejected
                        ? 'Re-run Rejection Loop'
                        : 'Simulate Rejection → Auto-Update Roadmap'}
                    </button>

                    {isApplied ? (
                      <span className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800 rounded-lg">
                        <Check className="w-3.5 h-3.5" aria-hidden="true" />
                        Applied
                      </span>
                    ) : (
                      <button
                        type="button"
                        onClick={() => applyToJob(m.job.id)}
                        className="px-4 py-1.5 text-xs font-medium text-white bg-slate-900 dark:bg-blue-600 hover:bg-slate-800 dark:hover:bg-blue-700 rounded-lg transition-colors whitespace-nowrap"
                      >
                        Apply Now
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
