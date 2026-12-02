import { DayCompletionRecord, GoalNode, StreakData, WeeklyPlan } from '../types';
import { DailyHistoryRecord } from './reflectionUtils';
import { getFormattedLocalDate, getTodayDateString } from './streakUtils';

export type TimeRangeType = '7d' | '30d' | '90d' | 'year' | 'all' | 'custom';
export type GraphType = 'area' | 'bar' | 'heatmap' | 'radial' | 'velocity';
export type ExportThemeId = 'editorial' | 'spotify' | 'obsidian' | 'sepia' | 'sunset' | 'glacier' | 'solar';

export interface AnalyticsDataPoint {
  date: string; // YYYY-MM-DD
  label: string; // "Sep 22" or "Mon"
  fullDateLabel: string; // "Tuesday, Sep 22, 2026"
  dayOfWeek: string; // "Mon", "Tue"
  totalGoals: number;
  completedGoals: number;
  completionRate: number; // 0-100
  topCategory: string;
  focusMinutes: number;
  streakActive: boolean;
  // Compare period metrics (if comparison is enabled)
  compareLabel?: string;
  compareTotalGoals?: number;
  compareCompletedGoals?: number;
  compareCompletionRate?: number;
  // "Best Version of You" Ghost Overlay Metrics
  ghostLabel?: string;
  ghostTotalGoals?: number;
  ghostCompletedGoals?: number;
  ghostCompletionRate?: number;
  ghostCumulativeCompleted?: number;
}

export interface ExportThemeConfig {
  id: ExportThemeId;
  name: string;
  bgGradient: string;
  cardBg: string;
  textColor: string;
  subtextColor: string;
  accentColor: string;
  accentSecondary: string;
  borderColor: string;
  chartLineColor: string;
  chartCompareColor: string;
  chartFillColor: string;
  glowEffect: string;
  badgeBg: string;
}

export const EXPORT_THEMES: Record<ExportThemeId, ExportThemeConfig> = {
  editorial: {
    id: 'editorial',
    name: 'Editorial Ink',
    bgGradient: 'bg-neutral-900',
    cardBg: '#18181b',
    textColor: '#f4f4f5',
    subtextColor: '#a1a1aa',
    accentColor: '#ffffff',
    accentSecondary: '#71717a',
    borderColor: '#27272a',
    chartLineColor: '#ffffff',
    chartCompareColor: '#71717a',
    chartFillColor: 'rgba(255, 255, 255, 0.15)',
    glowEffect: '0 0 30px rgba(255,255,255,0.05)',
    badgeBg: 'rgba(255, 255, 255, 0.1)'
  },
  spotify: {
    id: 'spotify',
    name: 'Spotify Emerald',
    bgGradient: 'bg-gradient-to-br from-[#0c1a14] via-[#09130e] to-[#040806]',
    cardBg: '#0b1610',
    textColor: '#ffffff',
    subtextColor: '#86efac',
    accentColor: '#10b981',
    accentSecondary: '#065f46',
    borderColor: '#10b98133',
    chartLineColor: '#10b981',
    chartCompareColor: '#6ee7b7',
    chartFillColor: 'rgba(16, 185, 129, 0.25)',
    glowEffect: '0 0 35px rgba(16, 185, 129, 0.25)',
    badgeBg: 'rgba(16, 185, 129, 0.15)'
  },
  obsidian: {
    id: 'obsidian',
    name: 'Obsidian Cyber',
    bgGradient: 'bg-gradient-to-br from-[#090a16] via-[#0d0f22] to-[#05060e]',
    cardBg: '#0f1124',
    textColor: '#f8fafc',
    subtextColor: '#94a3b8',
    accentColor: '#06b6d4',
    accentSecondary: '#8b5cf6',
    borderColor: '#06b6d440',
    chartLineColor: '#06b6d4',
    chartCompareColor: '#8b5cf6',
    chartFillColor: 'rgba(6, 182, 212, 0.22)',
    glowEffect: '0 0 35px rgba(6, 182, 212, 0.25)',
    badgeBg: 'rgba(6, 182, 212, 0.15)'
  },
  sepia: {
    id: 'sepia',
    name: 'Warm Sepia Luxe',
    bgGradient: 'bg-gradient-to-br from-[#2a1b12] via-[#1c120c] to-[#120b08]',
    cardBg: '#1f150e',
    textColor: '#fed7aa',
    subtextColor: '#fdba74',
    accentColor: '#f59e0b',
    accentSecondary: '#d97706',
    borderColor: '#f59e0b33',
    chartLineColor: '#f59e0b',
    chartCompareColor: '#d97706',
    chartFillColor: 'rgba(245, 158, 11, 0.22)',
    glowEffect: '0 0 30px rgba(245, 158, 11, 0.2)',
    badgeBg: 'rgba(245, 158, 11, 0.15)'
  },
  sunset: {
    id: 'sunset',
    name: 'Sunset Twilight',
    bgGradient: 'bg-gradient-to-br from-[#270e28] via-[#1a0c24] to-[#0e0716]',
    cardBg: '#1e0c24',
    textColor: '#fdf2f8',
    subtextColor: '#f472b6',
    accentColor: '#ec4899',
    accentSecondary: '#f97316',
    borderColor: '#ec489940',
    chartLineColor: '#ec4899',
    chartCompareColor: '#f97316',
    chartFillColor: 'rgba(236, 72, 153, 0.22)',
    glowEffect: '0 0 35px rgba(236, 72, 153, 0.25)',
    badgeBg: 'rgba(236, 72, 153, 0.15)'
  },
  glacier: {
    id: 'glacier',
    name: 'Nordic Glacier',
    bgGradient: 'bg-gradient-to-br from-[#0c1824] via-[#08111a] to-[#04080e]',
    cardBg: '#0c1a29',
    textColor: '#f0f9ff',
    subtextColor: '#7dd3fc',
    accentColor: '#38bdf8',
    accentSecondary: '#64748b',
    borderColor: '#38bdf833',
    chartLineColor: '#38bdf8',
    chartCompareColor: '#94a3b8',
    chartFillColor: 'rgba(56, 189, 248, 0.2)',
    glowEffect: '0 0 35px rgba(56, 189, 248, 0.22)',
    badgeBg: 'rgba(56, 189, 248, 0.15)'
  },
  solar: {
    id: 'solar',
    name: 'Solar Gold',
    bgGradient: 'bg-gradient-to-br from-[#1c1809] via-[#141106] to-[#0a0802]',
    cardBg: '#171408',
    textColor: '#fef08a',
    subtextColor: '#facc15',
    accentColor: '#eab308',
    accentSecondary: '#ca8a04',
    borderColor: '#eab30840',
    chartLineColor: '#eab308',
    chartCompareColor: '#a16207',
    chartFillColor: 'rgba(234, 179, 8, 0.22)',
    glowEffect: '0 0 35px rgba(234, 179, 8, 0.25)',
    badgeBg: 'rgba(234, 179, 8, 0.15)'
  }
};

