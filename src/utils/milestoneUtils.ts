import { StreakData, DailyReflection } from '../types';
import { DailyHistoryRecord } from './reflectionUtils';
import { ExportThemeId } from './analyticsUtils';
import { getFormattedLocalDate } from './streakUtils';

export interface MilestoneDefinition {
  id: string;
  title: string;
  shortName: string;
  description: string;
  category: 'streak' | 'volume' | 'perfection' | 'mindfulness' | 'mastery';
  badgeIcon: string;
  badgeLabel: string;
  targetValue: number;
  unit: string;
  color: string;
  evaluate: (ctx: MilestoneContext) => boolean;
  getProgress: (ctx: MilestoneContext) => { current: number; target: number; percentage: number };
}

export interface MilestoneContext {
  currentStreak: number;
  bestStreak: number;
  totalCompletedTasks: number;
  hasPerfectWeek: boolean;
  totalReflections: number;
  totalFocusHours: number;
  rankLevel: number;
  rankTitle: string;
  avgCompletionRate: number;
}

export interface MilestoneSnapshot {
  id: string;
  milestoneId: string;
  title: string;
  shortName: string;
  description: string;
  category: 'streak' | 'volume' | 'perfection' | 'mindfulness' | 'mastery';
  badgeIcon: string;
  badgeLabel: string;
  achievedAt: string; // ISO timestamp
  dateFormatted: string; // e.g. "Sep 22, 2026"
  themeId: ExportThemeId;
  metrics: {
    streak: number;
    bestStreak: number;
    totalCompleted: number;
    avgRate: number;
    rankTitle: string;
    rankLevel: number;
    focusHours: number;
  };
}

