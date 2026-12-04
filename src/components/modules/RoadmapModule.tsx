import { useState } from 'react';
import { CheckCircle2, Circle, Clock, Loader2, Sparkles } from 'lucide-react';
import { useCareerOS } from '../../context/CareerOSContext';
import { ROLE_BENCHMARKS } from '../../data/seedData';
import type { RoadmapItem } from '../../types/career';
import { computeSkillGaps, getSkillMeta } from '../../utils/skillGraph';

interface GeminiGapItem {
  skillName: string;
  current: number;
  target: number;
  whyCritical: string;
}

export function RoadmapModule() {
  const {
    activeStudent,
    skillsCatalog,
    setTargetRole,
    replaceRoadmap,
    toggleRoadmapItemStatus,
    setActiveModule,
  } = useCareerOS();

  const [loading, setLoading] = useState(false);
  const [strategyNote, setStrategyNote] = useState<string | null>(null);
  const [aiGapSummary, setAiGapSummary] = useState<GeminiGapItem[]>([]);
  const [error, setError] = useState<string | null>(null);

  const gaps = computeSkillGaps(activeStudent);

  const handleGenerateRoadmap = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/ai/roadmap', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          student: activeStudent,
          targetRole: activeStudent.targetRole,
          skillGaps: gaps,
          canonicalSkills: skillsCatalog.map((s) => ({ id: s.id, name: s.name })),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Failed to generate AI roadmap.');
      }

      const validIds = new Set(skillsCatalog.map((s) => s.id));
      const cleanItems: Omit<RoadmapItem, 'id' | 'status' | 'source'>[] = (
        data.items || []
      ).map(
        (item: {
          semester: string;
          title: string;
          type: string;
          skillIds: string[];
          estimatedHours: number;
          rationale: string;
        }) => ({
          semester: item.semester,
          title: item.title,
          type:
            item.type === 'Project' || item.type === 'Milestone'
              ? item.type
              : 'Course',
          skillIds: (item.skillIds || []).filter((id) => validIds.has(id)),
          estimatedHours: item.estimatedHours || 10,
          rationale: item.rationale,
        })
      );

      replaceRoadmap(cleanItems);
      setAiGapSummary(data.gapSummary || []);
      setStrategyNote(`${data.strategySummary} — ${data.whyThisSequence}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Roadmap generation failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-6">
        <div>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Stage 02 · Roadmap &amp; Skill Gap Analysis
          </p>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-100 tracking-tight mt-1">
            Role Benchmarks &amp; Semester Plan
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-1 max-w-2xl">
            Switch your target role to compare current skills against role benchmarks, then generate
            an explainable semester-by-semester roadmap.
          </p>
        </div>

        <button
          type="button"
          onClick={handleGenerateRoadmap}
          disabled={loading}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 disabled:opacity-60 rounded-lg transition-colors whitespace-nowrap shrink-0"
        >
          {loading ? (
            <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
          ) : (
            <Sparkles className="w-4 h-4" aria-hidden="true" />
          )}
          {loading ? 'Analyzing Gaps & Roadmap...' : 'Analyze Gaps & Generate Roadmap'}
        </button>
      </div>

      {/* Role Selector Bar */}
      <section aria-label="Target Role Selector" className="space-y-2">
        <div className="text-xs font-medium text-slate-700 dark:text-slate-300">
          Select Target Career Role
        </div>
        <div className="flex flex-wrap gap-2">
          {ROLE_BENCHMARKS.map((role) => {
            const active = activeStudent.targetRole === role.title;
            return (
              <button
                key={role.id}
                type="button"
                onClick={() => setTargetRole(role.title)}
                className={`px-3.5 py-2 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap ${
                  active
                    ? 'bg-slate-900 dark:bg-blue-600 text-white border-slate-900 dark:border-blue-600'
                    : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:border-slate-300 dark:hover:border-slate-600'
                }`}
              >
                {role.title}
              </button>
            );
          })}
        </div>
      </section>

      {error && (
        <div
          role="alert"
          className="p-4 rounded-xl border border-red-200 dark:border-red-900 bg-red-50 dark:bg-red-950/50 text-sm text-red-800 dark:text-red-200"
        >
          {error}
        </div>
      )}

      {strategyNote && (
        <div className="p-5 rounded-xl border border-blue-200 dark:border-blue-800 bg-blue-50/70 dark:bg-blue-950/40 space-y-3">
          <div>
            <div className="text-xs font-semibold text-blue-800 dark:text-blue-300">
              Why this? — AI Roadmap Strategy
            </div>
            <p className="text-sm text-slate-800 dark:text-slate-200 mt-1 leading-relaxed">
              {strategyNote}
            </p>
          </div>
          {aiGapSummary.length > 0 && (
            <div className="pt-3 border-t border-blue-200/70 dark:border-blue-800/70 grid grid-cols-1 md:grid-cols-2 gap-3">
              {aiGapSummary.map((gap, idx) => (
                <div key={idx} className="text-xs text-slate-700 dark:text-slate-300">
                  <span className="font-semibold text-slate-900 dark:text-slate-100">
                    {gap.skillName}
                  </span>{' '}
                  <span className="font-mono text-amber-700 dark:text-amber-400 tabular-nums">
                    ({gap.current} → {gap.target})
                  </span>
                  : {gap.whyCritical}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Left: Skill Gap Bars */}
        <section className="lg:col-span-5 p-6 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-5 self-start">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                Skill Gap Comparison
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Current vs. {activeStudent.targetRole} target
              </p>
            </div>
            <button
              type="button"
              onClick={() => setActiveModule('learn')}
              className="text-xs font-medium text-blue-700 dark:text-blue-400 hover:underline"
            >
              Close Gaps →
            </button>
          </div>

          <div className="space-y-4">
            {gaps.map((g) => (
              <div key={g.skillId} className="space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-medium text-slate-900 dark:text-slate-100">
                    {g.skillName}
                  </span>
                  <span className="font-mono tabular-nums text-slate-600 dark:text-slate-400">
                    {g.current} / {g.target}
                  </span>
                </div>
                <div className="relative h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                  <div
                    className="absolute top-0 bottom-0 w-0.5 bg-slate-500 dark:bg-slate-300 z-10"
                    style={{ left: `${g.target}%` }}
                  />
                  <div
                    className={`h-full rounded-full transition-all duration-300 ${
                      g.priority === 'Met'
                        ? 'bg-emerald-600'
                        : g.priority === 'Moderate'
                        ? 'bg-amber-500'
                        : 'bg-red-600'
                    }`}
                    style={{ width: `${g.current}%` }}
                  />
                </div>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  {g.whyItMatters}
                </p>
              </div>
            ))}
          </div>
        </section>

        {/* Right: Semester Timeline */}
        <section className="lg:col-span-7 space-y-4">
          <div>
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              Semester-by-Semester Timeline
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Click any milestone status to progress or mark complete (updates your Skill Graph).
            </p>
          </div>

          {activeStudent.roadmap.length === 0 ? (
            <div className="p-8 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-center space-y-3">
              <p className="text-sm text-slate-600 dark:text-slate-400">
                No roadmap milestones generated yet for {activeStudent.targetRole}.
              </p>
              <button
                type="button"
                onClick={handleGenerateRoadmap}
                className="px-4 py-2 text-xs font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors"
              >
                Generate AI Semester Roadmap
              </button>
            </div>
          ) : (
            <div className="relative pl-6 space-y-4 before:absolute before:left-2.5 before:top-3 before:bottom-3 before:w-px before:bg-slate-200 dark:before:bg-slate-800">
              {activeStudent.roadmap.map((item) => {
                const isDone = item.status === 'completed';
                const isActive = item.status === 'in_progress';
                return (
                  <div key={item.id} className="relative">
                    <span
                      className={`absolute -left-[19px] top-5 w-3 h-3 rounded-full border-2 ${
                        isDone
                          ? 'bg-emerald-600 border-emerald-600'
                          : isActive
                          ? 'bg-white dark:bg-slate-900 border-blue-600 dark:border-blue-400'
                          : 'bg-white dark:bg-slate-900 border-slate-300 dark:border-slate-600'
                      }`}
                    />

                    <div className="p-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="text-xs text-slate-500 dark:text-slate-400">
                          {item.semester} · {item.type} ·{' '}
                          <span className="font-mono tabular-nums">
                            {item.estimatedHours}h
                          </span>
                          {item.source === 'adaptive_loop' && (
                            <span className="text-amber-700 dark:text-amber-400 font-medium">
                              {' '}
                              · Auto-injected by Adaptive Loop
                            </span>
                          )}
                          {item.source === 'job_gap' && (
                            <span className="text-blue-700 dark:text-blue-400 font-medium">
                              {' '}
                              · Added from Job Match
                            </span>
                          )}
                        </div>

                        <button
                          type="button"
                          onClick={() => toggleRoadmapItemStatus(item.id)}
                          className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium rounded-md border transition-colors whitespace-nowrap ${
                            isDone
                              ? 'bg-emerald-50 dark:bg-emerald-950/50 text-emerald-800 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800'
                              : isActive
                              ? 'bg-blue-50 dark:bg-blue-950/50 text-blue-800 dark:text-blue-300 border-blue-200 dark:border-blue-800'
                              : 'bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-700'
                          }`}
                        >
                          {isDone ? (
                            <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                          ) : isActive ? (
                            <Clock className="w-3.5 h-3.5" aria-hidden="true" />
                          ) : (
                            <Circle className="w-3.5 h-3.5" aria-hidden="true" />
                          )}
                          {isDone
                            ? 'Completed'
                            : isActive
                            ? 'In Progress'
                            : 'Planned'}
                        </button>
                      </div>

                      <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                        {item.title}
                      </h3>

                      <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                        <strong className="font-medium text-slate-800 dark:text-slate-200">
                          Why this?{' '}
                        </strong>
                        {item.rationale}
                      </p>

                      <div className="text-xs text-slate-500 dark:text-slate-400">
                        Skills targeted:{' '}
                        {item.skillIds.map((id) => getSkillMeta(id).name).join(' · ')}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