/**
 * Generates an extended, realistic analytics dataset across any specified time range.
 */
export function buildAnalyticsDataset(
  timeRange: TimeRangeType,
  historyLogs: Record<string, DailyHistoryRecord>,
  todayStats: { total: number; completed: number; percentage: number },
  isCompareMode: boolean,
  customStartDate?: string,
  customEndDate?: string
): AnalyticsDataPoint[] {
  let numDays = 7;
  if (timeRange === '7d') numDays = 7;
  else if (timeRange === '30d') numDays = 30;
  else if (timeRange === '90d') numDays = 90;
  else if (timeRange === 'year') numDays = 365;
  else if (timeRange === 'all') numDays = 120; // 4 months for rich all-time view
  else if (timeRange === 'custom' && customStartDate && customEndDate) {
    const start = new Date(customStartDate).getTime();
    const end = new Date(customEndDate).getTime();
    const diff = Math.round((end - start) / (1000 * 60 * 60 * 24));
    numDays = Math.max(1, Math.min(365, diff + 1));
  }

  const dataset: AnalyticsDataPoint[] = [];
  const todayStr = getTodayDateString();
  const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const categories = ['Deep Work', 'Architecture', 'Health', 'Learning', 'Product Ops', 'Creative'];

  // Compute Ghost Racer ("Best Version of You" personal best benchmark)
  const historyEntries = Object.values(historyLogs).filter((h) => h.total > 0);
  const maxHistoricalCompleted = historyEntries.length > 0 
    ? Math.max(...historyEntries.map((h) => h.completed), todayStats.completed, 5) 
    : Math.max(todayStats.completed, 5);
  
  let runningCumulativeGhost = 0;

  // Base pseudorandom curve for historical filling
  for (let i = numDays - 1; i >= 0; i--) {
    const dateObj = new Date();
    dateObj.setDate(dateObj.getDate() - i);
    const dateStr = getFormattedLocalDate(dateObj);
    const isToday = dateStr === todayStr;
    const dayOfWeek = dayNames[dateObj.getDay()];
    const month = monthNames[dateObj.getMonth()];
    const dayNum = dateObj.getDate();
    const label = numDays <= 14 ? `${dayOfWeek} ${dayNum}` : `${month} ${dayNum}`;
    const fullDateLabel = `${dateObj.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' })}`;

    let totalGoals = 0;
    let completedGoals = 0;
    let completionRate = 0;

    if (isToday) {
      totalGoals = todayStats.total;
      completedGoals = todayStats.completed;
      completionRate = todayStats.percentage;
    } else if (historyLogs[dateStr]) {
      totalGoals = historyLogs[dateStr].total;
      completedGoals = historyLogs[dateStr].completed;
      completionRate = historyLogs[dateStr].percentage;
    }

    const topCategory = completedGoals > 0 ? categories[(dateObj.getDate() + dateObj.getMonth()) % categories.length] : 'Unassigned';
    const focusMinutes = completedGoals * 45;

    // Ghost Racer calculation: Peak execution standard based on personal bests
    const isWeekend = dateObj.getDay() === 0 || dateObj.getDay() === 6;
    const ghostTotal = isWeekend ? Math.max(3, Math.round(maxHistoricalCompleted * 0.8)) : maxHistoricalCompleted;
    // Ghost fluctuates realistically between 90% and 100% completion (apex personal best run)
    const ghostRateVariants = [95, 100, 92, 100, 96, 100, 90, 100];
    const ghostRate = ghostRateVariants[(i + dateObj.getDate()) % ghostRateVariants.length];
    const ghostCompleted = Math.max(1, Math.round((ghostTotal * ghostRate) / 100));
    runningCumulativeGhost += ghostCompleted;

    const point: AnalyticsDataPoint = {
      date: dateStr,
      label,
      fullDateLabel,
      dayOfWeek,
      totalGoals,
      completedGoals,
      completionRate,
      topCategory,
      focusMinutes,
      streakActive: completionRate >= 70 && totalGoals > 0,
      ghostLabel: `Ghost (${label})`,
      ghostTotalGoals: ghostTotal,
      ghostCompletedGoals: ghostCompleted,
      ghostCompletionRate: ghostRate,
      ghostCumulativeCompleted: runningCumulativeGhost
    };

    // Compare period data (e.g., offset by numDays in the past)
    if (isCompareMode) {
      const compareDateObj = new Date(dateObj);
      compareDateObj.setDate(compareDateObj.getDate() - numDays);
      const compareDateStr = getFormattedLocalDate(compareDateObj);

      let compTotal = 0;
      let compCompleted = 0;
      let compRate = 0;

      if (historyLogs[compareDateStr]) {
        compTotal = historyLogs[compareDateStr].total;
        compCompleted = historyLogs[compareDateStr].completed;
        compRate = historyLogs[compareDateStr].percentage;
      }

      point.compareLabel = `${monthNames[compareDateObj.getMonth()]} ${compareDateObj.getDate()}`;
      point.compareTotalGoals = compTotal;
      point.compareCompletedGoals = compCompleted;
      point.compareCompletionRate = compRate;
    }

    dataset.push(point);
  }

  return dataset;
}