export const MILESTONE_DEFINITIONS: MilestoneDefinition[] = [
  {
    id: 'first_quest',
    title: 'First Step to Greatness',
    shortName: 'First Quest',
    description: 'Completed your very first task and embarked on the goal architecture journey.',
    category: 'volume',
    badgeIcon: '🌟',
    badgeLabel: 'Genesis',
    targetValue: 1,
    unit: 'tasks',
    color: '#3b82f6',
    evaluate: (ctx) => ctx.totalCompletedTasks >= 1,
    getProgress: (ctx) => ({
      current: Math.min(ctx.totalCompletedTasks, 1),
      target: 1,
      percentage: Math.min(Math.round((ctx.totalCompletedTasks / 1) * 100), 100)
    })
  },
  {
    id: 'streak_3',
    title: 'The Discipline Spark',
    shortName: '3-Day Streak',
    description: 'Maintained 3 consecutive days of active goal execution.',
    category: 'streak',
    badgeIcon: '🔥',
    badgeLabel: 'Momentum',
    targetValue: 3,
    unit: 'days',
    color: '#f97316',
    evaluate: (ctx) => Math.max(ctx.currentStreak, ctx.bestStreak) >= 3,
    getProgress: (ctx) => {
      const val = Math.max(ctx.currentStreak, ctx.bestStreak);
      return {
        current: Math.min(val, 3),
        target: 3,
        percentage: Math.min(Math.round((val / 3) * 100), 100)
      };
    }
  },
  {
    id: 'streak_7',
    title: 'Weekly Iron Streak',
    shortName: '7-Day Streak',
    description: 'Crushed daily priorities for a full 7 consecutive days without skipping.',
    category: 'streak',
    badgeIcon: '⚡',
    badgeLabel: 'Iron Will',
    targetValue: 7,
    unit: 'days',
    color: '#eab308',
    evaluate: (ctx) => Math.max(ctx.currentStreak, ctx.bestStreak) >= 7,
    getProgress: (ctx) => {
      const val = Math.max(ctx.currentStreak, ctx.bestStreak);
      return {
        current: Math.min(val, 7),
        target: 7,
        percentage: Math.min(Math.round((val / 7) * 100), 100)
      };
    }
  },
  {
    id: 'perfect_week',
    title: 'First Perfect Week',
    shortName: 'Flawless Week',
    description: 'Achieved a flawless 7-day window with 90%+ daily completion across every single day.',
    category: 'perfection',
    badgeIcon: '💎',
    badgeLabel: 'Flawless',
    targetValue: 1,
    unit: 'week',
    color: '#06b6d4',
    evaluate: (ctx) => ctx.hasPerfectWeek,
    getProgress: (ctx) => ({
      current: ctx.hasPerfectWeek ? 1 : 0,
      target: 1,
      percentage: ctx.hasPerfectWeek ? 100 : 0
    })
  },
  {
    id: 'streak_14',
    title: '14-Day Focus Vanguard',
    shortName: '14-Day Habit',
    description: 'Fortified an unbreakable 2-week daily habit sequence.',
    category: 'streak',
    badgeIcon: '🛡️',
    badgeLabel: 'Vanguard',
    targetValue: 14,
    unit: 'days',
    color: '#8b5cf6',
    evaluate: (ctx) => Math.max(ctx.currentStreak, ctx.bestStreak) >= 14,
    getProgress: (ctx) => {
      const val = Math.max(ctx.currentStreak, ctx.bestStreak);
      return {
        current: Math.min(val, 14),
        target: 14,
        percentage: Math.min(Math.round((val / 14) * 100), 100)
      };
    }
  },
  {
    id: 'tasks_50',
    title: 'Half-Century Pioneer',
    shortName: '50 Quests',
    description: 'Cleared 50 total planned objectives across your timeline.',
    category: 'volume',
    badgeIcon: '🎯',
    badgeLabel: '50 Cleared',
    targetValue: 50,
    unit: 'tasks',
    color: '#10b981',
    evaluate: (ctx) => ctx.totalCompletedTasks >= 50,
    getProgress: (ctx) => ({
      current: Math.min(ctx.totalCompletedTasks, 50),
      target: 50,
      percentage: Math.min(Math.round((ctx.totalCompletedTasks / 50) * 100), 100)
    })
  },
  {
    id: 'streak_30',
    title: '30-Day Legend Streak',
    shortName: '30-Day Odyssey',
    description: 'A full month of relentless daily focus. You have transcended ordinary discipline.',
    category: 'streak',
    badgeIcon: '🏆',
    badgeLabel: 'Legendary',
    targetValue: 30,
    unit: 'days',
    color: '#f59e0b',
    evaluate: (ctx) => Math.max(ctx.currentStreak, ctx.bestStreak) >= 30,
    getProgress: (ctx) => {
      const val = Math.max(ctx.currentStreak, ctx.bestStreak);
      return {
        current: Math.min(val, 30),
        target: 30,
        percentage: Math.min(Math.round((val / 30) * 100), 100)
      };
    }
  },
  {
    id: 'tasks_100',
    title: 'Centurion of Execution',
    shortName: '100 Quests Cleared',
    description: 'Smashed past 100 total completed goals. An elite echelon of productivity.',
    category: 'volume',
    badgeIcon: '💯',
    badgeLabel: 'Centurion',
    targetValue: 100,
    unit: 'tasks',
    color: '#ec4899',
    evaluate: (ctx) => ctx.totalCompletedTasks >= 100,
    getProgress: (ctx) => ({
      current: Math.min(ctx.totalCompletedTasks, 100),
      target: 100,
      percentage: Math.min(Math.round((ctx.totalCompletedTasks / 100) * 100), 100)
    })
  },
  {
    id: 'focus_10h',
    title: 'Deep Work Master',
    shortName: '10+ Hours Focus',
    description: 'Accumulated over 10 hours of focused deep work sessions.',
    category: 'mastery',
    badgeIcon: '🧠',
    badgeLabel: 'Deep Work',
    targetValue: 10,
    unit: 'hours',
    color: '#6366f1',
    evaluate: (ctx) => ctx.totalFocusHours >= 10,
    getProgress: (ctx) => ({
      current: Math.min(ctx.totalFocusHours, 10),
      target: 10,
      percentage: Math.min(Math.round((ctx.totalFocusHours / 10) * 100), 100)
    })
  },
  {
    id: 'reflections_7',
    title: 'The Mindful Architect',
    shortName: '7 Nightly Reviews',
    description: 'Completed 7 end-of-day reflection journals to continuously calibrate your trajectory.',
    category: 'mindfulness',
    badgeIcon: '🌙',
    badgeLabel: 'Mindful',
    targetValue: 7,
    unit: 'reviews',
    color: '#a855f7',
    evaluate: (ctx) => ctx.totalReflections >= 7,
    getProgress: (ctx) => ({
      current: Math.min(ctx.totalReflections, 7),
      target: 7,
      percentage: Math.min(Math.round((ctx.totalReflections / 7) * 100), 100)
    })
  },
  {
    id: 'rank_grandmaster',
    title: 'Apex Grandmaster Rank',
    shortName: 'Apex Master',
    description: 'Attained Level 10 Apex Grandmaster status in the Goal Architecture gamification hierarchy.',
    category: 'mastery',
    badgeIcon: '👑',
    badgeLabel: 'Apex Level 10',
    targetValue: 10,
    unit: 'level',
    color: '#fbbf24',
    evaluate: (ctx) => ctx.rankLevel >= 10,
    getProgress: (ctx) => ({
      current: Math.min(ctx.rankLevel, 10),
      target: 10,
      percentage: Math.min(Math.round((ctx.rankLevel / 10) * 100), 100)
    })
  }
];

/**
 * Builds evaluation context from raw application states.
 */
