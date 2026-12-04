import { useState } from 'react';
import { Award, Check, Copy, ExternalLink, Loader2, Plus, Sparkles } from 'lucide-react';
import { useCareerOS } from '../../context/CareerOSContext';
import type { TailoredResume } from '../../types/career';
import { computeJobMatch, getSkillMeta } from '../../utils/skillGraph';

export function PortfolioModule() {
  const {
    activeStudent,
    jobs,
    skillsCatalog,
    addProject,
    addCertificate,
  } = useCareerOS();

  const [activeTab, setActiveTab] = useState<'portfolio' | 'resume'>('portfolio');
  const [jdSource, setJdSource] = useState<'seeded' | 'paste'>('seeded');
  const [selectedJobId, setSelectedJobId] = useState(jobs[0].id);
  const [pastedJd, setPastedJd] = useState(
    'We are hiring a Full-Stack Software Engineer proficient in TypeScript, React, Node.js, PostgreSQL, Docker containers, and System Design. Candidates should demonstrate production API reliability, CI/CD automation, and measurable product impact.'
  );
  const [tailoredResume, setTailoredResume] = useState<TailoredResume | null>(null);
  const [loadingResume, setLoadingResume] = useState(false);
  const [resumeError, setResumeError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  // Add project form state
  const [showProjForm, setShowProjForm] = useState(false);
  const [pTitle, setPTitle] = useState('');
  const [pSummary, setPSummary] = useState('');
  const [pMetric, setPMetric] = useState('');
  const [pRepo, setPRepo] = useState('https://github.com/student/repo');
  const [pStack, setPStack] = useState<string[]>(['typescript', 'react']);

  // Add certificate form state
  const [showCertForm, setShowCertForm] = useState(false);
  const [cName, setCName] = useState('');
  const [cIssuer, setCIssuer] = useState('');
  const [cCredId, setCCredId] = useState('');
  const [cSkills, setCSkills] = useState<string[]>(['docker']);

  const selectedJob = jobs.find((j) => j.id === selectedJobId) || jobs[0];
  const jobMatch = computeJobMatch(activeStudent, selectedJob);

  const verifiedSkills = Object.values(activeStudent.skills)
    .filter((s) => s.proficiency >= 50)
    .sort((a, b) => b.proficiency - a.proficiency);

  const handleAddProject = (e: React.FormEvent) => {
    e.preventDefault();
    if (!pTitle.trim()) return;
    addProject({
      title: pTitle.trim(),
      summary: pSummary.trim() || 'Full-stack production project.',
      impactMetric: pMetric.trim() || 'Shipped verified prototype',
      repoUrl: pRepo.trim() || 'https://github.com',
      semester: `Sem ${activeStudent.year * 2}`,
      techStack: pStack.length > 0 ? pStack : ['typescript'],
      verified: true,
    });
    setPTitle('');
    setPSummary('');
    setPMetric('');
    setShowProjForm(false);
  };

  const handleAddCert = (e: React.FormEvent) => {
    e.preventDefault();
    if (!cName.trim() || !cIssuer.trim()) return;
    addCertificate({
      name: cName.trim(),
      issuer: cIssuer.trim(),
      date: new Date().toISOString().slice(0, 10),
      credentialId: cCredId.trim() || `CERT-${Math.floor(1000 + Math.random() * 9000)}`,
      skillIds: cSkills.length > 0 ? cSkills : ['cloud_aws'],
    });
    setCName('');
    setCIssuer('');
    setCCredId('');
    setShowCertForm(false);
  };

  const handleTailorResume = async () => {
    if (jdSource === 'paste' && !pastedJd.trim()) return;
    setLoadingResume(true);
    setResumeError(null);
    try {
      const skillNames = Object.fromEntries(
        skillsCatalog.map((s) => [s.id, s.name])
      );
      const res = await fetch('/api/ai/tailor-resume', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          student: activeStudent,
          job: jdSource === 'seeded' ? selectedJob : undefined,
          pastedJobDescription: jdSource === 'paste' ? pastedJd.trim() : undefined,
          skillNames,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Failed to tailor resume.');
      }
      setTailoredResume({
        jobId: jdSource === 'seeded' ? selectedJob.id : 'custom_jd',
        jobTitle: jdSource === 'seeded' ? selectedJob.title : 'Custom Job Description',
        company: jdSource === 'seeded' ? selectedJob.company : 'Pasted JD',
        ...data,
      });
    } catch (err) {
      setResumeError(err instanceof Error ? err.message : 'Resume tailoring error.');
    } finally {
      setLoadingResume(false);
    }
  };

  const handleCopyResume = () => {
    if (!tailoredResume) return;
    const text = [
      `${activeStudent.name} · ${activeStudent.email}`,
      `${activeStudent.branch} · Year ${activeStudent.year} · CGPA ${activeStudent.cgpa}`,
      '',
      'SUMMARY',
      tailoredResume.summary,
      '',
      'KEY SKILLS',
      tailoredResume.prioritizedSkills.join(', '),
      '',
      'SELECTED PROJECTS',
      ...tailoredResume.tailoredBullets.map(
        (b) => `• ${b.projectTitle}: ${b.bullet}`
      ),
    ].join('\n');
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-6">
        <div>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Stage 04 · Prove — Portfolio &amp; ATS Resume
          </p>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-100 tracking-tight mt-1">
            Verified Portfolio &amp; Job-Tailored Resume
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-1 max-w-2xl">
            Your portfolio and ATS resume compile directly from your living Skill Graph—either
            against any matched role or any pasted job description.
          </p>
        </div>

        <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg self-start">
          <button
            type="button"
            onClick={() => setActiveTab('portfolio')}
            className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
              activeTab === 'portfolio'
                ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-sm'
                : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            Auto-Built Portfolio
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('resume')}
            className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
              activeTab === 'resume'
                ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-sm'
                : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            ATS Resume Tailor
          </button>
        </div>
      </div>

      {activeTab === 'portfolio' ? (
        <div className="space-y-8">
          <div className="p-6 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 flex flex-col sm:flex-row sm:items-center justify-between gap-6">
            <div className="flex items-center gap-4">
              <div className="w-16 h-16 rounded-xl overflow-hidden bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 shrink-0">
                <img
                  src={activeStudent.avatarUrl}
                  alt={activeStudent.name}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              </div>
              <div>
                <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100">
                  {activeStudent.name}
                </h2>
                <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">
                  {activeStudent.targetRole} · {activeStudent.branch} · CGPA{' '}
                  <span className="font-mono tabular-nums">{activeStudent.cgpa}</span>
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                  {activeStudent.goals}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setShowProjForm((v) => !v)}
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-800 dark:text-slate-200 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 rounded-lg whitespace-nowrap"
              >
                <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                Add Project
              </button>
              <button
                type="button"
                onClick={() => setShowCertForm((v) => !v)}
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-800 dark:text-slate-200 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 rounded-lg whitespace-nowrap"
              >
                <Award className="w-3.5 h-3.5" aria-hidden="true" />
                Add Certificate
              </button>
            </div>
          </div>

          {showProjForm && (
            <form
              onSubmit={handleAddProject}
              className="p-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-3"
            >
              <div className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                Add Verified Project
              </div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                <input
                  type="text"
                  required
                  placeholder="Project title"
                  value={pTitle}
                  onChange={(e) => setPTitle(e.target.value)}
                  className="px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100"
                />
                <input
                  type="text"
                  placeholder="Impact metric (e.g. -35% API latency)"
                  value={pMetric}
                  onChange={(e) => setPMetric(e.target.value)}
                  className="px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100"
                />
                <input
                  type="text"
                  placeholder="Repository URL"
                  value={pRepo}
                  onChange={(e) => setPRepo(e.target.value)}
                  className="px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100"
                />
              </div>
              <input
                type="text"
                placeholder="Architecture summary"
                value={pSummary}
                onChange={(e) => setPSummary(e.target.value)}
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100"
              />
              <div className="flex flex-wrap gap-1.5">
                {skillsCatalog.slice(0, 10).map((s) => (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() =>
                      setPStack((prev) =>
                        prev.includes(s.id)
                          ? prev.filter((x) => x !== s.id)
                          : [...prev, s.id]
                      )
                    }
                    className={`px-2.5 py-1 text-xs rounded-md border ${
                      pStack.includes(s.id)
                        ? 'bg-slate-900 dark:bg-blue-600 text-white border-slate-900 dark:border-blue-600'
                        : 'bg-white dark:bg-slate-950 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700'
                    }`}
                  >
                    {s.name.split(' ')[0]}
                  </button>
                ))}
              </div>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowProjForm(false)}
                  className="px-3 py-1.5 text-xs text-slate-600 dark:text-slate-400"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 text-xs font-medium text-white bg-blue-600 rounded-lg"
                >
                  Save Project
                </button>
              </div>
            </form>
          )}

          {showCertForm && (
            <form
              onSubmit={handleAddCert}
              className="p-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-3"
            >
              <div className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                Verify External Certificate
              </div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                <input
                  type="text"
                  required
                  placeholder="Certificate name"
                  value={cName}
                  onChange={(e) => setCName(e.target.value)}
                  className="px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100"
                />
                <input
                  type="text"
                  required
                  placeholder="Issuer (e.g. AWS, Coursera)"
                  value={cIssuer}
                  onChange={(e) => setCIssuer(e.target.value)}
                  className="px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100"
                />
                <input
                  type="text"
                  placeholder="Credential ID"
                  value={cCredId}
                  onChange={(e) => setCCredId(e.target.value)}
                  className="px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100"
                />
              </div>
              <div className="flex flex-wrap gap-1.5">
                {skillsCatalog.slice(0, 10).map((s) => (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() =>
                      setCSkills((prev) =>
                        prev.includes(s.id)
                          ? prev.filter((x) => x !== s.id)
                          : [...prev, s.id]
                      )
                    }
                    className={`px-2.5 py-1 text-xs rounded-md border ${
                      cSkills.includes(s.id)
                        ? 'bg-slate-900 dark:bg-blue-600 text-white border-slate-900 dark:border-blue-600'
                        : 'bg-white dark:bg-slate-950 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700'
                    }`}
                  >
                    {s.name.split(' ')[0]}
                  </button>
                ))}
              </div>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowCertForm(false)}
                  className="px-3 py-1.5 text-xs text-slate-600 dark:text-slate-400"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 text-xs font-medium text-white bg-blue-600 rounded-lg"
                >
                  Save Certificate
                </button>
              </div>
            </form>
          )}

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-7 space-y-4">
              <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                Proof-of-Work Projects ({activeStudent.projects.length})
              </h3>
              {activeStudent.projects.map((proj) => (
                <div
                  key={proj.id}
                  className="p-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-2.5"
                >
                  <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
                    <span>
                      {proj.semester} ·{' '}
                      {proj.verified ? 'Verified in Skill Graph' : 'Self-reported'}
                    </span>
                    <a
                      href={proj.repoUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 text-blue-700 dark:text-blue-400 hover:underline"
                    >
                      Repository
                      <ExternalLink className="w-3 h-3" aria-hidden="true" />
                    </a>
                  </div>
                  <h4 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                    {proj.title}
                  </h4>
                  <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                    {proj.summary}
                  </p>
                  <div className="pt-2 border-t border-slate-100 dark:border-slate-800 text-xs text-slate-700 dark:text-slate-300">
                    <span className="font-medium">Impact: </span>
                    {proj.impactMetric}
                  </div>
                  <div className="text-xs text-slate-500 dark:text-slate-400">
                    Stack: {proj.techStack.map((id) => getSkillMeta(id).name).join(' · ')}
                  </div>
                </div>
              ))}
            </div>

            <div className="lg:col-span-5 space-y-6">
              <div className="space-y-4">
                <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                  Verified Certificates ({activeStudent.certificates.length})
                </h3>
                {activeStudent.certificates.length === 0 ? (
                  <div className="p-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-xs text-slate-500 dark:text-slate-400">
                    No certificates logged yet. Add one above to strengthen Skill Graph proof.
                  </div>
                ) : (
                  activeStudent.certificates.map((cert) => (
                    <div
                      key={cert.id}
                      className="p-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-1.5"
                    >
                      <div className="text-xs text-slate-500 dark:text-slate-400">
                        {cert.issuer} · {cert.date} ·{' '}
                        <span className="font-mono">{cert.credentialId}</span>
                      </div>
                      <h4 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                        {cert.name}
                      </h4>
                      <div className="text-xs text-slate-600 dark:text-slate-400">
                        Skills verified:{' '}
                        {cert.skillIds.map((id) => getSkillMeta(id).name).join(' · ')}
                      </div>
                    </div>
                  ))
                )}
              </div>

              <div className="p-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-3">
                <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                  Strongest Verified Skills
                </h3>
                <div className="space-y-2">
                  {verifiedSkills.slice(0, 6).map((s) => (
                    <div
                      key={s.skillId}
                      className="flex items-center justify-between text-xs py-1 border-b border-slate-100 dark:border-slate-800 last:border-0"
                    >
                      <span className="text-slate-700 dark:text-slate-300 font-medium">
                        {getSkillMeta(s.skillId).name}
                      </span>
                      <span className="font-mono tabular-nums text-slate-900 dark:text-slate-100">
                        {s.proficiency}/100 · {s.verifiedBy.join(', ')}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      ) : (
        /* ATS Resume Tailor Tab */
        <div className="space-y-6">
          <div className="p-6 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="text-xs font-medium text-slate-700 dark:text-slate-300">
                Choose Job Description Source
              </div>
              <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg self-start">
                <button
                  type="button"
                  onClick={() => setJdSource('seeded')}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                    jdSource === 'seeded'
                      ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-sm'
                      : 'text-slate-600 dark:text-slate-300'
                  }`}
                >
                  Pick Matched Role
                </button>
                <button
                  type="button"
                  onClick={() => setJdSource('paste')}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                    jdSource === 'paste'
                      ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-sm'
                      : 'text-slate-600 dark:text-slate-300'
                  }`}
                >
                  Paste Job Description
                </button>
              </div>
            </div>

            <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
              {jdSource === 'seeded' ? (
                <div className="flex-1 space-y-1.5">
                  <label
                    htmlFor="job-resume-select"
                    className="block text-xs font-medium text-slate-700 dark:text-slate-300"
                  >
                    Target Job Listing
                  </label>
                  <select
                    id="job-resume-select"
                    value={selectedJobId}
                    onChange={(e) => setSelectedJobId(e.target.value)}
                    className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600"
                  >
                    {jobs.map((j) => {
                      const m = computeJobMatch(activeStudent, j);
                      return (
                        <option key={j.id} value={j.id}>
                          {j.company} — {j.title} ({m.fitScore}% Graph Fit)
                        </option>
                      );
                    })}
                  </select>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Pre-tailoring Graph Fit: {jobMatch.explanation}
                  </p>
                </div>
              ) : (
                <div className="flex-1 space-y-1.5">
                  <label
                    htmlFor="pasted-jd"
                    className="block text-xs font-medium text-slate-700 dark:text-slate-300"
                  >
                    Paste Any Job Description
                  </label>
                  <textarea
                    id="pasted-jd"
                    rows={4}
                    value={pastedJd}
                    onChange={(e) => setPastedJd(e.target.value)}
                    placeholder="Paste role responsibilities, required stack, and qualifications..."
                    className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600"
                  />
                </div>
              )}

              <button
                type="button"
                onClick={handleTailorResume}
                disabled={loadingResume || (jdSource === 'paste' && !pastedJd.trim())}
                className="inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 disabled:opacity-60 rounded-lg transition-colors whitespace-nowrap shrink-0"
              >
                {loadingResume ? (
                  <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                ) : (
                  <Sparkles className="w-4 h-4" aria-hidden="true" />
                )}
                {loadingResume ? 'Tailoring Resume...' : 'Generate Tailored ATS Resume'}
              </button>
            </div>
          </div>

          {resumeError && (
            <div
              role="alert"
              className="p-4 rounded-xl border border-red-200 dark:border-red-900 bg-red-50 dark:bg-red-950/50 text-sm text-red-800 dark:text-red-200"
            >
              {resumeError}
            </div>
          )}

          {tailoredResume ? (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              <div className="lg:col-span-8 p-8 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-6">
                <div className="flex items-start justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-4">
                  <div>
                    <h2 className="text-xl font-bold text-slate-900 dark:text-slate-100">
                      {activeStudent.name}
                    </h2>
                    <p className="text-xs text-slate-600 dark:text-slate-400 mt-1">
                      {activeStudent.email} · {activeStudent.branch} · Year{' '}
                      {activeStudent.year} · CGPA {activeStudent.cgpa}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={handleCopyResume}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 rounded-lg whitespace-nowrap"
                  >
                    {copied ? (
                      <Check className="w-3.5 h-3.5 text-emerald-700 dark:text-emerald-400" aria-hidden="true" />
                    ) : (
                      <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                    )}
                    {copied ? 'Copied' : 'Copy ATS Text'}
                  </button>
                </div>

                <section className="space-y-1.5">
                  <h3 className="text-xs font-semibold text-slate-500 dark:text-slate-400 tracking-wide">
                    TARGETED SUMMARY
                  </h3>
                  <p className="text-sm text-slate-800 dark:text-slate-200 leading-relaxed">
                    {tailoredResume.summary}
                  </p>
                </section>

                <section className="space-y-1.5">
                  <h3 className="text-xs font-semibold text-slate-500 dark:text-slate-400 tracking-wide">
                    PRIORITIZED TECHNICAL SKILLS
                  </h3>
                  <p className="text-sm text-slate-800 dark:text-slate-200">
                    {tailoredResume.prioritizedSkills.join(' · ')}
                  </p>
                </section>

                <section className="space-y-4">
                  <h3 className="text-xs font-semibold text-slate-500 dark:text-slate-400 tracking-wide">
                    VERIFIED PROJECT IMPACT BULLETS
                  </h3>
                  {tailoredResume.tailoredBullets.map((item, idx) => (
                    <div
                      key={idx}
                      className="space-y-1 pb-3 border-b border-slate-100 dark:border-slate-800 last:border-0"
                    >
                      <div className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                        {item.projectTitle}
                      </div>
                      <p className="text-sm text-slate-800 dark:text-slate-200 leading-relaxed">
                        • {item.bullet}
                      </p>
                      <p className="text-xs text-blue-700 dark:text-blue-400">
                        Why this? {item.whyIncluded}
                      </p>
                    </div>
                  ))}
                </section>
              </div>

              <div className="lg:col-span-4 space-y-4">
                <div className="p-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-3">
                  <div className="text-xs text-slate-500 dark:text-slate-400">
                    Estimated ATS Alignment ({tailoredResume.company})
                  </div>
                  <div className="text-3xl font-mono font-bold text-slate-900 dark:text-slate-100 tabular-nums">
                    {tailoredResume.atsMatchScore}%
                  </div>
                  <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                    <strong className="font-medium text-slate-800 dark:text-slate-200">
                      Why this?{' '}
                    </strong>
                    {tailoredResume.overallWhy}
                  </p>
                </div>

                <div className="p-5 rounded-xl border border-amber-200 dark:border-amber-900 bg-amber-50/70 dark:bg-amber-950/40 space-y-1.5">
                  <div className="text-xs font-semibold text-amber-900 dark:text-amber-300">
                    Keyword Gap Notice
                  </div>
                  <p className="text-xs text-amber-900 dark:text-amber-200 leading-relaxed">
                    {tailoredResume.missingKeywordsNotice}
                  </p>
                </div>
              </div>
            </div>
          ) : (
            <div className="p-10 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-center space-y-2">
              <p className="text-sm font-medium text-slate-800 dark:text-slate-200">
                Ready to tailor an ATS-aligned resume from your Skill Graph
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400 max-w-lg mx-auto">
                Choose any matched listing or paste a custom job description above—AI only uses
                your verified Skill Graph nodes, projects, and certificates.
              </p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
