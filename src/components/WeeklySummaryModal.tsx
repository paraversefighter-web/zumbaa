import React, { useState } from 'react';
import {
  BarChart3,
  TrendingUp,
  AlertCircle,
  CheckCircle2,
  Calendar,
  X,
  Flame,
  Trophy,
  ArrowRight,
  Clock,
  Hammer,
  Trash2,
  Sparkles,
  Info,
  ChevronRight
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  Cell
} from 'recharts';
import {
  DayCompletionRecord,
  GoalNode,
  IncompleteGoalSummary,
  StreakData,
  WeeklyPlan
} from '../types';
import { ThemeConfig } from '../utils/themeConfig';

interface WeeklySummaryModalProps {
  isOpen: boolean;
  onClose: () => void;
  completionHistory: DayCompletionRecord[];
  recurringIncompletes: IncompleteGoalSummary[];
  streakData: StreakData;
  onSendGoalToToday?: (goalId: string) => void;
  onBreakDownGoal?: (goalId: string) => void;
  onDeleteStalledGoal?: (goalId: string) => void;
  onOpenAnalytics?: () => void;
  theme: ThemeConfig;
}

export default function WeeklySummaryModal({
  isOpen,
  onClose,
  completionHistory,
  recurringIncompletes,
  streakData,
  onSendGoalToToday,
  onBreakDownGoal,
  onDeleteStalledGoal,
  onOpenAnalytics,
  theme
}: WeeklySummaryModalProps) {
  const [activeTab, setActiveTab] = useState<'graph' | 'incompletes'>('graph');

  if (!isOpen) return null;

  // Calculate 7-day metrics
  const validRecords = completionHistory.filter((r) => r.totalGoals > 0);
  const avgCompletionRate =
    validRecords.length > 0
      ? Math.round(
          validRecords.reduce((acc, curr) => acc + curr.completionRate, 0) / validRecords.length
        )
      : 80;

  const totalCompleted7Days = completionHistory.reduce((acc, curr) => acc + curr.completedGoals, 0);
  const totalPlanned7Days = completionHistory.reduce((acc, curr) => acc + curr.totalGoals, 0);

  // Find best performing day
  const bestDay = [...completionHistory].sort((a, b) => b.completionRate - a.completionRate)[0];

  return (
    <div className="fixed inset-0 bg-black/70 backdrop-blur-md z-50 flex items-center justify-center p-3 sm:p-4 animate-in fade-in overflow-y-auto">
      <div
        className={`w-full max-w-3xl rounded-2xl border p-5 sm:p-7 shadow-2xl my-auto space-y-6 animate-in zoom-in-95 ${theme.cardBg} ${theme.cardBorder} ${theme.textMain}`}
      >
        {/* Header */}
        <div className="flex items-center justify-between pb-4 border-b border-black/10 dark:border-white/10">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-emerald-500 via-teal-500 to-cyan-500 text-white flex items-center justify-center shadow-md shadow-emerald-500/20">
              <TrendingUp className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="font-editorial text-2xl font-bold tracking-tight">
                  Weekly Summary & Performance
                </h2>
                <span className="mono text-[10px] px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20 font-bold">
                  Past 7 Days 📊
                </span>
              </div>
              <p className="mono text-xs opacity-60">
                7-day completion rate trends and recurring incomplete goal diagnostics
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-xl opacity-60 hover:opacity-100 hover:bg-black/5 dark:hover:bg-white/5 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Quick KPI Overview Cards */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div className="p-3.5 rounded-xl border border-black/10 dark:border-white/10 bg-black/[0.02] dark:bg-white/[0.02]">
            <span className="mono text-[10px] uppercase opacity-50 block font-bold">
              Avg. Completion
            </span>
            <div className="font-editorial text-2xl sm:text-3xl font-bold mt-0.5 text-emerald-600 dark:text-emerald-400">
              {avgCompletionRate}%
            </div>
            <span className="mono text-[9px] opacity-60">Past 7 days average</span>
          </div>

          <div className="p-3.5 rounded-xl border border-black/10 dark:border-white/10 bg-black/[0.02] dark:bg-white/[0.02]">
            <span className="mono text-[10px] uppercase opacity-50 block font-bold">
              Tasks Executed
            </span>
            <div className="font-editorial text-2xl sm:text-3xl font-bold mt-0.5">
              {totalCompleted7Days}
            </div>
            <span className="mono text-[9px] opacity-60">of {totalPlanned7Days} total planned</span>
          </div>

          <div className="p-3.5 rounded-xl border border-black/10 dark:border-white/10 bg-black/[0.02] dark:bg-white/[0.02]">
            <span className="mono text-[10px] uppercase opacity-50 block font-bold">
              Best Performance
            </span>
            <div className="font-editorial text-2xl sm:text-3xl font-bold mt-0.5 text-amber-500">
              {bestDay?.dayLabel || 'Mon'}
            </div>
            <span className="mono text-[9px] opacity-60">
              {bestDay?.completionRate || 100}% peak rate
            </span>
          </div>

          <div className="p-3.5 rounded-xl border border-black/10 dark:border-white/10 bg-black/[0.02] dark:bg-white/[0.02]">
            <span className="mono text-[10px] uppercase opacity-50 block font-bold">
              Stalled Goals
            </span>
            <div className="font-editorial text-2xl sm:text-3xl font-bold mt-0.5 text-rose-500">
              {recurringIncompletes.length}
            </div>
            <span className="mono text-[9px] opacity-60">Need focus or breakdown</span>
          </div>
        </div>

        {/* Tabs: Completion Graph vs Incomplete Items */}
        <div className="flex items-center gap-2 border-b border-black/10 dark:border-white/10 pb-2">
          <button
            type="button"
            onClick={() => setActiveTab('graph')}
            className={`mono text-xs px-3.5 py-1.5 rounded-xl border transition-all flex items-center gap-1.5 cursor-pointer ${
              activeTab === 'graph'
                ? `${theme.accentBg} ${theme.accentText} border-transparent font-bold shadow-xs`
                : 'border-black/10 dark:border-white/10 opacity-70 hover:opacity-100'
            }`}
          >
            <BarChart3 className="w-3.5 h-3.5" />
            <span>7-Day Completion Rate Graph</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('incompletes')}
            className={`mono text-xs px-3.5 py-1.5 rounded-xl border transition-all flex items-center gap-1.5 cursor-pointer ${
              activeTab === 'incompletes'
                ? `${theme.accentBg} ${theme.accentText} border-transparent font-bold shadow-xs`
                : 'border-black/10 dark:border-white/10 opacity-70 hover:opacity-100'
            }`}
          >
            <AlertCircle className="w-3.5 h-3.5 text-rose-500" />
            <span>Recurring Incompletes ({recurringIncompletes.length})</span>
          </button>
        </div>

        {activeTab === 'graph' ? (
          /* Graph Tab: Recharts Bar Chart of Daily Completion Rate */
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <span className="mono text-xs font-bold opacity-80 flex items-center gap-1.5">
                <TrendingUp className="w-4 h-4 text-emerald-500" />
                Daily Completion Rate (%) - Past 7 Days
              </span>
              <span className="mono text-[10px] opacity-60">
                100% = All goals completed on that day
              </span>
            </div>

            {/* Recharts Container */}
            <div className="w-full h-64 sm:h-72 p-3 rounded-2xl border border-black/10 dark:border-white/10 bg-black/[0.02] dark:bg-white/[0.02]">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={completionHistory}
                  margin={{ top: 15, right: 10, left: -20, bottom: 5 }}
                >
                  <CartesianGrid strokeDasharray="3 3" opacity={0.15} vertical={false} />
                  <XAxis
                    dataKey="dayLabel"
                    tickLine={false}
                    axisLine={false}
                    tick={{ fontSize: 11, fontFamily: 'monospace', fill: 'currentColor', opacity: 0.7 }}
                  />
                  <YAxis
                    domain={[0, 100]}
                    ticks={[0, 25, 50, 75, 100]}
                    tickLine={false}
                    axisLine={false}
                    unit="%"
                    tick={{ fontSize: 10, fontFamily: 'monospace', fill: 'currentColor', opacity: 0.6 }}
                  />
                  <Tooltip
                    content={({ active, payload }) => {
                      if (active && payload && payload.length) {
                        const data = payload[0].payload as DayCompletionRecord;
                        return (
                          <div className="p-3 rounded-xl bg-slate-950 text-white border border-slate-800 shadow-xl text-xs space-y-1 font-mono">
                            <div className="font-bold flex items-center justify-between gap-4">
                              <span>
                                {data.monthLabel} {data.dayNumber} ({data.dayLabel})
                              </span>
                              {data.isToday && (
                                <span className="text-[9px] px-1.5 py-0.2 rounded bg-amber-500/30 text-amber-300">
                                  Today
                                </span>
                              )}
                            </div>
                            <div className="text-emerald-400 font-bold text-sm">
                              {data.completionRate}% Completion Rate
                            </div>
                            <div className="opacity-70 text-[11px]">
                              {data.completedGoals} of {data.totalGoals} goals finished
                            </div>
                          </div>
                        );
                      }
                      return null;
                    }}
                  />
                  <Bar dataKey="completionRate" radius={[8, 8, 0, 0]}>
                    {completionHistory.map((entry, index) => (
                      <Cell
                        key={`cell-${index}`}
                        fill={
                          entry.isToday
                            ? '#f59e0b'
                            : entry.completionRate >= 80
                            ? '#10b981'
                            : entry.completionRate >= 50
                            ? '#6366f1'
                            : '#f43f5e'
                        }
                      />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>

            {/* Weekly Habit & Coaching Insight */}
            <div className="p-3.5 rounded-xl border border-emerald-500/20 bg-emerald-500/5 flex items-start gap-3">
              <Sparkles className="w-5 h-5 text-emerald-500 flex-shrink-0 mt-0.5" />
              <div className="space-y-0.5">
                <h4 className="font-serif text-xs font-bold text-emerald-800 dark:text-emerald-300">
                  Weekly Habit Insight:
                </h4>
                <p className="mono text-[11px] opacity-80 leading-relaxed">
                  {avgCompletionRate >= 80
                    ? `You are performing in the top tier with an impressive ${avgCompletionRate}% weekly velocity! Keep protecting your morning time-blocks to sustain this momentum.`
                    : `Your average completion rate is ${avgCompletionRate}%. Focus on trimming down the number of top-level goals to 3 key priorities each day to boost completion!`}
                </p>
              </div>
            </div>
          </div>
        ) : (
          /* Incomplete Goals Diagnostic Tab */
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <span className="mono text-xs font-bold opacity-80 flex items-center gap-1.5 text-rose-500">
                <AlertCircle className="w-4 h-4" />
                Goals That Keep Staying Incomplete
              </span>
              <span className="mono text-[10px] opacity-60">
                Diagnose bottlenecks & take quick action
              </span>
            </div>

            {recurringIncompletes.length === 0 ? (
              <div className="p-8 text-center border border-dashed rounded-xl border-black/15 dark:border-white/15 space-y-2">
                <CheckCircle2 className="w-8 h-8 text-emerald-500 mx-auto" />
                <p className="text-xs font-serif font-bold">No recurring stalled goals!</p>
                <p className="mono text-[11px] opacity-60">
                  All active tasks are moving smoothly without lingering.
                </p>
              </div>
            ) : (
              <div className="space-y-2.5 max-h-80 overflow-y-auto pr-1">
                {recurringIncompletes.map((item) => (
                  <div
                    key={item.id}
                    className="p-3.5 rounded-xl border border-black/10 dark:border-white/10 bg-black/[0.02] dark:bg-white/[0.02] flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div className="space-y-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-serif text-sm font-bold truncate">{item.title}</span>
                        {item.timeSlot && (
                          <span className="mono text-[9px] px-2 py-0.5 rounded-full bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20">
                            {item.timeSlot}
                          </span>
                        )}
                      </div>

                      <div className="flex items-center gap-2 mono text-[10px] opacity-60">
                        <span className="text-rose-500 font-bold">
                          ⚠️ Stalled {item.daysStalled} day{item.daysStalled === 1 ? '' : 's'}
                        </span>
                        <span>•</span>
                        <span>Source: {item.source}</span>
                        {item.subGoalCount > 0 && (
                          <>
                            <span>•</span>
                            <span>
                              {item.subGoalsCompleted}/{item.subGoalCount} sub-tasks done
                            </span>
                          </>
                        )}
                      </div>
                    </div>

                    {/* Quick Corrective Actions */}
                    <div className="flex items-center gap-1.5 flex-wrap sm:flex-nowrap flex-shrink-0">
                      {onSendGoalToToday && (
                        <button
                          type="button"
                          onClick={() => onSendGoalToToday(item.id)}
                          className="px-2.5 py-1 rounded-lg bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-500/25 mono text-[10px] font-bold cursor-pointer flex items-center gap-1"
                          title="Prioritize on Today's dashboard"
                        >
                          <ArrowRight className="w-3 h-3" /> Focus Today
                        </button>
                      )}

                      {onBreakDownGoal && (
                        <button
                          type="button"
                          onClick={() => onBreakDownGoal(item.id)}
                          className="px-2.5 py-1 rounded-lg bg-indigo-500/15 text-indigo-700 dark:text-indigo-300 hover:bg-indigo-500/25 mono text-[10px] font-bold cursor-pointer flex items-center gap-1"
                          title="Break into smaller sub-tasks"
                        >
                          <Hammer className="w-3 h-3" /> Break Down
                        </button>
                      )}

                      {onDeleteStalledGoal && (
                        <button
                          type="button"
                          onClick={() => onDeleteStalledGoal(item.id)}
                          className="p-1.5 rounded-lg text-rose-500 hover:bg-rose-500/10 cursor-pointer"
                          title="Dismiss / Archive goal"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Footer */}
        <div className="flex items-center justify-between pt-2 border-t border-black/10 dark:border-white/10 gap-3 flex-wrap">
          <div className="flex items-center gap-3 flex-wrap">
            <span className="mono text-[11px] opacity-60 flex items-center gap-1">
              <Flame className="w-3.5 h-3.5 text-amber-500" />
              <span>Active Streak: {streakData.currentStreak} Days</span>
            </span>

            {onOpenAnalytics && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenAnalytics();
                }}
                className="mono text-xs text-indigo-600 dark:text-indigo-400 font-bold hover:underline cursor-pointer flex items-center gap-1"
              >
                <TrendingUp className="w-3.5 h-3.5" />
                <span>Open Multi-Graph Analytics & Exports (PNG/CSV) →</span>
              </button>
            )}
          </div>

          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2 rounded-xl text-xs mono font-bold bg-black dark:bg-white text-white dark:text-black hover:opacity-90 cursor-pointer ml-auto"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
}
