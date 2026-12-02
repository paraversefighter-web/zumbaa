import React, { useState } from 'react';
import {
  Flame,
  Trophy,
  MoonStar,
  BarChart3,
  Calendar,
  Sparkles,
  TrendingUp,
  CheckCircle2,
  Clock,
  ArrowRight,
  RotateCcw,
  BookOpen,
  Send,
  HelpCircle,
  AlertCircle,
  Hammer,
  Trash2,
  ChevronRight,
  Smile,
  Meh,
  Frown,
  HeartHandshake,
  Film,
  Compass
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
  DailyReflection,
  DayCompletionRecord,
  DayStats,
  GoalNode,
  IncompleteGoalSummary,
  StreakData
} from '../types';
import { ThemeConfig } from '../utils/themeConfig';
import { triggerSparkles } from '../utils/confetti';
import {
  getRecentDaysStatus,
  getStreakMilestoneInfo,
  getTodayDateString
} from '../utils/streakUtils';

interface StreaksAndReviewSectionProps {
  streakData: StreakData;
  todayStats: DayStats;
  todayGoals: GoalNode[];
  reflections: DailyReflection[];
  onSaveReflection: (reflection: DailyReflection, carryOverGoalIds: string[]) => void;
  onDeleteReflection?: (id: string) => void;
  completionHistory: DayCompletionRecord[];
  recurringIncompletes: IncompleteGoalSummary[];
  onSendGoalToToday?: (goalId: string) => void;
  onBreakDownGoal?: (goalId: string) => void;
  onDeleteStalledGoal?: (goalId: string) => void;
  onOpenAnalytics?: (tab?: 'analytics' | 'recap' | 'milestones' | 'fingerprint') => void;
  theme: ThemeConfig;
  onNavigateToToday: () => void;
}

const QUICK_WINS = [
  '🎯 Finished all high-priority focus blocks',
  '⏱️ Stuck to my morning time-slots',
  '🧠 High deep work focus with zero distractions',
  '✅ Completed difficult sub-goals early',
  '🔥 Maintained my daily habit streak'
];

const QUICK_IMPROVEMENTS = [
  '🌅 Start deep work earlier in the morning',
  '🔨 Break large overwhelming tasks into 15m chunks',
  '📵 Put phone in another room during focus slots',
  '⏱️ Add more realistic buffer time between goals',
  '🎯 Limit top-level priorities to 3 key outcomes'
];

function formatDateDisplay(dateStr: string): string {
  try {
    const parts = dateStr.split('-');
    if (parts.length === 3) {
      const year = parseInt(parts[0], 10);
      const month = parseInt(parts[1], 10) - 1;
      const day = parseInt(parts[2], 10);
      const d = new Date(year, month, day);
      const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
      return `${months[d.getMonth()]} ${d.getDate()}, ${d.getFullYear()}`;
    }
    return dateStr;
  } catch {
    return dateStr;
  }
}

