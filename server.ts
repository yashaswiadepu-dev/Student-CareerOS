import 'dotenv/config';
import express from 'express';
import type { Request, Response } from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, Type } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
app.use(express.json({ limit: '1mb' }));

const MODEL_NAME = 'gemini-4-hydrogen';

function getAiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY is not configured in environment.');
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function handleAiError(res: Response, error: unknown, context: string) {
  const message =
    error instanceof Error ? error.message : 'Unknown AI service error';
  console.error(`[CareerOS AI Error - ${context}]:`, error);
  res.status(502).json({
    error: `Failed to ${context}: ${message}`,
  });
}

// 1. Career Path Suggestions (Onboarding & Discover)
app.post('/api/ai/career-suggestions', async (req: Request, res: Response) => {
  try {
    const ai = getAiClient();
    const { student, availableRoles } = req.body;

    const prompt = `Analyze this student's living Skill Graph and recommend the 3 best-fit career paths from the target roles or closely aligned engineering tracks.
Student Profile:
- Name: ${student.name}
- Branch: ${student.branch}, Year ${student.year}, CGPA: ${student.cgpa}
- Interests: ${(student.interests || []).join(', ')}
- Goals: ${student.goals}
- Skills (0-100): ${JSON.stringify(student.skills)}
- Projects: ${JSON.stringify(student.projects?.map((p: { title: string; techStack: string[]; impactMetric: string }) => ({ title: p.title, techStack: p.techStack, impactMetric: p.impactMetric })))}
- Available Role Benchmarks: ${JSON.stringify(availableRoles)}

Requirements:
- Return exactly 3 ranked career path suggestions.
- Every suggestion MUST include a clear, evidence-backed "whyFit" referencing specific skills and projects from the student's Skill Graph.
- Include concrete strengths and primary skill gaps.`;

    const response = await ai.models.generateContent({
      model: MODEL_NAME,
      contents: prompt,
      config: {
        systemInstruction:
          'You are CareerOS, an analytical academic and career advisor. Always output strictly valid JSON matching the schema. Ground every explanation in specific student metrics.',
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            suggestions: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  roleTitle: { type: Type.STRING },
                  fitScore: { type: Type.INTEGER },
                  whyFit: { type: Type.STRING },
                  keyStrengths: {
                    type: Type.ARRAY,
                    items: { type: Type.STRING },
                  },
                  primaryGaps: {
                    type: Type.ARRAY,
                    items: { type: Type.STRING },
                  },
                  salaryBand: { type: Type.STRING },
                  growthOutlook: { type: Type.STRING },
                },
                required: [
                  'roleTitle',
                  'fitScore',
                  'whyFit',
                  'keyStrengths',
                  'primaryGaps',
                  'salaryBand',
                  'growthOutlook',
                ],
              },
            },
          },
          required: ['suggestions'],
        },
      },
    });

    const parsed = JSON.parse(response.text || '{"suggestions":[]}');
    res.json(parsed);
  } catch (error) {
    handleAiError(res, error, 'generate career suggestions');
  }
});

// 2. Semester-by-Semester Roadmap Generation
app.post('/api/ai/roadmap', async (req: Request, res: Response) => {
  try {
    const ai = getAiClient();
    const { student, targetRole, skillGaps, canonicalSkills } = req.body;

    const prompt = `Compare this student's current Skill Graph against the requirements for "${targetRole}", list the top skill gaps, and generate a personalized semester-by-semester career roadmap.
Student Year: ${student.year} (of 4-year degree), Branch: ${student.branch}
Current Skills: ${JSON.stringify(student.skills)}
Computed Skill Gaps (sorted by urgency): ${JSON.stringify(skillGaps)}
Canonical Skill IDs allowed: ${JSON.stringify(canonicalSkills.map((s: { id: string; name: string }) => `${s.id} (${s.name})`))}

Requirements:
- Return "gapSummary": 3 to 5 prioritized skill gaps with current vs target proficiency and "whyCritical" explaining the gap's career impact.
- Create 4 to 6 actionable roadmap items across upcoming semesters (e.g., "Sem ${(student.year * 2)} · Active", "Sem ${Math.min(8, student.year * 2 + 1)} · Next", etc.).
- Mix "Course", "Project", and "Milestone" types.
- Use ONLY valid canonical skill IDs from the provided list in skillIds.
- Every item MUST have an explainable "rationale" stating WHY it closes a gap or proves readiness.`;

    const response = await ai.models.generateContent({
      model: MODEL_NAME,
      contents: prompt,
      config: {
        systemInstruction:
          'You are CareerOS Roadmap Architect. Return strictly structured JSON with explicit gap comparison and concrete, realistic semester items grounded in the student skill gaps.',
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            strategySummary: { type: Type.STRING },
            whyThisSequence: { type: Type.STRING },
            gapSummary: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  skillName: { type: Type.STRING },
                  current: { type: Type.INTEGER },
                  target: { type: Type.INTEGER },
                  whyCritical: { type: Type.STRING },
                },
                required: ['skillName', 'current', 'target', 'whyCritical'],
              },
            },
            items: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  semester: { type: Type.STRING },
                  title: { type: Type.STRING },
                  type: { type: Type.STRING },
                  skillIds: {
                    type: Type.ARRAY,
                    items: { type: Type.STRING },
                  },
                  estimatedHours: { type: Type.INTEGER },
                  rationale: { type: Type.STRING },
                },
                required: [
                  'semester',
                  'title',
                  'type',
                  'skillIds',
                  'estimatedHours',
                  'rationale',
                ],
              },
            },
          },
          required: ['strategySummary', 'whyThisSequence', 'gapSummary', 'items'],
        },
      },
    });

    const parsed = JSON.parse(response.text || '{}');
    res.json(parsed);
  } catch (error) {
    handleAiError(res, error, 'generate roadmap');
  }
});