export function buildMilestoneContext(
  streakData: StreakData,
  dailyHistory: Record<string, DailyHistoryRecord>,
  todayStats: { total: number; completed: number; percentage: number },
  reflections: DailyReflection[]
): MilestoneContext {
  const historyEntries = Object.values(dailyHistory);
  const totalCompletedTasks =
    historyEntries.reduce((acc, h) => acc + h.completed, 0) + todayStats.completed;
  const totalPlannedTasks =
    historyEntries.reduce((acc, h) => acc + h.total, 0) + todayStats.total;
  const avgCompletionRate =
    totalPlannedTasks > 0 ? Math.round((totalCompletedTasks / totalPlannedTasks) * 100) : 0;
  const totalFocusHours = Math.round(((totalCompletedTasks * 45) / 60) * 10) / 10;

  // Check if there is any 7-day contiguous window with >= 90% completion
  const historyDates = Object.keys(dailyHistory).sort();
  let hasPerfectWeek = false;
  if (historyDates.length >= 7) {
    for (let i = 0; i <= historyDates.length - 7; i++) {
      const window = historyDates.slice(i, i + 7);
      const isPerfect = window.every((d) => dailyHistory[d].percentage >= 90 && dailyHistory[d].total > 0);
      if (isPerfect) {
        hasPerfectWeek = true;
        break;
      }
    }
  }

  // Calculate Rank
  let rankTitle = 'Novice Strategist';
  let rankLevel = 1;
  if (totalCompletedTasks >= 80 || streakData.currentStreak >= 14) {
    rankTitle = 'Apex Grandmaster';
    rankLevel = 10;
  } else if (totalCompletedTasks >= 50 || streakData.currentStreak >= 7) {
    rankTitle = 'Strategic Archon';
    rankLevel = 7;
  } else if (totalCompletedTasks >= 25 || streakData.currentStreak >= 4) {
    rankTitle = 'Deep Work Specialist';
    rankLevel = 5;
  } else if (totalCompletedTasks >= 10 || streakData.currentStreak >= 2) {
    rankTitle = 'Execution Vanguard';
    rankLevel = 3;
  } else if (totalCompletedTasks > 0) {
    rankTitle = 'Tactical Initiate';
    rankLevel = 2;
  }

  return {
    currentStreak: streakData.currentStreak,
    bestStreak: streakData.bestStreak,
    totalCompletedTasks,
    hasPerfectWeek,
    totalReflections: reflections.length,
    totalFocusHours,
    rankLevel,
    rankTitle,
    avgCompletionRate
  };
}

/**
 * Checks if any new milestones have been unlocked. Returns any newly created snapshot items.
 */
export function checkAndCreateNewMilestoneSnapshots(
  streakData: StreakData,
  dailyHistory: Record<string, DailyHistoryRecord>,
  todayStats: { total: number; completed: number; percentage: number },
  reflections: DailyReflection[],
  existingSnapshots: MilestoneSnapshot[]
): { updatedSnapshots: MilestoneSnapshot[]; newSnapshots: MilestoneSnapshot[] } {
  const context = buildMilestoneContext(streakData, dailyHistory, todayStats, reflections);
  const existingMap = new Set(existingSnapshots.map((s) => s.milestoneId));
  const newSnapshots: MilestoneSnapshot[] = [];

  const now = new Date();
  const dateFormatted = now.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric'
  });

  const themePool: ExportThemeId[] = ['spotify', 'obsidian', 'editorial', 'sunset', 'glacier', 'sepia', 'solar'];

  MILESTONE_DEFINITIONS.forEach((def, index) => {
    if (!existingMap.has(def.id) && def.evaluate(context)) {
      const assignedTheme = themePool[index % themePool.length];
      const snapshot: MilestoneSnapshot = {
        id: `ms_${def.id}_${Date.now()}`,
        milestoneId: def.id,
        title: def.title,
        shortName: def.shortName,
        description: def.description,
        category: def.category,
        badgeIcon: def.badgeIcon,
        badgeLabel: def.badgeLabel,
        achievedAt: now.toISOString(),
        dateFormatted,
        themeId: assignedTheme,
        metrics: {
          streak: context.currentStreak,
          bestStreak: context.bestStreak,
          totalCompleted: context.totalCompletedTasks,
          avgRate: context.avgCompletionRate,
          rankTitle: context.rankTitle,
          rankLevel: context.rankLevel,
          focusHours: context.totalFocusHours
        }
      };
      newSnapshots.push(snapshot);
    }
  });

  if (newSnapshots.length > 0) {
    return {
      updatedSnapshots: [...newSnapshots, ...existingSnapshots],
      newSnapshots
    };
  }

  return {
    updatedSnapshots: existingSnapshots,
    newSnapshots: []
  };
}
