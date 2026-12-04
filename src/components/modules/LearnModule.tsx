import { useMemo, useState } from 'react';
import { Check, ExternalLink } from 'lucide-react';
import { useCareerOS } from '../../context/CareerOSContext';
import { computeSkillGaps, getSkillMeta } from '../../utils/skillGraph';

export function LearnModule() {
  const {
    activeStudent,
    learningResources,
    completeLearningResource,
  } = useCareerOS();

  const [filterMode, setFilterMode] = useState<'gaps' | 'all' | 'completed'>('gaps');

  const gaps = computeSkillGaps(activeStudent);
  const gapMap = useMemo(() => {
    const map = new Map<string, (typeof gaps)[number]>();
    for (const g of gaps) map.set(g.skillId, g);
    return map;
  }, [gaps]);

  const sortedResources = useMemo(() => {
    return [...learningResources]
      .filter((res) => {
        const isDone = activeStudent.completedResourceIds.includes(res.id);
        if (filterMode === 'completed') return isDone;
        if (filterMode === 'gaps') {
          const g = gapMap.get(res.skillId);
          return (g && g.gap > 0) || !isDone;
        }
        return true;
      })
      .sort((a, b) => {
        const gapA = gapMap.get(a.skillId)?.gap ?? 0;
        const gapB = gapMap.get(b.skillId)?.gap ?? 0;
        return gapB - gapA;
      });
  }, [learningResources, filterMode, activeStudent.completedResourceIds, gapMap]);

  return (
    <div className="space-y-8">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-6">
        <div>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Stage 03 · Learn &amp; Skill Remediation
          </p>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-100 tracking-tight mt-1">
            Curated Labs Ranked by Your Skill Gaps
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-1 max-w-2xl">
            Completing a resource updates your living Skill Graph proficiency, marks it course-verified,
            and automatically syncs matching roadmap milestones.
          </p>
        </div>

        <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg self-start">
          {(
            [
              { id: 'gaps', label: 'Priority Gaps' },
              { id: 'all', label: 'All 15 Skills' },
              { id: 'completed', label: `Completed (${activeStudent.completedResourceIds.length})` },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilterMode(tab.id)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                filterMode === tab.id
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-sm'
                  : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {sortedResources.length === 0 ? (
        <div className="p-8 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-center space-y-2">
          <p className="text-sm text-slate-600 dark:text-slate-400">
            No resources match this filter yet.
          </p>
          <button
            type="button"
            onClick={() => setFilterMode('all')}
            className="text-xs font-medium text-blue-700 dark:text-blue-400 hover:underline"
          >
            View all 15 skill resources
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {sortedResources.map((res) => {
            const skill = getSkillMeta(res.skillId);
            const gapInfo = gapMap.get(res.skillId);
            const currentProf = activeStudent.skills[res.skillId]?.proficiency ?? 0;
            const isCompleted = activeStudent.completedResourceIds.includes(res.id);

            return (
              <div
                key={res.id}
                className="p-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 flex flex-col justify-between gap-4"
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
                    <span>
                      {skill.name} · {res.format} · {res.duration}
                    </span>
                    <span className="font-mono tabular-nums text-slate-700 dark:text-slate-300">
                      {currentProf}/100
                      {gapInfo && gapInfo.gap > 0 ? ` (Gap -${gapInfo.gap})` : ''}
                    </span>
                  </div>

                  <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                    {res.title}
                  </h3>

                  <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                    <strong className="font-medium text-slate-800 dark:text-slate-200">
                      Why this?{' '}
                    </strong>
                    {gapInfo && gapInfo.gap > 0
                      ? `Closes your ${gapInfo.gap}-point gap for ${activeStudent.targetRole}. `
                      : ''}
                    {res.whyRecommended}
                  </p>
                </div>

                <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-3">
                  <a
                    href={res.url}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 text-xs font-medium text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white"
                  >
                    {res.provider}
                    <ExternalLink className="w-3 h-3" aria-hidden="true" />
                  </a>

                  {isCompleted ? (
                    <span className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800 rounded-lg">
                      <Check className="w-3.5 h-3.5" aria-hidden="true" />
                      Completed &amp; Synced
                    </span>
                  ) : (
                    <button
                      type="button"
                      onClick={() => completeLearningResource(res.id, res.skillId)}
                      className="px-3.5 py-1.5 text-xs font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors whitespace-nowrap"
                    >
                      Mark Completed (+16 pts)
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
