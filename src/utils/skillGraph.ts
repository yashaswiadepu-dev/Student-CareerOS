import { CANONICAL_SKILLS, ROLE_BENCHMARKS } from '../data/seedData';
import type {
  JobListing,
  JourneyStage,
  RoleBenchmark,
  StudentProfile,
  VerificationSource,
} from '../types/career';

export function getSkillMeta(skillId: string) {
  return (
    CANONICAL_SKILLS.find((s) => s.id === skillId) || {
      id: skillId,
      name: skillId,
      category: 'Core CS' as const,
      description: '',
      dependencies: [],
      marketDemandScore: 70,
    }
  );
}

export function getRoleBenchmark(roleTitle: string): RoleBenchmark {
  return (
    ROLE_BENCHMARKS.find(
      (r) => r.title.toLowerCase() === roleTitle.toLowerCase()
    ) || ROLE_BENCHMARKS[0]
  );
}

export interface ReadinessBreakdown {
  overall: number;
  benchmarkScore: number;
  proofScore: number;
  practiceScore: number;
  whySummary: string;
  tier: 'Job Ready' | 'On Track' | 'Needs Attention';
}

export function computeReadinessScore(student: StudentProfile): ReadinessBreakdown {
  const benchmark = getRoleBenchmark(student.targetRole);
  const entries = Object.entries(benchmark.benchmarks);

  let totalRatio = 0;
  for (const [skillId, target] of entries) {
    const current = student.skills[skillId]?.proficiency ?? 0;
    totalRatio += Math.min(1, current / Math.max(1, target));
  }
  const benchmarkScore = Math.round((totalRatio / Math.max(1, entries.length)) * 100);

  // Proof score from verified projects, certificates, and verified skills
  const verifiedProjects = student.projects.filter((p) => p.verified).length;
  const totalProjects = student.projects.length;
  const certCount = student.certificates.length;
  const verifiedSkillCount = Object.values(student.skills).filter((s) =>
    s.verifiedBy.some((v) => v !== 'self')
  ).length;
  const proofScore = Math.min(
    100,
    Math.round(
      verifiedProjects * 25 +
        (totalProjects - verifiedProjects) * 10 +
        certCount * 15 +
        Math.min(35, verifiedSkillCount * 4)
    )
  );

  // Practice & Execution score from interviews and completed roadmap milestones
  const avgInterview =
    student.interviews.length > 0
      ? student.interviews.reduce((acc, i) => acc + i.scores.overall, 0) /
        student.interviews.length
      : 60;
  const completedRoadmap = student.roadmap.filter(
    (r) => r.status === 'completed'
  ).length;
  const practiceScore = Math.min(
    100,
    Math.round(avgInterview * 0.7 + Math.min(30, completedRoadmap * 12))
  );

  const overall = Math.round(
    benchmarkScore * 0.6 + proofScore * 0.25 + practiceScore * 0.15
  );

  const tier: ReadinessBreakdown['tier'] =
    overall >= 78 ? 'Job Ready' : overall >= 60 ? 'On Track' : 'Needs Attention';

  const whySummary = `${benchmarkScore}% skill-benchmark coverage for ${benchmark.title} (60% weight), ${proofScore}% verified project/certificate proof (25% weight), and ${practiceScore}% interview & roadmap execution (15% weight).`;

  return {
    overall,
    benchmarkScore,
    proofScore,
    practiceScore,
    whySummary,
    tier,
  };
}

export interface SkillGapItem {
  skillId: string;
  skillName: string;
  category: string;
  current: number;
  target: number;
  gap: number;
  priority: 'Critical' | 'Moderate' | 'Met';
  verifiedBy: VerificationSource[];
  whyItMatters: string;
}

export function computeSkillGaps(
  student: StudentProfile,
  roleTitle?: string
): SkillGapItem[] {
  const benchmark = getRoleBenchmark(roleTitle || student.targetRole);
  return Object.entries(benchmark.benchmarks)
    .map(([skillId, target]) => {
      const meta = getSkillMeta(skillId);
      const node = student.skills[skillId];
      const current = node?.proficiency ?? 0;
      const gap = Math.max(0, target - current);
      const priority: SkillGapItem['priority'] =
        gap >= 20 ? 'Critical' : gap > 0 ? 'Moderate' : 'Met';
      const whyItMatters =
        gap === 0
          ? `Exceeds ${benchmark.title} target (${current}/${target}).`
          : `${gap}-point gap against ${benchmark.title} benchmark (${target}); market demand ${meta.marketDemandScore}%.`;
      return {
        skillId,
        skillName: meta.name,
        category: meta.category,
        current,
        target,
        gap,
        priority,
        verifiedBy: node?.verifiedBy ?? [],
        whyItMatters,
      };
    })
    .sort((a, b) => b.gap - a.gap);
}

export interface JobMatchResult {
  job: JobListing;
  fitScore: number;
  matchedCount: number;
  totalRequired: number;
  matchedSkills: { skillId: string; skillName: string; current: number; required: number }[];
  missingSkills: { skillId: string; skillName: string; current: number; required: number; gap: number }[];
  explanation: string;
}

