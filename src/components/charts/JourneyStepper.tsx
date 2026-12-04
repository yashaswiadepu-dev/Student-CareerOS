import { Check } from 'lucide-react';
import type { ModuleId } from '../../types/career';
import type { JourneyStepState } from '../../utils/skillGraph';

interface JourneyStepperProps {
  steps: JourneyStepState[];
  onNavigate: (module: ModuleId) => void;
}

const STAGE_TO_MODULE: Record<JourneyStepState['stage'], ModuleId> = {
  Discover: 'onboarding',
  Plan: 'roadmap',
  Learn: 'learn',
  Prove: 'portfolio',
  Practice: 'interview',
  Apply: 'jobs',
};

export function JourneyStepper({ steps, onNavigate }: JourneyStepperProps) {
  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
      {steps.map((step, index) => {
        const isDone = step.status === 'completed';
        const isActive = step.status === 'active';
        return (
          <button
            key={step.stage}
            type="button"
            onClick={() => onNavigate(STAGE_TO_MODULE[step.stage])}
            className={`text-left p-3.5 rounded-xl border transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 ${
              isActive
                ? 'bg-blue-50/70 border-blue-300'
                : isDone
                ? 'bg-white border-slate-200 hover:border-slate-300'
                : 'bg-slate-50/70 border-slate-200 hover:border-slate-300'
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-mono text-slate-500 tabular-nums">
                0{index + 1}
              </span>
              {isDone ? (
                <span className="inline-flex items-center gap-1 text-[11px] font-medium text-emerald-700">
                  <Check className="w-3.5 h-3.5" aria-hidden="true" />
                  Done
                </span>
              ) : isActive ? (
                <span className="text-[11px] font-medium text-blue-700">
                  In Progress
                </span>
              ) : (
                <span className="text-[11px] text-slate-400">Next</span>
              )}
            </div>
            <div className="mt-2 font-semibold text-sm text-slate-900">
              {step.stage}
            </div>
            <div className="text-xs text-slate-500 mt-0.5 truncate">
              {step.description}
            </div>
            <div className="text-[11px] font-mono text-slate-600 mt-2 tabular-nums">
              {step.metric}
            </div>
          </button>
        );
      })}
    </div>
  );
}
