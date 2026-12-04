import { useState } from 'react';
import {
  BookOpen,
  Briefcase,
  Compass,
  FileText,
  LayoutDashboard,
  Map,
  Menu,
  MessageSquare,
  Moon,
  RefreshCw,
  Sun,
  Users,
  X,
} from 'lucide-react';
import { CareerOSProvider, useCareerOS } from './context/CareerOSContext';
import { AdaptiveLoopModule } from './components/modules/AdaptiveLoopModule';
import { DashboardModule } from './components/modules/DashboardModule';
import { InterviewModule } from './components/modules/InterviewModule';
import { JobsModule } from './components/modules/JobsModule';
import { LearnModule } from './components/modules/LearnModule';
import { OnboardingModule } from './components/modules/OnboardingModule';
import { PlacementCellModule } from './components/modules/PlacementCellModule';
import { PortfolioModule } from './components/modules/PortfolioModule';
import { RoadmapModule } from './components/modules/RoadmapModule';
import type { ModuleId } from './types/career';
import { computeReadinessScore } from './utils/skillGraph';

const NAV_ITEMS: {
  id: ModuleId;
  label: string;
  section: 'Student Ecosystem' | 'Cohort Intelligence';
  icon: typeof LayoutDashboard;
}[] = [
  { id: 'onboarding', label: 'Onboarding & Discover', section: 'Student Ecosystem', icon: Compass },
  { id: 'dashboard', label: 'Dashboard', section: 'Student Ecosystem', icon: LayoutDashboard },
  { id: 'roadmap', label: 'Roadmap & Gaps', section: 'Student Ecosystem', icon: Map },
  { id: 'learn', label: 'Learn', section: 'Student Ecosystem', icon: BookOpen },
  { id: 'portfolio', label: 'Portfolio & Resume', section: 'Student Ecosystem', icon: FileText },
  { id: 'interview', label: 'AI Mock Interviews', section: 'Student Ecosystem', icon: MessageSquare },
  { id: 'jobs', label: 'Job Matching', section: 'Student Ecosystem', icon: Briefcase },
  { id: 'adaptive', label: 'Adaptive Loop', section: 'Student Ecosystem', icon: RefreshCw },
  { id: 'placement', label: 'Placement Cell', section: 'Cohort Intelligence', icon: Users },
];

