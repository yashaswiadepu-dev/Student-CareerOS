import { useState } from 'react';
import type { StudentProfile } from '../../types/career';
import { getRoleBenchmark, getSkillMeta } from '../../utils/skillGraph';

interface SkillRadarChartProps {
  student: StudentProfile;
}

export function SkillRadarChart({ student }: SkillRadarChartProps) {
  const benchmark = getRoleBenchmark(student.targetRole);
  const axisIds = benchmark.coreSkillIds.slice(0, 8);
  const [selectedSkillId, setSelectedSkillId] = useState<string>(axisIds[0]);

  const size = 320;
  const cx = size / 2;
  const cy = size / 2;
  const maxR = 104;
  const rings = [25, 50, 75, 100];

  const polar = (idx: number, value: number) => {
    const angle = (Math.PI * 2 * idx) / axisIds.length - Math.PI / 2;
    const r = (Math.max(0, Math.min(100, value)) / 100) * maxR;
    return {
      x: cx + r * Math.cos(angle),
      y: cy + r * Math.sin(angle),
      labelX: cx + (maxR + 26) * Math.cos(angle),
      labelY: cy + (maxR + 26) * Math.sin(angle),
    };
  };

  const targetPoints = axisIds
    .map((id, i) => {
      const p = polar(i, benchmark.benchmarks[id] ?? 70);
      return `${p.x.toFixed(1)},${p.y.toFixed(1)}`;
    })
    .join(' ');

  const currentPoints = axisIds
    .map((id, i) => {
      const p = polar(i, student.skills[id]?.proficiency ?? 0);
      return `${p.x.toFixed(1)},${p.y.toFixed(1)}`;
    })
    .join(' ');

  const selectedMeta = getSkillMeta(selectedSkillId);
  const selectedNode = student.skills[selectedSkillId];
  const selectedTarget = benchmark.benchmarks[selectedSkillId] ?? 70;
  const selectedCurrent = selectedNode?.proficiency ?? 0;
  const gap = Math.max(0, selectedTarget - selectedCurrent);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
      <div className="lg:col-span-7 flex flex-col items-center">
        <svg
          viewBox={`0 0 ${size} ${size}`}
          className="w-full max-w-[330px] h-auto overflow-visible"
          role="img"
          aria-label={`Skill Graph radar comparing ${student.name} current proficiency against ${benchmark.title} targets`}
        >
          {/* Concentric rings */}
          {rings.map((ring) => {
            const pts = axisIds
              .map((_, i) => {
                const p = polar(i, ring);
                return `${p.x.toFixed(1)},${p.y.toFixed(1)}`;
              })
              .join(' ');
            return (
              <polygon
                key={ring}
                points={pts}
                fill="none"
                className="stroke-slate-200 dark:stroke-slate-700"
                strokeWidth="1"
              />
            );
          })}

          {/* Axis spokes */}
          {axisIds.map((id, i) => {
            const outer = polar(i, 100);
            const isSelected = id === selectedSkillId;
            return (
              <line
                key={id}
                x1={cx}
                y1={cy}
                x2={outer.x}
                y2={outer.y}
                className={
                  isSelected
                    ? 'stroke-blue-600 dark:stroke-blue-400'
                    : 'stroke-slate-200 dark:stroke-slate-700'
                }
                strokeWidth={isSelected ? 1.5 : 1}
              />
            );
          })}

          {/* Target benchmark polygon */}
          <polygon
            points={targetPoints}
            className="fill-slate-500/10 stroke-slate-500 dark:stroke-slate-400"
            strokeWidth="1.5"
            strokeDasharray="4 3"
          />

          {/* Current student proficiency polygon */}
          <polygon
            points={currentPoints}
            className="fill-blue-600/15 dark:fill-blue-500/20 stroke-blue-600 dark:stroke-blue-400"
            strokeWidth="2"
          />

          {/* Interactive vertices and labels */}
          {axisIds.map((id, i) => {
            const meta = getSkillMeta(id);
            const curVal = student.skills[id]?.proficiency ?? 0;
            const pt = polar(i, curVal);
            const lbl = polar(i, 100);
            const shortName =
              meta.name.split(' ')[0] === 'Data'
                ? id === 'dsa'
                  ? 'DSA'
                  : 'Data Eng'
                : meta.name.split(' ')[0] === 'System'
                ? 'Sys Design'
                : meta.name.split(' ')[0] === 'Cloud'
                ? 'Cloud'
                : meta.name.split(' ')[0] === 'Applied'
                ? 'Applied AI'
                : meta.name.split(' ')[0] === 'Technical'
                ? 'Comm'
                : meta.name.split(' ')[0] === 'Machine'
                ? 'ML'
                : meta.name.split(' ')[0];
            const isSelected = id === selectedSkillId;

            const anchor =
              lbl.labelX < cx - 15
                ? 'end'
                : lbl.labelX > cx + 15
                ? 'start'
                : 'middle';

            return (
              <g
                key={id}
                className="cursor-pointer"
                onClick={() => setSelectedSkillId(id)}
              >
                <circle
                  cx={pt.x}
                  cy={pt.y}
                  r={isSelected ? 5 : 3.5}
                  className={
                    isSelected
                      ? 'fill-blue-700 dark:fill-blue-300 stroke-white dark:stroke-slate-900'
                      : 'fill-blue-600 dark:fill-blue-400 stroke-white dark:stroke-slate-900'
                  }
                  strokeWidth="1.5"
                />
                <text
                  x={lbl.labelX}
                  y={lbl.labelY}
                  textAnchor={anchor}
                  dominantBaseline="middle"
                  className={`text-[11px] font-medium select-none ${
                    isSelected
                      ? 'fill-blue-700 dark:fill-blue-300 font-semibold'
                      : 'fill-slate-600 dark:fill-slate-400'
                  }`}
                >
                  {shortName}
                </text>
              </g>
            );
          })}
        </svg>

        <div className="flex items-center gap-6 text-xs text-slate-600 dark:text-slate-400 mt-1">
          <div className="flex items-center gap-2">
            <span className="inline-block w-3 h-0.5 bg-blue-600 dark:bg-blue-400" />
            <span>Current Skill Graph</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="inline-block w-3 h-0.5 border-t border-dashed border-slate-500 dark:border-slate-400" />
            <span>{benchmark.title} Target</span>
          </div>
        </div>
      </div>

      {/* Selected Node Inspector */}
      <div className="lg:col-span-5 border-t lg:border-t-0 lg:border-l border-slate-200 dark:border-slate-800 pt-4 lg:pt-0 lg:pl-6 space-y-4">
        <div>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Selected Node · {selectedMeta.category}
          </p>
          <h4 className="text-base font-semibold text-slate-900 dark:text-slate-100 mt-0.5">
            {selectedMeta.name}
          </h4>
          <p className="text-xs text-slate-600 dark:text-slate-400 mt-1 leading-relaxed">
            {selectedMeta.description}
          </p>
        </div>

        <div className="grid grid-cols-3 gap-3 py-3 border-y border-slate-100 dark:border-slate-800">
          <div>
            <div className="text-xs text-slate-500 dark:text-slate-400">Current</div>
            <div className="text-lg font-mono font-semibold text-slate-900 dark:text-slate-100 tabular-nums">
              {selectedCurrent}
            </div>
          </div>
          <div>
            <div className="text-xs text-slate-500 dark:text-slate-400">Target</div>
            <div className="text-lg font-mono font-semibold text-slate-700 dark:text-slate-300 tabular-nums">
              {selectedTarget}
            </div>
          </div>
          <div>
            <div className="text-xs text-slate-500 dark:text-slate-400">Gap</div>
            <div
              className={`text-lg font-mono font-semibold tabular-nums ${
                gap === 0
                  ? 'text-emerald-700 dark:text-emerald-400'
                  : gap >= 20
                  ? 'text-red-700 dark:text-red-400'
                  : 'text-amber-700 dark:text-amber-400'
              }`}
            >
              {gap === 0 ? 'Met' : `-${gap}`}
            </div>
          </div>
        </div>

        <div className="space-y-1.5">
          <div className="text-xs font-medium text-slate-700 dark:text-slate-300">
            Verification &amp; Evidence
          </div>
          <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
            {selectedNode?.evidenceNote || 'Not yet recorded in Skill Graph.'}
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Verified via:{' '}
            {selectedNode?.verifiedBy.length
              ? selectedNode.verifiedBy.join(' · ')
              : 'None'}
          </p>
        </div>
      </div>
    </div>
  );
}
