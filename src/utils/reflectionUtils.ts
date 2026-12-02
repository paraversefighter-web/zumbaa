import {
  DailyReflection,
  DayCompletionRecord,
  GoalNode,
  IncompleteGoalSummary,
  WeeklyPlan,
  WeekDay
} from '../types';
import { getFormattedLocalDate, getTodayDateString } from './streakUtils';

export const REFLECTION_STORAGE_KEY = 'zumba_reflections_v4';
export const COMPLETION_HISTORY_KEY = 'zumba_daily_history_v4';

export interface DailyHistoryRecord {
  date: string; // YYYY-MM-DD
  total: number;
  completed: number;
  percentage: number;
  topLevelTotal?: number;
  topLevelCompleted?: number;
  goals?: GoalNode[];
}

/**
 * Records or updates completion stats for a specific date
 */
export function recordDayCompletion(
  history: Record<string, DailyHistoryRecord>,
  date: string,
  total: number,
  completed: number,
  topLevelTotal?: number,
  topLevelCompleted?: number,
  goals?: GoalNode[]
): Record<string, DailyHistoryRecord> {
  const percentage = total > 0 ? Math.round((completed / total) * 100) : 0;
  const existingGoals = history[date]?.goals;
  return {
    ...history,
    [date]: {
      date,
      total,
      completed,
      percentage,
      topLevelTotal: topLevelTotal !== undefined ? topLevelTotal : history[date]?.topLevelTotal,
      topLevelCompleted: topLevelCompleted !== undefined ? topLevelCompleted : history[date]?.topLevelCompleted,
      goals: goals || existingGoals
    }
  };
}

/**
 * Gets or seeds sample reflection history for high-fidelity demonstration
 */
export function getInitialReflections(): DailyReflection[] {
  const yesterday = new Date();
  yesterday.setDate(yesterday.getDate() - 1);
  const twoDaysAgo = new Date();
  twoDaysAgo.setDate(twoDaysAgo.getDate() - 2);

  return [
    {
      id: 'ref-yesterday',
      date: getFormattedLocalDate(yesterday),
      completionPercentage: 85,
      completedCount: 6,
      totalCount: 7,
      mood: 'great',
      whatWentWell: 'Completed all core DSA and TypeScript tasks before 3 PM. High energy throughout the morning block.',
      whatToDoBetterTomorrow: 'Take a real 15-minute break after deep work instead of browsing tabs.',
      tomorrowPriority: 'Ship full review and reflection suite with interactive charts.',
      timestamp: yesterday.getTime()
    },
    {
      id: 'ref-twodaysago',
      date: getFormattedLocalDate(twoDaysAgo),
      completionPercentage: 100,
      completedCount: 5,
      totalCount: 5,
      mood: 'great',
      whatWentWell: 'Zero context switching. Finished weekly design review early.',
      whatToDoBetterTomorrow: 'Start hydrating earlier in the day.',
      tomorrowPriority: 'Focus on core system architecture.',
      timestamp: twoDaysAgo.getTime()
    }
  ];
}

export const INITIAL_SAMPLE_REFLECTIONS: DailyReflection[] = getInitialReflections();

/**
 * Seeds realistic 7-day completion history records
 */
export const INITIAL_DAILY_HISTORY: Record<string, DailyHistoryRecord> = (() => {
  const history: Record<string, DailyHistoryRecord> = {};
  const rates = [80, 85, 90, 75, 80, 85, 90];
  for (let i = 6; i >= 1; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    const dateStr = getFormattedLocalDate(d);
    const pct = rates[6 - i] || 80;
    const total = 6;
    const completed = Math.round((total * pct) / 100);
    history[dateStr] = {
      date: dateStr,
      total,
      completed,
      percentage: pct
    };
  }
  return history;
})();

/**
 * Generates 7-day completion rate trend dataset for Recharts
 */