export function computeJobMatch(
  student: StudentProfile,
  job: JobListing
): JobMatchResult {
  const matchedSkills: JobMatchResult['matchedSkills'] = [];
  const missingSkills: JobMatchResult['missingSkills'] = [];
  let ratioSum = 0;

  for (const req of job.requiredSkills) {
    const meta = getSkillMeta(req.skillId);
    const current = student.skills[req.skillId]?.proficiency ?? 0;
    const ratio = Math.min(1, current / Math.max(1, req.minProficiency));
    ratioSum += ratio;

    if (current >= req.minProficiency - 5) {
      matchedSkills.push({
        skillId: req.skillId,
        skillName: meta.name,
        current,
        required: req.minProficiency,
      });
    } else {
      missingSkills.push({
        skillId: req.skillId,
        skillName: meta.name,
        current,
        required: req.minProficiency,
        gap: req.minProficiency - current,
      });
    }
  }

  const totalRequired = job.requiredSkills.length;
  const fitScore = Math.round((ratioSum / Math.max(1, totalRequired)) * 100);
  const missingNames = missingSkills.map((m) => m.skillName.split(' ')[0]);
  const explanation =
    missingSkills.length === 0
      ? `You match ${matchedSkills.length}/${totalRequired} required skills at or above threshold.`
      : `You match ${matchedSkills.length}/${totalRequired} skills. Missing: ${missingSkills
          .map((m) => `${m.skillName} (${m.current}/${m.required})`)
          .join(', ')}.`;

  void missingNames;

  return {
    job,
    fitScore,
    matchedCount: matchedSkills.length,
    totalRequired,
    matchedSkills,
    missingSkills,
    explanation,
  };
}

export interface JourneyStepState {
  stage: JourneyStage;
  description: string;
  status: 'completed' | 'active' | 'upcoming';
  metric: string;
}

export function computeJourneyProgress(student: StudentProfile): {
  steps: JourneyStepState[];
  nextRecommendedAction: {
    title: string;
    why: string;
    targetModule: 'onboarding' | 'roadmap' | 'learn' | 'portfolio' | 'interview' | 'jobs';
    ctaLabel: string;
  };
} {
  const gaps = computeSkillGaps(student);
  const criticalGaps = gaps.filter((g) => g.priority === 'Critical');
  const hasDiscover =
    student.interests.length > 0 && Boolean(student.targetRole);
  const hasPlan = student.roadmap.length > 0;
  const hasLearn =
    student.completedResourceIds.length > 0 || criticalGaps.length <= 1;
  const hasProve = student.projects.some((p) => p.verified) || student.certificates.length > 0;
  const hasPractice = student.interviews.length > 0;
  const hasApply = student.appliedJobIds.length > 0;

  const flags = [hasDiscover, hasPlan, hasLearn, hasProve, hasPractice, hasApply];
  const firstIncompleteIndex = flags.findIndex((f) => !f);

  const raw: Omit<JourneyStepState, 'status'>[] = [
    {
      stage: 'Discover',
      description: 'Profile & Career Paths',
      metric: `${student.interests.length} interests`,
    },
    {
      stage: 'Plan',
      description: 'Role & Semester Roadmap',
      metric: `${student.roadmap.length} milestones`,
    },
    {
      stage: 'Learn',
      description: 'Close Skill Gaps',
      metric: `${student.completedResourceIds.length} labs done`,
    },
    {
      stage: 'Prove',
      description: 'Portfolio & ATS Resume',
      metric: `${student.projects.length} projects`,
    },
    {
      stage: 'Practice',
      description: 'AI Mock Interviews',
      metric: `${student.interviews.length} sessions`,
    },
    {
      stage: 'Apply',
      description: 'Matched Opportunities',
      metric: `${student.appliedJobIds.length} applied`,
    },
  ];

  const steps: JourneyStepState[] = raw.map((item, idx) => ({
    ...item,
    status: flags[idx]
      ? 'completed'
      : idx === firstIncompleteIndex || (firstIncompleteIndex === -1 && idx === 5)
      ? 'active'
      : 'upcoming',
  }));

  // Determine highest-leverage next recommended action from living Skill Graph
  if (!hasPlan) {
    return {
      steps,
      nextRecommendedAction: {
        title: `Generate your ${student.targetRole} roadmap`,
        why: 'You have set your profile interests, but no semester roadmap is active yet.',
        targetModule: 'roadmap',
        ctaLabel: 'Open Roadmap',
      },
    };
  }
  if (criticalGaps.length > 0) {
    const topGap = criticalGaps[0];
    return {
      steps,
      nextRecommendedAction: {
        title: `Close your ${topGap.gap}-point gap in ${topGap.skillName}`,
        why: `${topGap.skillName} is currently ${topGap.current}/100 vs ${topGap.target}/100 needed for ${student.targetRole}. Completing its curated lab will raise job match scores immediately.`,
        targetModule: 'learn',
        ctaLabel: 'Start Skill Lab',
      },
    };
  }
  if (!hasPractice) {
    return {
      steps,
      nextRecommendedAction: {
        title: `Run a ${student.targetRole} technical mock interview`,
        why: 'Your core skill gaps are narrowing, but no mock interview telemetry is recorded in your Skill Graph yet.',
        targetModule: 'interview',
        ctaLabel: 'Start Mock Interview',
      },
    };
  }
  if (!hasProve) {
    return {
      steps,
      nextRecommendedAction: {
        title: 'Tailor an ATS resume from your verified projects',
        why: 'Convert your Skill Graph proficiency and certificates into an ATS-aligned resume for top matches.',
        targetModule: 'portfolio',
        ctaLabel: 'Build Tailored Resume',
      },
    };
  }
  return {
    steps,
    nextRecommendedAction: {
      title: 'Review high-fit roles & apply with tailored resume',
      why: `Your Skill Graph shows readiness across ${student.targetRole} benchmarks. Review matched openings or simulate feedback loops.`,
      targetModule: 'jobs',
      ctaLabel: 'Explore Job Matches',
    },
  };
}
