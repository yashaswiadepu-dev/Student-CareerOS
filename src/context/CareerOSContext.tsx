import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import {
  CANONICAL_SKILLS,
  LEARNING_RESOURCES,
  SEED_JOBS,
  SEED_STUDENTS,
} from '../data/seedData';
import type {
  AdaptiveEvent,
  CareerPathSuggestion,
  Certificate,
  InterviewRecord,
  JobListing,
  ModuleId,
  Project,
  RoadmapItem,
  StudentProfile,
  VerificationSource,
} from '../types/career';
import { getSkillMeta } from '../utils/skillGraph';

interface GraphNotification {
  id: string;
  message: string;
  detail: string;
}

interface CareerOSContextValue {
  students: StudentProfile[];
  activeStudent: StudentProfile;
  activeStudentId: string;
  setActiveStudentId: (id: string) => void;
  activeModule: ModuleId;
  setActiveModule: (mod: ModuleId) => void;
  theme: 'light' | 'dark';
  toggleTheme: () => void;
  notification: GraphNotification | null;
  dismissNotification: () => void;
  jobs: JobListing[];
  skillsCatalog: typeof CANONICAL_SKILLS;
  learningResources: typeof LEARNING_RESOURCES;

  // Living Skill Graph mutations
  updateStudentProfile: (
    patch: Partial<Pick<StudentProfile, 'name' | 'branch' | 'year' | 'cgpa' | 'interests' | 'goals' | 'targetRole'>>
  ) => void;
  setSkillProficiency: (
    skillId: string,
    proficiency: number,
    source: VerificationSource,
    evidenceNote?: string
  ) => void;
  addProject: (project: Omit<Project, 'id'>) => void;
  addCertificate: (cert: Omit<Certificate, 'id'>) => void;
  setTargetRole: (roleTitle: string) => void;
  setCareerSuggestions: (suggestions: CareerPathSuggestion[]) => void;
  replaceRoadmap: (items: Omit<RoadmapItem, 'id' | 'status' | 'source'>[]) => void;
  toggleRoadmapItemStatus: (itemId: string) => void;
  completeLearningResource: (resourceId: string, skillId: string) => void;
  recordInterviewResult: (
    record: Omit<InterviewRecord, 'id' | 'date'>,
    adaptiveAction?: {
      needed: boolean;
      title: string;
      rationale: string;
      skillIds: string[];
      estimatedHours: number;
    }
  ) => void;
  addMissingSkillsToRoadmap: (
    job: JobListing,
    missingSkills: { skillId: string; skillName: string; current: number; required: number }[]
  ) => void;
  applyToJob: (jobId: string) => void;
  recordRejectionFeedback: (
    job: JobListing,
    diagnosis: string,
    whyRejected: string,
    remediationItems: {
      title: string;
      type: string;
      semester: string;
      skillIds: string[];
      rationale: string;
      estimatedHours: number;
    }[]
  ) => void;
}

const CareerOSContext = createContext<CareerOSContextValue | null>(null);

