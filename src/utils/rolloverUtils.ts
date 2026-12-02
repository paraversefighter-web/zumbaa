import { GoalNode, StreakData } from '../types';
import { DailyHistoryRecord, recordDayCompletion } from './reflectionUtils';
import {
  getFormattedLocalDate,
  getTodayDateString,
  getYesterdayDateString,
  getTomorrowDateString,
  computeStreakFromHistory
} from './streakUtils';
import { calculateTreeStats } from './treeUtils';

export const LAST_KNOWN_DATE_KEY = 'zumba_last_known_date_v4';

/**
 * Recursively sets the date on a GoalNode and all its descendants.
 */
export function setGoalDateRecursively(node: GoalNode, date: string): GoalNode {
  return {
    ...node,
    date,
    children: (node.children || []).map((child) => setGoalDateRecursively(child, date))
  };
}

/**
 * Ensures a single GoalNode has an explicit date (YYYY-MM-DD), defaulting to defaultDate.
 */
export function ensureGoalHasDate(node: GoalNode, defaultDate: string): GoalNode {
  const goalDate = node.date || defaultDate;
  return {
    ...node,
    date: goalDate,
    children: (node.children || []).map((child) => ensureGoalHasDate(child, goalDate))
  };
}

/**
 * Ensures an entire goal tree has explicit dates (YYYY-MM-DD) on every node.
 */
export function ensureTreeHasDates(tree: GoalNode[], defaultDate: string): GoalNode[] {
  return tree.map((node) => ensureGoalHasDate(node, defaultDate));
}

export interface RolloverResult {
  rolledOver: boolean;
  newTodayGoals: GoalNode[];
  newTomorrowGoals: GoalNode[];
  newDailyHistory: Record<string, DailyHistoryRecord>;
  newStreakData: StreakData;
  newLastKnownDate: string;
  previousDate: string;
  currentDate: string;
  summary: {
    promotedFromTomorrow: number;
    archivedFromToday: number;
    carriedForwardIncomplete: number;
    daysPassed: number;
  };
}

/**
 * Core Date-Rollover Logic:
 * Detects if the user's local date has advanced past lastKnownDate.
 * If yes:
 * 1. Archives previous Today goals to dailyHistory (and streak tracking) without deleting history.
 * 2. Carries forward incomplete goals into Today (flagged with isCarriedOver).
 * 3. Promotes Tomorrow goals whose date matches the new Today date into Today.
 * 4. Retains any future goals in Tomorrow.
 * 5. Updates lastKnownDate to current date.
 */
