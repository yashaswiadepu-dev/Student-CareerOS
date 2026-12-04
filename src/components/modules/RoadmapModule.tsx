import { useState } from 'react';
import { CheckCircle2, Circle, Clock, Loader2, Sparkles } from 'lucide-react';
import { useCareerOS } from '../../context/CareerOSContext';
import { ROLE_BENCHMARKS } from '../../data/seedData';
import type { RoadmapItem } from '../../types/career';
import { computeSkillGaps, getSkillMeta } from '../../utils/skillGraph';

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
      setStrategyNote(
        `${data.strategySummary} — ${data.whyThisSequence}`
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Roadmap generation failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 border-b border-slate-200 pb-6">
        <div>
          <p className="text-xs text-slate-500">
            Stage 02 · Roadmap &amp; Skill Gap Analysis
          </p>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight mt-1">
            Role Benchmarks &amp; Semester Plan
          </h1>
          <p className="text-sm text-slate-600 mt-1 max-w-2xl">
            Switch your target role to recalculate exact skill gaps in real time, then generate
            a semester-by-semester roadmap grounded in your Skill Graph.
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
          {loading ? 'Synthesizing Roadmap...' : 'Generate AI Semester Roadmap'}
        </button>
      </div>

      {/* Role Selector Bar */}
      <section aria-label="Target Role Selector" className="space-y-2">
        <div className="text-xs font-medium text-slate-700">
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
                    ? 'bg-slate-900 text-white border-slate-900'
                    : 'bg-white text-slate-700 border-slate-200 hover:border-slate-300'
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
          className="p-4 rounded-xl border border-red-200 bg-red-50 text-sm text-red-800"
        >
          {error}
        </div>
      )}

      {strategyNote && (
        <div className="p-5 rounded-xl border border-blue-200 bg-blue-50/70">
          <div className="text-xs font-semibold text-blue-800">
            Why This Roadmap Sequence
          </div>
          <p className="text-sm text-slate-800 mt-1 leading-relaxed">
            {strategyNote}
          </p>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Left: Skill Gap Bars */}
        <section className="lg:col-span-5 p-6 rounded-xl border border-slate-200 bg-white space-y-5 self-start">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-base font-semibold text-slate-900">
                Skill Gap Comparison
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Current vs. {activeStudent.targetRole} target
              </p>
            </div>
            <button
              type="button"
              onClick={() => setActiveModule('learn')}
              className="text-xs font-medium text-blue-700 hover:underline"
            >
              Close Gaps →
            </button>
          </div>

          <div className="space-y-4">
            {gaps.map((g) => (
              <div key={g.skillId} className="space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-medium text-slate-900">
                    {g.skillName}
                  </span>
                  <span className="font-mono tabular-nums text-slate-600">
                    {g.current} / {g.target}
                  </span>
                </div>
                <div className="relative h-2 rounded-full bg-slate-100 overflow-hidden">
                  {/* Target marker */}
                  <div
                    className="absolute top-0 bottom-0 w-0.5 bg-slate-400 z-10"
                    style={{ left: `${g.target}%` }}
                  />
                  {/* Current fill */}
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
                <p className="text-[11px] text-slate-500">{g.whyItMatters}</p>
              </div>
            ))}
          </div>
        </section>

        {/* Right: Semester Timeline */}
        <section className="lg:col-span-7 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-base font-semibold text-slate-900">
                Semester-by-Semester Timeline
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Click any milestone status to progress or mark complete (updates your Skill Graph).
              </p>
            </div>
          </div>

          {activeStudent.roadmap.length === 0 ? (
            <div className="p-8 rounded-xl border border-slate-200 bg-white text-center space-y-3">
              <p className="text-sm text-slate-600">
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
            <div className="relative pl-6 space-y-4 before:absolute before:left-2.5 before:top-3 before:bottom-3 before:w-px before:bg-slate-200">
              {activeStudent.roadmap.map((item) => {
                const isDone = item.status === 'completed';
                const isActive = item.status === 'in_progress';
                return (
                  <div key={item.id} className="relative">
                    {/* Timeline Node */}
                    <span
                      className={`absolute -left-[19px] top-5 w-3 h-3 rounded-full border-2 ${
                        isDone
                          ? 'bg-emerald-600 border-emerald-600'
                          : isActive
                          ? 'bg-white border-blue-600'
                          : 'bg-white border-slate-300'
                      }`}
                    />

                    <div className="p-5 rounded-xl border border-slate-200 bg-white space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="text-xs text-slate-500">
                          {item.semester} · {item.type} ·{' '}
                          <span className="font-mono tabular-nums">
                            {item.estimatedHours}h
                          </span>
                          {item.source === 'adaptive_loop' && (
                            <span className="text-amber-700 font-medium">
                              {' '}
                              · Auto-injected by Adaptive Loop
                            </span>
                          )}
                          {item.source === 'job_gap' && (
                            <span className="text-blue-700 font-medium">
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
                              ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                              : isActive
                              ? 'bg-blue-50 text-blue-800 border-blue-200'
                              : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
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

                      <h3 className="text-base font-semibold text-slate-900">
                        {item.title}
                      </h3>

                      <p className="text-xs text-slate-600 leading-relaxed">
                        <strong className="font-medium text-slate-800">Why:</strong>{' '}
                        {item.rationale}
                      </p>

                      <div className="text-xs text-slate-500">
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