export default function StreaksAndReviewSection({
  streakData,
  todayStats,
  todayGoals,
  reflections,
  onSaveReflection,
  onDeleteReflection,
  completionHistory,
  recurringIncompletes,
  onSendGoalToToday,
  onBreakDownGoal,
  onDeleteStalledGoal,
  onOpenAnalytics,
  theme,
  onNavigateToToday
}: StreaksAndReviewSectionProps) {
  const [subTab, setSubTab] = useState<'overview' | 'reflection' | 'trends' | 'history'>('overview');
  const [mood, setMood] = useState<'great' | 'good' | 'mixed' | 'tough'>('great');
  const [whatWentWell, setWhatWentWell] = useState<string>('');
  const [whatToDoBetterTomorrow, setWhatToDoBetterTomorrow] = useState<string>('');
  const [tomorrowPriority, setTomorrowPriority] = useState<string>('');
  const [savedSuccessMsg, setSavedSuccessMsg] = useState<string | null>(null);

  const todayStr = getTodayDateString();
  const existingTodayReview = reflections.find((r) => r.date === todayStr);

  // Incomplete goals
  const incompleteGoals = todayGoals.filter((g) => !g.completed);
  const [selectedCarryOvers, setSelectedCarryOvers] = useState<string[]>(() =>
    incompleteGoals.map((g) => g.id)
  );

  const handleToggleCarryOver = (id: string) => {
    setSelectedCarryOvers((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleSaveReflection = (e: React.FormEvent) => {
    e.preventDefault();
    triggerSparkles();

    const newReflection: DailyReflection = {
      id: existingTodayReview?.id || `ref-${Date.now()}`,
      date: todayStr,
      completionPercentage: todayStats.percentage,
      completedCount: todayStats.completed,
      totalCount: todayStats.total,
      mood,
      whatWentWell: whatWentWell.trim() || 'Consistent effort throughout the day.',
      whatToDoBetterTomorrow:
        whatToDoBetterTomorrow.trim() || 'Execute morning priorities with clear focus.',
      tomorrowPriority: tomorrowPriority.trim() || undefined,
      timestamp: Date.now()
    };

    onSaveReflection(newReflection, selectedCarryOvers);
    setSavedSuccessMsg('Reflection saved successfully! ✨');
    setTimeout(() => setSavedSuccessMsg(null), 4000);
  };

  // Streak calculations
  const recentDays = getRecentDaysStatus(streakData.history, 7);
  const milestone = getStreakMilestoneInfo(streakData.currentStreak);
  const isStreakActive = streakData.currentStreak > 0;
  const isTodayAllCompleted =
    todayStats.topLevelTotal > 0 && todayStats.topLevelCompleted === todayStats.topLevelTotal;

  // 7-day metrics
  const validRecords = completionHistory.filter((r) => r.totalGoals > 0);
  const avgCompletionRate =
    validRecords.length > 0
      ? Math.round(
          validRecords.reduce((acc, curr) => acc + curr.completionRate, 0) / validRecords.length
        )
      : 80;
  const totalCompleted7Days = completionHistory.reduce((acc, curr) => acc + curr.completedGoals, 0);
  const totalPlanned7Days = completionHistory.reduce((acc, curr) => acc + curr.totalGoals, 0);

  return (
    <div id="streaks-review-section" className="space-y-8 animate-in fade-in duration-300">
      {/* Section Header */}
      <div className="pb-6 border-b border-black/10 dark:border-white/10 flex flex-col md:flex-row md:items-end justify-between gap-6">
        <div>
          <span className="mono opacity-60 block mb-1">Productivity & Consistency Hub</span>
          <h2 className="font-editorial text-4xl sm:text-5xl font-normal leading-none tracking-tight">
            Habits, Streaks & Reviews
          </h2>
          <p className="mt-2 text-sm opacity-70 max-w-xl">
            Maintain your daily habit momentum, complete nightly performance reflections, and evaluate weekly execution velocity.
          </p>
        </div>

        {/* Quick KPI Badges */}
        <div className="flex items-center gap-3 flex-wrap">
          <div className="px-3.5 py-2 rounded-xl border border-amber-500/30 bg-amber-500/10 flex items-center gap-2">
            <Flame className="w-4 h-4 text-amber-500 fill-amber-500/80 animate-pulse" />
            <div>
              <div className="text-[10px] mono opacity-75 leading-none">Current Streak</div>
              <div className="font-editorial text-base font-bold text-amber-900 dark:text-amber-200">
                {streakData.currentStreak} Day{streakData.currentStreak === 1 ? '' : 's'}
              </div>
            </div>
          </div>

          <div className="px-3.5 py-2 rounded-xl border border-indigo-500/30 bg-indigo-500/10 flex items-center gap-2">
            <MoonStar className="w-4 h-4 text-indigo-500" />
            <div>
              <div className="text-[10px] mono opacity-75 leading-none">Reflections</div>
              <div className="font-editorial text-base font-bold text-indigo-900 dark:text-indigo-200">
                {reflections.length} Logged
              </div>
            </div>
          </div>

          <div className="px-3.5 py-2 rounded-xl border border-emerald-500/30 bg-emerald-500/10 flex items-center gap-2">
            <TrendingUp className="w-4 h-4 text-emerald-500" />
            <div>
              <div className="text-[10px] mono opacity-75 leading-none">7-Day Avg</div>
              <div className="font-editorial text-base font-bold text-emerald-900 dark:text-emerald-200">
                {avgCompletionRate}%
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Sub-Navigation Tabs */}
      <div className="flex items-center gap-2 border-b border-black/10 dark:border-white/10 pb-3 overflow-x-auto">
        <button
          type="button"
          onClick={() => setSubTab('overview')}
          className={`px-4 py-2 rounded-xl text-xs font-mono transition-all flex items-center gap-2 cursor-pointer flex-shrink-0 ${
            subTab === 'overview'
              ? 'bg-black text-white dark:bg-white dark:text-black font-bold shadow-sm'
              : 'hover:bg-black/5 dark:hover:bg-white/5 opacity-70 hover:opacity-100'
          }`}
        >
          <Flame className="w-3.5 h-3.5 text-amber-500" />
          <span>Habit Streak & Milestones</span>
        </button>

        <button
          type="button"
          onClick={() => setSubTab('reflection')}
          className={`px-4 py-2 rounded-xl text-xs font-mono transition-all flex items-center gap-2 cursor-pointer flex-shrink-0 ${
            subTab === 'reflection'
              ? 'bg-black text-white dark:bg-white dark:text-black font-bold shadow-sm'
              : 'hover:bg-black/5 dark:hover:bg-white/5 opacity-70 hover:opacity-100'
          }`}
        >
          <MoonStar className="w-3.5 h-3.5 text-indigo-500" />
          <span>Nightly Review Journal</span>
          {existingTodayReview && (
            <span className="w-2 h-2 rounded-full bg-emerald-500" title="Today reviewed" />
          )}
        </button>

        <button
          type="button"
          onClick={() => setSubTab('trends')}
          className={`px-4 py-2 rounded-xl text-xs font-mono transition-all flex items-center gap-2 cursor-pointer flex-shrink-0 ${
            subTab === 'trends'
              ? 'bg-black text-white dark:bg-white dark:text-black font-bold shadow-sm'
              : 'hover:bg-black/5 dark:hover:bg-white/5 opacity-70 hover:opacity-100'
          }`}
        >
          <BarChart3 className="w-3.5 h-3.5 text-emerald-500" />
          <span>7-Day Trends & Stalled Tasks</span>
        </button>

        <button
          type="button"
          onClick={() => setSubTab('history')}
          className={`px-4 py-2 rounded-xl text-xs font-mono transition-all flex items-center gap-2 cursor-pointer flex-shrink-0 ${
            subTab === 'history'
              ? 'bg-black text-white dark:bg-white dark:text-black font-bold shadow-sm'
              : 'hover:bg-black/5 dark:hover:bg-white/5 opacity-70 hover:opacity-100'
          }`}
        >
          <BookOpen className="w-3.5 h-3.5 text-sky-500" />
          <span>Reflection Log ({reflections.length})</span>
        </button>

        {onOpenAnalytics && (
          <button
            type="button"
            onClick={() => onOpenAnalytics('analytics')}
            className="ml-auto px-3.5 py-1.5 rounded-xl text-xs font-mono transition-all flex items-center gap-1.5 cursor-pointer flex-shrink-0 bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 border border-indigo-500/25 hover:bg-indigo-500/20 font-bold"
          >
            <TrendingUp className="w-3.5 h-3.5" />
            <span>Multi-Graph Visualizer & Exports (PNG/CSV)</span>
            <Sparkles className="w-3 h-3 text-amber-400" />
          </button>
        )}
      </div>

      {savedSuccessMsg && (
        <div className="p-4 rounded-xl border border-emerald-500/30 bg-emerald-500/10 text-emerald-800 dark:text-emerald-200 text-xs font-mono flex items-center justify-between animate-in fade-in">
          <span>{savedSuccessMsg}</span>
          <button
            type="button"
            onClick={() => onNavigateToToday()}
            className="underline hover:opacity-80 cursor-pointer"
          >
            Back to Today's Tasks →
          </button>
        </div>
      )}

      {/* TAB 1: Habit Streak & Milestones */}
      {subTab === 'overview' && (
        <div className="space-y-6">
          {/* Main Streak Showcase Card */}
          <div
            className={`p-6 sm:p-8 rounded-2xl border transition-all relative overflow-hidden ${theme.cardBg} ${theme.cardBorder} shadow-sm`}
          >
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
              {/* Left Details */}
              <div className="flex items-start sm:items-center gap-4">
                <div
                  className={`w-16 h-16 sm:w-20 sm:h-20 rounded-2xl flex items-center justify-center flex-shrink-0 shadow-lg transition-transform ${
                    isStreakActive
                      ? 'bg-gradient-to-tr from-amber-500 via-orange-500 to-rose-500 text-white shadow-amber-500/30'
                      : 'bg-black/10 dark:bg-white/10 text-black/40 dark:text-white/40'
                  }`}
                >
                  <Flame
                    className={`w-9 h-9 sm:w-11 sm:h-11 ${
                      isStreakActive ? 'fill-white animate-bounce' : ''
                    }`}
                  />
                </div>

                <div>
                  <div className="flex items-center gap-2 mb-1 flex-wrap">
                    <span className="mono text-xs opacity-75">Daily Habit Streak</span>
                    <span className="text-[11px] px-2.5 py-0.5 rounded-full font-mono font-bold uppercase tracking-wider bg-amber-500/15 text-amber-700 dark:text-amber-300 border border-amber-500/30">
                      {milestone.level}
                    </span>
                  </div>

                  <h3 className="font-editorial text-3xl sm:text-4xl font-normal leading-tight">
                    {streakData.currentStreak}{' '}
                    <span className="text-xl sm:text-2xl opacity-75">
                      {streakData.currentStreak === 1 ? 'Day' : 'Days'} Streak
                    </span>
                  </h3>

                  <p className="text-xs sm:text-sm opacity-60 mt-1">
                    {milestone.message}
                  </p>
                </div>
              </div>

              {/* Right Stats Pills */}
              <div className="flex items-center gap-3 sm:gap-4 flex-wrap">
                <div className="p-3.5 rounded-xl border border-black/10 dark:border-white/10 bg-black/[0.02] dark:bg-white/[0.02] text-center min-w-[100px]">
                  <div className="mono text-[10px] opacity-60">Personal Best</div>
                  <div className="font-editorial text-2xl font-bold flex items-center justify-center gap-1 text-amber-600 dark:text-amber-400">
                    <Trophy className="w-4 h-4" />
                    <span>{streakData.bestStreak}d</span>
                  </div>
                </div>

                <div className="p-3.5 rounded-xl border border-black/10 dark:border-white/10 bg-black/[0.02] dark:bg-white/[0.02] text-center min-w-[100px]">
                  <div className="mono text-[10px] opacity-60">Today's Status</div>
                  <div className="font-editorial text-2xl font-bold flex items-center justify-center gap-1">
                    {isTodayAllCompleted ? (
                      <span className="text-emerald-500 flex items-center gap-1 text-lg">
                        <CheckCircle2 className="w-5 h-5" /> Done
                      </span>
                    ) : (
                      <span className="opacity-80 text-lg">
                        {todayStats.topLevelCompleted}/{todayStats.topLevelTotal}
                      </span>
                    )}
                  </div>
                </div>
              </div>
            </div>

            {/* 7-Day Interactive Visual Progress Strip */}
            <div className="mt-8 pt-6 border-t border-black/10 dark:border-white/10">
              <div className="flex items-center justify-between mb-3">
                <span className="mono text-xs opacity-75 font-semibold">Last 7 Days Consistency</span>
                <span className="mono text-[11px] opacity-60">Finish top-level goals to maintain flame</span>
              </div>

              <div className="grid grid-cols-7 gap-2 sm:gap-3">
                {recentDays.map((day) => {
                  return (
                    <div
                      key={day.date}
                      className={`p-2.5 sm:p-3 rounded-xl border text-center flex flex-col items-center justify-between transition-all ${
                        day.isToday
                          ? 'border-amber-500/50 bg-amber-500/10 ring-1 ring-amber-500/40'
                          : day.completed
                          ? 'border-emerald-500/30 bg-emerald-500/10'
                          : 'border-black/10 dark:border-white/10 bg-black/[0.02] dark:bg-white/[0.02] opacity-60'
                      }`}
                    >
                      <span className="mono text-[10px] sm:text-xs font-bold uppercase">{day.dayLabel}</span>
                      <div className="my-2">
                        {day.completed ? (
                          <div className="w-7 h-7 rounded-full bg-gradient-to-tr from-amber-500 to-orange-500 text-white flex items-center justify-center shadow-xs">
                            <Flame className="w-4 h-4 fill-white" />
                          </div>
                        ) : day.isToday ? (
                          <div className="w-7 h-7 rounded-full border-2 border-dashed border-amber-500 flex items-center justify-center text-[10px] font-mono font-bold text-amber-600">
                            {todayStats.topLevelCompleted}/{todayStats.topLevelTotal}
                          </div>
                        ) : (
                          <div className="w-7 h-7 rounded-full bg-black/5 dark:bg-white/5 flex items-center justify-center text-xs opacity-40">
                            •
                          </div>
                        )}
                      </div>
                      <span className="mono text-[9px] opacity-60">{day.monthLabel} {day.dayNumber}</span>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Habit Milestones Roadmap */}
          <div className={`p-6 rounded-2xl border ${theme.cardBg} ${theme.cardBorder} space-y-4`}>
            <div className="flex items-center justify-between">
              <h4 className="font-editorial text-xl font-normal">Streak Milestones Roadmap</h4>
              <span className="mono text-xs opacity-60">Unlock rewards through daily consistency</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {[
                { days: 3, title: 'Spark Starter', emoji: '✨', perk: 'Custom celebration sparkle density' },
                { days: 7, title: 'Weekly Momentum', emoji: '🔥', perk: '7-Day execution velocity badge' },
                { days: 14, title: 'Habit Builder', emoji: '⚡', perk: 'Time-block rhythm acceleration' },
                { days: 30, title: 'Unstoppable Mindset', emoji: '👑', perk: 'Mastery trophy & editorial prestige' }
              ].map((m) => {
                const isUnlocked = streakData.currentStreak >= m.days;
                return (
                  <div
                    key={m.days}
                    className={`p-4 rounded-xl border transition-all ${
                      isUnlocked
                        ? 'border-amber-500/40 bg-amber-500/10 shadow-xs'
                        : 'border-black/10 dark:border-white/10 opacity-60'
                    }`}
                  >
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-2xl">{m.emoji}</span>
                      <span className="mono text-[10px] font-bold px-2 py-0.5 rounded-full border border-current">
                        {m.days} Days
                      </span>
                    </div>
                    <div className="font-serif font-bold text-sm">{m.title}</div>
                    <div className="mono text-[10px] opacity-75 mt-1">{m.perk}</div>
                    <div className="mt-3 text-[10px] mono">
                      {isUnlocked ? (
                        <span className="text-emerald-600 dark:text-emerald-400 font-bold flex items-center gap-1">
                          <CheckCircle2 className="w-3 h-3" /> Unlocked
                        </span>
                      ) : (
                        <span className="opacity-60">{m.days - streakData.currentStreak} days remaining</span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: Nightly Review Journal */}
      {subTab === 'reflection' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Form Column */}
          <div className={`lg:col-span-8 p-6 sm:p-8 rounded-2xl border ${theme.cardBg} ${theme.cardBorder} space-y-6 shadow-sm`}>
            <div className="flex items-center justify-between pb-4 border-b border-black/10 dark:border-white/10">
              <div>
                <span className="mono opacity-60 text-xs block">Date: {formatDateDisplay(todayStr)}</span>
                <h3 className="font-editorial text-2xl sm:text-3xl font-normal">
                  End-of-Day Performance Reflection
                </h3>
              </div>
              <div className="text-right">
                <span className="mono text-xs opacity-60">Completion</span>
                <div className="font-editorial text-2xl font-bold text-indigo-600 dark:text-indigo-400">
                  {todayStats.percentage}%
                </div>
              </div>
            </div>

            <form onSubmit={handleSaveReflection} className="space-y-6">
              {/* Mood / Satisfaction Selector */}
              <div>
                <label className="block mono text-xs font-bold mb-2.5 opacity-80">
                  1. How would you rate today's focus & energy?
                </label>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                  {[
                    { id: 'great', label: '🔥 Great Flow', desc: 'High focus & momentum' },
                    { id: 'good', label: '✅ Good Progress', desc: 'Solid consistency' },
                    { id: 'mixed', label: '⚖️ Mixed Day', desc: 'Some disruptions' },
                    { id: 'tough', label: '🧗 Tough Battle', desc: 'Need adjustments' }
                  ].map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setMood(item.id as any)}
                      className={`p-3 rounded-xl border text-left transition-all cursor-pointer ${
                        mood === item.id
                          ? 'border-indigo-500 bg-indigo-500/10 text-indigo-950 dark:text-indigo-200 font-bold ring-1 ring-indigo-500'
                          : 'border-black/10 dark:border-white/10 opacity-70 hover:opacity-100'
                      }`}
                    >
                      <div className="text-xs">{item.label}</div>
                      <div className="mono text-[9px] opacity-60 mt-0.5">{item.desc}</div>
                    </button>
                  ))}
                </div>
              </div>

              {/* What Went Well */}
              <div>
                <div className="flex items-center justify-between mb-2">
                  <label className="mono text-xs font-bold opacity-80">
                    2. What went well today? (Celebrations & Wins)
                  </label>
                  <span className="mono text-[10px] opacity-50">Quick prompts below</span>
                </div>
                <div className="flex items-center gap-1.5 flex-wrap mb-2">
                  {QUICK_WINS.slice(0, 3).map((win) => (
                    <button
                      key={win}
                      type="button"
                      onClick={() => setWhatWentWell((prev) => (prev ? `${prev}\n• ${win}` : `• ${win}`))}
                      className="text-[10px] mono px-2.5 py-1 rounded-full border border-black/15 dark:border-white/15 opacity-75 hover:opacity-100 hover:border-black/40 dark:hover:border-white/40 cursor-pointer"
                    >
                      + {win}
                    </button>
                  ))}
                </div>
                <textarea
                  value={whatWentWell}
                  onChange={(e) => setWhatWentWell(e.target.value)}
                  placeholder="e.g. Cleared 2 major work blocks early; stayed disciplined on time slots..."
                  rows={3}
                  className="w-full p-3 rounded-xl border border-black/15 dark:border-white/15 bg-transparent text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 resize-none font-mono"
                />
              </div>

              {/* What Will You Do Better Tomorrow */}
              <div>
                <div className="flex items-center justify-between mb-2">
                  <label className="mono text-xs font-bold opacity-80">
                    3. What will you adjust or improve tomorrow?
                  </label>
                  <span className="mono text-[10px] opacity-50">Actionable habit tweaks</span>
                </div>
                <div className="flex items-center gap-1.5 flex-wrap mb-2">
                  {QUICK_IMPROVEMENTS.slice(0, 3).map((imp) => (
                    <button
                      key={imp}
                      type="button"
                      onClick={() =>
                        setWhatToDoBetterTomorrow((prev) => (prev ? `${prev}\n• ${imp}` : `• ${imp}`))
                      }
                      className="text-[10px] mono px-2.5 py-1 rounded-full border border-black/15 dark:border-white/15 opacity-75 hover:opacity-100 hover:border-black/40 dark:hover:border-white/40 cursor-pointer"
                    >
                      + {imp}
                    </button>
                  ))}
                </div>
                <textarea
                  value={whatToDoBetterTomorrow}
                  onChange={(e) => setWhatToDoBetterTomorrow(e.target.value)}
                  placeholder="e.g. Schedule DSA in the morning before emails; avoid multi-tasking..."
                  rows={3}
                  className="w-full p-3 rounded-xl border border-black/15 dark:border-white/15 bg-transparent text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 resize-none font-mono"
                />
              </div>

              {/* Top Priority for Tomorrow */}
              <div>
                <label className="block mono text-xs font-bold mb-2 opacity-80">
                  4. What is your #1 non-negotiable objective for tomorrow?
                </label>
                <input
                  type="text"
                  value={tomorrowPriority}
                  onChange={(e) => setTomorrowPriority(e.target.value)}
                  placeholder="e.g. Finalize quarterly architecture draft by 11 AM"
                  className="w-full p-3 rounded-xl border border-black/15 dark:border-white/15 bg-transparent text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 font-mono"
                />
              </div>

              {/* Carry-Over Selector if incomplete items exist */}
              {incompleteGoals.length > 0 && (
                <div className="p-4 rounded-xl border border-amber-500/30 bg-amber-500/[0.06] space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold font-serif flex items-center gap-1.5 text-amber-900 dark:text-amber-200">
                      <RotateCcw className="w-3.5 h-3.5" />
                      Carry-Forward Incomplete Goals to Tomorrow:
                    </span>
                    <span className="mono text-[10px] opacity-70">
                      {selectedCarryOvers.length}/{incompleteGoals.length} selected
                    </span>
                  </div>
                  <div className="space-y-1.5 max-h-36 overflow-y-auto">
                    {incompleteGoals.map((g) => {
                      const isChecked = selectedCarryOvers.includes(g.id);
                      return (
                        <label
                          key={g.id}
                          className="flex items-center gap-2 text-xs p-2 rounded-lg bg-black/5 dark:bg-white/5 cursor-pointer hover:bg-black/10 dark:hover:bg-white/10"
                        >
                          <input
                            type="checkbox"
                            checked={isChecked}
                            onChange={() => handleToggleCarryOver(g.id)}
                            className="rounded text-amber-600 focus:ring-amber-500"
                          />
                          <span className={isChecked ? 'font-medium' : 'opacity-60 line-through'}>
                            {g.title}
                          </span>
                          {g.timeSlot && <span className="mono text-[10px] opacity-60 ml-auto">{g.timeSlot}</span>}
                        </label>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Submit Action */}
              <div className="flex items-center justify-between pt-4 border-t border-black/10 dark:border-white/10">
                <button
                  type="button"
                  onClick={() => onNavigateToToday()}
                  className="mono text-xs opacity-70 hover:opacity-100 cursor-pointer"
                >
                  ← Return to Today
                </button>

                <button
                  type="submit"
                  className="btn-round mono text-xs py-2.5 px-6 bg-indigo-600 hover:bg-indigo-700 text-white font-bold cursor-pointer shadow-md flex items-center gap-2 transition-transform hover:scale-102 active:scale-98"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>Save Nightly Reflection</span>
                </button>
              </div>
            </form>
          </div>

          {/* Side Overview Column */}
          <div className="lg:col-span-4 space-y-6">
            <div className={`p-6 rounded-2xl border ${theme.cardBg} ${theme.cardBorder} space-y-4`}>
              <h4 className="font-editorial text-xl font-normal flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-amber-500" />
                Why Nightly Review Works
              </h4>
              <p className="text-xs opacity-75 leading-relaxed">
                Reviewing every evening closes mental open loops, primes your subconscious for tomorrow's highest-leverage task, and prevents stagnant carry-over tasks from turning into hidden anxiety.
              </p>
              <div className="p-3 rounded-xl bg-black/5 dark:bg-white/5 font-mono text-[11px] space-y-1.5 opacity-85">
                <div>🔥 Streak: {streakData.currentStreak} Days</div>
                <div>✅ Completed Today: {todayStats.completed}/{todayStats.total} ({todayStats.percentage}%)</div>
                <div>⏳ Carried over: {todayGoals.filter((g) => g.isCarriedOver).length} item(s)</div>
              </div>
            </div>

            {/* Quick History Snapshot */}
            {reflections.length > 0 && (
              <div className={`p-5 rounded-2xl border ${theme.cardBg} ${theme.cardBorder} space-y-3`}>
                <div className="flex items-center justify-between">
                  <span className="font-serif font-bold text-sm">Recent Reflections</span>
                  <button
                    type="button"
                    onClick={() => setSubTab('history')}
                    className="mono text-[10px] text-indigo-500 underline cursor-pointer"
                  >
                    View All ({reflections.length}) →
                  </button>
                </div>
                <div className="space-y-2">
                  {reflections.slice(0, 3).map((r) => (
                    <div
                      key={r.id}
                      className="p-2.5 rounded-lg bg-black/[0.03] dark:bg-white/[0.03] border border-black/5 dark:border-white/5 text-xs font-mono"
                    >
                      <div className="flex items-center justify-between opacity-70 text-[10px]">
                        <span>{r.date}</span>
                        <span>{r.completionPercentage}% Done</span>
                      </div>
                      <p className="text-[11px] opacity-90 mt-1 line-clamp-2">
                        "{r.whatWentWell}"
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 3: 7-Day Trends & Stalled Tasks */}
      {subTab === 'trends' && (
        <div className="space-y-6">
          <div className={`p-6 sm:p-8 rounded-2xl border ${theme.cardBg} ${theme.cardBorder} space-y-6 shadow-sm`}>
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-black/10 dark:border-white/10">
              <div>
                <span className="mono text-xs opacity-60">7-Day Completion Rate</span>
                <h3 className="font-editorial text-2xl sm:text-3xl font-normal">
                  Weekly Execution Velocity
                </h3>
              </div>
              <div className="flex items-center gap-3 flex-wrap">
                <div className="mono text-xs opacity-80">
                  Total Completed: <span className="font-bold">{totalCompleted7Days}</span> / {totalPlanned7Days} goals
                </div>

                {onOpenAnalytics && (
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => onOpenAnalytics('fingerprint')}
                      className="mono text-xs px-3 py-1.5 rounded-xl bg-gradient-to-r from-purple-600 via-indigo-600 to-purple-700 hover:from-purple-500 hover:to-indigo-500 text-white font-bold flex items-center gap-1.5 cursor-pointer shadow-sm transition-all"
                      title="View your 24-hour circadian productivity fingerprint"
                    >
                      <Compass className="w-3.5 h-3.5 text-purple-200" />
                      <span>24H Fingerprint</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => onOpenAnalytics('analytics')}
                      className="mono text-xs px-3 py-1.5 rounded-xl bg-black/10 dark:bg-white/10 hover:bg-black/20 dark:hover:bg-white/20 font-bold flex items-center gap-1.5 cursor-pointer transition-all"
                    >
                      <Film className="w-3.5 h-3.5" />
                      <span>Animated Video / GIF</span>
                    </button>
                  </div>
                )}
              </div>
            </div>

            {/* Recharts Bar Chart */}
            <div className="h-64 sm:h-72 w-full pt-2">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={completionHistory} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" opacity={0.15} vertical={false} />
                  <XAxis
                    dataKey="dayLabel"
                    tick={{ fontSize: 11, fontFamily: 'monospace', fill: 'currentColor', opacity: 0.7 }}
                    axisLine={{ opacity: 0.2 }}
                    tickLine={false}
                  />
                  <YAxis
                    domain={[0, 100]}
                    tick={{ fontSize: 10, fontFamily: 'monospace', fill: 'currentColor', opacity: 0.6 }}
                    axisLine={{ opacity: 0.2 }}
                    tickLine={false}
                    tickFormatter={(val) => `${val}%`}
                  />
                  <Tooltip
                    content={({ active, payload }) => {
                      if (active && payload && payload.length) {
                        const data = payload[0].payload as DayCompletionRecord;
                        return (
                          <div className="p-3 rounded-xl border border-black/15 dark:border-white/15 bg-white/95 dark:bg-zinc-900/95 shadow-xl text-xs font-mono space-y-1">
                            <div className="font-bold font-serif text-sm">
                              {data.dayLabel} ({data.date}) {data.isToday ? '• Today' : ''}
                            </div>
                            <div className="text-emerald-600 dark:text-emerald-400 font-bold">
                              Completion: {data.completionRate}%
                            </div>
                            <div className="opacity-75">
                              Completed: {data.completedGoals} of {data.totalGoals} objectives
                            </div>
                          </div>
                        );
                      }
                      return null;
                    }}
                  />
                  <Bar dataKey="completionRate" radius={[6, 6, 0, 0]}>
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
                            : '#94a3b8'
                        }
                      />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Stalled / Recurring Incomplete Tasks Diagnostic */}
          <div className={`p-6 rounded-2xl border ${theme.cardBg} ${theme.cardBorder} space-y-4`}>
            <div className="flex items-center justify-between pb-3 border-b border-black/10 dark:border-white/10">
              <div className="flex items-center gap-2">
                <AlertCircle className="w-4 h-4 text-amber-500" />
                <h4 className="font-editorial text-xl font-normal">
                  Stalled Objectives Diagnostic
                </h4>
              </div>
              <span className="mono text-xs opacity-60">
                {recurringIncompletes.length} recurring incomplete goal(s)
              </span>
            </div>

            {recurringIncompletes.length === 0 ? (
              <div className="p-6 text-center mono text-xs opacity-60 border border-dashed border-black/15 dark:border-white/15 rounded-xl">
                ✨ Zero stalled objectives! Your velocity and task breakdown are clear.
              </div>
            ) : (
              <div className="space-y-3">
                {recurringIncompletes.map((item) => (
                  <div
                    key={item.id}
                    className="p-4 rounded-xl border border-amber-500/20 bg-amber-500/[0.04] flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div>
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-serif font-bold text-sm">{item.title}</span>
                        <span className="mono text-[10px] px-2 py-0.5 rounded bg-amber-500/15 text-amber-800 dark:text-amber-300 font-bold">
                          ⏳ Postponed {item.daysStalled} time{item.daysStalled === 1 ? '' : 's'}
                        </span>
                        {item.timeSlot && (
                          <span className="mono text-[10px] opacity-60">Slot: {item.timeSlot}</span>
                        )}
                      </div>
                      <p className="text-xs opacity-60 mono mt-1">
                        Recommendation: Break into 15m micro sub-goals or schedule during your highest-energy morning block.
                      </p>
                    </div>

                    <div className="flex items-center gap-2 flex-shrink-0">
                      {onSendGoalToToday && (
                        <button
                          type="button"
                          onClick={() => onSendGoalToToday(item.id)}
                          className="mono text-[10px] py-1.5 px-3 rounded-lg border border-black/20 dark:border-white/20 hover:bg-black/10 dark:hover:bg-white/10 cursor-pointer"
                        >
                          Execute Today →
                        </button>
                      )}
                      {onBreakDownGoal && (
                        <button
                          type="button"
                          onClick={() => onBreakDownGoal(item.id)}
                          className="mono text-[10px] py-1.5 px-3 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white font-bold cursor-pointer flex items-center gap-1"
                        >
                          <Hammer className="w-3 h-3" /> Break Down
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 4: Past Reflection History Log */}
      {subTab === 'history' && (
        <div className="space-y-6">
          <div className="flex items-center justify-between pb-2 border-b border-black/10 dark:border-white/10">
            <div>
              <h3 className="font-editorial text-2xl font-normal">Reflection Journal Archive</h3>
              <p className="mono text-xs opacity-60">All recorded nightly reviews and adjustments</p>
            </div>
            <button
              type="button"
              onClick={() => setSubTab('reflection')}
              className="btn-round mono text-xs py-2 px-4 bg-indigo-600 hover:bg-indigo-700 text-white font-bold cursor-pointer"
            >
              + Record New Reflection
            </button>
          </div>

          {reflections.length === 0 ? (
            <div className="p-12 text-center border border-dashed border-black/15 dark:border-white/15 rounded-2xl space-y-3">
              <MoonStar className="w-10 h-10 mx-auto text-indigo-400 opacity-60" />
              <div className="font-editorial text-xl">No reflections recorded yet</div>
              <p className="mono text-xs opacity-60 max-w-sm mx-auto">
                Complete your first end-of-day review to build a long-term journal of adjustments, celebrations, and wins.
              </p>
              <button
                type="button"
                onClick={() => setSubTab('reflection')}
                className="btn-round mono text-xs py-2 px-5 bg-black dark:bg-white text-white dark:text-black font-bold cursor-pointer mt-2"
              >
                Start Today's Review
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {reflections.map((ref) => (
                <div
                  key={ref.id}
                  className={`p-5 rounded-2xl border ${theme.cardBg} ${theme.cardBorder} space-y-3 relative group`}
                >
                  <div className="flex items-center justify-between border-b border-black/5 dark:border-white/5 pb-2.5">
                    <div>
                      <span className="mono text-xs font-bold">{formatDateDisplay(ref.date)}</span>
                      <span className="mono text-[10px] opacity-60 ml-2">({ref.date})</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="mono text-xs font-bold px-2 py-0.5 rounded-full bg-indigo-500/10 text-indigo-600 dark:text-indigo-400">
                        {ref.completionPercentage}% Done
                      </span>
                      {onDeleteReflection && (
                        <button
                          type="button"
                          onClick={() => onDeleteReflection(ref.id)}
                          className="opacity-0 group-hover:opacity-60 hover:opacity-100 text-rose-500 p-1 cursor-pointer transition-opacity"
                          title="Delete reflection"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>

                  <div className="space-y-2 text-xs">
                    <div>
                      <span className="mono text-[10px] opacity-60 block">Celebrations & Wins:</span>
                      <p className="font-serif leading-relaxed opacity-90 mt-0.5 whitespace-pre-line">
                        {ref.whatWentWell}
                      </p>
                    </div>

                    <div>
                      <span className="mono text-[10px] opacity-60 block">Adjustments for Tomorrow:</span>
                      <p className="font-serif leading-relaxed opacity-90 mt-0.5 whitespace-pre-line">
                        {ref.whatToDoBetterTomorrow}
                      </p>
                    </div>

                    {ref.tomorrowPriority && (
                      <div className="pt-2 border-t border-black/5 dark:border-white/5 flex items-center gap-2 text-[11px] mono text-amber-700 dark:text-amber-300">
                        <span>🎯 Next Day Priority:</span>
                        <span className="font-bold">{ref.tomorrowPriority}</span>
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
