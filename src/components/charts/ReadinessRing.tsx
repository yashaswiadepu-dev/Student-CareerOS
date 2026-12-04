interface ReadinessRingProps {
  score: number;
  tier: 'Job Ready' | 'On Track' | 'Needs Attention';
  size?: number;
}

export function ReadinessRing({ score, tier, size = 132 }: ReadinessRingProps) {
  const strokeWidth = 10;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const clamped = Math.max(0, Math.min(100, score));
  const offset = circumference - (clamped / 100) * circumference;

  const strokeColor =
    tier === 'Job Ready'
      ? '#16A34A'
      : tier === 'On Track'
      ? '#2563EB'
      : '#D97706';

  const textColor =
    tier === 'Job Ready'
      ? 'text-emerald-700 dark:text-emerald-400'
      : tier === 'On Track'
      ? 'text-blue-700 dark:text-blue-400'
      : 'text-amber-700 dark:text-amber-400';

  return (
    <div className="flex items-center gap-5">
      <div className="relative shrink-0" style={{ width: size, height: size }}>
        <svg width={size} height={size} className="-rotate-90">
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            className="stroke-slate-200 dark:stroke-slate-800"
            strokeWidth={strokeWidth}
          />
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            stroke={strokeColor}
            strokeWidth={strokeWidth}
            strokeDasharray={circumference}
            strokeDashoffset={offset}
            strokeLinecap="round"
            className="transition-all duration-500 ease-out"
          />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-3xl font-mono font-semibold text-slate-900 dark:text-slate-100 tabular-nums">
            {clamped}
          </span>
          <span className="text-[11px] text-slate-500 dark:text-slate-400">/ 100</span>
        </div>
      </div>

      <div>
        <div className="text-xs text-slate-500 dark:text-slate-400">Career Readiness</div>
        <div className={`text-sm font-semibold mt-0.5 ${textColor}`}>{tier}</div>
        <p className="text-xs text-slate-600 dark:text-slate-400 mt-1 max-w-[200px] leading-relaxed">
          Composite of role benchmarks, verified proof, and interview practice.
        </p>
      </div>
    </div>
  );
}