function nowStamp(): string {
  const d = new Date();
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  const hh = String(d.getHours()).padStart(2, '0');
  const min = String(d.getMinutes()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd} · ${hh}:${min}`;
}

function todayDate(): string {
  return new Date().toISOString().slice(0, 10);
}

export function CareerOSProvider({ children }: { children: React.ReactNode }) {
  const [students, setStudents] = useState<StudentProfile[]>(SEED_STUDENTS);
  const [activeStudentId, setActiveStudentId] = useState<string>(SEED_STUDENTS[0].id);
  const [activeModule, setActiveModule] = useState<ModuleId>('dashboard');
  const [theme, setTheme] = useState<'light' | 'dark'>(() => {
    if (typeof window !== 'undefined') {
      const saved = window.localStorage.getItem('careeros_theme');
      if (saved === 'dark' || saved === 'light') return saved;
    }
    return 'light';
  });
  const [notification, setNotification] = useState<GraphNotification | null>(null);

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    window.localStorage.setItem('careeros_theme', theme);
  }, [theme]);

  const toggleTheme = () => {
    setTheme((prev) => (prev === 'light' ? 'dark' : 'light'));
  };

  const activeStudent = useMemo(
    () => students.find((s) => s.id === activeStudentId) || students[0],
    [students, activeStudentId]
  );

  const notify = (message: string, detail: string) => {
    setNotification({
      id: `${Date.now()}`,
      message,
      detail,
    });
  };

  const updateActiveStudent = (updater: (prev: StudentProfile) => StudentProfile) => {
    setStudents((prevList) =>
      prevList.map((stu) => (stu.id === activeStudent.id ? updater(stu) : stu))
    );
  };

  const updateStudentProfile: CareerOSContextValue['updateStudentProfile'] = (patch) => {
    updateActiveStudent((stu) => ({
      ...stu,
      ...patch,
    }));
    notify('Profile updated in Skill Graph', 'Career readiness and role matches recalculated.');
  };

  const setSkillProficiency: CareerOSContextValue['setSkillProficiency'] = (
    skillId,
    proficiency,
    source,
    evidenceNote
  ) => {
    const clamped = Math.max(0, Math.min(100, Math.round(proficiency)));
    updateActiveStudent((stu) => {
      const existing = stu.skills[skillId];
      const nextSources = existing
        ? Array.from(new Set([...existing.verifiedBy, source]))
        : [source];
      return {
        ...stu,
        skills: {
          ...stu.skills,
          [skillId]: {
            skillId,
            proficiency: clamped,
            verifiedBy: nextSources,
            lastUpdated: todayDate(),
            evidenceNote:
              evidenceNote ||
              existing?.evidenceNote ||
              `Updated via ${source} module.`,
          },
        },
      };
    });
  };

  const addProject: CareerOSContextValue['addProject'] = (project) => {
    const newProj: Project = {
      ...project,
      id: `proj_${Date.now()}`,
    };
    updateActiveStudent((stu) => {
      const updatedSkills = { ...stu.skills };
      for (const sid of project.techStack) {
        const cur = updatedSkills[sid];
        const nextProf = Math.min(96, (cur?.proficiency ?? 45) + 5);
        const sources: VerificationSource[] = cur
          ? Array.from(new Set([...cur.verifiedBy, 'project' as const]))
          : ['project'];
        updatedSkills[sid] = {
          skillId: sid,
          proficiency: nextProf,
          verifiedBy: sources,
          lastUpdated: todayDate(),
          evidenceNote: `Verified by project: ${project.title}`,
        };
      }
      return {
        ...stu,
        projects: [newProj, ...stu.projects],
        skills: updatedSkills,
      };
    });
    notify(
      `Project added: ${project.title}`,
      `${project.techStack.length} Skill Graph nodes verified & boosted.`
    );
  };

  const addCertificate: CareerOSContextValue['addCertificate'] = (cert) => {
    const newCert: Certificate = {
      ...cert,
      id: `cert_${Date.now()}`,
    };
    updateActiveStudent((stu) => {
      const updatedSkills = { ...stu.skills };
      for (const sid of cert.skillIds) {
        const cur = updatedSkills[sid];
        const nextProf = Math.min(96, (cur?.proficiency ?? 45) + 6);
        const sources: VerificationSource[] = cur
          ? Array.from(new Set([...cur.verifiedBy, 'certificate' as const]))
          : ['certificate'];
        updatedSkills[sid] = {
          skillId: sid,
          proficiency: nextProf,
          verifiedBy: sources,
          lastUpdated: todayDate(),
          evidenceNote: `Credential: ${cert.name} (${cert.issuer})`,
        };
      }
      return {
        ...stu,
        certificates: [newCert, ...stu.certificates],
        skills: updatedSkills,
      };
    });
    notify(
      `Certificate verified: ${cert.name}`,
      'Portfolio and Skill Graph credentials updated.'
    );
  };

  const setTargetRole: CareerOSContextValue['setTargetRole'] = (roleTitle) => {
    updateActiveStudent((stu) => {
      if (stu.targetRole === roleTitle) return stu;
      const evt: AdaptiveEvent = {
        id: `evt_${Date.now()}`,
        timestamp: nowStamp(),
        triggerType: 'role_change',
        title: `Target role switched to ${roleTitle}`,
        explanation: `Recalculated skill benchmarks and readiness weights against ${roleTitle} expectations.`,
        roadmapActions: ['Ready to regenerate semester roadmap for new role benchmarks'],
        skillChanges: [],
      };
      return {
        ...stu,
        targetRole: roleTitle,
        adaptiveEvents: [evt, ...stu.adaptiveEvents],
      };
    });
    notify(`Target role set to ${roleTitle}`, 'Skill gaps and job fit scores updated.');
  };

  const setCareerSuggestions: CareerOSContextValue['setCareerSuggestions'] = (
    suggestions
  ) => {
    updateActiveStudent((stu) => ({
      ...stu,
      careerSuggestions: suggestions,
    }));
  };

  const replaceRoadmap: CareerOSContextValue['replaceRoadmap'] = (items) => {
    const normalized: RoadmapItem[] = items.map((item, idx) => ({
      ...item,
      id: `rm_${Date.now()}_${idx}`,
      status: idx === 0 ? 'in_progress' : 'planned',
      source: 'ai_roadmap',
    }));
    updateActiveStudent((stu) => ({
      ...stu,
      roadmap: normalized,
    }));
    notify(
      'AI Semester Roadmap synced',
      `${normalized.length} milestones mapped to your Skill Graph gaps.`
    );
  };

  const toggleRoadmapItemStatus: CareerOSContextValue['toggleRoadmapItemStatus'] = (
    itemId
  ) => {
    updateActiveStudent((stu) => {
      let targetItem: RoadmapItem | undefined;
      const nextRoadmap = stu.roadmap.map((item) => {
        if (item.id !== itemId) return item;
        const nextStatus: RoadmapItem['status'] =
          item.status === 'completed'
            ? 'in_progress'
            : item.status === 'in_progress'
            ? 'completed'
            : 'in_progress';
        targetItem = { ...item, status: nextStatus };
        return targetItem;
      });

      const updatedSkills = { ...stu.skills };
      const skillChanges: { skillId: string; delta: number }[] = [];

      if (targetItem && targetItem.status === 'completed') {
        for (const sid of targetItem.skillIds) {
          const cur = updatedSkills[sid];
          const prevProf = cur?.proficiency ?? 40;
          const nextProf = Math.min(95, prevProf + 8);
          const delta = nextProf - prevProf;
          if (delta > 0) skillChanges.push({ skillId: sid, delta });
          updatedSkills[sid] = {
            skillId: sid,
            proficiency: nextProf,
            verifiedBy: cur
              ? Array.from(new Set([...cur.verifiedBy, 'course' as const]))
              : ['course'],
            lastUpdated: todayDate(),
            evidenceNote: `Completed roadmap milestone: ${targetItem.title}`,
          };
        }
      }

      const nextEvents =
        targetItem && targetItem.status === 'completed'
          ? [
              {
                id: `evt_${Date.now()}`,
                timestamp: nowStamp(),
                triggerType: 'skill_completed' as const,
                title: `Completed milestone: ${targetItem.title}`,
                explanation: `Marking this milestone complete raised proficiency across ${targetItem.skillIds
                  .map((id) => getSkillMeta(id).name)
                  .join(', ')}.`,
                roadmapActions: [`Marked "${targetItem.title}" completed`],
                skillChanges,
              },
              ...stu.adaptiveEvents,
            ]
          : stu.adaptiveEvents;

      return {
        ...stu,
        roadmap: nextRoadmap,
        skills: updatedSkills,
        adaptiveEvents: nextEvents,
      };
    });
  };

  const completeLearningResource: CareerOSContextValue['completeLearningResource'] = (
    resourceId,
    skillId
  ) => {
    const resource = LEARNING_RESOURCES.find((r) => r.id === resourceId);
    const meta = getSkillMeta(skillId);

    updateActiveStudent((stu) => {
      if (stu.completedResourceIds.includes(resourceId)) return stu;
      const cur = stu.skills[skillId];
      const prevProf = cur?.proficiency ?? 35;
      const nextProf = Math.min(95, prevProf + 16);
      const delta = nextProf - prevProf;

      const verifiedSources: VerificationSource[] = cur
        ? Array.from(new Set([...cur.verifiedBy, 'course' as const]))
        : ['course'];

      const updatedSkills = {
        ...stu.skills,
        [skillId]: {
          skillId,
          proficiency: nextProf,
          verifiedBy: verifiedSources,
          lastUpdated: todayDate(),
          evidenceNote: resource
            ? `Completed lab: ${resource.title}`
            : `Completed learning module for ${meta.name}`,
        },
      };

      const nextRoadmap = stu.roadmap.map((rm) =>
        rm.skillIds.includes(skillId) && rm.status !== 'completed'
          ? { ...rm, status: 'completed' as const }
          : rm
      );

      const evt: AdaptiveEvent = {
        id: `evt_${Date.now()}`,
        timestamp: nowStamp(),
        triggerType: 'skill_completed',
        title: `${meta.name} leveled up (+${delta} pts)`,
        explanation: `Completed "${resource?.title || meta.name}" in Learn module. Skill Graph updated and matching roadmap items synced.`,
        roadmapActions: nextRoadmap
          .filter((r) => r.skillIds.includes(skillId))
          .map((r) => `Synced "${r.title}"`),
        skillChanges: [{ skillId, delta }],
      };

      return {
        ...stu,
        completedResourceIds: [...stu.completedResourceIds, resourceId],
        skills: updatedSkills,
        roadmap: nextRoadmap,
        adaptiveEvents: [evt, ...stu.adaptiveEvents],
      };
    });

    notify(
      `${meta.name} updated in Skill Graph`,
      `Completed ${resource?.title || 'resource'} — readiness & job matches refreshed.`
    );
  };

  const recordInterviewResult: CareerOSContextValue['recordInterviewResult'] = (
    record,
    adaptiveAction
  ) => {
    const newRec: InterviewRecord = {
      ...record,
      id: `int_${Date.now()}`,
      date: todayDate(),
    };

    updateActiveStudent((stu) => {
      const updatedSkills = { ...stu.skills };
      const skillChanges: { skillId: string; delta: number }[] = [];

      for (const sd of record.skillDeltas) {
        const cur = updatedSkills[sd.skillId];
        const prevProf = cur?.proficiency ?? 45;
        const nextProf = Math.max(15, Math.min(98, prevProf + sd.delta));
        const actualDelta = nextProf - prevProf;
        skillChanges.push({ skillId: sd.skillId, delta: actualDelta });

        updatedSkills[sd.skillId] = {
          skillId: sd.skillId,
          proficiency: nextProf,
          verifiedBy: cur
            ? Array.from(new Set([...cur.verifiedBy, 'interview' as const]))
            : ['interview'],
          lastUpdated: todayDate(),
          evidenceNote: `${record.companyContext} mock (${record.scores.overall}/100): ${sd.reason}`,
        };
      }

      let nextRoadmap = [...stu.roadmap];
      const roadmapActions: string[] = [];

      if (adaptiveAction && adaptiveAction.needed) {
        const remediation: RoadmapItem = {
          id: `rm_adapt_${Date.now()}`,
          semester: `Sem ${Math.min(8, stu.year * 2)} · Adaptive`,
          title: adaptiveAction.title,
          type: 'Adaptive Remediation',
          skillIds: adaptiveAction.skillIds,
          status: 'in_progress',
          rationale: adaptiveAction.rationale,
          estimatedHours: adaptiveAction.estimatedHours || 8,
          source: 'adaptive_loop',
        };
        nextRoadmap = [remediation, ...nextRoadmap];
        roadmapActions.push(`Injected "${remediation.title}" into Roadmap`);
      }

      const evt: AdaptiveEvent = {
        id: `evt_${Date.now()}`,
        timestamp: nowStamp(),
        triggerType: 'interview',
        title: `Mock Interview scored ${record.scores.overall}/100 (${record.outcome})`,
        explanation: record.whyExplanation,
        roadmapActions:
          roadmapActions.length > 0
            ? roadmapActions
            : ['Verified interview performance in Skill Graph'],
        skillChanges,
      };

      return {
        ...stu,
        interviews: [newRec, ...stu.interviews],
        skills: updatedSkills,
        roadmap: nextRoadmap,
        adaptiveEvents: [evt, ...stu.adaptiveEvents],
      };
    });

    notify(
      `Interview synced (${record.scores.overall}/100)`,
      adaptiveAction?.needed
        ? `Skill Graph updated & remediation added: ${adaptiveAction.title}`
        : 'Skill Graph proficiencies reinforced from interview evidence.'
    );
  };

  const addMissingSkillsToRoadmap: CareerOSContextValue['addMissingSkillsToRoadmap'] = (
    job,
    missingSkills
  ) => {
    if (missingSkills.length === 0) return;

    updateActiveStudent((stu) => {
      const existingTitles = new Set(stu.roadmap.map((r) => r.title.toLowerCase()));
      const newItems: RoadmapItem[] = [];

      for (const ms of missingSkills) {
        const title = `Close ${ms.skillName} gap for ${job.company}`;
        if (!existingTitles.has(title.toLowerCase())) {
          newItems.push({
            id: `rm_job_${Date.now()}_${ms.skillId}`,
            semester: `Sem ${Math.min(8, stu.year * 2)} · Targeted`,
            title,
            type: 'Course',
            skillIds: [ms.skillId],
            status: 'in_progress',
            rationale: `${job.company} (${job.title}) requires ${ms.required}/100 in ${ms.skillName}; your Skill Graph is currently ${ms.current}/100.`,
            estimatedHours: Math.max(6, Math.round((ms.required - ms.current) * 0.45)),
            source: 'job_gap',
          });
        }
      }

      if (newItems.length === 0) return stu;

      const evt: AdaptiveEvent = {
        id: `evt_${Date.now()}`,
        timestamp: nowStamp(),
        triggerType: 'job_gap',
        title: `Added ${newItems.length} skill gap milestone(s) from ${job.company}`,
        explanation: `Targeted ${missingSkills
          .map((m) => `${m.skillName} (${m.current}→${m.required})`)
          .join(', ')} to raise fit for ${job.title}.`,
        roadmapActions: newItems.map((i) => `Added "${i.title}"`),
        skillChanges: [],
      };

      return {
        ...stu,
        roadmap: [...newItems, ...stu.roadmap],
        adaptiveEvents: [evt, ...stu.adaptiveEvents],
      };
    });

    notify(
      `Roadmap updated for ${job.company}`,
      `Added ${missingSkills.length} missing skill milestone(s) with gap rationale.`
    );
  };

  const applyToJob: CareerOSContextValue['applyToJob'] = (jobId) => {
    updateActiveStudent((stu) => {
      if (stu.appliedJobIds.includes(jobId)) return stu;
      return {
        ...stu,
        appliedJobIds: [...stu.appliedJobIds, jobId],
      };
    });
    notify('Application recorded', 'Journey stage synced to Apply.');
  };

  const recordRejectionFeedback: CareerOSContextValue['recordRejectionFeedback'] = (
    job,
    diagnosis,
    whyRejected,
    remediationItems
  ) => {
    updateActiveStudent((stu) => {
      const injected: RoadmapItem[] = remediationItems.map((item, idx) => ({
        id: `rm_rej_${Date.now()}_${idx}`,
        semester: item.semester || `Sem ${Math.min(8, stu.year * 2)} · Adaptive`,
        title: item.title,
        type: 'Adaptive Remediation',
        skillIds: item.skillIds,
        status: 'in_progress',
        rationale: item.rationale,
        estimatedHours: item.estimatedHours || 10,
        source: 'adaptive_loop',
      }));

      const evt: AdaptiveEvent = {
        id: `evt_${Date.now()}`,
        timestamp: nowStamp(),
        triggerType: 'rejection',
        title: `Adaptive Loop triggered by ${job.company} (${job.title})`,
        explanation: `${diagnosis} ${whyRejected}`,
        roadmapActions: injected.map((i) => `Injected "${i.title}"`),
        skillChanges: [],
      };

      return {
        ...stu,
        rejectedJobIds: Array.from(new Set([...stu.rejectedJobIds, job.id])),
        roadmap: [...injected, ...stu.roadmap],
        adaptiveEvents: [evt, ...stu.adaptiveEvents],
      };
    });

    notify(
      `Adaptive Loop updated roadmap`,
      `${remediationItems.length} targeted remediation plan(s) added from ${job.company} feedback.`
    );
  };

  return (
    <CareerOSContext.Provider
      value={{
        students,
        activeStudent,
        activeStudentId,
        setActiveStudentId,
        activeModule,
        setActiveModule,
        theme,
        toggleTheme,
        notification,
        dismissNotification: () => setNotification(null),
        jobs: SEED_JOBS,
        skillsCatalog: CANONICAL_SKILLS,
        learningResources: LEARNING_RESOURCES,
        updateStudentProfile,
        setSkillProficiency,
        addProject,
        addCertificate,
        setTargetRole,
        setCareerSuggestions,
        replaceRoadmap,
        toggleRoadmapItemStatus,
        completeLearningResource,
        recordInterviewResult,
        addMissingSkillsToRoadmap,
        applyToJob,
        recordRejectionFeedback,
      }}
    >
      {children}
    </CareerOSContext.Provider>
  );
}

export function useCareerOS() {
  const ctx = useContext(CareerOSContext);
  if (!ctx) {
    throw new Error('useCareerOS must be used within CareerOSProvider');
  }
  return ctx;
}
