import { ArrowRight } from 'lucide-react';
import { useCareerOS } from '../../context/CareerOSContext';
import {
  computeJourneyProgress,
  computeReadinessScore,
  computeSkillGaps,
  getRoleBenchmark,
} from '../../utils/skillGraph';
import { JourneyStepper } from '../charts/JourneyStepper';
import { ReadinessRing } from '../charts/ReadinessRing';
import { SkillRadarChart } from '../charts/SkillRadarChart';

export function DashboardModule() {
  const { activeStudent, setActiveModule } = useCareerOS();
  const readiness = computeReadinessScore(activeStudent);
  const gaps = computeSkillGaps(activeStudent);
  const journey = computeJourneyProgress(activeStudent);
  const benchmark = getRoleBenchmark(activeStudent.targetRole);

  const criticalCount = gaps.filter((g) => g.priority === 'Critical').length;
  const completedMilestones = activeStudent.roadmap.filter(
    (r) => r.status === 'completed'
  ).length;

  return (
    <div className="space-y-8">
      {/* Top Overview Row */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-6">
        <div>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {activeStudent.branch} · Year {activeStudent.year} · CGPA{' '}
            <span className="font-mono tabular-nums">{activeStudent.cgpa}</span>
          </p>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-100 tracking-tight mt-1">
            {activeStudent.name} — Living Skill Graph
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
            Target Role:{' '}
            <span className="font-medium text-slate-900 dark:text-slate-100">
              {benchmark.title}
            </span>{' '}
            · {benchmark.avgSalaryBand}
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setActiveModule('roadmap')}
            className="px-4 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 rounded-lg transition-colors whitespace-nowrap"
          >
            View Skill Gaps ({criticalCount} critical)
          </button>
          <button
            type="button"
            onClick={() => setActiveModule(journey.nextRecommendedAction.targetModule)}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors whitespace-nowrap"
          >
            {journey.nextRecommendedAction.ctaLabel}
            <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
        </div>
      </div>

      {/* Readiness & Next Recommended Action */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-5 p-6 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 flex flex-col justify-between gap-5">
          <ReadinessRing score={readiness.overall} tier={readiness.tier} />

          <div className="pt-4 border-t border-slate-100 dark:border-slate-800 space-y-2">
            <div className="grid grid-cols-3 gap-3 text-xs">
              <div>
                <div className="text-slate-500 dark:text-slate-400">Benchmarks</div>
                <div className="font-mono font-semibold text-slate-900 dark:text-slate-100 tabular-nums mt-0.5">
                  {readiness.benchmarkScore}%
                </div>
              </div>
              <div>
                <div className="text-slate-500 dark:text-slate-400">Verified Proof</div>
                <div className="font-mono font-semibold text-slate-900 dark:text-slate-100 tabular-nums mt-0.5">
                  {readiness.proofScore}%
                </div>
              </div>
              <div>
                <div className="text-slate-500 dark:text-slate-400">Practice</div>
                <div className="font-mono font-semibold text-slate-900 dark:text-slate-100 tabular-nums mt-0.5">
                  {readiness.practiceScore}%
                </div>
              </div>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
              <strong className="font-medium text-slate-700 dark:text-slate-300">Why this? </strong>
              {readiness.whySummary}
            </p>
          </div>
        </div>

        <div className="lg:col-span-7 p-6 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 flex flex-col justify-between">
          <div>
            <div className="text-xs font-medium text-blue-700 dark:text-blue-400">
              Next Recommended Action
            </div>
            <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100 mt-1">
              {journey.nextRecommendedAction.title}
            </h2>
            <p className="text-sm text-slate-600 dark:text-slate-400 mt-2 leading-relaxed">
              <strong className="font-medium text-slate-800 dark:text-slate-200">Why this? </strong>
              {journey.nextRecommendedAction.why}
            </p>
          </div>

          <div className="mt-6 pt-5 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-6 text-xs text-slate-600 dark:text-slate-400">
              <span>
                Roadmap:{' '}
                <strong className="font-mono text-slate-900 dark:text-slate-100 tabular-nums">
                  {completedMilestones}/{activeStudent.roadmap.length}
                </strong>{' '}
                done
              </span>
              <span>
                Verified Projects:{' '}
                <strong className="font-mono text-slate-900 dark:text-slate-100 tabular-nums">
                  {activeStudent.projects.length}
                </strong>
              </span>
              <span>
                Mock Interviews:{' '}
                <strong className="font-mono text-slate-900 dark:text-slate-100 tabular-nums">
                  {activeStudent.interviews.length}
                </strong>
              </span>
            </div>

            <button
              type="button"
              onClick={() => setActiveModule(journey.nextRecommendedAction.targetModule)}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-slate-900 dark:bg-blue-600 hover:bg-slate-800 dark:hover:bg-blue-700 rounded-lg transition-colors whitespace-nowrap"
            >
              {journey.nextRecommendedAction.ctaLabel}
              <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          </div>
        </div>
      </div>

      {/* Journey Stepper */}
      <section aria-labelledby="journey-heading" className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 id="journey-heading" className="text-base font-semibold text-slate-900 dark:text-slate-100">
            Student Journey Pipeline
          </h2>
          <span className="text-xs text-slate-500 dark:text-slate-400">
            Click any stage to jump directly into its workspace
          </span>
        </div>
        <JourneyStepper steps={journey.steps} onNavigate={setActiveModule} />
      </section>

      {/* Skill Graph Visualization */}
      <section className="p-6 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              Skill Graph Topology vs. {benchmark.title}
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Click any radar vertex to inspect proficiency, verification sources, and live evidence.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setActiveModule('learn')}
            className="text-xs font-medium text-blue-700 dark:text-blue-400 hover:underline self-start sm:self-auto"
          >
            Train weak nodes in Learn →
          </button>
        </div>

        <SkillRadarChart student={activeStudent} />
      </section>

      {/* Compact Role Benchmark Breakdown Table */}
      <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
          <div>
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              Live Skill Node Ledger
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Synchronized across Projects, Certificates, Learn Labs, and Mock Interviews.
            </p>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 text-xs text-slate-500 dark:text-slate-400 bg-slate-50/70 dark:bg-slate-950/60">
                <th className="py-2.5 px-6 font-medium">Skill</th>
                <th className="py-2.5 px-4 font-medium">Category</th>
                <th className="py-2.5 px-4 font-medium">Verification Sources</th>
                <th className="py-2.5 px-4 font-medium text-right">Current</th>
                <th className="py-2.5 px-4 font-medium text-right">Role Target</th>
                <th className="py-2.5 px-6 font-medium text-right">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-sm">
              {gaps.map((row) => (
                <tr key={row.skillId} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40 transition-colors">
                  <td className="py-3 px-6 font-medium text-slate-900 dark:text-slate-100">
                    {row.skillName}
                  </td>
                  <td className="py-3 px-4 text-xs text-slate-600 dark:text-slate-400">
                    {row.category}
                  </td>
                  <td className="py-3 px-4 text-xs text-slate-500 dark:text-slate-400">
                    {row.verifiedBy.length > 0
                      ? row.verifiedBy.join(' · ')
                      : 'Unverified'}
                  </td>
                  <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-900 dark:text-slate-100">
                    {row.current}
                  </td>
                  <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-500 dark:text-slate-400">
                    {row.target}
                  </td>
                  <td className="py-3 px-6 text-right text-xs font-medium">
                    <span
                      className={
                        row.priority === 'Met'
                          ? 'text-emerald-700 dark:text-emerald-400'
                          : row.priority === 'Moderate'
                          ? 'text-amber-700 dark:text-amber-400'
                          : 'text-red-700 dark:text-red-400'
                      }
                    >
                      {row.priority === 'Met' ? 'Benchmark Met' : `-${row.gap} pts (${row.priority})`}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
