import { useState } from 'react';
import { ArrowRight, Loader2, RefreshCw } from 'lucide-react';
import { useCareerOS } from '../../context/CareerOSContext';
import { computeJobMatch, getSkillMeta } from '../../utils/skillGraph';

export function AdaptiveLoopModule() {
  const {
    activeStudent,
    jobs,
    recordRejectionFeedback,
    toggleRoadmapItemStatus,
    setActiveModule,
  } = useCareerOS();

  const [selectedJobId, setSelectedJobId] = useState(jobs[0].id);
  const [rejectionNote, setRejectionNote] = useState(
    'Candidate struggled with container orchestration trade-offs and distributed caching under retry storms.'
  );
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const selectedJob = jobs.find((j) => j.id === selectedJobId) || jobs[0];
  const match = computeJobMatch(activeStudent, selectedJob);

  const adaptiveRoadmapItems = activeStudent.roadmap.filter(
    (r) => r.source === 'adaptive_loop' || r.source === 'job_gap'
  );

  const handleRunAdaptiveSimulation = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/ai/adaptive-rejection', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          student: activeStudent,
          job: selectedJob,
          missingSkills: match.missingSkills,
          rejectionReason: rejectionNote,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Failed to run adaptive diagnosis.');
      }
      recordRejectionFeedback(
        selectedJob,
        data.diagnosis,
        data.whyRejected,
        data.remediationItems || []
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Adaptive loop failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-6">
        <div>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Module 08 · Adaptive Feedback Loop
          </p>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-100 tracking-tight mt-1">
            Self-Healing Roadmap &amp; Signal Loop
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-1 max-w-2xl">
            Every mock interview score, company rejection, or completed lab automatically reshapes{' '}
            {activeStudent.name}&apos;s Skill Graph and injects targeted roadmap remediation.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setActiveModule('roadmap')}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 rounded-lg whitespace-nowrap self-start"
        >
          Inspect Full Roadmap
          <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
        </button>
      </div>

      {/* Closed-Loop Architecture Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
        {[
          {
            step: '01. Signal Captured',
            desc: 'Mock interview score, job rejection, or completed resource.',
          },
          {
            step: '02. Root-Cause Diagnosis',
            desc: 'AI isolates exact missing skills and depth deficiencies.',
          },
          {
            step: '03. Skill Graph Updated',
            desc: 'Proficiency nodes & verification evidence recalibrate live.',
          },
          {
            step: '04. Roadmap Rewritten',
            desc: 'Remediation courses or projects auto-injected to active sem.',
          },
        ].map((stage) => (
          <div
            key={stage.step}
            className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900"
          >
            <div className="text-xs font-semibold text-blue-700 dark:text-blue-400">
              {stage.step}
            </div>
            <p className="text-xs text-slate-600 dark:text-slate-400 mt-1 leading-relaxed">
              {stage.desc}
            </p>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        <div className="lg:col-span-5 space-y-6">
          <form
            onSubmit={handleRunAdaptiveSimulation}
            className="p-6 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-4"
          >
            <div>
              <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                Log Rejection &amp; Trigger Auto-Update
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Simulate an application or interview rejection to watch CareerOS diagnose the gap and update the roadmap.
              </p>
            </div>

            <div>
              <label
                htmlFor="adapt-job-select"
                className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1"
              >
                Job Listing
              </label>
              <select
                id="adapt-job-select"
                value={selectedJobId}
                onChange={(e) => setSelectedJobId(e.target.value)}
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100"
              >
                {jobs.map((j) => (
                  <option key={j.id} value={j.id}>
                    {j.company} — {j.title}
                  </option>
                ))}
              </select>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">
                Current fit: {match.explanation}
              </p>
            </div>

            <div>
              <label
                htmlFor="rejection-note"
                className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1"
              >
                Recruiter / Interviewer Feedback Note
              </label>
              <textarea
                id="rejection-note"
                rows={3}
                value={rejectionNote}
                onChange={(e) => setRejectionNote(e.target.value)}
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100"
              />
            </div>

            {error && (
              <div
                role="alert"
                className="p-3 rounded-lg border border-red-200 dark:border-red-900 bg-red-50 dark:bg-red-950/50 text-xs text-red-800 dark:text-red-200"
              >
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-medium text-white bg-slate-900 dark:bg-blue-600 hover:bg-slate-800 dark:hover:bg-blue-700 disabled:opacity-60 rounded-lg transition-colors whitespace-nowrap"
            >
              {loading ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
              ) : (
                <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
              )}
              {loading ? 'Diagnosing & Injecting Roadmap...' : 'Analyze Rejection & Update Roadmap'}
            </button>
          </form>

          {/* Auto-Injected Milestones */}
          <div className="p-6 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-3">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              Auto-Injected Roadmap Items ({adaptiveRoadmapItems.length})
            </h3>
            {adaptiveRoadmapItems.length === 0 ? (
              <p className="text-xs text-slate-500 dark:text-slate-400">
                No adaptive remediations injected yet. Run a mock interview or rejection loop above.
              </p>
            ) : (
              <div className="space-y-2.5">
                {adaptiveRoadmapItems.map((item) => (
                  <div
                    key={item.id}
                    className="p-3.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/60 space-y-1.5"
                  >
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="font-medium text-slate-900 dark:text-slate-100">
                        {item.title}
                      </span>
                      <button
                        type="button"
                        onClick={() => toggleRoadmapItemStatus(item.id)}
                        className="text-blue-700 dark:text-blue-400 hover:underline whitespace-nowrap"
                      >
                        {item.status === 'completed' ? 'Completed' : 'Mark Done'}
                      </button>
                    </div>
                    <p className="text-[11px] text-slate-600 dark:text-slate-400">
                      <strong className="text-slate-800 dark:text-slate-200">Why this? </strong>
                      {item.rationale}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Chronological Event Ledger */}
        <div className="lg:col-span-7 space-y-4">
          <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
            Adaptive Graph Event Log ({activeStudent.adaptiveEvents.length})
          </h2>

          {activeStudent.adaptiveEvents.length === 0 ? (
            <div className="p-8 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-center text-sm text-slate-500 dark:text-slate-400">
              No adaptive events logged for {activeStudent.name} yet.
            </div>
          ) : (
            <div className="space-y-4">
              {activeStudent.adaptiveEvents.map((evt) => (
                <div
                  key={evt.id}
                  className="p-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-3"
                >
                  <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
                    <span className="capitalize">
                      Trigger: {evt.triggerType.replace('_', ' ')}
                    </span>
                    <span className="font-mono tabular-nums">{evt.timestamp}</span>
                  </div>

                  <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                    {evt.title}
                  </h3>

                  <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                    <strong className="font-medium text-slate-800 dark:text-slate-200">
                      Why this?{' '}
                    </strong>
                    {evt.explanation}
                  </p>

                  {evt.roadmapActions.length > 0 && (
                    <div className="text-xs text-blue-700 dark:text-blue-400">
                      Roadmap actions: {evt.roadmapActions.join(' · ')}
                    </div>
                  )}

                  {evt.skillChanges.length > 0 && (
                    <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex flex-wrap gap-4 text-xs">
                      {evt.skillChanges.map((sc, idx) => (
                        <span key={idx} className="text-slate-600 dark:text-slate-400">
                          {getSkillMeta(sc.skillId).name}:{' '}
                          <strong
                            className={`font-mono tabular-nums ${
                              sc.delta >= 0
                                ? 'text-emerald-700 dark:text-emerald-400'
                                : 'text-red-700 dark:text-red-400'
                            }`}
                          >
                            {sc.delta >= 0 ? `+${sc.delta}` : sc.delta}
                          </strong>
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
