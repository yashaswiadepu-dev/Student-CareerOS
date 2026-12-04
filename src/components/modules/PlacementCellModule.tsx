import { useMemo, useState } from 'react';
import { ArrowUpRight } from 'lucide-react';
import { useCareerOS } from '../../context/CareerOSContext';
import { computeReadinessScore, computeSkillGaps } from '../../utils/skillGraph';

export function PlacementCellModule() {
  const {
    students,
    jobs,
    skillsCatalog,
    activeStudentId,
    setActiveStudentId,
    setActiveModule,
  } = useCareerOS();

  const [riskFilter, setRiskFilter] = useState<'all' | 'at_risk' | 'ready'>('all');

  const cohortRows = useMemo(() => {
    return students.map((stu) => {
      const readiness = computeReadinessScore(stu);
      const gaps = computeSkillGaps(stu);
      const criticalGaps = gaps.filter((g) => g.priority === 'Critical');
      return {
        student: stu,
        readiness,
        criticalGaps,
      };
    });
  }, [students]);

  const avgReadiness = Math.round(
    cohortRows.reduce((sum, r) => sum + r.readiness.overall, 0) /
      Math.max(1, cohortRows.length)
  );
  const readyCount = cohortRows.filter((r) => r.readiness.overall >= 78).length;
  const onTrackCount = cohortRows.filter(
    (r) => r.readiness.overall >= 60 && r.readiness.overall < 78
  ).length;
  const atRiskCount = cohortRows.filter((r) => r.readiness.overall < 60).length;

  const marketVsCohort = useMemo(() => {
    return skillsCatalog
      .map((skill) => {
        const jobsRequiring = jobs.filter((j) =>
          j.requiredSkills.some((req) => req.skillId === skill.id)
        );
        const demandPct = Math.round((jobsRequiring.length / jobs.length) * 100);
        const avgReqThreshold =
          jobsRequiring.length > 0
            ? Math.round(
                jobsRequiring.reduce(
                  (acc, j) =>
                    acc +
                    (j.requiredSkills.find((r) => r.skillId === skill.id)
                      ?.minProficiency ?? 70),
                  0
                ) / jobsRequiring.length
              )
            : 65;

        const cohortAvg = Math.round(
          students.reduce(
            (acc, stu) => acc + (stu.skills[skill.id]?.proficiency ?? 0),
            0
          ) / Math.max(1, students.length)
        );

        const deficit = Math.max(0, avgReqThreshold - cohortAvg);
        return {
          skill,
          jobCount: jobsRequiring.length,
          demandPct,
          avgReqThreshold,
          cohortAvg,
          deficit,
        };
      })
      .sort((a, b) => b.deficit - a.deficit);
  }, [skillsCatalog, jobs, students]);

  const filteredRoster = cohortRows.filter((row) => {
    if (riskFilter === 'at_risk') return row.readiness.overall < 65;
    if (riskFilter === 'ready') return row.readiness.overall >= 78;
    return true;
  });

  return (
    <div className="space-y-8">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-6">
        <div>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Module 09 · Placement Cell &amp; Mentor Intelligence
          </p>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-100 tracking-tight mt-1">
            Cohort Skill Gaps &amp; Placement Readiness
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-1 max-w-2xl">
            Live cohort telemetry aggregated from all {students.length} student Skill Graphs
            against {jobs.length} active industry job descriptions.
          </p>
        </div>

        <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg self-start">
          {(
            [
              { id: 'all', label: `All Students (${students.length})` },
              { id: 'at_risk', label: 'At Risk (<65)' },
              { id: 'ready', label: `Job Ready (${readyCount})` },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setRiskFilter(tab.id)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                riskFilter === tab.id
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-sm'
                  : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Top Cohort KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
          <div className="text-xs text-slate-500 dark:text-slate-400">Cohort Avg Readiness</div>
          <div className="text-2xl font-mono font-bold text-slate-900 dark:text-slate-100 tabular-nums mt-1">
            {avgReadiness} / 100
          </div>
          <div className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Across {students.length} active Skill Graphs
          </div>
        </div>

        <div className="p-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
          <div className="text-xs text-slate-500 dark:text-slate-400">Job-Ready Students</div>
          <div className="text-2xl font-mono font-bold text-emerald-700 dark:text-emerald-400 tabular-nums mt-1">
            {readyCount}
          </div>
          <div className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Readiness score ≥ 78
          </div>
        </div>

        <div className="p-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
          <div className="text-xs text-slate-500 dark:text-slate-400">Students At Risk</div>
          <div className="text-2xl font-mono font-bold text-red-700 dark:text-red-400 tabular-nums mt-1">
            {atRiskCount}
          </div>
          <div className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Score &lt; 60 · Needs mentor intervention
          </div>
        </div>

        <div className="p-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
          <div className="text-xs text-slate-500 dark:text-slate-400">Largest Cohort Deficit</div>
          <div className="text-lg font-bold text-slate-900 dark:text-slate-100 mt-1 truncate">
            {marketVsCohort[0]?.skill.name}
          </div>
          <div className="text-xs font-mono text-amber-700 dark:text-amber-400 tabular-nums mt-1">
            -{marketVsCohort[0]?.deficit} pts vs market bar
          </div>
        </div>
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Readiness Distribution */}
        <section className="lg:col-span-4 p-6 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-5">
          <div>
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              Readiness Distribution
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Cohort tier segmentation across active students
            </p>
          </div>

          <div className="space-y-4">
            {[
              {
                label: 'Job Ready (78–100)',
                count: readyCount,
                color: 'bg-emerald-600',
              },
              {
                label: 'On Track (60–77)',
                count: onTrackCount,
                color: 'bg-blue-600',
              },
              {
                label: 'At Risk (0–59)',
                count: atRiskCount,
                color: 'bg-red-600',
              },
            ].map((bucket) => {
              const pct = Math.round(
                (bucket.count / Math.max(1, students.length)) * 100
              );
              return (
                <div key={bucket.label} className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-slate-800 dark:text-slate-200">
                      {bucket.label}
                    </span>
                    <span className="font-mono tabular-nums text-slate-600 dark:text-slate-400">
                      {bucket.count} ({pct}%)
                    </span>
                  </div>
                  <div className="h-2.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                    <div
                      className={`h-full rounded-full ${bucket.color}`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>

          <div className="pt-4 border-t border-slate-100 dark:border-slate-800 text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
            Insight: At-risk students show lowest scores in{' '}
            <strong className="text-slate-900 dark:text-slate-100">
              {marketVsCohort
                .slice(0, 2)
                .map((m) => m.skill.name)
                .join(' and ')}
            </strong>
            . Schedule cohort bootcamps before campus interviews.
          </div>
        </section>

        {/* Market Demand vs Cohort Supply */}
        <section className="lg:col-span-8 p-6 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-4">
          <div>
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              In-Demand Skills vs. Cohort Supply
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Compares average proficiency required by the {jobs.length} open job descriptions
              against cohort average proficiency.
            </p>
          </div>

          <div className="space-y-3">
            {marketVsCohort.slice(0, 8).map((row) => (
              <div key={row.skill.id} className="space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-medium text-slate-900 dark:text-slate-100">
                    {row.skill.name}{' '}
                    <span className="text-slate-400 dark:text-slate-500 font-normal">
                      · {row.jobCount}/{jobs.length} jobs
                    </span>
                  </span>
                  <span className="font-mono tabular-nums text-slate-600 dark:text-slate-400">
                    Cohort {row.cohortAvg} vs Req {row.avgReqThreshold}{' '}
                    <strong
                      className={
                        row.deficit > 15
                          ? 'text-red-700 dark:text-red-400'
                          : row.deficit > 0
                          ? 'text-amber-700 dark:text-amber-400'
                          : 'text-emerald-700 dark:text-emerald-400'
                      }
                    >
                      {row.deficit > 0 ? `(-${row.deficit})` : '(Met)'}
                    </strong>
                  </span>
                </div>

                <div className="relative h-2.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                  <div
                    className="absolute top-0 bottom-0 w-0.5 bg-slate-700 dark:bg-slate-200 z-10"
                    style={{ left: `${row.avgReqThreshold}%` }}
                  />
                  <div
                    className={`h-full rounded-full ${
                      row.deficit > 15
                        ? 'bg-red-500'
                        : row.deficit > 0
                        ? 'bg-amber-500'
                        : 'bg-emerald-600'
                    }`}
                    style={{ width: `${row.cohortAvg}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </section>
      </div>

      {/* Cohort Student Table */}
      <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800">
          <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
            Student Cohort Roster &amp; Risk Signals
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Inspect any student&apos;s live Skill Graph or intervene on critical skill gaps.
          </p>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 text-xs text-slate-500 dark:text-slate-400 bg-slate-50/70 dark:bg-slate-950/60">
                <th className="py-2.5 px-6 font-medium">Student</th>
                <th className="py-2.5 px-4 font-medium">Year &amp; Branch</th>
                <th className="py-2.5 px-4 font-medium">Target Role</th>
                <th className="py-2.5 px-4 font-medium">Top Critical Gaps</th>
                <th className="py-2.5 px-4 font-medium text-right">Readiness</th>
                <th className="py-2.5 px-6 font-medium text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-sm">
              {filteredRoster.map(({ student, readiness, criticalGaps }) => {
                const isActive = student.id === activeStudentId;
                return (
                  <tr
                    key={student.id}
                    className={`hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition-colors ${
                      isActive ? 'bg-blue-50/40 dark:bg-blue-950/30' : ''
                    }`}
                  >
                    <td className="py-3.5 px-6">
                      <div className="flex items-center gap-3">
                        <img
                          src={student.avatarUrl}
                          alt={student.name}
                          referrerPolicy="no-referrer"
                          className="w-8 h-8 rounded-lg object-cover bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 shrink-0"
                        />
                        <div>
                          <div className="font-medium text-slate-900 dark:text-slate-100">
                            {student.name}
                          </div>
                          <div className="text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums">
                            CGPA {student.cgpa}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="py-3.5 px-4 text-xs text-slate-600 dark:text-slate-400">
                      Year {student.year} · {student.branch}
                    </td>
                    <td className="py-3.5 px-4 text-xs font-medium text-slate-800 dark:text-slate-200">
                      {student.targetRole}
                    </td>
                    <td className="py-3.5 px-4 text-xs text-slate-600 dark:text-slate-400">
                      {criticalGaps.length > 0
                        ? criticalGaps
                            .slice(0, 2)
                            .map((g) => `${g.skillName.split(' ')[0]} (-${g.gap})`)
                            .join(' · ')
                        : 'No critical gaps'}
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      <div className="font-mono font-semibold text-slate-900 dark:text-slate-100 tabular-nums">
                        {readiness.overall}
                      </div>
                      <div
                        className={`text-[11px] font-medium ${
                          readiness.tier === 'Job Ready'
                            ? 'text-emerald-700 dark:text-emerald-400'
                            : readiness.tier === 'On Track'
                            ? 'text-blue-700 dark:text-blue-400'
                            : 'text-red-700 dark:text-red-400'
                        }`}
                      >
                        {readiness.tier}
                      </div>
                    </td>
                    <td className="py-3.5 px-6 text-right">
                      <button
                        type="button"
                        onClick={() => {
                          setActiveStudentId(student.id);
                          setActiveModule('dashboard');
                        }}
                        className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 rounded-lg whitespace-nowrap"
                      >
                        {isActive ? 'Viewing' : 'Inspect Graph'}
                        <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
