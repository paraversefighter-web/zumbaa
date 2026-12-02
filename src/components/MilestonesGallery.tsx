import React, { useState } from 'react';
import {
  Award,
  Sparkles,
  Trophy,
  CheckCircle2,
  Lock,
  Flame,
  Camera,
  Filter,
  ArrowRight,
  TrendingUp,
  Download
} from 'lucide-react';
import {
  MilestoneSnapshot,
  MILESTONE_DEFINITIONS,
  buildMilestoneContext,
  MilestoneDefinition
} from '../utils/milestoneUtils';
import { StreakData, DailyReflection } from '../types';
import { DailyHistoryRecord } from '../utils/reflectionUtils';
import { ThemeConfig } from '../utils/themeConfig';
import { ExportThemeId } from '../utils/analyticsUtils';
import MilestoneCard from './MilestoneCard';

interface MilestonesGalleryProps {
  theme: ThemeConfig;
  streakData: StreakData;
  dailyHistory: Record<string, DailyHistoryRecord>;
  todayStats: { total: number; completed: number; percentage: number };
  reflections: DailyReflection[];
  snapshots: MilestoneSnapshot[];
  onManualSnapshot?: () => void;
  onThemeChange?: (snapshotId: string, newTheme: ExportThemeId) => void;
}

export default function MilestonesGallery({
  theme,
  streakData,
  dailyHistory,
  todayStats,
  reflections,
  snapshots,
  onManualSnapshot,
  onThemeChange
}: MilestonesGalleryProps) {
  const [filterCategory, setFilterCategory] = useState<'all' | 'unlocked' | 'locked'>('all');

  const context = buildMilestoneContext(streakData, dailyHistory, todayStats, reflections);
  const unlockedIds = new Set(snapshots.map((s) => s.milestoneId));

  const totalPossible = MILESTONE_DEFINITIONS.length;
  const totalUnlocked = snapshots.length;
  const progressPercent = Math.round((totalUnlocked / totalPossible) * 100);

  // Categorize
  const unlockedSnapshots = snapshots;
  const lockedDefinitions = MILESTONE_DEFINITIONS.filter((def) => !unlockedIds.has(def.id));

  return (
    <div className="space-y-6">
      {/* Top Banner & Milestone Summary */}
      <div className="p-5 sm:p-6 rounded-2xl border border-amber-500/25 bg-gradient-to-r from-amber-500/10 via-yellow-500/10 to-orange-500/10 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-amber-400 via-orange-500 to-amber-600 text-black flex items-center justify-center text-2xl font-bold shadow-lg shadow-amber-500/25 shrink-0">
            🏆
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="font-editorial text-xl sm:text-2xl font-bold tracking-tight">
                Milestone Auto-Snapshots Vault
              </h3>
              <span className="mono text-[10px] px-2.5 py-0.5 rounded-full bg-amber-500/20 text-amber-700 dark:text-amber-300 border border-amber-500/30 font-bold uppercase tracking-wider">
                {totalUnlocked} / {totalPossible} Cleared
              </span>
            </div>
            <p className="mono text-xs opacity-75 mt-0.5 max-w-xl">
              The app automatically captures high-resolution PNG snapshots the moment you hit a milestone. Ready to share anytime!
            </p>
          </div>
        </div>

        {/* Global Progress Bar & Actions */}
        <div className="flex items-center gap-3 w-full md:w-auto justify-between md:justify-end">
          <div className="text-right hidden sm:block">
            <span className="mono text-[10px] opacity-60 block uppercase">Completion Mastery</span>
            <span className="font-editorial text-lg font-bold">{progressPercent}%</span>
          </div>

          {onManualSnapshot && (
            <button
              type="button"
              onClick={onManualSnapshot}
              className="mono text-xs px-3.5 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-black font-bold flex items-center gap-1.5 cursor-pointer shadow-md shadow-amber-500/20 transition-all ml-auto md:ml-0"
            >
              <Camera className="w-3.5 h-3.5" />
              <span>Capture Custom Milestone</span>
            </button>
          )}
        </div>
      </div>

      {/* Filter Tabs */}
      <div className="flex items-center justify-between gap-4 flex-wrap pb-1 border-b border-black/5 dark:border-white/5">
        <div className="flex items-center gap-1.5 flex-wrap">
          {[
            { id: 'all', label: `All Milestones (${totalPossible})` },
            { id: 'unlocked', label: `Unlocked Snapshots (${totalUnlocked})` },
            { id: 'locked', label: `In Progress (${lockedDefinitions.length})` }
          ].map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => setFilterCategory(f.id as any)}
              className={`mono text-xs px-3 py-1.5 rounded-xl border transition-all cursor-pointer ${
                filterCategory === f.id
                  ? `${theme.accentBg} ${theme.accentText} border-transparent font-bold shadow-xs`
                  : 'border-black/10 dark:border-white/10 opacity-70 hover:opacity-100 bg-white/40 dark:bg-black/40'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>

        <span className="mono text-[11px] opacity-50">
          💡 Click "Download PNG" on any card to export instantly.
        </span>
      </div>

      {/* 1. UNLOCKED MILESTONE SNAPSHOTS GRID */}
      {(filterCategory === 'all' || filterCategory === 'unlocked') && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <span className="mono text-xs uppercase font-bold tracking-wider opacity-60 flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-amber-500" />
              <span>Unlocked Milestone Gallery ({unlockedSnapshots.length})</span>
            </span>
          </div>

          {unlockedSnapshots.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-2 gap-5 sm:gap-6">
              {unlockedSnapshots.map((snap) => (
                <MilestoneCard
                  key={snap.id}
                  snapshot={snap}
                  onThemeChange={onThemeChange}
                />
              ))}
            </div>
          ) : (
            <div className="p-8 text-center rounded-2xl border border-dashed border-black/15 dark:border-white/15 bg-black/[0.02] dark:bg-white/[0.02] space-y-2">
              <Trophy className="w-10 h-10 mx-auto opacity-30 text-amber-500" />
              <p className="font-editorial text-lg font-bold">No Milestones Unlocked Yet</p>
              <p className="text-xs opacity-60 max-w-sm mx-auto">
                Complete your daily goals or build up a streak to automatically trigger your first snapshot certificate!
              </p>
            </div>
          )}
        </div>
      )}

      {/* 2. IN-PROGRESS MILESTONES SECTION */}
      {(filterCategory === 'all' || filterCategory === 'locked') && lockedDefinitions.length > 0 && (
        <div className="space-y-4 pt-4">
          <div className="flex items-center justify-between">
            <span className="mono text-xs uppercase font-bold tracking-wider opacity-60 flex items-center gap-1.5">
              <Lock className="w-3.5 h-3.5 text-neutral-400" />
              <span>Upcoming Milestones in Progress ({lockedDefinitions.length})</span>
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
            {lockedDefinitions.map((def) => {
              const prog = def.getProgress(context);
              return (
                <div
                  key={def.id}
                  className="p-4 rounded-xl border border-black/10 dark:border-white/10 bg-black/[0.02] dark:bg-white/[0.02] space-y-3 relative overflow-hidden"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      <div className="w-8 h-8 rounded-lg bg-black/10 dark:bg-white/10 flex items-center justify-center text-lg grayscale opacity-70">
                        {def.badgeIcon}
                      </div>
                      <div>
                        <h4 className="font-editorial text-sm font-bold leading-tight">
                          {def.title}
                        </h4>
                        <span className="mono text-[9px] opacity-60 uppercase font-semibold">
                          {def.badgeLabel}
                        </span>
                      </div>
                    </div>
                    <Lock className="w-3.5 h-3.5 opacity-40 shrink-0 mt-1" />
                  </div>

                  <p className="text-[11px] opacity-70 leading-relaxed font-sans line-clamp-2">
                    {def.description}
                  </p>

                  {/* Progress Bar */}
                  <div className="space-y-1 pt-1">
                    <div className="flex items-center justify-between mono text-[10px]">
                      <span className="opacity-60">Progress</span>
                      <span className="font-bold">
                        {prog.current} / {prog.target} {def.unit} ({prog.percentage}%)
                      </span>
                    </div>
                    <div className="w-full h-1.5 bg-black/10 dark:bg-white/10 rounded-full overflow-hidden">
                      <div
                        className="h-full rounded-full transition-all duration-500"
                        style={{
                          width: `${prog.percentage}%`,
                          backgroundColor: def.color
                        }}
                      />
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