export function computePast7DaysCompletion(
  historyLogs: Record<string, DailyHistoryRecord>,
  todayStats: { total: number; completed: number; percentage: number },
  weeklyPlan: WeeklyPlan
): DayCompletionRecord[] {
  const result: DayCompletionRecord[] = [];
  const todayStr = getTodayDateString();
  const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const weekDayKeys: WeekDay[] = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'];

  for (let i = 6; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    const dateStr = getFormattedLocalDate(d);
    const isToday = dateStr === todayStr;
    const dayOfWeek = d.getDay();
    const dayKey = weekDayKeys[dayOfWeek];

    let completionRate = 0;
    let completedGoals = 0;
    let totalGoals = 0;

    if (isToday) {
      completionRate = todayStats.percentage;
      completedGoals = todayStats.completed;
      totalGoals = todayStats.total;
    } else if (historyLogs[dateStr]) {
      completionRate = historyLogs[dateStr].percentage;
      completedGoals = historyLogs[dateStr].completed;
      totalGoals = historyLogs[dateStr].total;
    } else {
      // Check if weeklyPlan has goals for this weekday
      const dayGoals = weeklyPlan[dayKey] || [];
      if (dayGoals.length > 0) {
        let comp = 0;
        let tot = 0;
        function count(nodes: GoalNode[]) {
          for (const n of nodes) {
            tot++;
            if (n.completed) comp++;
            if (n.children && n.children.length > 0) count(n.children);
          }
        }
        count(dayGoals);
        totalGoals = tot;
        completedGoals = comp;
        completionRate = tot > 0 ? Math.round((comp / tot) * 100) : 0;
      } else {
        // Fallback realistic seed based on day offset for visual continuity
        const seedRates = [80, 75, 90, 85, 60, 70, 85];
        completionRate = seedRates[6 - i] || 75;
        totalGoals = 5;
        completedGoals = Math.round((totalGoals * completionRate) / 100);
      }
    }

    result.push({
      date: dateStr,
      dayLabel: dayNames[dayOfWeek],
      dayNumber: d.getDate(),
      monthLabel: monthNames[d.getMonth()],
      completionRate,
      completedGoals,
      totalGoals,
      isToday
    });
  }

  return result;
}

/**
 * Discovers goals that keep staying incomplete across Today, Tomorrow, and Weekly days
 */
export function findRecurringIncompleteGoals(
  todayGoals: GoalNode[],
  tomorrowGoals: GoalNode[],
  weeklyPlan: WeeklyPlan
): IncompleteGoalSummary[] {
  const incompleteMap: Map<string, IncompleteGoalSummary> = new Map();

  function analyze(nodes: GoalNode[], source: 'today' | 'tomorrow' | 'weekly') {
    for (const node of nodes) {
      if (!node.completed) {
        let subTot = 0;
        let subComp = 0;
        if (node.children && node.children.length > 0) {
          function countSubs(subs: GoalNode[]) {
            for (const s of subs) {
              subTot++;
              if (s.completed) subComp++;
              if (s.children && s.children.length > 0) countSubs(s.children);
            }
          }
          countSubs(node.children);
        }

        const daysStalled = node.carryOverCount || (node.isCarriedOver ? 2 : 1);

        // Normalize title key to group similar recurring goals
        const normalizedKey = node.title.toLowerCase().trim();

        if (incompleteMap.has(normalizedKey)) {
          const existing = incompleteMap.get(normalizedKey)!;
          existing.daysStalled = Math.max(existing.daysStalled, daysStalled + 1);
        } else {
          incompleteMap.set(normalizedKey, {
            id: node.id,
            title: node.title,
            timeSlot: node.timeSlot,
            daysStalled,
            source,
            subGoalCount: subTot,
            subGoalsCompleted: subComp
          });
        }
      }
      if (node.children && node.children.length > 0) {
        analyze(node.children, source);
      }
    }
  }

  analyze(todayGoals, 'today');
  analyze(tomorrowGoals, 'tomorrow');

  const days: WeekDay[] = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'];
  for (const d of days) {
    if (weeklyPlan[d]) analyze(weeklyPlan[d], 'weekly');
  }

  // Sort by days stalled descending
  return Array.from(incompleteMap.values()).sort((a, b) => b.daysStalled - a.daysStalled);
}
