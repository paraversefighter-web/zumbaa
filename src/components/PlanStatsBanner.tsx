import React from 'react';
import {
  CheckCircle2,
  Calendar,
  Layers,
  ArrowRight,
  Maximize2,
  Minimize2,
  Sparkles
} from 'lucide-react';
import { DayStats, PlanDay, FilterStatus, UIOptions } from '../types';
import { ThemeConfig } from '../utils/themeConfig';

interface PlanStatsBannerProps {
  stats: DayStats;
  currentPlan: PlanDay;
  theme: ThemeConfig;
  options: UIOptions;
  filterStatus: FilterStatus;
  onFilterChange: (status: FilterStatus) => void;
  isAllExpanded: boolean;
  onToggleExpandAll: () => void;
  onRolloverToTomorrow?: () => void;
}

export default function PlanStatsBanner({
  stats,
  currentPlan,
  theme,
  options,
  filterStatus,
  onFilterChange,
  isAllExpanded,
  onToggleExpandAll,
  onRolloverToTomorrow
}: PlanStatsBannerProps) {
  const isToday = currentPlan === 'today';
  const incompleteCount = stats.total - stats.completed;

  // Card style classes
  const getCardStyleClasses = () => {
    switch (options.cardStyle) {
      case 'glass':
        return `${theme.cardBg} bg-opacity-75 backdrop-blur-xl border border-white/10 shadow-lg`;
      case 'elevated':
        return `${theme.cardBg} ${theme.cardBorder} border shadow-xl shadow-black/10`;
      case 'minimal':
      default:
        return `${theme.cardBg} ${theme.cardBorder} border shadow-sm`;
    }
  };

  const isCompact = options.density === 'compact';

  // If user disabled stats banner in options, render an ultra-clean 1-line action strip
  if (!options.showStatsBanner) {
    return (
      <div className="flex items-center justify-between py-1 text-xs">
        <div className="flex items-center gap-1.5">
          <span className="font-bold text-xs">
            {isToday ? "Today's Priorities" : "Tomorrow's Priorities"}
          </span>
          <span className={`px-2 py-0.5 rounded-full text-[10px] font-mono font-bold ${theme.badgeBg} ${theme.badgeText}`}>
            {stats.completed}/{stats.total} ({stats.percentage}%)
          </span>
        </div>

        <div className="flex items-center gap-2">
          {/* Filters */}
          <div className="flex items-center gap-1 p-0.5 rounded-lg bg-black/10">
            {(['all', 'active', 'completed'] as FilterStatus[]).map((f) => (
              <button
                key={f}
                type="button"
                onClick={() => onFilterChange(f)}
                className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase transition-colors ${
                  filterStatus === f
                    ? `${theme.badgeBg} ${theme.badgeText} shadow-xs`
                    : `opacity-50 hover:opacity-100 ${theme.textMuted}`
                }`}
              >
                {f}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={onToggleExpandAll}
            className={`p-1.5 rounded-lg border text-xs ${theme.cardBorder} ${theme.textMuted} hover:${theme.textMain}`}
            title={isAllExpanded ? 'Collapse all' : 'Expand all'}
          >
            {isAllExpanded ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
          </button>
        </div>
      </div>
    );
  }

  // Radial Ring SVG variables
  const radius = 26;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (stats.percentage / 100) * circumference;

  return (
    <div
      className={`rounded-3xl transition-all ${getCardStyleClasses()} ${
        isCompact ? 'p-3.5 sm:p-4 space-y-3' : 'p-4 sm:p-5 space-y-4'
      }`}
    >
      {/* Top summary row */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-3.5">
          {/* Circular Donut Ring Gauge if options.progressStyle === 'ring' */}
          {options.progressStyle === 'ring' ? (
            <div className="relative flex items-center justify-center flex-shrink-0">
              <svg className="w-14 h-14 -rotate-90" viewBox="0 0 64 64">
                <circle
                  cx="32"
                  cy="32"
                  r={radius}
                  className="stroke-current opacity-15"
                  strokeWidth="5"
                  fill="transparent"
                />
                <circle
                  cx="32"
                  cy="32"
                  r={radius}
                  className="stroke-emerald-400 transition-all duration-500 ease-out"
                  strokeWidth="5"
                  strokeDasharray={circumference}
                  strokeDashoffset={strokeDashoffset}
                  strokeLinecap="round"
                  fill="transparent"
                />
              </svg>
              <span className="absolute text-[11px] font-mono font-black">
                {stats.percentage}%
              </span>
            </div>
          ) : (
            <div
              className={`w-9 h-9 rounded-2xl flex items-center justify-center text-base border shadow-xs ${theme.badgeBg} ${theme.cardBorder}`}
            >
              {isToday ? '☀️' : '🌙'}
            </div>
          )}

          <div className="space-y-0.5">
            <div className="flex items-center gap-2">
              <h2 className={`text-sm sm:text-base font-bold tracking-tight ${theme.textMain}`}>
                {isToday ? "Today's Execution Dashboard" : "Tomorrow's Strategic Plan"}
              </h2>
              {options.progressStyle !== 'ring' && (
                <span
                  className={`px-2 py-0.5 rounded-full text-[11px] font-mono font-bold ${theme.badgeBg} ${theme.badgeText}`}
                >
                  {stats.percentage}%
                </span>
              )}
            </div>
            <p className={`text-xs ${theme.textMuted}`}>
              {stats.total === 0 ? (
                'No goals planned yet. Add your highest priority objective below.'
              ) : stats.completed === stats.total ? (
                '✨ All goals & sub-goals completed! Outstanding focus.'
              ) : (
                `${stats.completed} of ${stats.total} total items completed (${incompleteCount} remaining).`
              )}
            </p>
          </div>
        </div>

        {/* Rollover & Expand Actions */}
        <div className="flex items-center gap-2 flex-wrap">
          {isToday && incompleteCount > 0 && onRolloverToTomorrow && (
            <button
              type="button"
              onClick={onRolloverToTomorrow}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all shadow-sm ${theme.accentBg} ${theme.accentText}`}
              title="Move all unfinished tasks to Tomorrow's Plan"
            >
              <span>Roll over unfinished</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          )}

          <button
            type="button"
            onClick={onToggleExpandAll}
            className={`px-3 py-1.5 rounded-xl text-xs font-semibold border flex items-center gap-1.5 transition-colors ${theme.cardBorder} hover:bg-black/20 ${theme.textMuted}`}
            title={isAllExpanded ? 'Collapse all trees' : 'Expand all trees'}
          >
            {isAllExpanded ? (
              <>
                <Minimize2 className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Collapse</span>
              </>
            ) : (
              <>
                <Maximize2 className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Expand</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Main Day Progress Bar (Shown for 'bar' and 'compact' modes) */}
      {options.progressStyle !== 'ring' && (
        <div className="space-y-1.5">
          <div className={`w-full h-2 rounded-full overflow-hidden ${theme.progressBg}`}>
            <div
              className={`h-full rounded-full transition-all duration-500 ease-out ${theme.progressFill}`}
              style={{ width: `${stats.percentage}%` }}
            />
          </div>
        </div>
      )}

      {/* Metrics breakdown and filter pills */}
      <div className="flex items-center justify-between text-[11px] pt-1">
        <div className="flex items-center gap-2.5">
          <span className={theme.textMuted}>
            Top Objectives: <strong className={theme.textMain}>{stats.topLevelCompleted}/{stats.topLevelTotal}</strong>
          </span>
          <span className="opacity-30">•</span>
          <span className={theme.textMuted}>
            Total Tasks: <strong className={theme.textMain}>{stats.total}</strong>
          </span>
        </div>

        {/* Filter Status Pills */}
        <div className="flex items-center gap-1 p-0.5 rounded-xl bg-black/10">
          {(['all', 'active', 'completed'] as FilterStatus[]).map((f) => (
            <button
              key={f}
              type="button"
              onClick={() => onFilterChange(f)}
              className={`px-2 py-0.5 rounded-lg text-[10px] font-bold uppercase transition-all ${
                filterStatus === f
                  ? `${theme.badgeBg} ${theme.badgeText} shadow-xs border ${theme.cardBorder}`
                  : `opacity-50 hover:opacity-100 ${theme.textMuted}`
              }`}
            >
              {f}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
