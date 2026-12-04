import { useState } from 'react';
import { ArrowRight, Loader2, Plus, Sparkles } from 'lucide-react';
import { useCareerOS } from '../../context/CareerOSContext';
import { ROLE_BENCHMARKS } from '../../data/seedData';
import type { CareerPathSuggestion } from '../../types/career';
import { getSkillMeta } from '../../utils/skillGraph';

export function OnboardingModule() {
  const {
    activeStudent,
    skillsCatalog,
    updateStudentProfile,
    setSkillProficiency,
    setTargetRole,
    setCareerSuggestions,
    setActiveModule,
    addProject,
  } = useCareerOS();

  const [branch, setBranch] = useState(activeStudent.branch);
  const [year, setYear] = useState<1 | 2 | 3 | 4>(activeStudent.year);
  const [cgpa, setCgpa] = useState(String(activeStudent.cgpa));
  const [goals, setGoals] = useState(activeStudent.goals);
  const [interestInput, setInterestInput] = useState('');
  const [selectedSkillId, setSelectedSkillId] = useState(skillsCatalog[0].id);
  const [skillLevel, setSkillLevel] = useState(65);

  const [projTitle, setProjTitle] = useState('');
  const [projSummary, setProjSummary] = useState('');
  const [projImpact, setProjImpact] = useState('');
  const [projSkills, setProjSkills] = useState<string[]>(['typescript', 'react']);

  const [loadingAi, setLoadingAi] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSaveBasics = (e: React.FormEvent) => {
    e.preventDefault();
    updateStudentProfile({
      branch,
      year,
      cgpa: Math.min(10, Math.max(0, Number(cgpa) || 7.5)),
      goals,
    });
  };

  const handleAddInterest = () => {
    const trimmed = interestInput.trim();
    if (!trimmed) return;
    if (!activeStudent.interests.includes(trimmed)) {
      updateStudentProfile({
        interests: [...activeStudent.interests, trimmed],
      });
    }
    setInterestInput('');
  };

  const handleRemoveInterest = (item: string) => {
    updateStudentProfile({
      interests: activeStudent.interests.filter((i) => i !== item),
    });
  };

  const handleUpsertSkill = () => {
    setSkillProficiency(
      selectedSkillId,
      skillLevel,
      'self',
      'Added or calibrated during Onboarding & Discover.'
    );
  };

  const handleQuickProject = (e: React.FormEvent) => {
    e.preventDefault();
    if (!projTitle.trim()) return;
    addProject({
      title: projTitle.trim(),
      summary:
        projSummary.trim() ||
        'Student engineering project logged during discovery.',
      impactMetric: projImpact.trim() || 'Demonstrated functional prototype',
      techStack: projSkills.length > 0 ? projSkills : ['typescript'],
      repoUrl: 'https://github.com/student/project',
      semester: `Sem ${year * 2}`,
      verified: true,
    });
    setProjTitle('');
    setProjSummary('');
    setProjImpact('');
  };

  const handleSuggestPaths = async () => {
    setLoadingAi(true);
    setError(null);
    try {
      const res = await fetch('/api/ai/career-suggestions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          student: {
            ...activeStudent,
            branch,
            year,
            cgpa: Number(cgpa) || activeStudent.cgpa,
            goals,
          },
          availableRoles: ROLE_BENCHMARKS.map((r) => ({
            title: r.title,
            summary: r.summary,
            avgSalaryBand: r.avgSalaryBand,
            coreSkills: r.coreSkillIds.map((id) => getSkillMeta(id).name),
          })),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Failed to generate career suggestions.');
      }
      setCareerSuggestions(data.suggestions as CareerPathSuggestion[]);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to reach AI advisor.');
    } finally {
      setLoadingAi(false);
    }
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-6">
        <div>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Stage 01 · Onboarding &amp; Discover
          </p>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-100 tracking-tight mt-1">
            Initialize &amp; Calibrate Your Skill Graph
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-1 max-w-2xl">
            Every module in CareerOS reads from this profile. Update your academic context,
            skills, projects, and interests—then let AI recommend your 3 highest-fit career tracks.
          </p>
        </div>

        <button
          type="button"
          onClick={handleSuggestPaths}
          disabled={loadingAi}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 disabled:opacity-60 rounded-lg transition-colors whitespace-nowrap shrink-0"
        >
          {loadingAi ? (
            <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
          ) : (
            <Sparkles className="w-4 h-4" aria-hidden="true" />
          )}
          {loadingAi ? 'Analyzing Skill Graph...' : 'Suggest 3 Career Paths'}
        </button>
      </div>

      {error && (
        <div
          role="alert"
          className="p-4 rounded-xl border border-red-200 dark:border-red-900 bg-red-50 dark:bg-red-950/50 text-sm text-red-800 dark:text-red-200"
        >
          {error}
        </div>
      )}

      {/* AI Career Suggestions Output */}
      {activeStudent.careerSuggestions.length > 0 && (
        <section aria-labelledby="career-paths-heading" className="space-y-4">
          <div>
            <h2
              id="career-paths-heading"
              className="text-base font-semibold text-slate-900 dark:text-slate-100"
            >
              Recommended Career Paths
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Ranked from your Skill Graph proficiencies, project evidence, and stated interests.
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
            {activeStudent.careerSuggestions.map((path, idx) => {
              const isSelected = activeStudent.targetRole === path.roleTitle;
              return (
                <div
                  key={`${path.roleTitle}_${idx}`}
                  className={`p-5 rounded-xl border bg-white dark:bg-slate-900 flex flex-col justify-between transition-colors ${
                    isSelected
                      ? 'border-blue-600 dark:border-blue-500'
                      : 'border-slate-200 dark:border-slate-800'
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
                      <span>Rank 0{idx + 1} · {path.salaryBand}</span>
                      <span className="font-mono font-semibold text-blue-700 dark:text-blue-400 tabular-nums">
                        {path.fitScore}% fit
                      </span>
                    </div>

                    <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100 mt-2">
                      {path.roleTitle}
                    </h3>

                    <div className="mt-3 pt-3 border-t border-slate-100 dark:border-slate-800">
                      <div className="text-xs font-medium text-slate-800 dark:text-slate-200">
                        Why this?
                      </div>
                      <p className="text-xs text-slate-600 dark:text-slate-400 mt-1 leading-relaxed">
                        {path.whyFit}
                      </p>
                    </div>

                    <div className="mt-3 space-y-2 text-xs">
                      <div>
                        <span className="font-medium text-emerald-700 dark:text-emerald-400">
                          Strengths:{' '}
                        </span>
                        <span className="text-slate-600 dark:text-slate-400">
                          {path.keyStrengths.join(' · ')}
                        </span>
                      </div>
                      <div>
                        <span className="font-medium text-amber-700 dark:text-amber-400">
                          Primary Gaps:{' '}
                        </span>
                        <span className="text-slate-600 dark:text-slate-400">
                          {path.primaryGaps.join(' · ')}
                        </span>
                      </div>
                      <div className="text-slate-500 dark:text-slate-400">
                        {path.growthOutlook}
                      </div>
                    </div>
                  </div>

                  <div className="mt-5 pt-3 border-t border-slate-100 dark:border-slate-800">
                    <button
                      type="button"
                      onClick={() => {
                        setTargetRole(path.roleTitle);
                        setActiveModule('roadmap');
                      }}
                      className={`w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg transition-colors whitespace-nowrap ${
                        isSelected
                          ? 'bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-800'
                          : 'bg-slate-900 dark:bg-blue-600 text-white hover:bg-slate-800 dark:hover:bg-blue-700'
                      }`}
                    >
                      {isSelected ? 'Active Target · View Roadmap' : 'Pick Role & Build Roadmap'}
                      <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Forms Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <form
          onSubmit={handleSaveBasics}
          className="lg:col-span-6 p-6 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-5"
        >
          <div>
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              Academic Context &amp; Goals
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Shapes semester timeline length and placement cohort grouping.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="sm:col-span-2">
              <label
                htmlFor="branch-input"
                className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1"
              >
                Branch / Major
              </label>
              <input
                id="branch-input"
                type="text"
                value={branch}
                onChange={(e) => setBranch(e.target.value)}
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>

            <div>
              <label
                htmlFor="year-select"
                className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1"
              >
                Current Year
              </label>
              <select
                id="year-select"
                value={year}
                onChange={(e) => setYear(Number(e.target.value) as 1 | 2 | 3 | 4)}
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600"
              >
                <option value={1}>Year 1 (First Year)</option>
                <option value={2}>Year 2 (Sophomore)</option>
                <option value={3}>Year 3 (Junior)</option>
                <option value={4}>Year 4 (Final Year)</option>
              </select>
            </div>

            <div>
              <label
                htmlFor="cgpa-input"
                className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1"
              >
                CGPA (out of 10)
              </label>
              <input
                id="cgpa-input"
                type="number"
                step="0.1"
                min="0"
                max="10"
                value={cgpa}
                onChange={(e) => setCgpa(e.target.value)}
                className="w-full px-3 py-2 text-sm font-mono tabular-nums rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="goals-input"
              className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1"
            >
              Career Objective
            </label>
            <textarea
              id="goals-input"
              rows={2}
              value={goals}
              onChange={(e) => setGoals(e.target.value)}
              className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
          </div>

          <div>
            <div className="text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
              Technical Interests
            </div>
            <div className="flex gap-2">
              <input
                type="text"
                placeholder="e.g. Distributed Systems, Applied AI"
                value={interestInput}
                onChange={(e) => setInterestInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleAddInterest();
                  }
                }}
                className="flex-1 px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
              <button
                type="button"
                onClick={handleAddInterest}
                className="px-3 py-2 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 whitespace-nowrap"
              >
                Add
              </button>
            </div>
            <div className="flex flex-wrap gap-x-4 gap-y-1 mt-2.5 text-xs text-slate-600 dark:text-slate-400">
              {activeStudent.interests.map((interest) => (
                <button
                  key={interest}
                  type="button"
                  onClick={() => handleRemoveInterest(interest)}
                  className="inline-flex items-center gap-1 hover:text-red-700 dark:hover:text-red-400 transition-colors"
                  title="Click to remove interest"
                >
                  <span>{interest}</span>
                  <span className="text-slate-400">×</span>
                </button>
              ))}
            </div>
          </div>

          <div className="pt-2 flex justify-end">
            <button
              type="submit"
              className="px-4 py-2 text-xs font-medium text-white bg-slate-900 dark:bg-blue-600 hover:bg-slate-800 dark:hover:bg-blue-700 rounded-lg transition-colors whitespace-nowrap"
            >
              Save Context to Skill Graph
            </button>
          </div>
        </form>

        <div className="lg:col-span-6 space-y-6">
          <div className="p-6 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-4">
            <div>
              <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                Calibrate Skill Graph Nodes
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Adjust self-assessed proficiency or add missing skills before running AI analysis.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-end">
              <div className="sm:col-span-6">
                <label
                  htmlFor="skill-select"
                  className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1"
                >
                  Canonical Skill
                </label>
                <select
                  id="skill-select"
                  value={selectedSkillId}
                  onChange={(e) => {
                    const id = e.target.value;
                    setSelectedSkillId(id);
                    setSkillLevel(activeStudent.skills[id]?.proficiency ?? 50);
                  }}
                  className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600"
                >
                  {skillsCatalog.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name} ({activeStudent.skills[s.id]?.proficiency ?? 0})
                    </option>
                  ))}
                </select>
              </div>

              <div className="sm:col-span-3">
                <label
                  htmlFor="skill-prof"
                  className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1"
                >
                  Level: <span className="font-mono">{skillLevel}</span>
                </label>
                <input
                  id="skill-prof"
                  type="range"
                  min={10}
                  max={95}
                  value={skillLevel}
                  onChange={(e) => setSkillLevel(Number(e.target.value))}
                  className="w-full accent-blue-600"
                />
              </div>

              <div className="sm:col-span-3">
                <button
                  type="button"
                  onClick={handleUpsertSkill}
                  className="w-full px-3 py-2 text-xs font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors whitespace-nowrap"
                >
                  Update Node
                </button>
              </div>
            </div>
          </div>

          <form
            onSubmit={handleQuickProject}
            className="p-6 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-4"
          >
            <div>
              <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                Log Verified Project
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Logging a project automatically verifies and boosts its stack skills in your graph.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <input
                type="text"
                placeholder="Project title (e.g. Distributed Cache CLI)"
                value={projTitle}
                onChange={(e) => setProjTitle(e.target.value)}
                className="px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
              <input
                type="text"
                placeholder="Measured impact (e.g. 3x faster queries)"
                value={projImpact}
                onChange={(e) => setProjImpact(e.target.value)}
                className="px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>

            <input
              type="text"
              placeholder="Brief architecture summary"
              value={projSummary}
              onChange={(e) => setProjSummary(e.target.value)}
              className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600"
            />

            <div>
              <div className="text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                Stack Skills Verified
              </div>
              <div className="flex flex-wrap gap-1.5">
                {skillsCatalog.slice(0, 10).map((s) => {
                  const active = projSkills.includes(s.id);
                  return (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() =>
                        setProjSkills((prev) =>
                          prev.includes(s.id)
                            ? prev.filter((x) => x !== s.id)
                            : [...prev, s.id]
                        )
                      }
                      className={`px-2.5 py-1 text-xs rounded-md border transition-colors ${
                        active
                          ? 'bg-slate-900 dark:bg-blue-600 text-white border-slate-900 dark:border-blue-600'
                          : 'bg-white dark:bg-slate-950 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:border-slate-300'
                      }`}
                    >
                      {s.name.split(' ')[0]}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="flex justify-end">
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-slate-900 dark:text-slate-100 border border-slate-300 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 rounded-lg transition-colors whitespace-nowrap"
              >
                <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                Add Project to Graph
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