function CareerOSShell() {
  const {
    students,
    activeStudent,
    activeStudentId,
    setActiveStudentId,
    activeModule,
    setActiveModule,
    theme,
    toggleTheme,
    notification,
    dismissNotification,
  } = useCareerOS();

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const readiness = computeReadinessScore(activeStudent);
  const currentNav = NAV_ITEMS.find((n) => n.id === activeModule) || NAV_ITEMS[1];

  const renderModule = () => {
    switch (activeModule) {
      case 'onboarding':
        return <OnboardingModule />;
      case 'dashboard':
        return <DashboardModule />;
      case 'roadmap':
        return <RoadmapModule />;
      case 'learn':
        return <LearnModule />;
      case 'portfolio':
        return <PortfolioModule />;
      case 'interview':
        return <InterviewModule />;
      case 'jobs':
        return <JobsModule />;
      case 'adaptive':
        return <AdaptiveLoopModule />;
      case 'placement':
        return <PlacementCellModule />;
    }
  };

  const sidebarContent = (
    <div className="flex flex-col h-full justify-between bg-white dark:bg-slate-900 border-r border-slate-200 dark:border-slate-800">
      <div className="p-5 space-y-6 overflow-y-auto">
        {/* Brand */}
        <div className="px-2 flex items-center justify-between gap-2">
          <div>
            <div className="font-display text-lg font-bold tracking-tight text-slate-900 dark:text-slate-100">
              CareerOS
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Living Skill Graph Ecosystem
            </p>
          </div>
          <button
            type="button"
            onClick={toggleTheme}
            aria-label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
            title={theme === 'dark' ? 'Light theme' : 'Dark theme'}
            className="p-2 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          >
            {theme === 'dark' ? (
              <Sun className="w-4 h-4" aria-hidden="true" />
            ) : (
              <Moon className="w-4 h-4" aria-hidden="true" />
            )}
          </button>
        </div>

        {/* Navigation Groups */}
        <nav aria-label="Primary Modules" className="space-y-6">
          {(['Student Ecosystem', 'Cohort Intelligence'] as const).map((group) => (
            <div key={group} className="space-y-1">
              <div className="px-2.5 text-[11px] font-medium text-slate-400 dark:text-slate-500">
                {group}
              </div>
              {NAV_ITEMS.filter((item) => item.section === group).map((item) => {
                const Icon = item.icon;
                const isActive = activeModule === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setActiveModule(item.id);
                      setMobileMenuOpen(false);
                    }}
                    className={`w-full flex items-center gap-2.5 px-2.5 py-2 text-sm font-medium rounded-lg transition-colors whitespace-nowrap ${
                      isActive
                        ? 'bg-slate-900 dark:bg-blue-600 text-white'
                        : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100/80 dark:hover:bg-slate-800'
                    }`}
                  >
                    <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span className="truncate">{item.label}</span>
                  </button>
                );
              })}
            </div>
          ))}
        </nav>
      </div>

      {/* Student Switcher */}
      <div className="p-4 border-t border-slate-200 dark:border-slate-800 space-y-2.5 bg-slate-50/70 dark:bg-slate-950/60">
        <label
          htmlFor="student-switcher"
          className="block text-[11px] font-medium text-slate-500 dark:text-slate-400"
        >
          Active Student Graph
        </label>
        <div className="flex items-center gap-2.5">
          <img
            src={activeStudent.avatarUrl}
            alt={activeStudent.name}
            referrerPolicy="no-referrer"
            className="w-8 h-8 rounded-lg object-cover border border-slate-200 dark:border-slate-700 shrink-0"
          />
          <select
            id="student-switcher"
            value={activeStudentId}
            onChange={(e) => setActiveStudentId(e.target.value)}
            className="w-full px-2.5 py-1.5 text-xs font-medium text-slate-900 dark:text-slate-100 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
          >
            {students.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name} (Yr {s.year})
              </option>
            ))}
          </select>
        </div>
        <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
          {activeStudent.targetRole}
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 flex transition-colors">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-[260px] shrink-0 sticky top-0 h-screen">
        {sidebarContent}
      </aside>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-900/50 dark:bg-black/70"
            onClick={() => setMobileMenuOpen(false)}
          />
          <div className="relative w-[270px] max-w-[85vw] h-full z-10">
            {sidebarContent}
          </div>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Workspace Top Bar */}
        <header className="sticky top-0 z-30 bg-white/95 dark:bg-slate-900/95 backdrop-blur border-b border-slate-200 dark:border-slate-800 px-4 sm:px-8 h-14 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open navigation menu"
              className="lg:hidden p-2 -ml-2 text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white rounded-lg"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 truncate">
              CareerOS <span className="mx-1.5 text-slate-300 dark:text-slate-700">/</span>{' '}
              <span className="font-medium text-slate-900 dark:text-slate-100">
                {currentNav.label}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-4 shrink-0">
            <div className="hidden sm:block text-xs text-slate-600 dark:text-slate-300">
              Readiness:{' '}
              <span className="font-mono font-semibold text-slate-900 dark:text-slate-100 tabular-nums">
                {readiness.overall}/100
              </span>{' '}
              · {readiness.tier}
            </div>
            <button
              type="button"
              onClick={() => setActiveModule('onboarding')}
              className="px-3 py-1.5 text-xs font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors whitespace-nowrap shrink-0"
            >
              Calibrate Graph
            </button>
          </div>
        </header>

        {/* Live Skill Graph Sync Notification */}
        {notification && (
          <div className="bg-blue-50 dark:bg-blue-950/60 border-b border-blue-200 dark:border-blue-800 px-4 sm:px-8 py-2.5 flex items-center justify-between gap-4">
            <div className="text-xs text-blue-950 dark:text-blue-100">
              <strong className="font-semibold">{notification.message}</strong>
              <span className="mx-1.5 text-blue-400">·</span>
              <span>{notification.detail}</span>
            </div>
            <button
              type="button"
              onClick={dismissNotification}
              aria-label="Dismiss notification"
              className="text-blue-700 dark:text-blue-300 hover:text-blue-900 dark:hover:text-white p-1 rounded"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {/* Active Module Viewport */}
        <main className="flex-1 px-4 sm:px-8 py-8 max-w-[1200px] w-full mx-auto">
          {renderModule()}
        </main>
      </div>
    </div>
  );
}

export default function App() {
  return (
    <CareerOSProvider>
      <CareerOSShell />
    </CareerOSProvider>
  );
}
