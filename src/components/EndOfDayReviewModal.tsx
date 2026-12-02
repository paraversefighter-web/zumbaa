import React, { useState } from 'react';
import {
  Moon,
  Sparkles,
  CheckCircle2,
  Trophy,
  Flame,
  ArrowRight,
  RotateCcw,
  Calendar,
  X,
  Send,
  BookOpen,
  Plus,
  HelpCircle,
  Clock
} from 'lucide-react';
import { DailyReflection, DayStats, GoalNode, StreakData } from '../types';
import { ThemeConfig } from '../utils/themeConfig';
import { triggerSparkles } from '../utils/confetti';
import { getFormattedLocalDate, getTodayDateString } from '../utils/streakUtils';

interface EndOfDayReviewModalProps {
  isOpen: boolean;
  onClose: () => void;
  todayStats: DayStats;
  todayGoals: GoalNode[];
  streakData: StreakData;
  reflections: DailyReflection[];
  onSaveReflection: (reflection: DailyReflection, carryOverGoalIds: string[]) => void;
  theme: ThemeConfig;
}

const QUICK_WINS = [
  '🎯 Finished all high-priority focus blocks',
  '⏱️ Stuck to my morning time-slots',
  '🧠 High deep work focus with zero distractions',
  '✅ Completed difficult sub-goals early',
  '🔥 Maintained my daily streak'
];

const QUICK_IMPROVEMENTS = [
  '🌅 Start deep work earlier in the morning',
  '🔨 Break large overwhelming tasks into 15m chunks',
  '📵 Put phone in another room during focus slots',
  '⏱️ Add more realistic buffer time between goals',
  '🎯 Limit top-level priorities to 3 key outcomes'
];