export function executeDateRollover(params: {
  currentLocalDate?: string;
  lastKnownDate?: string | null;
  todayGoals: GoalNode[];
  tomorrowGoals: GoalNode[];
  dailyHistory: Record<string, DailyHistoryRecord>;
  streakData: StreakData;
}): RolloverResult {
  const currentDate = params.currentLocalDate || getTodayDateString();
  const rawLastKnown = params.lastKnownDate || localStorage.getItem(LAST_KNOWN_DATE_KEY);
  const previousDate = rawLastKnown || currentDate;

  // If dates are identical, no rollover needed
  if (previousDate === currentDate) {
    // Just ensure existing goals have explicit date fields
    const validatedToday = ensureTreeHasDates(params.todayGoals, currentDate);
    const validatedTomorrow = ensureTreeHasDates(params.tomorrowGoals, getTomorrowDateString());
    return {
      rolledOver: false,
      newTodayGoals: validatedToday,
      newTomorrowGoals: validatedTomorrow,
      newDailyHistory: params.dailyHistory,
      newStreakData: params.streakData,
      newLastKnownDate: currentDate,
      previousDate,
      currentDate,
      summary: {
        promotedFromTomorrow: 0,
        archivedFromToday: 0,
        carriedForwardIncomplete: 0,
        daysPassed: 0
      }
    };
  }

  // Calculate day difference if valid format
  let daysPassed = 1;
  try {
    const prevTime = new Date(previousDate).getTime();
    const currTime = new Date(currentDate).getTime();
    if (!isNaN(prevTime) && !isNaN(currTime) && currTime > prevTime) {
      daysPassed = Math.max(1, Math.round((currTime - prevTime) / 86400000));
    }
  } catch {
    daysPassed = 1;
  }

  // 1. ARCHIVE PREVIOUS DAY GOALS
  // Normalize previous today's goals with the previousDate
  const prevTodayGoalsWithDates = ensureTreeHasDates(params.todayGoals, previousDate);
  const prevStats = calculateTreeStats(prevTodayGoalsWithDates);

  let updatedDailyHistory = { ...params.dailyHistory };
  if (prevTodayGoalsWithDates.length > 0 || !updatedDailyHistory[previousDate]) {
    updatedDailyHistory = recordDayCompletion(
      updatedDailyHistory,
      previousDate,
      prevStats.total,
      prevStats.completed,
      prevStats.topLevelTotal,
      prevStats.topLevelCompleted,
      prevTodayGoalsWithDates
    );
  }

  // Update streak history for previous day if it met completion criteria
  const isPrevDayAllCompleted =
    prevStats.topLevelTotal > 0 && prevStats.topLevelCompleted === prevStats.topLevelTotal;
  const updatedStreakHistory = { ...params.streakData.history };
  if (isPrevDayAllCompleted) {
    updatedStreakHistory[previousDate] = true;
  }

  // 2. EXTRACT INCOMPLETE GOALS TO CARRY FORWARD INTO TODAY
  const incompleteCarriedGoals: GoalNode[] = [];
  for (const node of prevTodayGoalsWithDates) {
    if (!node.completed) {
      incompleteCarriedGoals.push(
        setGoalDateRecursively(
          {
            ...node,
            isCarriedOver: true,
            carriedOverFrom: node.carriedOverFrom || previousDate,
            carryForwardConfirmed: false,
            carryOverCount: (node.carryOverCount || 0) + 1
          },
          currentDate
        )
      );
    }
  }

  // 3. PROMOTE TOMORROW GOALS TO TODAY
  // Any goals in tomorrowGoals whose date <= currentDate (or unassigned/intended for today)
  const tomorrowGoalsWithDates = ensureTreeHasDates(
    params.tomorrowGoals,
    // if daysPassed === 1, previous tomorrow was currentDate
    currentDate
  );

  const promotedFromTomorrow: GoalNode[] = [];
  const remainingTomorrow: GoalNode[] = [];
  const tomorrowDateStr = getTomorrowDateString();

  for (const node of tomorrowGoalsWithDates) {
    const nodeDate = node.date || currentDate;
    // If the goal date is today or was in the past while in tomorrow queue, move to Today
    if (nodeDate <= currentDate) {
      promotedFromTomorrow.push(setGoalDateRecursively(node, currentDate));
    } else if (nodeDate === tomorrowDateStr) {
      remainingTomorrow.push(node);
    } else {
      // Future goals stay in tomorrow / upcoming queue
      remainingTomorrow.push(node);
    }
  }

  // Also include any goals that were already specifically set for currentDate in todayGoals
  const alreadyTodayGoals = prevTodayGoalsWithDates
    .filter((g) => g.date === currentDate)
    .map((g) => setGoalDateRecursively(g, currentDate));

  // Deduplicate and combine into new today goals
  const seenIds = new Set<string>();
  const combinedToday: GoalNode[] = [];

  // Priority order for new today: Promoted goals from Tomorrow, then carried forward, then existing
  for (const g of [...promotedFromTomorrow, ...incompleteCarriedGoals, ...alreadyTodayGoals]) {
    if (!seenIds.has(g.id)) {
      seenIds.add(g.id);
      combinedToday.push(g);
    }
  }

  // 4. RECOMPUTE STREAK
  const { currentStreak, lastCompletedDate } = computeStreakFromHistory(updatedStreakHistory);
  const bestStreak = Math.max(params.streakData.bestStreak || 0, currentStreak);
  const newStreakData: StreakData = {
    currentStreak,
    bestStreak,
    lastCompletedDate,
    history: updatedStreakHistory
  };

  // 5. UPDATE LAST KNOWN DATE STORAGE
  try {
    localStorage.setItem(LAST_KNOWN_DATE_KEY, currentDate);
  } catch (e) {
    console.error('Failed to update LAST_KNOWN_DATE_KEY in storage', e);
  }

  return {
    rolledOver: true,
    newTodayGoals: combinedToday,
    newTomorrowGoals: remainingTomorrow,
    newDailyHistory: updatedDailyHistory,
    newStreakData,
    newLastKnownDate: currentDate,
    previousDate,
    currentDate,
    summary: {
      promotedFromTomorrow: promotedFromTomorrow.length,
      archivedFromToday: prevTodayGoalsWithDates.length,
      carriedForwardIncomplete: incompleteCarriedGoals.length,
      daysPassed
    }
  };
}

/**
 * Filter goals explicitly by local date string
 */
export function filterGoalsByDate(goals: GoalNode[], targetDate: string): GoalNode[] {
  return goals.filter((g) => (g.date || targetDate) === targetDate);
}
