import { useState } from 'react';
import { Loader2, Send, Sparkles } from 'lucide-react';
import { useCareerOS } from '../../context/CareerOSContext';
import { computeSkillGaps, getSkillMeta } from '../../utils/skillGraph';

interface GeneratedQuestion {
  question: string;
  focusSkillId: string;
  focusSkillName: string;
  whyAsked: string;
  rubricHints: string[];
}

export function InterviewModule() {
  const { activeStudent, recordInterviewResult, setActiveModule } = useCareerOS();

  const gaps = computeSkillGaps(activeStudent);
  const defaultFocus = gaps[0]?.skillId || 'system_design';

  const [interviewType, setInterviewType] = useState<'Technical' | 'HR'>('Technical');
  const [companyContext, setCompanyContext] = useState('Stripe / Product Engineering');
  const [focusSkillId, setFocusSkillId] = useState(defaultFocus);

  const [activeQuestion, setActiveQuestion] = useState<GeneratedQuestion | null>(null);
  const [answer, setAnswer] = useState('');
  const [loadingQ, setLoadingQ] = useState(false);
  const [loadingEval, setLoadingEval] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleGenerateQuestion = async () => {
    setLoadingQ(true);
    setError(null);
    try {
      const skillMeta = getSkillMeta(focusSkillId);
      const currentProf = activeStudent.skills[focusSkillId]?.proficiency ?? 45;
      const res = await fetch('/api/ai/interview/question', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          targetRole: activeStudent.targetRole,
          interviewType,
          companyContext,
          focusSkill: {
            id: focusSkillId,
            name: skillMeta.name,
            proficiency: currentProf,
          },
          previousQuestions: activeStudent.interviews.map((i) => i.question),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Failed to generate question.');
      }
      setActiveQuestion(data as GeneratedQuestion);
      setAnswer('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Question error.');
    } finally {
      setLoadingQ(false);
    }
  };

  const handleEvaluateAnswer = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeQuestion || !answer.trim()) return;

    setLoadingEval(true);
    setError(null);
    try {
      const currentProf =
        activeStudent.skills[activeQuestion.focusSkillId]?.proficiency ?? 45;
      const res = await fetch('/api/ai/interview/evaluate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          targetRole: activeStudent.targetRole,
          interviewType,
          companyContext,
          question: activeQuestion.question,
          answer: answer.trim(),
          focusSkillId: activeQuestion.focusSkillId,
          focusSkillName: activeQuestion.focusSkillName,
          currentProficiency: currentProf,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Failed to evaluate answer.');
      }

      const outcome =
        data.outcome === 'Strong Pass' || data.outcome === 'Developing'
          ? data.outcome
          : 'Needs Remediation';

      recordInterviewResult(
        {
          role: activeStudent.targetRole,
          companyContext,
          type: interviewType,
          question: activeQuestion.question,
          answer: answer.trim(),
          scores: data.scores,
          feedback: data.feedback,
          whyExplanation: data.whyExplanation,
          skillDeltas: data.skillDeltas,
          outcome,
        },
        data.adaptiveAction
      );

      setActiveQuestion(null);
      setAnswer('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Evaluation failed.');
    } finally {
      setLoadingEval(false);
    }
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-6">
        <div>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Stage 05 · Practice — AI Mock Interviews
          </p>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-100 tracking-tight mt-1">
            Role-Specific Technical &amp; HR Evaluator
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-1 max-w-2xl">
            Every evaluated response writes verified skill deltas back into your Skill Graph and
            triggers Adaptive Loop remediation whenever depth gaps surface.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setActiveModule('adaptive')}
          className="px-3.5 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 rounded-lg whitespace-nowrap self-start"
        >
          View Adaptive Loop Log →
        </button>
      </div>

      {/* Setup Bar */}
      <div className="p-6 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 grid grid-cols-1 md:grid-cols-12 gap-4 items-end">
        <div className="md:col-span-3">
          <div className="text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
            Interview Format
          </div>
          <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg">
            {(['Technical', 'HR'] as const).map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => setInterviewType(t)}
                className={`flex-1 py-1.5 text-xs font-medium rounded-md transition-colors ${
                  interviewType === t
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-sm'
                    : 'text-slate-600 dark:text-slate-300'
                }`}
              >
                {t}
              </button>
            ))}
          </div>
        </div>

        <div className="md:col-span-3">
          <label
            htmlFor="focus-skill-select"
            className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5"
          >
            Skill Node to Test
          </label>
          <select
            id="focus-skill-select"
            value={focusSkillId}
            onChange={(e) => setFocusSkillId(e.target.value)}
            className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100"
          >
            {gaps.map((g) => (
              <option key={g.skillId} value={g.skillId}>
                {g.skillName} ({g.current}/{g.target})
              </option>
            ))}
          </select>
        </div>

        <div className="md:col-span-3">
          <label
            htmlFor="company-context"
            className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5"
          >
            Company / Loop Context
          </label>
          <input
            id="company-context"
            type="text"
            value={companyContext}
            onChange={(e) => setCompanyContext(e.target.value)}
            className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100"
          />
        </div>

        <div className="md:col-span-3">
          <button
            type="button"
            onClick={handleGenerateQuestion}
            disabled={loadingQ}
            className="w-full inline-flex items-center justify-center gap-2 px-4 py-2 text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 disabled:opacity-60 rounded-lg transition-colors whitespace-nowrap"
          >
            {loadingQ ? (
              <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
            ) : (
              <Sparkles className="w-4 h-4" aria-hidden="true" />
            )}
            {loadingQ ? 'Generating...' : 'Generate Question'}
          </button>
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

      {/* Active Prompt & Response Box */}
      {activeQuestion && (
        <form
          onSubmit={handleEvaluateAnswer}
          className="p-6 rounded-xl border border-blue-200 dark:border-blue-800 bg-white dark:bg-slate-900 space-y-5"
        >
          <div className="space-y-2">
            <div className="text-xs text-blue-700 dark:text-blue-400 font-medium">
              Testing {activeQuestion.focusSkillName} · {interviewType} Round
            </div>
            <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100 leading-snug">
              {activeQuestion.question}
            </h2>
            <p className="text-xs text-slate-600 dark:text-slate-400">
              <strong className="font-medium text-slate-800 dark:text-slate-200">
                Why this?{' '}
              </strong>
              {activeQuestion.whyAsked}
            </p>
            <div className="text-xs text-slate-500 dark:text-slate-400">
              Rubric dimensions: {activeQuestion.rubricHints.join(' · ')}
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label
                htmlFor="interview-answer"
                className="text-xs font-medium text-slate-700 dark:text-slate-300"
              >
                Your Structured Response
              </label>
              <button
                type="button"
                onClick={() =>
                  setAnswer(
                    `For ${activeQuestion.focusSkillName} in a ${activeStudent.targetRole} context, I would start by isolating the core bottleneck, establishing measurable SLAs, and applying explicit trade-offs around consistency, latency, and failure recovery with clear monitoring metrics.`
                  )
                }
                className="text-xs text-blue-700 dark:text-blue-400 hover:underline"
              >
                Insert brief draft
              </button>
            </div>
            <textarea
              id="interview-answer"
              rows={5}
              required
              placeholder="Explain your architecture, trade-offs, edge cases, or STAR story..."
              value={answer}
              onChange={(e) => setAnswer(e.target.value)}
              className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
          </div>

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={loadingEval || !answer.trim()}
              className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium text-white bg-slate-900 dark:bg-blue-600 hover:bg-slate-800 dark:hover:bg-blue-700 disabled:opacity-60 rounded-lg transition-colors whitespace-nowrap"
            >
              {loadingEval ? (
                <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
              ) : (
                <Send className="w-4 h-4" aria-hidden="true" />
              )}
              {loadingEval ? 'Scoring & Syncing Skill Graph...' : 'Submit & Evaluate Answer'}
            </button>
          </div>
        </form>
      )}

      {/* Interview History */}
      <section className="space-y-4">
        <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
          Evaluated Sessions &amp; Skill Graph Deltas ({activeStudent.interviews.length})
        </h2>

        {activeStudent.interviews.length === 0 ? (
          <div className="p-8 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-center text-sm text-slate-500 dark:text-slate-400">
            No mock interviews recorded yet. Generate a question above to run your first evaluation.
          </div>
        ) : (
          <div className="space-y-4">
            {activeStudent.interviews.map((rec) => (
              <div
                key={rec.id}
                className="p-6 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-4"
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 dark:border-slate-800 pb-3">
                  <div>
                    <div className="text-xs text-slate-500 dark:text-slate-400">
                      {rec.date} · {rec.type} · {rec.companyContext}
                    </div>
                    <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100 mt-0.5">
                      {rec.question}
                    </h3>
                  </div>

                  <div className="flex items-center gap-4 shrink-0">
                    <div className="text-right">
                      <div className="text-xs text-slate-500 dark:text-slate-400">Overall</div>
                      <div className="text-lg font-mono font-bold text-slate-900 dark:text-slate-100 tabular-nums">
                        {rec.scores.overall}/100
                      </div>
                    </div>
                    <div
                      className={`text-xs font-semibold ${
                        rec.outcome === 'Strong Pass'
                          ? 'text-emerald-700 dark:text-emerald-400'
                          : rec.outcome === 'Developing'
                          ? 'text-amber-700 dark:text-amber-400'
                          : 'text-red-700 dark:text-red-400'
                      }`}
                    >
                      {rec.outcome}
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-4 text-xs py-1">
                  <div>
                    <span className="text-slate-500 dark:text-slate-400">Clarity: </span>
                    <span className="font-mono font-semibold text-slate-900 dark:text-slate-100 tabular-nums">
                      {rec.scores.clarity}
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-500 dark:text-slate-400">Depth: </span>
                    <span className="font-mono font-semibold text-slate-900 dark:text-slate-100 tabular-nums">
                      {rec.scores.depth}
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-500 dark:text-slate-400">Relevance: </span>
                    <span className="font-mono font-semibold text-slate-900 dark:text-slate-100 tabular-nums">
                      {rec.scores.relevance}
                    </span>
                  </div>
                </div>

                <div className="space-y-2 text-xs text-slate-700 dark:text-slate-300 leading-relaxed">
                  <p>
                    <strong className="font-medium text-slate-900 dark:text-slate-100">
                      Improvement Tips:{' '}
                    </strong>
                    {rec.feedback}
                  </p>
                  <p>
                    <strong className="font-medium text-slate-900 dark:text-slate-100">
                      Why this?{' '}
                    </strong>
                    {rec.whyExplanation}
                  </p>
                </div>

                {rec.skillDeltas.length > 0 && (
                  <div className="pt-3 border-t border-slate-100 dark:border-slate-800 space-y-1">
                    <div className="text-xs font-medium text-slate-700 dark:text-slate-300">
                      Skill Graph Updates Applied
                    </div>
                    <div className="flex flex-wrap gap-x-5 gap-y-1 text-xs">
                      {rec.skillDeltas.map((sd, idx) => (
                        <span key={idx} className="text-slate-600 dark:text-slate-400">
                          {sd.skillName}:{' '}
                          <strong
                            className={`font-mono tabular-nums ${
                              sd.delta >= 0
                                ? 'text-emerald-700 dark:text-emerald-400'
                                : 'text-red-700 dark:text-red-400'
                            }`}
                          >
                            {sd.delta >= 0 ? `+${sd.delta}` : sd.delta}
                          </strong>{' '}
                          ({sd.reason})
                        </span>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