export default function EndOfDayReviewModal({
  isOpen,
  onClose,
  todayStats,
  todayGoals,
  streakData,
  reflections,
  onSaveReflection,
  theme
}: EndOfDayReviewModalProps) {
  const [activeTab, setActiveTab] = useState<'review' | 'history'>('review');
  const [mood, setMood] = useState<'great' | 'good' | 'mixed' | 'tough'>('great');
  const [whatWentWell, setWhatWentWell] = useState<string>('');
  const [whatToDoBetterTomorrow, setWhatToDoBetterTomorrow] = useState<string>('');
  const [tomorrowPriority, setTomorrowPriority] = useState<string>('');
  
  // Incomplete goals to carry over
  const incompleteGoals = todayGoals.filter((g) => !g.completed);
  const [selectedCarryOvers, setSelectedCarryOvers] = useState<string[]>(() =>
    incompleteGoals.map((g) => g.id)
  );

  if (!isOpen) return null;

  const todayStr = getTodayDateString();
  const existingTodayReview = reflections.find((r) => r.date === todayStr);

  const handleToggleCarryOver = (id: string) => {
    setSelectedCarryOvers((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleSave = (e: React.FormEvent) => {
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
    onClose();
  };

  return (
    <div className="fixed inset-0 bg-black/70 backdrop-blur-md z-50 flex items-center justify-center p-3 sm:p-4 animate-in fade-in overflow-y-auto">
      <div
        className={`w-full max-w-2xl rounded-2xl border p-5 sm:p-7 shadow-2xl my-auto space-y-6 animate-in zoom-in-95 ${theme.cardBg} ${theme.cardBorder} ${theme.textMain}`}
      >
        {/* Header */}
        <div className="flex items-center justify-between pb-4 border-b border-black/10 dark:border-white/10">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-indigo-500 via-purple-500 to-amber-500 text-white flex items-center justify-center shadow-md shadow-indigo-500/20">
              <Moon className="w-5 h-5 fill-current" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="font-editorial text-2xl font-bold tracking-tight">
                  End-of-Day Review
                </h2>
                <span className="mono text-[10px] px-2 py-0.5 rounded-full bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 border border-indigo-500/20 font-bold">
                  Night Reflection 🌙
                </span>
              </div>
              <p className="mono text-xs opacity-60">
                Reflect on today's execution and prime tomorrow for victory
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setActiveTab(activeTab === 'review' ? 'history' : 'review')}
              className={`mono text-xs px-3 py-1.5 rounded-xl border transition-all flex items-center gap-1.5 cursor-pointer ${
                activeTab === 'history'
                  ? `${theme.accentBg} ${theme.accentText} border-transparent font-bold`
                  : 'border-black/15 dark:border-white/15 opacity-70 hover:opacity-100 hover:border-black/30 dark:hover:border-white/30'
              }`}
            >
              <BookOpen className="w-3.5 h-3.5" />
              <span>{activeTab === 'history' ? 'Back to Review' : 'Past Logs'}</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-xl opacity-60 hover:opacity-100 hover:bg-black/5 dark:hover:bg-white/5 cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {activeTab === 'history' ? (
          /* Past Reflection History Tab */
          <div className="space-y-4 max-h-[60vh] overflow-y-auto pr-1">
            <h3 className="font-editorial text-lg font-bold flex items-center gap-2">
              <BookOpen className="w-4 h-4 text-indigo-500" />
              <span>Reflection History & Journal</span>
            </h3>

            {reflections.length === 0 ? (
              <p className="text-sm opacity-60 text-center py-8 italic">
                No past reflections saved yet. Complete tonight's review to start your journal!
              </p>
            ) : (
              reflections.map((ref) => (
                <div
                  key={ref.id}
                  className="p-4 rounded-xl border border-black/10 dark:border-white/10 bg-black/[0.02] dark:bg-white/[0.02] space-y-2.5"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-xs font-bold flex items-center gap-1.5">
                      <Calendar className="w-3.5 h-3.5 text-indigo-500" />
                      {ref.date}
                    </span>
                    <span className="mono text-xs px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 font-bold">
                      {ref.completionPercentage}% Completed ({ref.completedCount}/{ref.totalCount})
                    </span>
                  </div>

                  <div className="text-xs space-y-1.5">
                    <div>
                      <span className="opacity-50 font-bold block text-[10px] uppercase">
                        What Went Well:
                      </span>
                      <p className="opacity-90">{ref.whatWentWell}</p>
                    </div>
                    <div>
                      <span className="opacity-50 font-bold block text-[10px] uppercase text-amber-600 dark:text-amber-400">
                        What to do better tomorrow:
                      </span>
                      <p className="opacity-90">{ref.whatToDoBetterTomorrow}</p>
                    </div>
                    {ref.tomorrowPriority && (
                      <div>
                        <span className="opacity-50 font-bold block text-[10px] uppercase text-indigo-600 dark:text-indigo-400">
                          Next Day Focus:
                        </span>
                        <p className="opacity-90 font-medium">🎯 {ref.tomorrowPriority}</p>
                      </div>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>
        ) : (
          /* Active Review Form */
          <form onSubmit={handleSave} className="space-y-5">
            {/* Core Night Question Prompt */}
            <div className="p-4 rounded-xl bg-gradient-to-r from-indigo-500/10 via-purple-500/10 to-amber-500/10 border border-indigo-500/20 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="space-y-1">
                <span className="mono text-[10px] uppercase tracking-wider text-indigo-600 dark:text-indigo-400 font-bold">
                  Nightly Check-In
                </span>
                <h3 className="font-serif text-lg font-bold">
                  "How much % did you complete today, and what will you do better tomorrow?"
                </h3>
              </div>

              {/* Today's Completion Score Badge */}
              <div className="flex items-center gap-3 flex-shrink-0">
                <div className="text-right">
                  <div className="font-editorial text-3xl font-bold leading-none text-indigo-600 dark:text-indigo-400">
                    {todayStats.percentage}%
                  </div>
                  <span className="mono text-[10px] opacity-60">
                    {todayStats.completed}/{todayStats.total} Completed
                  </span>
                </div>
                <div className="w-12 h-12 rounded-xl bg-indigo-500/15 flex items-center justify-center">
                  <Trophy className="w-6 h-6 text-indigo-500" />
                </div>
              </div>
            </div>

            {/* Daily Energy & Mood Selector */}
            <div className="space-y-2">
              <label className="mono text-xs font-bold opacity-80 block">
                How did today feel overall?
              </label>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {[
                  { id: 'great', label: '🔥 Crushed It', desc: 'High energy & output' },
                  { id: 'good', label: '😊 Solid Progress', desc: 'Consistent execution' },
                  { id: 'mixed', label: '⚖️ Mixed Day', desc: 'Some tasks stalled' },
                  { id: 'tough', label: '🌧️ Tough Day', desc: 'High resistance' }
                ].map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setMood(item.id as any)}
                    className={`p-2.5 rounded-xl border text-left transition-all cursor-pointer ${
                      mood === item.id
                        ? 'border-indigo-500 bg-indigo-500/10 ring-1 ring-indigo-500 shadow-xs'
                        : 'border-black/10 dark:border-white/10 hover:border-black/25 dark:hover:border-white/25 bg-black/[0.02] dark:bg-white/[0.02]'
                    }`}
                  >
                    <span className="font-bold text-xs block">{item.label}</span>
                    <span className="mono text-[10px] opacity-60 block mt-0.5">{item.desc}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* What Went Well */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <label className="mono text-xs font-bold opacity-80 flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5 text-amber-500" />
                  What went well today? (Wins & Milestones)
                </label>
                <span className="mono text-[10px] opacity-50">Reflection</span>
              </div>
              <textarea
                value={whatWentWell}
                onChange={(e) => setWhatWentWell(e.target.value)}
                placeholder="e.g. Locked in a 90-minute DSA sprint, finished top project goals..."
                rows={2}
                className={`w-full p-3 rounded-xl border text-xs bg-black/[0.02] dark:bg-white/[0.02] focus:outline-none focus:ring-1 focus:ring-indigo-500 ${theme.inputBorder} ${theme.textMain}`}
              />
              <div className="flex gap-1.5 flex-wrap pt-0.5">
                {QUICK_WINS.map((win) => (
                  <button
                    key={win}
                    type="button"
                    onClick={() =>
                      setWhatWentWell((prev) => (prev ? `${prev} • ${win}` : win))
                    }
                    className="mono text-[9px] px-2 py-0.5 rounded-full border border-black/10 dark:border-white/10 opacity-70 hover:opacity-100 bg-black/5 dark:bg-white/5 cursor-pointer"
                  >
                    {win}
                  </button>
                ))}
              </div>
            </div>

            {/* What Will You Do Better Tomorrow */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <label className="mono text-xs font-bold opacity-80 flex items-center gap-1.5 text-amber-600 dark:text-amber-400">
                  <RotateCcw className="w-3.5 h-3.5" />
                  What will you do better tomorrow? (Lessons & Adjustments)
                </label>
                <span className="mono text-[10px] opacity-50">Continuous Improvement</span>
              </div>
              <textarea
                value={whatToDoBetterTomorrow}
                onChange={(e) => setWhatToDoBetterTomorrow(e.target.value)}
                placeholder="e.g. Avoid opening social apps before noon, time-box afternoon tasks..."
                rows={2}
                className={`w-full p-3 rounded-xl border text-xs bg-black/[0.02] dark:bg-white/[0.02] focus:outline-none focus:ring-1 focus:ring-amber-500 ${theme.inputBorder} ${theme.textMain}`}
              />
              <div className="flex gap-1.5 flex-wrap pt-0.5">
                {QUICK_IMPROVEMENTS.map((imp) => (
                  <button
                    key={imp}
                    type="button"
                    onClick={() =>
                      setWhatToDoBetterTomorrow((prev) => (prev ? `${prev} • ${imp}` : imp))
                    }
                    className="mono text-[9px] px-2 py-0.5 rounded-full border border-black/10 dark:border-white/10 opacity-70 hover:opacity-100 bg-black/5 dark:bg-white/5 cursor-pointer"
                  >
                    {imp}
                  </button>
                ))}
              </div>
            </div>

            {/* Carry-Forward Incomplete Goals to Tomorrow */}
            {incompleteGoals.length > 0 && (
              <div className="p-3.5 rounded-xl border border-amber-500/30 bg-amber-500/5 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="mono text-xs font-bold text-amber-700 dark:text-amber-300 flex items-center gap-1.5">
                    <ArrowRight className="w-3.5 h-3.5" />
                    Carry-Forward Incomplete Goals ({incompleteGoals.length})
                  </span>
                  <span className="mono text-[10px] opacity-60">
                    Select goals to roll into Tomorrow's plan
                  </span>
                </div>

                <div className="space-y-1.5 max-h-32 overflow-y-auto">
                  {incompleteGoals.map((goal) => (
                    <label
                      key={goal.id}
                      className="flex items-center gap-2 p-2 rounded-lg bg-black/5 dark:bg-white/5 cursor-pointer hover:bg-black/10 text-xs font-serif"
                    >
                      <input
                        type="checkbox"
                        checked={selectedCarryOvers.includes(goal.id)}
                        onChange={() => handleToggleCarryOver(goal.id)}
                        className="rounded accent-amber-500"
                      />
                      <span className="truncate flex-1">{goal.title}</span>
                      {goal.timeSlot && (
                        <span className="mono text-[9px] opacity-60 px-1.5 py-0.5 rounded bg-black/10">
                          {goal.timeSlot}
                        </span>
                      )}
                    </label>
                  ))}
                </div>
              </div>
            )}

            {/* Tomorrow's Top Priority Input */}
            <div className="space-y-1">
              <label className="mono text-xs font-bold opacity-80 flex items-center gap-1.5">
                <ArrowRight className="w-3.5 h-3.5 text-indigo-500" />
                Tomorrow's #1 Focus Objective (Optional)
              </label>
              <input
                type="text"
                value={tomorrowPriority}
                onChange={(e) => setTomorrowPriority(e.target.value)}
                placeholder="e.g. 9-11 AM: Ship MVP and write sprint documentation"
                className={`w-full p-2.5 rounded-xl border text-xs bg-black/[0.02] dark:bg-white/[0.02] focus:outline-none focus:ring-1 focus:ring-indigo-500 ${theme.inputBorder} ${theme.textMain}`}
              />
            </div>

            {/* Actions */}
            <div className="flex items-center justify-between pt-2 border-t border-black/10 dark:border-white/10">
              <div className="mono text-[11px] opacity-60 flex items-center gap-1.5">
                <Flame className="w-3.5 h-3.5 text-amber-500" />
                <span>Streak: {streakData.currentStreak} Days</span>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2 rounded-xl text-xs mono opacity-70 hover:opacity-100 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className={`px-5 py-2 rounded-xl text-xs mono font-bold shadow-md cursor-pointer flex items-center gap-2 ${theme.accentBg} ${theme.accentText} hover:opacity-90 transition-opacity`}
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>Lock In Night Review</span>
                </button>
              </div>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