// 3. ATS-Friendly Resume Tailoring (supports seeded job or pasted JD)
app.post('/api/ai/tailor-resume', async (req: Request, res: Response) => {
  try {
    const ai = getAiClient();
    const { student, job, pastedJobDescription, skillNames } = req.body;

    const targetJobBlock = pastedJobDescription
      ? `Pasted Job Description:\n${pastedJobDescription}`
      : `Target Job: ${job.title} at ${job.company} (${job.type}, ${job.location})
Job Description: ${job.description}
Required Skills: ${JSON.stringify(job.requiredSkills)}`;

    const prompt = `Tailor an ATS-friendly resume from the student's living Skill Graph for this specific job description.
${targetJobBlock}
Student: ${student.name} (${student.branch}, Year ${student.year}, CGPA ${student.cgpa})
Student Skills: ${JSON.stringify(student.skills)}
Student Projects: ${JSON.stringify(student.projects)}
Student Certificates: ${JSON.stringify(student.certificates)}
Skill Name Lookup: ${JSON.stringify(skillNames)}

Requirements:
- Write a crisp 2-sentence ATS-aligned professional summary tailored to the job description.
- Select the top prioritized skills matching the job description.
- Rewrite 3-4 impact-driven bullet points anchored strictly to the student's real projects/certificates (never invent fake employers or projects).
- For each bullet, explain "whyIncluded" (which JD keywords/skills it satisfies).
- Provide "missingKeywordsNotice" and "overallWhy" explaining the ATS match score.`;

    const response = await ai.models.generateContent({
      model: MODEL_NAME,
      contents: prompt,
      config: {
        systemInstruction:
          'You are an ATS Resume Architect. Never fabricate projects or credentials; only reframe verified student projects and certificates.',
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            atsMatchScore: { type: Type.INTEGER },
            summary: { type: Type.STRING },
            prioritizedSkills: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
            },
            tailoredBullets: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  projectTitle: { type: Type.STRING },
                  bullet: { type: Type.STRING },
                  whyIncluded: { type: Type.STRING },
                },
                required: ['projectTitle', 'bullet', 'whyIncluded'],
              },
            },
            missingKeywordsNotice: { type: Type.STRING },
            overallWhy: { type: Type.STRING },
          },
          required: [
            'atsMatchScore',
            'summary',
            'prioritizedSkills',
            'tailoredBullets',
            'missingKeywordsNotice',
            'overallWhy',
          ],
        },
      },
    });

    const parsed = JSON.parse(response.text || '{}');
    res.json(parsed);
  } catch (error) {
    handleAiError(res, error, 'tailor resume');
  }
});

// 4. Generate Mock Interview Question
app.post('/api/ai/interview/question', async (req: Request, res: Response) => {
  try {
    const ai = getAiClient();
    const {
      targetRole,
      interviewType,
      companyContext,
      focusSkill,
      previousQuestions,
    } = req.body;

    const prompt = `Generate 1 realistic ${interviewType} interview question for a candidate targeting "${targetRole}" (${companyContext}).
Focus Skill: ${focusSkill.id} (${focusSkill.name}) — Student's current proficiency: ${focusSkill.proficiency}/100.
Avoid repeating these previous questions: ${JSON.stringify(previousQuestions || [])}

Requirements:
- Ask a specific, practical question (not generic trivia).
- Provide "whyAsked" explaining why this question tests the target skill gap.
- Provide 3 short "rubricHints" indicating what a strong answer covers.`;

    const response = await ai.models.generateContent({
      model: MODEL_NAME,
      contents: prompt,
      config: {
        systemInstruction:
          'You are a Principal Engineer & Hiring Manager conducting a structured interview.',
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            question: { type: Type.STRING },
            focusSkillId: { type: Type.STRING },
            focusSkillName: { type: Type.STRING },
            whyAsked: { type: Type.STRING },
            rubricHints: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
            },
          },
          required: [
            'question',
            'focusSkillId',
            'focusSkillName',
            'whyAsked',
            'rubricHints',
          ],
        },
      },
    });

    const parsed = JSON.parse(response.text || '{}');
    res.json(parsed);
  } catch (error) {
    handleAiError(res, error, 'generate interview question');
  }
});

