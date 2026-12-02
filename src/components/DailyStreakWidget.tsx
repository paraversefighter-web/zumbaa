import React, { useState } from 'react';
import {
  Flame,
  Trophy,
  CheckCircle2,
  Calendar,
  Sparkles,
  Info,
  ChevronRight,
  Zap,
  Target,
  X
} from 'lucide-react';
import { StreakData } from '../types';
import { ThemeConfig } from '../utils/themeConfig';
import {
  getRecentDaysStatus,
  getStreakMilestoneInfo,
  getTodayDateString
} from '../utils/streakUtils';

interface DailyStreakWidgetProps {
  streakData: StreakData;
  isTodayAllCompleted: boolean;
  topLevelCompleted: number;
  topLevelTotal: number;
  theme: ThemeConfig;
  compact?: boolean;
  onOpenModal?: () => void;
}

export default function DailyStreakWidget({
  streakData,
  isTodayAllCompleted,
  topLevelCompleted,
  topLevelTotal,
  theme,
  compact = false,
  onOpenModal
}: DailyStreakWidgetProps) {
  const [isDetailsOpen, setIsDetailsOpen] = useState<boolean>(false);
  const recentDays = getRecentDaysStatus(streakData.history, 7);
  const milestone = getStreakMilestoneInfo(streakData.currentStreak);
  const isStreakActive = streakData.currentStreak > 0;

  // Render Compact Badge (For Header / Navigation)
  if (compact) {
    return (
      <button
        type="button"
        id="btn-streak-counter-badge"
        onClick={() => {
          if (onOpenModal) onOpenModal();
          else setIsDetailsOpen(true);
        }}
        className={`mono text-xs px-3 py-1.5 rounded-full border transition-all cursor-pointer flex items-center gap-1.5 group ${
          isStreakActive
            ? 'bg-gradient-to-r from-amber-500/15 via-orange-500/15 to-rose-500/15 text-amber-700 dark:text-amber-300 border-amber-500/30 hover:border-amber-500/60 shadow-xs'
            : 'border-black/15 dark:border-white/15 opacity-75 hover:opacity-100 hover:border-black/30 dark:hover:border-white/30'
        }`}
        title={`Daily Streak: ${streakData.currentStreak} day${streakData.currentStreak === 1 ? '' : 's'} • Best: ${streakData.bestStreak} days. Click for habit breakdown.`}
      >
        <Flame
          className={`w-4 h-4 transition-transform group-hover:scale-110 ${
            isStreakActive
              ? 'text-amber-500 fill-amber-500/80 animate-pulse'
              : 'text-slate-400 opacity-60'
          }`}
        />
        <span className="font-bold">
          {streakData.currentStreak} {streakData.currentStreak === 1 ? 'Day' : 'Days'}
        </span>
        {streakData.bestStreak > 0 && (
          <span className="opacity-50 text-[10px] hidden sm:inline">
            (Best: {streakData.bestStreak})
          </span>
        )}
      </button>
    );
  }

  // Render Main Dashboard Habit Banner / Card
  return (
    <>
      <div
        id="daily-streak-card"
        className={`p-4 sm:p-5 rounded-2xl border transition-all relative overflow-hidden ${theme.cardBg} ${theme.cardBorder} ${
          isStreakActive
            ? 'shadow-[0_4px_20px_-4px_rgba(245,158,11,0.15)] dark:shadow-[0_4px_25px_-4px_rgba(245,158,11,0.2)]'
            : ''
        }`}
      >
        {/* Subtle Background Accent Glow */}
        {isStreakActive && (
          <div className="absolute -top-12 -right-12 w-36 h-36 bg-amber-500/10 rounded-full blur-3xl pointer-events-none" />
        )}

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          {/* Left: Streak Icon & Core Number */}
          <div className="flex items-center gap-3.5">
            <div
              className={`w-12 h-12 rounded-2xl flex items-center justify-center flex-shrink-0 transition-transform ${
                isStreakActive
                  ? 'bg-gradient-to-tr from-amber-500 to-orange-500 text-white shadow-md shadow-amber-500/25 scale-105'
                  : 'bg-black/5 dark:bg-white/5 text-slate-400 border border-black/10 dark:border-white/10'
              }`}
            >
              <Flame className={`w-6 h-6 ${isStreakActive ? 'fill-current animate-bounce' : ''}`} />
            </div>

            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <span className="mono text-[10px] uppercase tracking-wider opacity-60 font-bold">
                  Daily Habit Streak
                </span>
                <span className="text-xs">{milestone.icon}</span>
                <span className="mono text-[10px] px-2 py-0.5 rounded-full bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20 font-bold">
                  {milestone.level}
                </span>
              </div>

              <div className="flex items-baseline gap-2 mt-0.5">
                <h3 className="font-editorial text-2xl sm:text-3xl font-bold tracking-tight">
                  {streakData.currentStreak} {streakData.currentStreak === 1 ? 'Day' : 'Days'} Streak
                </h3>
                {streakData.bestStreak > 0 && (
                  <span className="mono text-xs opacity-60 flex items-center gap-1">
                    <Trophy className="w-3 h-3 text-amber-500" /> Best: {streakData.bestStreak}d
                  </span>
                )}
              </div>
            </div>
          </div>

          {/* Right: Quick Status & View Breakdown Action */}
          <div className="flex items-center gap-3 self-start sm:self-center">
            <div className="text-left sm:text-right">
              {isTodayAllCompleted ? (
                <span className="inline-flex items-center gap-1 text-emerald-600 dark:text-emerald-400 font-mono text-xs font-bold">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  Today Completed!
                </span>
              ) : topLevelTotal > 0 ? (
                <span className="text-xs font-mono opacity-70 block">
                  {topLevelCompleted}/{topLevelTotal} top goals finished
                </span>
              ) : (
                <span className="text-xs font-mono opacity-50 block">Plan goals to fuel streak</span>
              )}
              <span className="text-[10px] mono opacity-50 block">
                {isTodayAllCompleted
                  ? 'Streak locked in for today 🔥'
                  : 'Finish top goals to keep streak'}
              </span>
            </div>

            <button
              type="button"
              onClick={() => setIsDetailsOpen(true)}
              className="mono text-xs p-2 rounded-xl border border-black/15 dark:border-white/15 hover:border-black/30 dark:hover:border-white/30 bg-black/5 dark:bg-white/5 cursor-pointer flex items-center gap-1"
              title="View 7-day habit breakdown and milestones"
            >
              <span>History</span>
              <ChevronRight className="w-3.5 h-3.5 opacity-60" />
            </button>
          </div>
        </div>

        {/* 7-Day Mini Habit Completion Grid */}
        <div className="mt-4 pt-3 border-t border-black/10 dark:border-white/10">
          <div className="flex items-center justify-between gap-1 sm:gap-2">
            {recentDays.map((day) => (
              <div
                key={day.date}
                className={`flex-1 flex flex-col items-center p-1.5 sm:p-2 rounded-xl transition-all ${
                  day.isToday
                    ? 'bg-black/5 dark:bg-white/5 border border-amber-500/40 ring-1 ring-amber-500/20'
                    : 'border border-transparent'
                }`}
              >
                <span className="mono text-[9px] opacity-60 block">
                  {day.isToday ? 'Today' : day.dayLabel}
                </span>

                <div
                  className={`w-6 h-6 sm:w-7 sm:h-7 rounded-lg my-1 flex items-center justify-center text-xs font-mono transition-all ${
                    day.completed
                      ? 'bg-gradient-to-tr from-amber-500 to-orange-500 text-white font-bold shadow-xs'
                      : day.isToday
                      ? 'border-2 border-dashed border-amber-500/50 text-amber-600 dark:text-amber-400'
                      : 'bg-black/5 dark:bg-white/5 text-slate-400 opacity-40'
                  }`}
                  title={`${day.monthLabel} ${day.dayNumber}: ${
                    day.completed
                      ? 'Completed all top goals! 🔥'
                      : day.isToday
                      ? 'In progress today'
                      : 'No streak record'
                  }`}
                >
                  {day.completed ? (
                    <Flame className="w-3.5 h-3.5 fill-current" />
                  ) : day.isToday ? (
                    <Target className="w-3.5 h-3.5" />
                  ) : (
                    <span className="text-[10px]">•</span>
                  )}
                </div>

                <span className="mono text-[8px] opacity-50 block">
                  {day.monthLabel} {day.dayNumber}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Details & Habit Building Modal */}
      {isDetailsOpen && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4 animate-in fade-in">
          <div
            className={`w-full max-w-md rounded-2xl border p-6 shadow-2xl space-y-5 animate-in zoom-in-95 ${theme.cardBg} ${theme.cardBorder} ${theme.textMain}`}
          >
            {/* Header */}
            <div className="flex items-center justify-between pb-3 border-b border-black/10 dark:border-white/10">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-xl bg-gradient-to-tr from-amber-500 to-orange-500 text-white flex items-center justify-center shadow-xs">
                  <Flame className="w-4 h-4 fill-current" />
                </div>
                <div>
                  <h3 className="font-editorial text-xl font-bold tracking-tight">
                    Daily Habit Streak
                  </h3>
                  <span className="mono text-[10px] opacity-60">
                    Discipline & Consistency Engine
                  </span>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setIsDetailsOpen(false)}
                className="p-1 rounded-lg opacity-60 hover:opacity-100 hover:bg-black/5 dark:hover:bg-white/5 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Streak Metrics Cards */}
            <div className="grid grid-cols-2 gap-3">
              <div className="p-3.5 rounded-xl border border-black/10 dark:border-white/10 bg-black/[0.02] dark:bg-white/[0.02]">
                <div className="flex items-center gap-1.5 text-amber-500 mb-1">
                  <Flame className="w-4 h-4 fill-current" />
                  <span className="mono text-[10px] uppercase tracking-wider font-bold">
                    Current
                  </span>
                </div>
                <div className="font-editorial text-3xl font-bold">
                  {streakData.currentStreak}
                </div>
                <span className="mono text-[10px] opacity-50">Consecutive Days</span>
              </div>

              <div className="p-3.5 rounded-xl border border-black/10 dark:border-white/10 bg-black/[0.02] dark:bg-white/[0.02]">
                <div className="flex items-center gap-1.5 text-amber-600 dark:text-amber-400 mb-1">
                  <Trophy className="w-4 h-4" />
                  <span className="mono text-[10px] uppercase tracking-wider font-bold">
                    Personal Best
                  </span>
                </div>
                <div className="font-editorial text-3xl font-bold">
                  {streakData.bestStreak}
                </div>
                <span className="mono text-[10px] opacity-50">All-Time Record</span>
              </div>
            </div>

            {/* Milestone Progress Bar */}
            <div className="p-3.5 rounded-xl border border-black/10 dark:border-white/10 bg-amber-500/5 space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold flex items-center gap-1.5">
                  <span>{milestone.icon}</span>
                  <span>{milestone.level}</span>
                </span>
                <span className="mono text-[10px] font-bold text-amber-600 dark:text-amber-400">
                  Target: {milestone.target} Days
                </span>
              </div>

              <div className="w-full h-2 rounded-full bg-black/10 dark:bg-white/10 overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-amber-500 to-orange-500 rounded-full transition-all duration-500"
                  style={{ width: `${milestone.progressPercent}%` }}
                />
              </div>

              <p className="mono text-[11px] opacity-70">{milestone.message}</p>
            </div>

            {/* How It Works Explanation */}
            <div className="p-3 rounded-xl border border-black/10 dark:border-white/10 text-xs space-y-1.5 opacity-80">
              <div className="flex items-center gap-1.5 font-bold">
                <Zap className="w-3.5 h-3.5 text-amber-500" />
                <span>How Daily Streaks Work:</span>
              </div>
              <ul className="list-disc list-inside space-y-1 text-[11px] mono opacity-80">
                <li>Complete 100% of your top-level goals in Today's Execution Dashboard.</li>
                <li>Your streak automatically grows day by day.</li>
                <li>Missing a day resets the current streak, but your all-time record remains safe!</li>
              </ul>
            </div>

            {/* Close Button */}
            <button
              type="button"
              onClick={() => setIsDetailsOpen(false)}
              className="w-full py-2.5 rounded-xl bg-black dark:bg-white text-white dark:text-black font-mono text-xs font-bold cursor-pointer hover:opacity-90 transition-opacity"
            >
              Keep Crushing Goals
            </button>
          </div>
        </div>
      )}
    </>
  );
}