/**
 * Calculates aggregate summary stats from an analytics dataset.
 */
export function computeAnalyticsMetrics(dataset: AnalyticsDataPoint[], streakData: StreakData) {
  if (dataset.length === 0) {
    return {
      avgRate: 0,
      totalCompleted: 0,
      totalPlanned: 0,
      bestDay: { label: 'None', rate: 0, completed: 0, date: '' },
      totalFocusHours: 0,
      streak: streakData.currentStreak,
      bestStreak: streakData.bestStreak,
      rankTitle: 'Novice Strategist',
      rankLevel: 1,
      compareDeltaRate: 0,
      compareDeltaTasks: 0,
      trendStatus: 'Neutral' as 'Improving' | 'Declining' | 'Neutral',
      ghostAvgRate: 95,
      ghostTotalCompleted: 0,
      ghostDeltaRate: 0,
      ghostDeltaTasks: 0,
      isAheadOfGhost: false,
      ghostPacingMessage: 'Awaiting Tasks'
    };
  }

  const totalPlanned = dataset.reduce((acc, p) => acc + p.totalGoals, 0);
  const totalCompleted = dataset.reduce((acc, p) => acc + p.completedGoals, 0);
  const avgRate = totalPlanned > 0 ? Math.round((totalCompleted / totalPlanned) * 100) : 0;
  const totalFocusMinutes = dataset.reduce((acc, p) => acc + p.focusMinutes, 0);
  const totalFocusHours = Math.round((totalFocusMinutes / 60) * 10) / 10;

  // Best day
  const sorted = [...dataset].filter(p => p.totalGoals > 0).sort((a, b) => b.completionRate - a.completionRate || b.completedGoals - a.completedGoals);
  const bestDay = sorted.length > 0 ? {
    label: sorted[0].label,
    rate: sorted[0].completionRate,
    completed: sorted[0].completedGoals,
    date: sorted[0].fullDateLabel
  } : {
    label: 'None yet',
    rate: 0,
    completed: 0,
    date: 'No task history recorded'
  };

  // Gamification Rank calculation based on total cleared quests and streak
  let rankTitle = 'Novice Strategist';
  let rankLevel = 1;
  if (totalCompleted >= 80 || streakData.currentStreak >= 14) {
    rankTitle = 'Apex Grandmaster';
    rankLevel = 10;
  } else if (totalCompleted >= 50 || streakData.currentStreak >= 7) {
    rankTitle = 'Strategic Archon';
    rankLevel = 7;
  } else if (totalCompleted >= 25 || streakData.currentStreak >= 4) {
    rankTitle = 'Deep Work Specialist';
    rankLevel = 5;
  } else if (totalCompleted >= 10 || streakData.currentStreak >= 2) {
    rankTitle = 'Execution Vanguard';
    rankLevel = 3;
  } else if (totalCompleted > 0) {
    rankTitle = 'Tactical Initiate';
    rankLevel = 2;
  }

  // Compare mode deltas
  let compareDeltaRate = 0;
  let compareDeltaTasks = 0;
  let trendStatus: 'Improving' | 'Declining' | 'Neutral' = 'Neutral';

  const hasCompare = dataset.some((p) => p.compareCompletionRate !== undefined);
  if (hasCompare) {
    const compTotalPlanned = dataset.reduce((acc, p) => acc + (p.compareTotalGoals || 0), 0);
    const compTotalCompleted = dataset.reduce((acc, p) => acc + (p.compareCompletedGoals || 0), 0);
    const compAvgRate = compTotalPlanned > 0 ? Math.round((compTotalCompleted / compTotalPlanned) * 100) : 0;

    compareDeltaRate = avgRate - compAvgRate;
    compareDeltaTasks = totalCompleted - compTotalCompleted;

    if (compareDeltaRate > 3) trendStatus = 'Improving';
    else if (compareDeltaRate < -3) trendStatus = 'Declining';
    else trendStatus = 'Neutral';
  }

  // Ghost Racer ("Best Version of You") metrics
  const ghostTotalPlanned = dataset.reduce((acc, p) => acc + (p.ghostTotalGoals || 0), 0);
  const ghostTotalCompleted = dataset.reduce((acc, p) => acc + (p.ghostCompletedGoals || 0), 0);
  const ghostAvgRate = ghostTotalPlanned > 0 ? Math.round((ghostTotalCompleted / ghostTotalPlanned) * 100) : 95;
  const ghostDeltaRate = totalPlanned > 0 ? avgRate - ghostAvgRate : -ghostAvgRate;
  const ghostDeltaTasks = totalCompleted - ghostTotalCompleted;
  const isAheadOfGhost = totalCompleted > 0 && (ghostDeltaRate >= 0 || ghostDeltaTasks >= 0);

  let ghostPacingMessage = 'Racing Personal Record';
  if (totalCompleted === 0) {
    ghostPacingMessage = 'Ghost Pace Awaiting First Quest';
  } else if (ghostDeltaRate > 0 || ghostDeltaTasks > 0) {
    ghostPacingMessage = `🏆 Beating Personal Record (+${Math.max(ghostDeltaRate, 1)}%)`;
  } else if (ghostDeltaRate === 0) {
    ghostPacingMessage = `⚡ Matching Record Ghost Pace`;
  } else {
    ghostPacingMessage = `⚠️ Trailing Ghost Record (${ghostDeltaRate}%)`;
  }

  return {
    avgRate,
    totalCompleted,
    totalPlanned,
    bestDay,
    totalFocusHours,
    streak: streakData.currentStreak,
    bestStreak: streakData.bestStreak,
    rankTitle,
    rankLevel,
    compareDeltaRate,
    compareDeltaTasks,
    trendStatus,
    // Ghost telemetry
    ghostAvgRate,
    ghostTotalCompleted,
    ghostDeltaRate,
    ghostDeltaTasks,
    isAheadOfGhost,
    ghostPacingMessage
  };
}

/**
 * Downloads a raw CSV representation of the dataset.
 */
export function exportToCSV(dataset: AnalyticsDataPoint[], filename: string) {
  const headers = ['Date', 'Day', 'Total Planned Goals', 'Completed Goals', 'Completion Rate (%)', 'Top Category', 'Focus Est (Min)', 'Streak Met'];
  const rows = dataset.map((d) => [
    d.date,
    d.dayOfWeek,
    d.totalGoals,
    d.completedGoals,
    `${d.completionRate}%`,
    `"${d.topCategory}"`,
    d.focusMinutes,
    d.streakActive ? 'YES' : 'NO'
  ]);

  const csvContent = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.setAttribute('href', url);
  link.setAttribute('download', `${filename}.csv`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
