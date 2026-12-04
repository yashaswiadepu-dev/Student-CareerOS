export type SkillCategory =
  | 'Core CS'
  | 'Frontend'
  | 'Backend'
  | 'Cloud & DevOps'
  | 'Data & AI'
  | 'System & Soft';

export type VerificationSource =
  | 'project'
  | 'certificate'
  | 'interview'
  | 'course'
  | 'self';

export type JourneyStage =
  | 'Discover'
  | 'Plan'
  | 'Learn'
  | 'Prove'
  | 'Practice'
  | 'Apply';

export type ModuleId =
  | 'onboarding'
  | 'dashboard'
  | 'roadmap'
  | 'learn'
  | 'portfolio'
  | 'interview'
  | 'jobs'
  | 'adaptive'
  | 'placement';

export interface CanonicalSkill {
  id: string;
  name: string;
  category: SkillCategory;
  description: string;
  dependencies: string[];
  marketDemandScore: number; // 0-100
}

export interface StudentSkillNode {
  skillId: string;
  proficiency: number; // 0-100
  verifiedBy: VerificationSource[];
  lastUpdated: string;
  evidenceNote: string;
}

export interface RoleBenchmark {
  id: string;
  title: string;
  summary: string;
  avgSalaryBand: string;
  benchmarks: Record<string, number>; // skillId -> target proficiency (0-100)
  coreSkillIds: string[];
}

export interface Project {
  id: string;
  title: string;
  summary: string;
  techStack: string[]; // skillIds
  impactMetric: string;
  repoUrl: string;
  semester: string;
  verified: boolean;
}

export interface Certificate {
  id: string;
  name: string;
  issuer: string;
  date: string;
  skillIds: string[];
  credentialId: string;
}

export interface RoadmapItem {
  id: string;
  semester: string;
  title: string;
  type: 'Course' | 'Project' | 'Milestone' | 'Adaptive Remediation';
  skillIds: string[];
  status: 'completed' | 'in_progress' | 'planned';
  rationale: string;
  estimatedHours: number;
  source: 'ai_roadmap' | 'job_gap' | 'adaptive_loop';
}

export interface CareerPathSuggestion {
  roleTitle: string;
  fitScore: number;
  whyFit: string;
  keyStrengths: string[];
  primaryGaps: string[];
  salaryBand: string;
  growthOutlook: string;
}

export interface InterviewScore {
  clarity: number;
  depth: number;
  relevance: number;
  overall: number;
}

export interface InterviewSkillDelta {
  skillId: string;
  skillName: string;
  delta: number;
  reason: string;
}

export interface InterviewRecord {
  id: string;
  role: string;
  companyContext: string;
  date: string;
  type: 'Technical' | 'HR';
  question: string;
  answer: string;
  scores: InterviewScore;
  feedback: string;
  whyExplanation: string;
  skillDeltas: InterviewSkillDelta[];
  outcome: 'Strong Pass' | 'Developing' | 'Needs Remediation';
}

export interface AdaptiveEvent {
  id: string;
  timestamp: string;
  triggerType:
    | 'interview'
    | 'rejection'
    | 'skill_completed'
    | 'job_gap'
    | 'role_change';
  title: string;
  explanation: string;
  roadmapActions: string[];
  skillChanges: { skillId: string; delta: number }[];
}

export interface JobListing {
  id: string;
  title: string;
  company: string;
  location: string;
  type: 'Internship' | 'Full-time';
  compensation: string;
  requiredSkills: { skillId: string; minProficiency: number }[];
  description: string;
  postedDaysAgo: number;
  domain: string;
}

export interface LearningResource {
  id: string;
  skillId: string;
  title: string;
  provider: string;
  format: 'Course' | 'Hands-on Lab' | 'Documentation' | 'Project Guide';
  duration: string;
  difficulty: 'Foundational' | 'Intermediate' | 'Advanced';
  whyRecommended: string;
  url: string;
}

export interface TailoredResume {
  jobId: string;
  jobTitle: string;
  company: string;
  atsMatchScore: number;
  summary: string;
  prioritizedSkills: string[];
  tailoredBullets: {
    projectTitle: string;
    bullet: string;
    whyIncluded: string;
  }[];
  missingKeywordsNotice: string;
  overallWhy: string;
}

export interface StudentProfile {
  id: string;
  name: string;
  email: string;
  avatarUrl: string;
  branch: string;
  year: 1 | 2 | 3 | 4;
  cgpa: number;
  targetRole: string;
  interests: string[];
  goals: string;
  skills: Record<string, StudentSkillNode>;
  projects: Project[];
  certificates: Certificate[];
  roadmap: RoadmapItem[];
  interviews: InterviewRecord[];
  adaptiveEvents: AdaptiveEvent[];
  careerSuggestions: CareerPathSuggestion[];
  completedResourceIds: string[];
  appliedJobIds: string[];
  rejectedJobIds: string[];
}
