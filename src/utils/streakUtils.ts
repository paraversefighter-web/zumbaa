import { StreakData } from '../types';

export const DEFAULT_STREAK_DATA: StreakData = {
  currentStreak: 0,
  bestStreak: 0,
  lastCompletedDate: undefined,
  history: {}
};

/**
 * Format a Date to local YYYY-MM-DD
 */
export function getFormattedLocalDate(d: Date = new Date()): string {
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function getTodayDateString(): string {
  return getFormattedLocalDate(new Date());
}

export function getYesterdayDateString(): string {
  const d = new Date();
  d.setDate(d.getDate() - 1);
  return getFormattedLocalDate(d);
}

export function getTomorrowDateString(): string {
  const d = new Date();
  d.setDate(d.getDate() + 1);
  return getFormattedLocalDate(d);
}

export function getDateOffsetString(offsetDays: number, baseDate: Date = new Date()): string {
  const d = new Date(baseDate);
  d.setDate(d.getDate() + offsetDays);
  return getFormattedLocalDate(d);
}

/**
 * Calculates current streak and last completed date from daily completion history.
 * A streak is consecutive days up to today or yesterday.
 */
export function computeStreakFromHistory(history: Record<string, boolean>): {
  currentStreak: number;
  lastCompletedDate?: string;
} {
  const today = getTodayDateString();
  const yesterday = getYesterdayDateString();

  let checkDate = new Date();
  let currentStreak = 0;
  let lastCompletedDate: string | undefined = undefined;

  if (history[today]) {
    lastCompletedDate = today;
    currentStreak++;
    checkDate.setDate(checkDate.getDate() - 1);
  } else if (history[yesterday]) {
    lastCompletedDate = yesterday;
    currentStreak++;
    checkDate.setDate(checkDate.getDate() - 2);
  } else {
    return { currentStreak: 0, lastCompletedDate: undefined };
  }

  // Count further consecutive past days
  while (true) {
    const dateStr = getFormattedLocalDate(checkDate);
    if (history[dateStr]) {
      currentStreak++;
      checkDate.setDate(checkDate.getDate() - 1);
    } else {
      break;
    }
  }

  return { currentStreak, lastCompletedDate };
}

/**
 * Updates streak data when today's top-level goal completion status changes.
 */
export function updateStreakOnGoalChange(
  prevData: StreakData,
  isTodayAllCompleted: boolean
): { streakData: StreakData; justCompletedToday: boolean } {
  const today = getTodayDateString();
  const wasTodayCompleted = !!prevData.history[today];
  const newHistory = { ...prevData.history };

  if (isTodayAllCompleted) {
    newHistory[today] = true;
  } else {
    delete newHistory[today];
  }

  const { currentStreak, lastCompletedDate } = computeStreakFromHistory(newHistory);
  const bestStreak = Math.max(prevData.bestStreak || 0, currentStreak);
  const justCompletedToday = isTodayAllCompleted && !wasTodayCompleted;

  return {
    streakData: {
      currentStreak,
      bestStreak,
      lastCompletedDate,
      history: newHistory
    },
    justCompletedToday
  };
}

/**
 * Syncs streak on application load to ensure broken streaks (e.g. missed days)
 * are accurately reflected while preserving best streak and full history.
 */
export function syncStreakOnLoad(prevData: StreakData): StreakData {
  if (!prevData || !prevData.history) return DEFAULT_STREAK_DATA;
  const { currentStreak, lastCompletedDate } = computeStreakFromHistory(prevData.history);
  const bestStreak = Math.max(prevData.bestStreak || 0, currentStreak);

  return {
    ...prevData,
    currentStreak,
    bestStreak,
    lastCompletedDate
  };
}

export interface DayStatusInfo {
  date: string;
  dayLabel: string;
  dayNumber: number;
  monthLabel: string;
  completed: boolean;
  isToday: boolean;
  isPast: boolean;
}

/**
 * Returns recent days status list for habit tracking grid (e.g. 7 or 14 days).
 */
export function getRecentDaysStatus(
  history: Record<string, boolean>,
  daysCount: number = 7
): DayStatusInfo[] {
  const result: DayStatusInfo[] = [];
  const todayStr = getTodayDateString();
  const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

  for (let i = daysCount - 1; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    const dateStr = getFormattedLocalDate(d);

    result.push({
      date: dateStr,
      dayLabel: dayNames[d.getDay()],
      dayNumber: d.getDate(),
      monthLabel: monthNames[d.getMonth()],
      completed: !!history[dateStr],
      isToday: dateStr === todayStr,
      isPast: i > 0
    });
  }

  return result;
}

export interface MilestoneInfo {
  level: string;
  icon: string;
  target: number;
  progressPercent: number;
  daysRemaining: number;
  message: string;
}

/**
 * Returns motivational milestone and next target info based on current streak count.
 */
export function getStreakMilestoneInfo(currentStreak: number): MilestoneInfo {
  if (currentStreak === 0) {
    return {
      level: 'Spark the Flame',
      icon: '🌱',
      target: 1,
      progressPercent: 0,
      daysRemaining: 1,
      message: 'Complete all your top-level goals today to start your streak!'
    };
  }
  if (currentStreak < 3) {
    return {
      level: 'Habit Starter',
      icon: '🔥',
      target: 3,
      progressPercent: Math.round((currentStreak / 3) * 100),
      daysRemaining: 3 - currentStreak,
      message: `${3 - currentStreak} day${3 - currentStreak === 1 ? '' : 's'} to reach 3-Day Starter status!`
    };
  }
  if (currentStreak < 7) {
    return {
      level: 'Momentum Builder',
      icon: '⚡',
      target: 7,
      progressPercent: Math.round((currentStreak / 7) * 100),
      daysRemaining: 7 - currentStreak,
      message: `${7 - currentStreak} day${7 - currentStreak === 1 ? '' : 's'} to unlock the 7-Day Week Warrior badge!`
    };
  }
  if (currentStreak < 14) {
    return {
      level: 'Week Warrior',
      icon: '🛡️',
      target: 14,
      progressPercent: Math.round((currentStreak / 14) * 100),
      daysRemaining: 14 - currentStreak,
      message: `${14 - currentStreak} day${14 - currentStreak === 1 ? '' : 's'} to 14-Day Fortitude!`
    };
  }
  if (currentStreak < 21) {
    return {
      level: 'Habit Transformer',
      icon: '🌟',
      target: 21,
      progressPercent: Math.round((currentStreak / 21) * 100),
      daysRemaining: 21 - currentStreak,
      message: `${21 - currentStreak} day${21 - currentStreak === 1 ? '' : 's'} to the legendary 21-Day Habit Milestone!`
    };
  }
  if (currentStreak < 30) {
    return {
      level: 'Discipline Master',
      icon: '👑',
      target: 30,
      progressPercent: Math.round((currentStreak / 30) * 100),
      daysRemaining: 30 - currentStreak,
      message: `${30 - currentStreak} day${30 - currentStreak === 1 ? '' : 's'} to reach 1 Full Month of mastery!`
    };
  }
  return {
    level: 'Unstoppable Legend',
    icon: '💎',
    target: currentStreak + 10,
    progressPercent: 100,
    daysRemaining: 0,
    message: `Incredible! You are operating on pure discipline and unstoppable momentum.`
  };
}