// 5. Evaluate Mock Interview Answer & Write Back to Skill Graph
app.post('/api/ai/interview/evaluate', async (req: Request, res: Response) => {
  try {
    const ai = getAiClient();
    const {
      targetRole,
      interviewType,
      companyContext,
      question,
      answer,
      focusSkillId,
      focusSkillName,
      currentProficiency,
    } = req.body;

    const prompt = `Evaluate this candidate's interview response strictly and fairly, then compute exact Skill Graph updates.
Target Role: ${targetRole} (${companyContext})
Interview Type: ${interviewType}
Primary Tested Skill: ${focusSkillId} (${focusSkillName}), Current Proficiency: ${currentProficiency}/100
Question: ${question}
Candidate Answer: ${answer}

Requirements:
- Score clarity (0-100), depth (0-100), relevance (0-100), and overall (0-100).
- Determine outcome: "Strong Pass" (>=78), "Developing" (60-77), or "Needs Remediation" (<60).
- Provide actionable "feedback" and a transparent "whyExplanation" explaining how the scores were derived.
- Compute "skillDeltas" (realistic adjustments between -5 and +6 points for "${focusSkillId}" and optionally "communication").
- If overall < 72 or depth < 68, set adaptiveAction.needed = true and propose a concrete remediation task to inject into the student's roadmap.`;

    const response = await ai.models.generateContent({
      model: MODEL_NAME,
      contents: prompt,
      config: {
        systemInstruction:
          'You are an objective engineering interviewer. Evaluate answers rigorously—short or vague answers should score lower with constructive remediation.',
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            scores: {
              type: Type.OBJECT,
              properties: {
                clarity: { type: Type.INTEGER },
                depth: { type: Type.INTEGER },
                relevance: { type: Type.INTEGER },
                overall: { type: Type.INTEGER },
              },
              required: ['clarity', 'depth', 'relevance', 'overall'],
            },
            outcome: { type: Type.STRING },
            feedback: { type: Type.STRING },
            whyExplanation: { type: Type.STRING },
            skillDeltas: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  skillId: { type: Type.STRING },
                  skillName: { type: Type.STRING },
                  delta: { type: Type.INTEGER },
                  reason: { type: Type.STRING },
                },
                required: ['skillId', 'skillName', 'delta', 'reason'],
              },
            },
            adaptiveAction: {
              type: Type.OBJECT,
              properties: {
                needed: { type: Type.BOOLEAN },
                title: { type: Type.STRING },
                rationale: { type: Type.STRING },
                skillIds: {
                  type: Type.ARRAY,
                  items: { type: Type.STRING },
                },
                estimatedHours: { type: Type.INTEGER },
              },
              required: [
                'needed',
                'title',
                'rationale',
                'skillIds',
                'estimatedHours',
              ],
            },
          },
          required: [
            'scores',
            'outcome',
            'feedback',
            'whyExplanation',
            'skillDeltas',
            'adaptiveAction',
          ],
        },
      },
    });

    const parsed = JSON.parse(response.text || '{}');
    res.json(parsed);
  } catch (error) {
    handleAiError(res, error, 'evaluate interview answer');
  }
});

// 6. Adaptive Loop: Post-Rejection Diagnosis & Roadmap Injection
app.post('/api/ai/adaptive-rejection', async (req: Request, res: Response) => {
  try {
    const ai = getAiClient();
    const { student, job, missingSkills, rejectionReason } = req.body;

    const prompt = `A student experienced a job application/interview rejection and CareerOS must automatically update their roadmap.
Student: ${student.name}, Target Role: ${student.targetRole}, Year ${student.year}
Job: ${job.title} at ${job.company}
Missing/Below-Threshold Skills: ${JSON.stringify(missingSkills)}
Recruiter/Stage Note: ${rejectionReason || 'Did not clear technical screening threshold on required systems & stack skills.'}

Requirements:
- Explain "whyRejected" transparently based on the skill gaps.
- Provide 2 concrete "remediationItems" (projects or labs) using valid skillIds from missingSkills to immediately close the gap.`;

    const response = await ai.models.generateContent({
      model: MODEL_NAME,
      contents: prompt,
      config: {
        systemInstruction:
          'You are the CareerOS Adaptive Feedback Engine. Turn rejections into structured, explainable roadmap updates.',
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            diagnosis: { type: Type.STRING },
            whyRejected: { type: Type.STRING },
            remediationItems: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  title: { type: Type.STRING },
                  type: { type: Type.STRING },
                  semester: { type: Type.STRING },
                  skillIds: {
                    type: Type.ARRAY,
                    items: { type: Type.STRING },
                  },
                  rationale: { type: Type.STRING },
                  estimatedHours: { type: Type.INTEGER },
                },
                required: [
                  'title',
                  'type',
                  'semester',
                  'skillIds',
                  'rationale',
                  'estimatedHours',
                ],
              },
            },
          },
          required: ['diagnosis', 'whyRejected', 'remediationItems'],
        },
      },
    });

    const parsed = JSON.parse(response.text || '{}');
    res.json(parsed);
  } catch (error) {
    handleAiError(res, error, 'analyze rejection for adaptive loop');
  }
});

async function startServer() {
  const PORT = Number(process.env.PORT) || 3000;

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`CareerOS server running at http://0.0.0.0:${PORT}`);
  });
}

startServer();
