import React, { useState, useEffect } from 'react';
import {
  CalendarDays,
  CheckCircle2,
  Sparkles,
  ArrowRightLeft,
  RotateCcw,
  Sun,
  Moon,
  Eye,
  ArrowRight,
  Clock,
  ArrowUpDown,
  Sunrise,
  SunMedium,
  Sunset,
  Calendar,
  X,
  BarChart3,
  MoonStar,
  CheckCheck,
  TrendingUp,
  AlertCircle,
  Flame,
  ChevronDown,
  ChevronUp,
  SlidersHorizontal,
  Plus,
  Trophy,
  Award,
  Compass
} from 'lucide-react';
import {
  GoalNode,
  PlanDay,
  ThemeType,
  FilterStatus,
  WeeklyPlan,
  UIOptions,
  StreakData,
  DailyReflection,
  DayCompletionRecord,
  DropPosition
} from './types';
import { THEMES } from './utils/themeConfig';
import {
  addGoalToTree,
  updateGoalInTree,
  toggleCompleteInTree,
  deleteGoalFromTree,
  moveGoalBetweenTrees,
  rolloverIncomplete,
  calculateTreeStats,
  calculateWeeklyAggregateStats,
  reorderGoalInTree,
  moveGoalPriority,
  findGoalInTree,
  getInitialTodayGoals,
  getInitialTomorrowGoals,
  setGoalDateRecursivelyInTree,
  INITIAL_TODAY_GOALS,
  INITIAL_TOMORROW_GOALS,
  INITIAL_WEEKLY_PLAN
} from './utils/treeUtils';
import { logCompletionEvent, clearTimeFingerprintData } from './utils/timeFingerprintUtils';
import {
  parseTimeAndTitle,
  sortGoalsChronologically,
  getTimeSlotPeriod,
  QUICK_TIME_PILLS
} from './utils/timeBlockUtils';
import {
  DEFAULT_CATEGORIES,
  getCategoryDefinition,
  parseCategoryAndTitle,
  getCategoryStats
} from './utils/categoryUtils';
import {
  syncStreakOnLoad,
  updateStreakOnGoalChange,
  getYesterdayDateString,
  getTodayDateString,
  getTomorrowDateString,
  getDateOffsetString,
  getFormattedLocalDate,
  DEFAULT_STREAK_DATA
} from './utils/streakUtils';
import {
  computePast7DaysCompletion,
  findRecurringIncompleteGoals,
  recordDayCompletion,
  INITIAL_SAMPLE_REFLECTIONS,
  INITIAL_DAILY_HISTORY,
  DailyHistoryRecord
} from './utils/reflectionUtils';
import {
  executeDateRollover,
  ensureTreeHasDates,
  filterGoalsByDate,
  LAST_KNOWN_DATE_KEY
} from './utils/rolloverUtils';
import GoalTreeNode from './components/GoalTreeNode';
import ThemeSidebar from './components/ThemeSidebar';
import WeeklyPlanner from './components/WeeklyPlanner';
import UIOptionsModal from './components/UIOptionsModal';
import CustomTimePicker from './components/CustomTimePicker';
import DailyStreakWidget from './components/DailyStreakWidget';
import EndOfDayReviewModal from './components/EndOfDayReviewModal';
import WeeklySummaryModal from './components/WeeklySummaryModal';
import CategoryBadge from './components/CategoryBadge';
import StreaksAndReviewSection from './components/StreaksAndReviewSection';
import AnalyticsModal from './components/AnalyticsModal';
import MilestoneCelebrationModal from './components/MilestoneCelebrationModal';
import { triggerSparkles } from './utils/confetti';
import {
  MilestoneSnapshot,
  checkAndCreateNewMilestoneSnapshots,
  buildMilestoneContext
} from './utils/milestoneUtils';
import { ExportThemeId } from './utils/analyticsUtils';

const STORAGE_KEYS = {
  TODAY: 'zumba_goals_today_v4',
  TOMORROW: 'zumba_goals_tomorrow_v4',
  WEEKLY: 'zumba_goals_weekly_v4',
  THEME: 'zumba_theme_v4',
  VIEW: 'zumba_view_v4',
  OPTIONS: 'zumba_ui_options_v4',
  STREAK: 'zumba_streak_data_v4',
  REFLECTIONS: 'zumba_reflections_v4',
  HISTORY: 'zumba_daily_history_v4',
  MILESTONES: 'zumba_milestone_snapshots_v4',
  LAST_KNOWN_DATE: LAST_KNOWN_DATE_KEY
};

const DEFAULT_OPTIONS: UIOptions = {
  density: 'comfortable',
  cardStyle: 'minimal',
  progressStyle: 'compact',
  branchStyle: 'line',
  focusMode: false,
  celebrations: true,
  showStatsBanner: true,
  showSubGoalCounters: true
};

function loadInitialAppData() {
  const localToday = getTodayDateString();
  const localTomorrow = getTomorrowDateString();
  const storedLastDate = localStorage.getItem(STORAGE_KEYS.LAST_KNOWN_DATE);

  let rawToday: GoalNode[] = getInitialTodayGoals(localToday);
  let rawTomorrow: GoalNode[] = getInitialTomorrowGoals(localTomorrow);
  let rawHistory: Record<string, DailyHistoryRecord> = INITIAL_DAILY_HISTORY;
  let rawStreak: StreakData = DEFAULT_STREAK_DATA;

  try {
    const sToday = localStorage.getItem(STORAGE_KEYS.TODAY);
    if (sToday) rawToday = JSON.parse(sToday);
  } catch {}

  try {
    const sTomorrow = localStorage.getItem(STORAGE_KEYS.TOMORROW);
    if (sTomorrow) rawTomorrow = JSON.parse(sTomorrow);
  } catch {}

  try {
    const sHistory = localStorage.getItem(STORAGE_KEYS.HISTORY);
    if (sHistory) rawHistory = JSON.parse(sHistory);
  } catch {}

  try {
    const sStreak = localStorage.getItem(STORAGE_KEYS.STREAK);
    if (sStreak) {
      rawStreak = JSON.parse(sStreak);
    } else {
      const yesterday = getYesterdayDateString();
      const dayBefore = getFormattedLocalDate(new Date(Date.now() - 86400000 * 2));
      rawStreak = {
        currentStreak: 2,
        bestStreak: 5,
        lastCompletedDate: yesterday,
        history: {
          [dayBefore]: true,
          [yesterday]: true
        }
      };
    }
  } catch {}

  // If storedLastDate exists and date has changed, perform initial rollover
  if (storedLastDate && storedLastDate !== localToday) {
    const rollover = executeDateRollover({
      currentLocalDate: localToday,
      lastKnownDate: storedLastDate,
      todayGoals: rawToday,
      tomorrowGoals: rawTomorrow,
      dailyHistory: rawHistory,
      streakData: rawStreak
    });

    return {
      todayGoals: rollover.newTodayGoals,
      tomorrowGoals: rollover.newTomorrowGoals,
      dailyHistory: rollover.newDailyHistory,
      streakData: rollover.newStreakData,
      initialRolloverNotice: `✨ New day rollover (${storedLastDate} ➔ ${localToday}): Tomorrow's tasks moved to Today & yesterday's goals archived.`
    };
  }

  // Otherwise, ensure every goal has explicit date
  localStorage.setItem(STORAGE_KEYS.LAST_KNOWN_DATE, localToday);
  return {
    todayGoals: ensureTreeHasDates(rawToday, localToday),
    tomorrowGoals: ensureTreeHasDates(rawTomorrow, localTomorrow),
    dailyHistory: rawHistory,
    streakData: syncStreakOnLoad(rawStreak),
    initialRolloverNotice: null
  };
}

export default function App() {
  const initialData = React.useMemo(() => loadInitialAppData(), []);

  // Theme state defaulting to editorial
  const [currentTheme, setCurrentTheme] = useState<ThemeType>(() => {
    const saved = localStorage.getItem(STORAGE_KEYS.THEME) as ThemeType;
    return saved && THEMES[saved] ? saved : 'editorial';
  });

  // UI Options state
  const [uiOptions, setUiOptions] = useState<UIOptions>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.OPTIONS);
      return saved ? { ...DEFAULT_OPTIONS, ...JSON.parse(saved) } : DEFAULT_OPTIONS;
    } catch {
      return DEFAULT_OPTIONS;
    }
  });

  // Drawer / Modal states
  const [isThemeSidebarOpen, setIsThemeSidebarOpen] = useState<boolean>(false);
  const [isOptionsModalOpen, setIsOptionsModalOpen] = useState<boolean>(false);
  const [isReviewModalOpen, setIsReviewModalOpen] = useState<boolean>(false);
  const [isWeeklySummaryOpen, setIsWeeklySummaryOpen] = useState<boolean>(false);
  const [isAnalyticsModalOpen, setIsAnalyticsModalOpen] = useState<boolean>(false);

  // Reflections & 7-Day History state
  const [reflections, setReflections] = useState<DailyReflection[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.REFLECTIONS);
      return saved ? JSON.parse(saved) : INITIAL_SAMPLE_REFLECTIONS;
    } catch {
      return INITIAL_SAMPLE_REFLECTIONS;
    }
  });

  const [dailyHistory, setDailyHistory] = useState<Record<string, DailyHistoryRecord>>(() => initialData.dailyHistory);

  // Milestone Auto-Snapshots State & Celebration Popups
  const [milestoneSnapshots, setMilestoneSnapshots] = useState<MilestoneSnapshot[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.MILESTONES);
      if (saved) return JSON.parse(saved);
      return [];
    } catch {
      return [];
    }
  });

  const [activeCelebrationMilestone, setActiveCelebrationMilestone] = useState<MilestoneSnapshot | null>(null);
  const [analyticsInitialTab, setAnalyticsInitialTab] = useState<'analytics' | 'recap' | 'milestones' | 'fingerprint'>('analytics');

  // Current view: Today vs Tomorrow vs Weekly
  const [currentPlan, setCurrentPlan] = useState<PlanDay>(() => {
    const saved = localStorage.getItem(STORAGE_KEYS.VIEW) as PlanDay;
    return saved === 'today' || saved === 'tomorrow' || saved === 'week' ? saved : 'today';
  });

  // Goals State (guaranteed date-stamped and rolled over)
  const [todayGoals, setTodayGoals] = useState<GoalNode[]>(() => initialData.todayGoals);
  const [tomorrowGoals, setTomorrowGoals] = useState<GoalNode[]>(() => initialData.tomorrowGoals);

  const [weeklyPlan, setWeeklyPlan] = useState<WeeklyPlan>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.WEEKLY);
      return saved ? JSON.parse(saved) : INITIAL_WEEKLY_PLAN;
    } catch {
      return INITIAL_WEEKLY_PLAN;
    }
  });

  const [filterStatus, setFilterStatus] = useState<FilterStatus>('all');
  const [isAllExpanded, setIsAllExpanded] = useState<boolean>(true);
  const [rolloverNotice, setRolloverNotice] = useState<string | null>(() => initialData.initialRolloverNotice);
  const [newGoalInput, setNewGoalInput] = useState<string>('');
  const [selectedCategory, setSelectedCategory] = useState<string | undefined>();
  const [categoryFilter, setCategoryFilter] = useState<string | 'all'>('all');
  const [isStatsPanelOpen, setIsStatsPanelOpen] = useState<boolean>(false);
  const [isInputFocused, setIsInputFocused] = useState<boolean>(false);

  // Interactive Box Cursor Movement State
  const [boxMousePos, setBoxMousePos] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [isBoxHovered, setIsBoxHovered] = useState<boolean>(false);

  // Time-Blocking state
  const [selectedTimeSlot, setSelectedTimeSlot] = useState<string | undefined>();
  const [isCustomTimePickerOpen, setIsCustomTimePickerOpen] = useState<boolean>(false);
  const [isChronologicalSort, setIsChronologicalSort] = useState<boolean>(true);
  const [timeBlockFilter, setTimeBlockFilter] = useState<'all' | 'morning' | 'afternoon' | 'evening' | 'unscheduled'>('all');

  // Daily Streak Habit Tracking state
  const [streakData, setStreakData] = useState<StreakData>(() => initialData.streakData);

  const activeTheme = THEMES[currentTheme] || THEMES.editorial;

  // LocalStorage sync
  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.TODAY, JSON.stringify(todayGoals));
  }, [todayGoals]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.TOMORROW, JSON.stringify(tomorrowGoals));
  }, [tomorrowGoals]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.WEEKLY, JSON.stringify(weeklyPlan));
  }, [weeklyPlan]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.THEME, currentTheme);
  }, [currentTheme]);

  useEffect(() => {
    if (activeTheme.mode === 'dark') {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, [activeTheme.mode]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.VIEW, currentPlan);
  }, [currentPlan]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.OPTIONS, JSON.stringify(uiOptions));
  }, [uiOptions]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.STREAK, JSON.stringify(streakData));
  }, [streakData]);

  // Reflections and history localStorage sync
  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.REFLECTIONS, JSON.stringify(reflections));
  }, [reflections]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.HISTORY, JSON.stringify(dailyHistory));
  }, [dailyHistory]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.MILESTONES, JSON.stringify(milestoneSnapshots));
  }, [milestoneSnapshots]);

  const activeGoals = currentPlan === 'today' ? todayGoals : tomorrowGoals;
  const setActiveGoals = currentPlan === 'today' ? setTodayGoals : setTomorrowGoals;

  const todayStats = calculateTreeStats(todayGoals);
  const tomorrowStats = calculateTreeStats(tomorrowGoals);
  const weeklyStats = calculateWeeklyAggregateStats(weeklyPlan);
  const activeStats = currentPlan === 'today' ? todayStats : tomorrowStats;

  // Automatically check and capture milestone snapshots whenever user hits a milestone
  useEffect(() => {
    const { updatedSnapshots, newSnapshots } = checkAndCreateNewMilestoneSnapshots(
      streakData,
      dailyHistory,
      todayStats,
      reflections,
      milestoneSnapshots
    );

    if (newSnapshots.length > 0) {
      setMilestoneSnapshots(updatedSnapshots);
      localStorage.setItem(STORAGE_KEYS.MILESTONES, JSON.stringify(updatedSnapshots));
      if (uiOptions.celebrations) {
        triggerSparkles();
      }
      setActiveCelebrationMilestone(newSnapshots[0]);
    }
  }, [
    streakData.currentStreak,
    streakData.bestStreak,
    todayStats.completed,
    dailyHistory,
    reflections.length,
    uiOptions.celebrations
  ]);

  const handleManualSnapshot = () => {
    const ctx = buildMilestoneContext(streakData, dailyHistory, todayStats, reflections);
    const now = new Date();
    const customSnap: MilestoneSnapshot = {
      id: `ms_custom_${Date.now()}`,
      milestoneId: `custom_${Date.now()}`,
      title: `Strategic Milestone Checkpoint`,
      shortName: `${ctx.rankTitle}`,
      description: `Commemorated live goal execution progress with a ${ctx.currentStreak}-day momentum streak and ${ctx.totalCompletedTasks} cleared quests.`,
      category: 'mastery',
      badgeIcon: '🏆',
      badgeLabel: 'Live Record',
      achievedAt: now.toISOString(),
      dateFormatted: now.toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric'
      }),
      themeId: 'spotify',
      metrics: {
        streak: ctx.currentStreak,
        bestStreak: ctx.bestStreak,
        totalCompleted: ctx.totalCompletedTasks,
        avgRate: ctx.avgCompletionRate,
        rankTitle: ctx.rankTitle,
        rankLevel: ctx.rankLevel,
        focusHours: ctx.totalFocusHours
      }
    };
    const updated = [customSnap, ...milestoneSnapshots];
    setMilestoneSnapshots(updated);
    localStorage.setItem(STORAGE_KEYS.MILESTONES, JSON.stringify(updated));
    if (uiOptions.celebrations) triggerSparkles();
    setActiveCelebrationMilestone(customSnap);
  };

  const handleThemeChangeSnapshot = (snapshotId: string, newTheme: ExportThemeId) => {
    const updated = milestoneSnapshots.map((s) => (s.id === snapshotId ? { ...s, themeId: newTheme } : s));
    setMilestoneSnapshots(updated);
    localStorage.setItem(STORAGE_KEYS.MILESTONES, JSON.stringify(updated));
  };

  // Keep today's completion records dynamically up to date in daily history
  useEffect(() => {
    const todayKey = getFormattedLocalDate();
    setDailyHistory((prev) => {
      const existing = prev[todayKey];
      if (
        !existing ||
        existing.total !== todayStats.total ||
        existing.completed !== todayStats.completed ||
        existing.percentage !== todayStats.percentage ||
        existing.topLevelTotal !== todayStats.topLevelTotal ||
        existing.topLevelCompleted !== todayStats.topLevelCompleted
      ) {
        return recordDayCompletion(
          prev,
          todayKey,
          todayStats.total,
          todayStats.completed,
          todayStats.topLevelTotal,
          todayStats.topLevelCompleted,
          todayGoals
        );
      }
      return prev;
    });
  }, [todayStats.total, todayStats.completed, todayStats.percentage, todayStats.topLevelTotal, todayStats.topLevelCompleted, todayGoals]);

  // Sync streak whenever today's top-level goal status changes
  useEffect(() => {
    const isAllDone = todayStats.topLevelTotal > 0 && todayStats.topLevelCompleted === todayStats.topLevelTotal;
    setStreakData((prev) => {
      const { streakData: updated, justCompletedToday } = updateStreakOnGoalChange(prev, isAllDone);
      if (justCompletedToday && uiOptions.celebrations) {
        triggerSparkles();
      }
      return updated;
    });
  }, [todayStats.topLevelTotal, todayStats.topLevelCompleted, uiOptions.celebrations]);

  // Periodic and Event-Driven Midnight Date Rollover Check (Requirement 2 & 3)
  useEffect(() => {
    const checkRollover = () => {
      const localToday = getTodayDateString();
      const storedLastDate = localStorage.getItem(STORAGE_KEYS.LAST_KNOWN_DATE);
      if (storedLastDate && storedLastDate !== localToday) {
        const result = executeDateRollover({
          currentLocalDate: localToday,
          lastKnownDate: storedLastDate,
          todayGoals,
          tomorrowGoals,
          dailyHistory,
          streakData
        });

        if (result.rolledOver) {
          setTodayGoals(result.newTodayGoals);
          setTomorrowGoals(result.newTomorrowGoals);
          setDailyHistory(result.newDailyHistory);
          setStreakData(result.newStreakData);

          const moved = result.summary.promotedFromTomorrow;
          const carried = result.summary.carriedForwardIncomplete;
          let notice = `✨ Midnight rollover (${result.currentDate}): `;
          if (moved > 0 && carried > 0) {
            notice += `Promoted ${moved} goal${moved === 1 ? '' : 's'} from Tomorrow and carried over ${carried} incomplete task${carried === 1 ? '' : 's'}.`;
          } else if (moved > 0) {
            notice += `Promoted ${moved} goal${moved === 1 ? '' : 's'} from Tomorrow into Today's section.`;
          } else if (carried > 0) {
            notice += `Archived yesterday to history and carried over ${carried} incomplete task${carried === 1 ? '' : 's'}.`;
          } else {
            notice += `Archived yesterday to history. Ready for today's focus!`;
          }
          setRolloverNotice(notice);
          setTimeout(() => setRolloverNotice(null), 5000);
        }
      }
    };

    // Check on interval every 30 seconds
    const interval = setInterval(checkRollover, 30000);

    // Check on window focus and visibility change
    const onVisibility = () => {
      if (document.visibilityState === 'visible') {
        checkRollover();
      }
    };
    window.addEventListener('visibilitychange', onVisibility);
    window.addEventListener('focus', onVisibility);

    return () => {
      clearInterval(interval);
      window.removeEventListener('visibilitychange', onVisibility);
      window.removeEventListener('focus', onVisibility);
    };
  }, [todayGoals, tomorrowGoals, dailyHistory, streakData]);

  // Handlers
  const handleAddTopGoal = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!newGoalInput.trim()) return;

    const { title: parsedCategoryTitle, category: parsedCat } = parseCategoryAndTitle(newGoalInput.trim());
    const { title: parsedTitle, timeSlot: parsedTime } = parseTimeAndTitle(parsedCategoryTitle);
    const finalTimeSlot = selectedTimeSlot || parsedTime;
    const finalCategory = selectedCategory || parsedCat;
    const targetDate = currentPlan === 'tomorrow' ? getTomorrowDateString() : getTodayDateString();

    const newGoal: GoalNode = {
      id: `goal-${Date.now()}-${Math.random().toString(36).substr(2, 4)}`,
      title: parsedTitle || parsedCategoryTitle || newGoalInput.trim(),
      timeSlot: finalTimeSlot,
      category: finalCategory,
      completed: false,
      date: targetDate,
      children: [],
      createdAt: Date.now()
    };
    setActiveGoals((prev) => addGoalToTree(prev, null, newGoal));
    setNewGoalInput('');
    setSelectedTimeSlot(undefined);
    setSelectedCategory(undefined);
  };

  const handleAddSubGoal = (parentId: string, title: string, timeSlot?: string, category?: string) => {
    const { title: parsedCategoryTitle, category: parsedCat } = parseCategoryAndTitle(title);
    const { title: parsedTitle, timeSlot: parsedTime } = parseTimeAndTitle(parsedCategoryTitle);
    const targetDate = currentPlan === 'tomorrow' ? getTomorrowDateString() : getTodayDateString();

    const newSubGoal: GoalNode = {
      id: `goal-${Date.now()}-${Math.random().toString(36).substr(2, 4)}`,
      title: parsedTitle || parsedCategoryTitle || title,
      timeSlot: timeSlot || parsedTime,
      category: category || parsedCat,
      completed: false,
      date: targetDate,
      children: [],
      createdAt: Date.now()
    };
    setActiveGoals((prev) => addGoalToTree(prev, parentId, newSubGoal));
  };

  const handleUpdateTimeSlot = (id: string, timeSlot?: string) => {
    setActiveGoals((prev) => updateGoalInTree(prev, id, { timeSlot }));
  };

  const handleUpdateCategory = (id: string, category?: string) => {
    setActiveGoals((prev) => updateGoalInTree(prev, id, { category }));
  };

  const handleReorderGoal = (sourceId: string, targetId: string, position: DropPosition) => {
    setActiveGoals((prev) => reorderGoalInTree(prev, sourceId, targetId, position));
  };

  const handleMovePriority = (id: string, direction: 'up' | 'down') => {
    setActiveGoals((prev) => moveGoalPriority(prev, id, direction));
  };

  const handleToggleComplete = (id: string) => {
    const target = findGoalInTree(activeGoals, id);
    if (target && !target.completed) {
      logCompletionEvent(target);
    }
    setActiveGoals((prev) => toggleCompleteInTree(prev, id));
  };

  const handleUpdateTitle = (id: string, newTitle: string) => {
    setActiveGoals((prev) => updateGoalInTree(prev, id, { title: newTitle }));
  };

  const handleDeleteGoal = (id: string) => {
    setActiveGoals((prev) => deleteGoalFromTree(prev, id));
  };

  const handleMoveGoalToOtherDay = (id: string) => {
    if (currentPlan === 'today') {
      const { updatedSource, updatedTarget } = moveGoalBetweenTrees(
        todayGoals,
        tomorrowGoals,
        id,
        getTomorrowDateString()
      );
      setTodayGoals(updatedSource);
      setTomorrowGoals(updatedTarget);
    } else {
      const { updatedSource, updatedTarget } = moveGoalBetweenTrees(
        tomorrowGoals,
        todayGoals,
        id,
        getTodayDateString()
      );
      setTomorrowGoals(updatedSource);
      setTodayGoals(updatedTarget);
    }
  };

  const handleRolloverIncomplete = () => {
    const { updatedToday, updatedTomorrow, movedCount } = rolloverIncomplete(
      todayGoals,
      tomorrowGoals,
      getTomorrowDateString()
    );
    setTodayGoals(updatedToday);
    setTomorrowGoals(updatedTomorrow);
    setRolloverNotice(`Moved ${movedCount} incomplete objective${movedCount === 1 ? '' : 's'} to Tomorrow's Plan.`);
    setTimeout(() => setRolloverNotice(null), 3500);
  };

  // Bulk Shift & Swap Goals between Today and Tomorrow
  const handleShiftAllTodayToTomorrow = () => {
    if (todayGoals.length === 0) {
      setRolloverNotice('No goals in Today to shift.');
      setTimeout(() => setRolloverNotice(null), 3000);
      return;
    }
    const count = todayGoals.length;
    const tomorrowDate = getTomorrowDateString();
    const shiftedToday = todayGoals.map((g) => setGoalDateRecursivelyInTree(g, tomorrowDate));

    setTomorrowGoals((prev) => [...shiftedToday, ...prev]);
    setTodayGoals([]);
    setRolloverNotice(`Shifted all ${count} goal${count === 1 ? '' : 's'} from Today to Tomorrow's plan.`);
    setTimeout(() => setRolloverNotice(null), 4000);
  };

  const handleShiftAllTomorrowToToday = () => {
    if (tomorrowGoals.length === 0) {
      setRolloverNotice('No goals in Tomorrow to shift.');
      setTimeout(() => setRolloverNotice(null), 3000);
      return;
    }
    const count = tomorrowGoals.length;
    const todayDate = getTodayDateString();
    const shiftedTomorrow = tomorrowGoals.map((g) => setGoalDateRecursivelyInTree(g, todayDate));

    setTodayGoals((prev) => [...prev, ...shiftedTomorrow]);
    setTomorrowGoals([]);
    setRolloverNotice(`Shifted all ${count} goal${count === 1 ? '' : 's'} from Tomorrow into Today's plan.`);
    setTimeout(() => setRolloverNotice(null), 4000);
  };

  const handleSwapTodayAndTomorrow = () => {
    const todayCount = todayGoals.length;
    const tomorrowCount = tomorrowGoals.length;
    if (todayCount === 0 && tomorrowCount === 0) {
      setRolloverNotice('Both Today and Tomorrow lists are empty.');
      setTimeout(() => setRolloverNotice(null), 3000);
      return;
    }
    const todayDate = getTodayDateString();
    const tomorrowDate = getTomorrowDateString();

    const newTomorrow = todayGoals.map((g) => setGoalDateRecursivelyInTree(g, tomorrowDate));
    const newToday = tomorrowGoals.map((g) => setGoalDateRecursivelyInTree(g, todayDate));

    setTodayGoals(newToday);
    setTomorrowGoals(newTomorrow);
    setRolloverNotice(
      `Swapped plans! Today now has ${newToday.length} goal(s), Tomorrow has ${newTomorrow.length} goal(s).`
    );
    setTimeout(() => setRolloverNotice(null), 4000);
  };

  // Carry-Forward action handler for individual goals
  const handleConfirmCarryForward = (goalId: string, action: 'continue' | 'tomorrow' | 'breakdown' | 'drop') => {
    if (action === 'continue') {
      setActiveGoals((prev) =>
        updateGoalInTree(prev, goalId, {
          carryForwardConfirmed: true
        })
      );
    } else if (action === 'tomorrow') {
      handleMoveGoalToOtherDay(goalId);
    } else if (action === 'breakdown') {
      setActiveGoals((prev) =>
        updateGoalInTree(prev, goalId, {
          carryForwardConfirmed: true
        })
      );
    } else if (action === 'drop') {
      handleDeleteGoal(goalId);
    }
  };

  // 1-Click Accept All Carried-Over Goals for Today
  const handleAcceptAllCarriedOver = () => {
    setActiveGoals((prev) =>
      prev.map((g) => (g.isCarriedOver ? { ...g, carryForwardConfirmed: true } : g))
    );
    setRolloverNotice('All carried-over objectives confirmed for today!');
    setTimeout(() => setRolloverNotice(null), 3500);
  };

  // End-of-Day Review submission handler
  const handleSaveReflection = (newReflection: DailyReflection, carryOverGoalIds: string[]) => {
    setReflections((prev) => [newReflection, ...prev.filter((r) => r.id !== newReflection.id)]);

    // Carry forward selected incomplete goals into tomorrow's plan
    if (carryOverGoalIds.length > 0) {
      const goalsToMove = todayGoals.filter((g) => carryOverGoalIds.includes(g.id) && !g.completed);
      const remainingToday = todayGoals.filter((g) => !(carryOverGoalIds.includes(g.id) && !g.completed));

      const enhancedCarriedGoals = goalsToMove.map((g) =>
        setGoalDateRecursivelyInTree(
          {
            ...g,
            isCarriedOver: true,
            carriedOverFrom: 'yesterday',
            carryForwardConfirmed: false,
            carryOverCount: (g.carryOverCount || 0) + 1
          },
          getTomorrowDateString()
        )
      );

      setTodayGoals(remainingToday);
      setTomorrowGoals((prev) => [...enhancedCarriedGoals, ...prev]);

      setRolloverNotice(
        `Reflection logged! Carried forward ${carryOverGoalIds.length} objective${
          carryOverGoalIds.length === 1 ? '' : 's'
        } to Tomorrow's Plan.`
      );
      setTimeout(() => setRolloverNotice(null), 4000);
    } else {
      setRolloverNotice('Evening reflection saved successfully!');
      setTimeout(() => setRolloverNotice(null), 3000);
    }

    if (uiOptions.celebrations) {
      triggerSparkles();
    }
  };

  const handleDeleteReflection = (id: string) => {
    setReflections((prev) => prev.filter((r) => r.id !== id));
  };

  // Stalled / Recurring Incomplete goal handlers from Weekly Summary
  const handleFocusRecurringGoalToday = (goalId: string) => {
    // Look up goal in tomorrow
    const foundInTomorrow = tomorrowGoals.find((g) => g.id === goalId);
    if (foundInTomorrow) {
      handleMoveGoalToOtherDay(goalId);
      setIsWeeklySummaryOpen(false);
      setCurrentPlan('today');
      return;
    }
    // Check if in today, just confirm carry forward
    setActiveGoals((prev) =>
      updateGoalInTree(prev, goalId, {
        isCarriedOver: true,
        carryForwardConfirmed: true
      })
    );
    setIsWeeklySummaryOpen(false);
    setCurrentPlan('today');
  };

  const handleBreakDownRecurringGoal = (goalId: string) => {
    handleAddSubGoal(goalId, 'Step 1: First manageable milestone', '15 mins');
    setIsWeeklySummaryOpen(false);
    setCurrentPlan('today');
  };

  const handleDeleteStalledGoal = (goalId: string) => {
    setTodayGoals((prev) => deleteGoalFromTree(prev, goalId));
    setTomorrowGoals((prev) => deleteGoalFromTree(prev, goalId));
  };

  const handleSendGoalToToday = (goal: GoalNode) => {
    const goalWithDate = setGoalDateRecursivelyInTree(goal, getTodayDateString());
    setTodayGoals((prev) => [goalWithDate, ...prev]);
  };

  const handleSendGoalToTomorrow = (goal: GoalNode) => {
    const goalWithDate = setGoalDateRecursivelyInTree(goal, getTomorrowDateString());
    setTomorrowGoals((prev) => [goalWithDate, ...prev]);
  };

  // Simulate Date Rollover (Requirement 5 / Testing & Verification)
  const handleSimulateDateRollover = (daysToAdvance: number = 1) => {
    const currentToday = getTodayDateString();
    const simulatedPastDate = getDateOffsetString(-daysToAdvance);

    // Set stored last known date back in time
    localStorage.setItem(STORAGE_KEYS.LAST_KNOWN_DATE, simulatedPastDate);

    // Tag current today goals with the simulated past date so they represent yesterday
    const simulatedTodayGoals = ensureTreeHasDates(todayGoals, simulatedPastDate);
    // Tag current tomorrow goals with today's date so they represent tasks arriving today
    const simulatedTomorrowGoals = ensureTreeHasDates(tomorrowGoals, currentToday);

    const result = executeDateRollover({
      currentLocalDate: currentToday,
      lastKnownDate: simulatedPastDate,
      todayGoals: simulatedTodayGoals,
      tomorrowGoals: simulatedTomorrowGoals,
      dailyHistory,
      streakData
    });

    if (result.rolledOver) {
      setTodayGoals(result.newTodayGoals);
      setTomorrowGoals(result.newTomorrowGoals);
      setDailyHistory(result.newDailyHistory);
      setStreakData(result.newStreakData);
      setRolloverNotice(
        `🧪 Date Rollover Verified (${simulatedPastDate} ➔ ${currentToday}): Moved ${result.summary.promotedFromTomorrow} Tomorrow goal(s) to Today, and archived ${result.summary.archivedFromToday} previous goal(s) to history.`
      );
      setTimeout(() => setRolloverNotice(null), 6000);
    }
  };

  const handleResetSampleData = () => {
    if (confirm('Reset goals and roadmap to default sample data?')) {
      const todayDate = getTodayDateString();
      const tomorrowDate = getTomorrowDateString();
      setTodayGoals(getInitialTodayGoals(todayDate));
      setTomorrowGoals(getInitialTomorrowGoals(tomorrowDate));
      setWeeklyPlan(INITIAL_WEEKLY_PLAN);
      localStorage.setItem(STORAGE_KEYS.LAST_KNOWN_DATE, todayDate);
    }
  };

  const handleResetAllData = () => {
    // Empty pristine states for clean start from scratch
    const todayDate = getTodayDateString();
    const emptyToday: GoalNode[] = [];
    const emptyTomorrow: GoalNode[] = [];
    const emptyWeekly: WeeklyPlan = {
      mon: [],
      tue: [],
      wed: [],
      thu: [],
      fri: [],
      sat: [],
      sun: []
    };
    const emptyStreak: StreakData = {
      currentStreak: 0,
      bestStreak: 0,
      lastCompletedDate: undefined,
      history: {}
    };
    const emptyReflections: DailyReflection[] = [];
    const emptyHistory: Record<string, DailyHistoryRecord> = {};
    const emptyMilestones: MilestoneSnapshot[] = [];

    setTodayGoals(emptyToday);
    setTomorrowGoals(emptyTomorrow);
    setWeeklyPlan(emptyWeekly);
    setStreakData(emptyStreak);
    setReflections(emptyReflections);
    setDailyHistory(emptyHistory);
    setMilestoneSnapshots(emptyMilestones);

    try {
      localStorage.setItem(STORAGE_KEYS.TODAY, JSON.stringify(emptyToday));
      localStorage.setItem(STORAGE_KEYS.TOMORROW, JSON.stringify(emptyTomorrow));
      localStorage.setItem(STORAGE_KEYS.WEEKLY, JSON.stringify(emptyWeekly));
      localStorage.setItem(STORAGE_KEYS.STREAK, JSON.stringify(emptyStreak));
      localStorage.setItem(STORAGE_KEYS.REFLECTIONS, JSON.stringify(emptyReflections));
      localStorage.setItem(STORAGE_KEYS.HISTORY, JSON.stringify(emptyHistory));
      localStorage.setItem(STORAGE_KEYS.MILESTONES, JSON.stringify(emptyMilestones));
      localStorage.setItem(STORAGE_KEYS.LAST_KNOWN_DATE, todayDate);
      clearTimeFingerprintData();
    } catch (e) {
      console.error('Failed to reset storage keys', e);
    }

    setRolloverNotice('All data has been reset. You are now starting from scratch!');
    setTimeout(() => setRolloverNotice(null), 4000);
  };

  const handleResetOptions = () => {
    setUiOptions(DEFAULT_OPTIONS);
  };

  // Structured Day Time-Block Breakdown
  const timeBlockStats = React.useMemo(() => {
    const morning = { total: 0, completed: 0 };
    const afternoon = { total: 0, completed: 0 };
    const evening = { total: 0, completed: 0 };
    const unscheduled = { total: 0, completed: 0 };

    for (const g of activeGoals) {
      const period = getTimeSlotPeriod(g.timeSlot);
      if (period === 'morning') {
        morning.total++;
        if (g.completed) morning.completed++;
      } else if (period === 'afternoon') {
        afternoon.total++;
        if (g.completed) afternoon.completed++;
      } else if (period === 'evening') {
        evening.total++;
        if (g.completed) evening.completed++;
      } else {
        unscheduled.total++;
        if (g.completed) unscheduled.completed++;
      }
    }

    return { morning, afternoon, evening, unscheduled };
  }, [activeGoals]);

  // Category Distribution Stats across active goals
  const categoryStats = React.useMemo(() => {
    const statsMap = getCategoryStats(activeGoals);
    return Object.values(statsMap);
  }, [activeGoals]);

  // Filtered & Chronologically Sorted Goals
  const filteredGoals = React.useMemo(() => {
    let list = activeGoals.filter((goal) => {
      if (filterStatus === 'active') return !goal.completed;
      if (filterStatus === 'completed') return goal.completed;
      return true;
    });

    if (categoryFilter !== 'all') {
      list = list.filter((goal) => (goal.category || 'general').toLowerCase() === categoryFilter.toLowerCase());
    }

    if (timeBlockFilter !== 'all') {
      list = list.filter((goal) => getTimeSlotPeriod(goal.timeSlot) === timeBlockFilter);
    }

    if (isChronologicalSort) {
      list = sortGoalsChronologically(list);
    }

    return list;
  }, [activeGoals, filterStatus, categoryFilter, timeBlockFilter, isChronologicalSort]);

  // 7-day completion rate history for Streaks & Review section
  const completionHistory = React.useMemo(() => {
    return computePast7DaysCompletion(dailyHistory, todayStats, weeklyPlan);
  }, [dailyHistory, todayStats, weeklyPlan]);

  // Recurring incomplete goals analysis
  const recurringIncompletes = React.useMemo(() => {
    return findRecurringIncompleteGoals(todayGoals, tomorrowGoals, weeklyPlan);
  }, [todayGoals, tomorrowGoals, weeklyPlan]);

  // Dynamic Date and Greeting for calm focused header
  const { dateFormatted, greetingText } = React.useMemo(() => {
    const now = new Date();
    if (currentPlan === 'tomorrow') {
      const tm = new Date(now);
      tm.setDate(tm.getDate() + 1);
      return {
        dateFormatted: tm.toLocaleDateString('en-US', { weekday: 'long', month: 'short', day: 'numeric' }),
        greetingText: "Tomorrow's Objectives"
      };
    }
    const hour = now.getHours();
    let greeting = 'Good evening';
    if (hour < 12) greeting = 'Good morning';
    else if (hour < 17) greeting = 'Good afternoon';
    return {
      dateFormatted: now.toLocaleDateString('en-US', { weekday: 'long', month: 'short', day: 'numeric' }),
      greetingText: greeting
    };
  }, [currentPlan]);

  return (
    <div
      id="zumba-app-root"
      className={`min-h-screen ${activeTheme.bgPage} ${activeTheme.textMain} transition-colors duration-200 flex flex-col`}
    >
      {/* Editorial Header matching Variation 3 */}
      <header className="px-6 sm:px-12 lg:px-16 py-8 lg:py-10 flex flex-col sm:flex-row justify-between sm:items-center gap-6 border-b border-black/5 dark:border-white/5">
        <div className="logo-group">
          <span className="mono block mb-1 opacity-70">[ 0.1 ] Version</span>
          <h1 className="font-editorial text-4xl lg:text-5xl font-semibold italic tracking-tight m-0 leading-none">
            zumba
          </h1>
        </div>

        {/* Navigation */}
        <nav className="flex items-center gap-2 sm:gap-3.5 flex-wrap">
          <span
            id="btn-switch-today"
            onClick={() => setCurrentPlan('today')}
            className={`mono nav-item ${currentPlan === 'today' ? 'active font-bold' : 'opacity-60 hover:opacity-100'}`}
          >
            Today {todayGoals.length > 0 && <span className="opacity-60 text-[10px]">({todayGoals.length})</span>}
          </span>

          <button
            type="button"
            onClick={handleSwapTodayAndTomorrow}
            title="Swap Today & Tomorrow goals (⇄)"
            className="p-1 rounded-md opacity-50 hover:opacity-100 hover:bg-black/10 dark:hover:bg-white/10 transition-all cursor-pointer flex items-center justify-center text-current"
          >
            <ArrowRightLeft className="w-3.5 h-3.5" />
          </button>

          <span
            id="btn-switch-tomorrow"
            onClick={() => setCurrentPlan('tomorrow')}
            className={`mono nav-item ${currentPlan === 'tomorrow' ? 'active font-bold' : 'opacity-60 hover:opacity-100'}`}
          >
            Tomorrow {tomorrowGoals.length > 0 && <span className="opacity-60 text-[10px]">({tomorrowGoals.length})</span>}
          </span>

          <span
            id="btn-switch-week"
            onClick={() => setCurrentPlan('week')}
            className={`mono nav-item ${currentPlan === 'week' ? 'active font-bold' : 'opacity-60 hover:opacity-100'}`}
          >
            Weekly
          </span>

          {/* Dedicated Streaks, Habits & Review Section */}
          <span
            id="btn-switch-streaks"
            onClick={() => setCurrentPlan('streaks')}
            className={`mono nav-item flex items-center gap-1.5 ${
              currentPlan === 'streaks'
                ? 'active font-bold text-amber-600 dark:text-amber-400'
                : 'opacity-70 hover:opacity-100'
            }`}
          >
            <Flame className="w-3.5 h-3.5 text-amber-500 fill-amber-500/60" />
            <span>Streaks & Review</span>
            {streakData.currentStreak > 0 && (
              <span className="mono text-[10px] px-1.5 py-0.2 rounded-full bg-amber-500/15 text-amber-700 dark:text-amber-300 font-bold">
                {streakData.currentStreak}d
              </span>
            )}
          </span>

          {/* Analytics & Multi-Graph Visualizer Modal Trigger */}
          <span
            id="btn-open-analytics"
            onClick={() => {
              setAnalyticsInitialTab('analytics');
              setIsAnalyticsModalOpen(true);
            }}
            className="mono nav-item opacity-70 hover:opacity-100 flex items-center gap-1.5 cursor-pointer text-indigo-600 dark:text-indigo-400 font-semibold"
          >
            <TrendingUp className="w-3.5 h-3.5" />
            <span>Analytics</span>
            <span className="mono text-[9px] px-1.5 py-0.2 rounded bg-indigo-500/15 text-indigo-700 dark:text-indigo-300 font-bold uppercase tracking-wider">
              Graphs
            </span>
          </span>

          {/* Milestones Auto-Snapshots Gallery Trigger */}
          <span
            id="btn-open-milestones"
            onClick={() => {
              setAnalyticsInitialTab('milestones');
              setIsAnalyticsModalOpen(true);
            }}
            className="mono nav-item opacity-70 hover:opacity-100 flex items-center gap-1.5 cursor-pointer text-amber-600 dark:text-amber-400 font-semibold"
          >
            <Trophy className="w-3.5 h-3.5 text-amber-500" />
            <span>Milestones</span>
            {milestoneSnapshots.length > 0 && (
              <span className="mono text-[9px] px-1.5 py-0.2 rounded-full bg-amber-500/20 text-amber-700 dark:text-amber-300 font-bold">
                {milestoneSnapshots.length}
              </span>
            )}
          </span>

          <div className="w-px h-4 bg-black/10 dark:bg-white/10 mx-1" />

          <span
            id="btn-open-options"
            onClick={() => setIsOptionsModalOpen(true)}
            className="mono nav-item opacity-70 hover:opacity-100 flex items-center gap-1.5"
          >
            Options
            {uiOptions.focusMode && <span className="w-1 h-1 rounded-full bg-amber-500" />}
          </span>

          <span
            id="btn-open-themes"
            onClick={() => setIsThemeSidebarOpen(true)}
            className="mono nav-item opacity-70 hover:opacity-100"
          >
            Studio
          </span>
        </nav>
      </header>

      {/* Main Container */}
      <main className="flex-1 px-6 sm:px-12 lg:px-16 py-6 lg:py-12 max-w-[1400px] mx-auto w-full">
        {/* Rollover notice toast */}
        {rolloverNotice && (
          <div className="mb-6 p-3.5 border border-black/10 dark:border-white/10 flex items-center justify-between text-xs animate-in fade-in">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-600" />
              <span className="font-editorial text-sm sm:text-base">{rolloverNotice}</span>
            </div>
            <button
              type="button"
              onClick={() => setCurrentPlan('tomorrow')}
              className="mono underline hover:opacity-70"
            >
              View Tomorrow →
            </button>
          </div>
        )}

        {currentPlan === 'week' ? (
          /* Weekly Master Roadmap */
          <div className="space-y-6">
            <div className="pb-4 border-b border-black/10 dark:border-white/10 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
              <div>
                <span className="mono opacity-60 block mb-1">Weekly Strategic Roadmap</span>
                <h2 className="font-editorial text-4xl sm:text-5xl font-normal leading-none tracking-tight">
                  Seven-Day Outlook
                </h2>
              </div>
              <div className="flex items-center gap-3 flex-wrap">
                <button
                  type="button"
                  onClick={() => setIsWeeklySummaryOpen(true)}
                  className="btn-round mono text-[11px] py-1.5 px-3.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold cursor-pointer shadow-xs flex items-center gap-1.5 transition-colors"
                >
                  <BarChart3 className="w-3.5 h-3.5" />
                  7-Day Trends & Summary Graph
                </button>
                <div className="mono opacity-70 text-xs">
                  Completion: {weeklyStats.completed}/{weeklyStats.total} ({weeklyStats.percentage}%)
                </div>
              </div>
            </div>

            <WeeklyPlanner
              weeklyPlan={weeklyPlan}
              setWeeklyPlan={setWeeklyPlan}
              theme={activeTheme}
              options={uiOptions}
              filterStatus={filterStatus}
              onFilterChange={setFilterStatus}
              onSendGoalToToday={handleSendGoalToToday}
              onSendGoalToTomorrow={handleSendGoalToTomorrow}
            />
          </div>
        ) : currentPlan === 'streaks' ? (
          /* Dedicated Streaks, Habits & Nightly Review Section */
          <StreaksAndReviewSection
            streakData={streakData}
            todayStats={todayStats}
            todayGoals={todayGoals}
            reflections={reflections}
            onSaveReflection={handleSaveReflection}
            onDeleteReflection={handleDeleteReflection}
            completionHistory={completionHistory}
            recurringIncompletes={recurringIncompletes}
            onSendGoalToToday={(goalId) => handleFocusRecurringGoalToday(goalId)}
            onBreakDownGoal={() => setCurrentPlan('today')}
            theme={activeTheme}
            onNavigateToToday={() => setCurrentPlan('today')}
            onOpenAnalytics={(tab) => {
              if (tab) setAnalyticsInitialTab(tab);
              setIsAnalyticsModalOpen(true);
            }}
          />
        ) : (
          /* Focused Single Centered Column inside an Interactive Box Container */
          <div
            onMouseMove={(e) => {
              const rect = e.currentTarget.getBoundingClientRect();
              setBoxMousePos({
                x: e.clientX - rect.left,
                y: e.clientY - rect.top,
              });
            }}
            onMouseEnter={() => setIsBoxHovered(true)}
            onMouseLeave={() => setIsBoxHovered(false)}
            className={`max-w-[700px] mx-auto w-full relative rounded-2xl sm:rounded-3xl border transition-all duration-300 ${activeTheme.cardBg} ${activeTheme.cardBorder} p-5 sm:p-7 md:p-8 shadow-sm hover:shadow-xl hover:border-black/25 dark:hover:border-white/25 overflow-hidden group animate-in fade-in`}
            style={{
              boxShadow: isBoxHovered
                ? '0 20px 45px -15px rgba(0, 0, 0, 0.08), 0 0 0 1px rgba(0, 0, 0, 0.04)'
                : undefined,
            }}
          >
            {/* Dynamic Interactive Cursor Spotlight Overlay */}
            <div
              className="pointer-events-none absolute -inset-px transition-opacity duration-300 rounded-[inherit] z-0"
              style={{
                opacity: isBoxHovered ? 1 : 0,
                background: `radial-gradient(550px circle at ${boxMousePos.x}px ${boxMousePos.y}px, ${
                  activeTheme.mode === 'dark'
                    ? 'rgba(255, 255, 255, 0.065)'
                    : currentTheme === 'latte' || currentTheme === 'sunbeam'
                    ? 'rgba(180, 83, 9, 0.05)'
                    : 'rgba(0, 0, 0, 0.045)'
                }, transparent 70%)`,
              }}
            />

            {/* Inner Content Container */}
            <div className="relative z-10 space-y-6 sm:space-y-7">
              {/* Header: Date + Greeting + Minimal Status Line + Subtle Top-Right Stats Toggle */}
              <div className="space-y-1.5 pb-1">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <h2 className={`font-editorial text-3xl sm:text-4xl font-normal tracking-tight ${activeTheme.textMain}`}>
                      {dateFormatted} <span className="opacity-55 font-light font-sans text-xl sm:text-2xl">· {greetingText}</span>
                    </h2>
                    {/* (STATS): Condensed into one minimal status line below header */}
                    <div className="flex items-center gap-2 mt-1.5 text-xs mono opacity-75">
                      <span>
                        🔥 {streakData.currentStreak} day streak · {activeStats.topLevelCompleted}/{activeStats.topLevelTotal} complete ({activeStats.percentage}%)
                      </span>
                    </div>
                  </div>

                  {/* Subtle top-right Stats icon button */}
                  <button
                    type="button"
                    onClick={() => setIsStatsPanelOpen(!isStatsPanelOpen)}
                    className={`mono text-xs px-3 py-1.5 rounded-lg border transition-all flex items-center gap-1.5 cursor-pointer flex-shrink-0 ${
                      isStatsPanelOpen
                        ? 'bg-black text-white dark:bg-white dark:text-black border-transparent shadow-xs'
                        : 'border-black/10 dark:border-white/10 hover:bg-black/5 dark:hover:bg-white/5 opacity-70 hover:opacity-100'
                    }`}
                    title="Toggle detailed statistics, day structure timeline and view options"
                  >
                    <BarChart3 className="w-3.5 h-3.5" />
                    <span>Stats</span>
                    {isStatsPanelOpen ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
                  </button>
                </div>
              </div>

            {/* Revealed on click: Subtle Stats, Timeline, Filters & Breakdown Panel */}
            {isStatsPanelOpen && (
              <div className="p-4 sm:p-5 rounded-2xl border border-black/10 dark:border-white/10 bg-black/[0.02] dark:bg-white/[0.02] space-y-4 animate-in fade-in slide-in-from-top-2 duration-200">
                {/* Progress precision track */}
                <div className="space-y-1.5">
                  <div className="flex justify-between text-xs mono opacity-70">
                    <span>Progress Breakdown</span>
                    <span>{activeStats.completed} of {activeStats.total} sub-tasks ({activeStats.percentage}%)</span>
                  </div>
                  <div className={`w-full h-1.5 rounded-full overflow-hidden ${activeTheme.progressBg}`}>
                    <div
                      className={`h-full rounded-full transition-all duration-500 ease-out ${activeTheme.progressFill}`}
                      style={{ width: `${activeStats.percentage}%` }}
                    />
                  </div>
                </div>

                {/* Day Structure Timeline Phase Selector */}
                <div className="space-y-2 pt-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="mono font-bold flex items-center gap-1.5 opacity-80">
                      <Clock className="w-3.5 h-3.5 text-amber-500" />
                      Day Structure Timeline
                    </span>
                    <button
                      type="button"
                      onClick={() => setIsChronologicalSort(!isChronologicalSort)}
                      className="mono text-[10px] opacity-70 hover:opacity-100 flex items-center gap-1 cursor-pointer"
                    >
                      <ArrowUpDown className="w-3 h-3" />
                      <span>{isChronologicalSort ? 'Time-Block Order' : 'Tree Order'}</span>
                    </button>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 text-xs">
                    <button
                      type="button"
                      onClick={() => setTimeBlockFilter(timeBlockFilter === 'morning' ? 'all' : 'morning')}
                      className={`p-2 rounded-lg border text-left transition-all cursor-pointer ${
                        timeBlockFilter === 'morning'
                          ? `${activeTheme.cardBg} border-black dark:border-white shadow-xs font-bold`
                          : `${activeTheme.cardBorder} hover:border-black/30 dark:hover:border-white/30 opacity-70 hover:opacity-100`
                      }`}
                    >
                      <div className="flex items-center justify-between text-[11px] mb-0.5">
                        <span className="font-semibold flex items-center gap-1">
                          <Sunrise className="w-3 h-3 text-amber-500" /> Morning
                        </span>
                        <span className="mono text-[10px] font-bold">
                          {timeBlockStats.morning.completed}/{timeBlockStats.morning.total}
                        </span>
                      </div>
                      <span className="text-[10px] opacity-60 block">8 AM – 12 PM</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setTimeBlockFilter(timeBlockFilter === 'afternoon' ? 'all' : 'afternoon')}
                      className={`p-2 rounded-lg border text-left transition-all cursor-pointer ${
                        timeBlockFilter === 'afternoon'
                          ? `${activeTheme.cardBg} border-black dark:border-white shadow-xs font-bold`
                          : `${activeTheme.cardBorder} hover:border-black/30 dark:hover:border-white/30 opacity-70 hover:opacity-100`
                      }`}
                    >
                      <div className="flex items-center justify-between text-[11px] mb-0.5">
                        <span className="font-semibold flex items-center gap-1">
                          <SunMedium className="w-3 h-3 text-orange-400" /> Afternoon
                        </span>
                        <span className="mono text-[10px] font-bold">
                          {timeBlockStats.afternoon.completed}/{timeBlockStats.afternoon.total}
                        </span>
                      </div>
                      <span className="text-[10px] opacity-60 block">12 PM – 5 PM</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setTimeBlockFilter(timeBlockFilter === 'evening' ? 'all' : 'evening')}
                      className={`p-2 rounded-lg border text-left transition-all cursor-pointer ${
                        timeBlockFilter === 'evening'
                          ? `${activeTheme.cardBg} border-black dark:border-white shadow-xs font-bold`
                          : `${activeTheme.cardBorder} hover:border-black/30 dark:hover:border-white/30 opacity-70 hover:opacity-100`
                      }`}
                    >
                      <div className="flex items-center justify-between text-[11px] mb-0.5">
                        <span className="font-semibold flex items-center gap-1">
                          <Sunset className="w-3 h-3 text-indigo-400" /> Evening
                        </span>
                        <span className="mono text-[10px] font-bold">
                          {timeBlockStats.evening.completed}/{timeBlockStats.evening.total}
                        </span>
                      </div>
                      <span className="text-[10px] opacity-60 block">5 PM – 9 PM+</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setTimeBlockFilter(timeBlockFilter === 'unscheduled' ? 'all' : 'unscheduled')}
                      className={`p-2 rounded-lg border text-left transition-all cursor-pointer ${
                        timeBlockFilter === 'unscheduled'
                          ? `${activeTheme.cardBg} border-black dark:border-white shadow-xs font-bold`
                          : `${activeTheme.cardBorder} hover:border-black/30 dark:hover:border-white/30 opacity-70 hover:opacity-100`
                      }`}
                    >
                      <div className="flex items-center justify-between text-[11px] mb-0.5">
                        <span className="font-semibold flex items-center gap-1">
                          <Calendar className="w-3 h-3 opacity-60" /> Flexible
                        </span>
                        <span className="mono text-[10px] font-bold">
                          {timeBlockStats.unscheduled.completed}/{timeBlockStats.unscheduled.total}
                        </span>
                      </div>
                      <span className="text-[10px] opacity-60 block">Untimed</span>
                    </button>
                  </div>
                </div>

                {/* Category Filter Chips if active */}
                {categoryStats.length > 0 && (
                  <div className="flex items-center gap-1.5 overflow-x-auto pt-1 pb-0.5 text-xs">
                    <span className="mono text-[10px] opacity-60 flex-shrink-0">Filter Tag:</span>
                    <button
                      type="button"
                      onClick={() => setCategoryFilter('all')}
                      className={`px-2 py-0.5 rounded-full text-[10px] font-mono cursor-pointer flex-shrink-0 ${
                        categoryFilter === 'all'
                          ? `${activeTheme.accentBg} ${activeTheme.accentText} font-bold`
                          : 'border border-black/10 dark:border-white/10 opacity-70 hover:opacity-100'
                      }`}
                    >
                      All ({activeGoals.length})
                    </button>
                    {categoryStats.map((stat) => {
                      const isSelected = categoryFilter.toLowerCase() === stat.category.name.toLowerCase();
                      return (
                        <button
                          key={stat.category.id}
                          type="button"
                          onClick={() => setCategoryFilter(isSelected ? 'all' : stat.category.name)}
                          className={`px-2 py-0.5 rounded-full text-[10px] border cursor-pointer flex items-center gap-1 flex-shrink-0 ${
                            isSelected
                              ? `${stat.category.bgClass} ${stat.category.textClass} ${stat.category.borderClass} font-bold ring-1 ring-current`
                              : 'border-black/10 dark:border-white/10 opacity-70 hover:opacity-100'
                          }`}
                        >
                          <span>{stat.category.emoji}</span>
                          <span>{stat.category.name}</span>
                          <span className="opacity-60 text-[9px]">({stat.total})</span>
                        </button>
                      );
                    })}
                  </div>
                )}

                {/* Plan Shift & Exchange Actions Strip */}
                <div className="pt-2 border-t border-black/5 dark:border-white/5 flex items-center justify-between flex-wrap gap-2 text-xs">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <span className="mono text-[10px] opacity-60 flex items-center gap-1">
                      <ArrowRightLeft className="w-3 h-3 text-amber-500" />
                      <span>Shift Plan:</span>
                    </span>

                    {currentPlan === 'today' ? (
                      <button
                        type="button"
                        onClick={handleShiftAllTodayToTomorrow}
                        className="mono text-[10px] px-2.5 py-1 rounded-lg border border-black/15 dark:border-white/15 hover:bg-black/5 dark:hover:bg-white/5 flex items-center gap-1 cursor-pointer font-medium opacity-80 hover:opacity-100"
                        title="Move all current Today goals into Tomorrow"
                      >
                        <span>Shift All to Tomorrow</span>
                        <ArrowRight className="w-3 h-3" />
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={handleShiftAllTomorrowToToday}
                        className="mono text-[10px] px-2.5 py-1 rounded-lg border border-black/15 dark:border-white/15 hover:bg-black/5 dark:hover:bg-white/5 flex items-center gap-1 cursor-pointer font-medium opacity-80 hover:opacity-100"
                        title="Move all current Tomorrow goals into Today"
                      >
                        <span>Shift All to Today</span>
                        <ArrowRight className="w-3 h-3" />
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={handleSwapTodayAndTomorrow}
                      className="mono text-[10px] px-2.5 py-1 rounded-lg border border-black/15 dark:border-white/15 hover:bg-black/5 dark:hover:bg-white/5 flex items-center gap-1 cursor-pointer font-medium opacity-80 hover:opacity-100"
                      title="Swap Today and Tomorrow goals"
                    >
                      <ArrowRightLeft className="w-3 h-3" />
                      <span>Swap Days</span>
                    </button>
                  </div>

                  <div className="flex items-center gap-3 ml-auto">
                    <button
                      type="button"
                      onClick={() => setIsAnalyticsModalOpen(true)}
                      className="mono text-[10px] px-2.5 py-1 rounded-lg bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 border border-indigo-500/20 hover:bg-indigo-500/20 flex items-center gap-1.5 cursor-pointer font-bold transition-all"
                    >
                      <TrendingUp className="w-3 h-3" />
                      <span>Visualizer & Export Suite</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setCurrentPlan('streaks')}
                      className="mono text-[10px] opacity-70 hover:opacity-100 hover:underline cursor-pointer flex items-center gap-1"
                    >
                      <span>Habits & Streaks Hub</span>
                      <ArrowRight className="w-3 h-3" />
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* Carried-Over Notification Banner if any */}
            {currentPlan === 'today' && todayGoals.some((g) => g.isCarriedOver && !g.completed && !g.carryForwardConfirmed) && (
              <div className="p-3 rounded-xl border border-amber-500/40 bg-amber-500/[0.08] flex items-center justify-between gap-3 text-xs">
                <div className="flex items-center gap-2">
                  <span>⏳</span>
                  <span className="font-serif font-bold text-amber-950 dark:text-amber-200">
                    {todayGoals.filter((g) => g.isCarriedOver && !g.completed && !g.carryForwardConfirmed).length} incomplete goal(s) carried from yesterday
                  </span>
                </div>
                <div className="flex items-center gap-1.5 flex-shrink-0">
                  <button
                    type="button"
                    onClick={handleAcceptAllCarriedOver}
                    className="px-2.5 py-1 rounded-md bg-amber-500 hover:bg-amber-600 text-white text-[10px] font-mono font-bold cursor-pointer"
                  >
                    Continue All
                  </button>
                </div>
              </div>
            )}

            {/* (2) THE GOAL INPUT: Linear / Notion feel */}
            <form onSubmit={handleAddTopGoal} className="space-y-2">
              <div
                className={`p-3 rounded-xl border transition-all duration-200 ${
                  isInputFocused
                    ? 'border-black/30 dark:border-white/30 bg-black/[0.02] dark:bg-white/[0.03] shadow-xs'
                    : 'border-black/10 dark:border-white/10 bg-black/[0.01] dark:bg-white/[0.01]'
                }`}
              >
                <div className="flex items-center gap-2">
                  <Plus className="w-4 h-4 opacity-40 flex-shrink-0" />
                  <input
                    type="text"
                    value={newGoalInput}
                    onFocus={() => setIsInputFocused(true)}
                    onBlur={() => {
                      setTimeout(() => setIsInputFocused(false), 250);
                    }}
                    onChange={(e) => setNewGoalInput(e.target.value)}
                    placeholder={
                      currentPlan === 'today'
                        ? 'Add a goal for today... (Press Enter)'
                        : 'Add an objective for tomorrow... (Press Enter)'
                    }
                    className={`w-full bg-transparent border-none outline-hidden text-sm sm:text-base placeholder:text-neutral-400 dark:placeholder:text-neutral-500 ${activeTheme.textMain}`}
                  />
                  {selectedTimeSlot && (
                    <span className="mono text-[10px] px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-700 dark:text-amber-300 border border-amber-500/30 flex items-center gap-1 flex-shrink-0">
                      <Clock className="w-3 h-3" />
                      {selectedTimeSlot}
                      <button
                        type="button"
                        onClick={() => setSelectedTimeSlot(undefined)}
                        className="hover:text-rose-500 ml-0.5 cursor-pointer"
                      >
                        ✕
                      </button>
                    </span>
                  )}
                  {selectedCategory && (
                    <span className="text-[10px] px-2 py-0.5 rounded-full bg-indigo-500/15 text-indigo-700 dark:text-indigo-300 border border-indigo-500/30 flex items-center gap-1 flex-shrink-0">
                      {selectedCategory}
                      <button
                        type="button"
                        onClick={() => setSelectedCategory(undefined)}
                        className="hover:text-rose-500 ml-0.5 cursor-pointer"
                      >
                        ✕
                      </button>
                    </span>
                  )}
                </div>

                {/* (CATEGORIES): Soft pill-row that slides down only when input field is focused or category selected */}
                {(isInputFocused || selectedCategory) && (
                  <div className="mt-2.5 pt-2 border-t border-black/5 dark:border-white/5 flex items-center gap-1.5 overflow-x-auto pb-0.5 animate-in fade-in duration-200">
                    <span className="mono text-[9px] opacity-50 flex-shrink-0">Category:</span>
                    {DEFAULT_CATEGORIES.map((cat) => {
                      const isSelected = selectedCategory?.toLowerCase() === cat.name.toLowerCase();
                      return (
                        <button
                          key={cat.id}
                          type="button"
                          onMouseDown={(e) => e.preventDefault()}
                          onClick={() => {
                            setSelectedCategory((curr) => (curr?.toLowerCase() === cat.name.toLowerCase() ? undefined : cat.name));
                          }}
                          className={`text-[10px] px-2.5 py-0.5 rounded-full border transition-all cursor-pointer flex items-center gap-1 flex-shrink-0 ${
                            isSelected
                              ? `${cat.bgClass} ${cat.textClass} ${cat.borderClass} font-bold ring-1 ring-current`
                              : 'border-black/10 dark:border-white/10 opacity-70 hover:opacity-100 hover:border-black/30 dark:hover:border-white/30'
                          }`}
                        >
                          <span>{cat.emoji}</span>
                          <span>{cat.name}</span>
                        </button>
                      );
                    })}

                    <span className="mono text-[9px] opacity-30 mx-0.5 flex-shrink-0">|</span>

                    {/* Quick Time Picker Toggle */}
                    <button
                      type="button"
                      onMouseDown={(e) => e.preventDefault()}
                      onClick={() => setIsCustomTimePickerOpen(!isCustomTimePickerOpen)}
                      className={`mono text-[9px] px-2 py-0.5 rounded-full border transition-all cursor-pointer flex items-center gap-1 flex-shrink-0 ${
                        selectedTimeSlot
                          ? 'bg-amber-500/20 text-amber-700 dark:text-amber-300 border-amber-500/40 font-bold'
                          : 'border-black/10 dark:border-white/10 opacity-70 hover:opacity-100'
                      }`}
                    >
                      <Clock className="w-2.5 h-2.5" />
                      <span>{selectedTimeSlot || 'Time'}</span>
                    </button>
                  </div>
                )}
              </div>

              {/* Custom Time Picker Interactive Popover */}
              {isCustomTimePickerOpen && (
                <div className="z-30 pt-1">
                  <CustomTimePicker
                    initialValue={selectedTimeSlot}
                    onSave={(slot) => {
                      setSelectedTimeSlot(slot);
                      setIsCustomTimePickerOpen(false);
                    }}
                    onClose={() => setIsCustomTimePickerOpen(false)}
                    theme={activeTheme}
                    title="Choose Time for This Goal"
                  />
                </div>
              )}
            </form>

            {/* (3) THE GOAL LIST: Clean nested hierarchy */}
            <div className="space-y-1.5 pt-1">
              {filteredGoals.length === 0 ? (
                <div className="py-14 flex flex-col items-center justify-center text-center border border-dashed border-black/10 dark:border-white/10 rounded-2xl">
                  <p className="font-editorial text-lg italic opacity-50">
                    “The journey begins with a single priority.”
                  </p>
                  <p className="mono text-xs opacity-40 mt-1">
                    No goals planned yet
                  </p>
                </div>
              ) : (
                filteredGoals.map((node) => (
                  <GoalTreeNode
                    key={node.id}
                    node={node}
                    level={0}
                    theme={activeTheme}
                    currentPlan={currentPlan}
                    options={uiOptions}
                    onToggleComplete={handleToggleComplete}
                    onAddSubGoal={handleAddSubGoal}
                    onUpdateGoalTitle={handleUpdateTitle}
                    onUpdateTimeSlot={handleUpdateTimeSlot}
                    onUpdateCategory={handleUpdateCategory}
                    onReorderGoal={handleReorderGoal}
                    onMovePriority={handleMovePriority}
                    onDeleteGoal={handleDeleteGoal}
                    onMoveGoalToOtherDay={handleMoveGoalToOtherDay}
                    onConfirmCarryForward={handleConfirmCarryForward}
                    isAllExpanded={isAllExpanded}
                  />
                ))
              )}
            </div>

            {/* Subtle bottom action strip */}
            <div className="pt-4 border-t border-black/5 dark:border-white/5 flex justify-between items-center text-xs flex-wrap gap-2">
              <div className="flex items-center gap-2.5 flex-wrap">
                <span
                  id="btn-reset"
                  onClick={handleResetSampleData}
                  className="mono cursor-pointer opacity-40 hover:opacity-100 transition-opacity"
                >
                  Reset Sample
                </span>
                <span className="opacity-20">•</span>

                {currentPlan === 'today' ? (
                  <button
                    type="button"
                    onClick={handleShiftAllTodayToTomorrow}
                    className="mono cursor-pointer opacity-60 hover:opacity-100 hover:underline transition-opacity flex items-center gap-1"
                    title="Move all current Today goals to Tomorrow"
                  >
                    <span>Shift All to Tomorrow</span>
                    <ArrowRight className="w-3 h-3" />
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={handleShiftAllTomorrowToToday}
                    className="mono cursor-pointer opacity-60 hover:opacity-100 hover:underline transition-opacity flex items-center gap-1"
                    title="Move all current Tomorrow goals into Today"
                  >
                    <span>Shift All to Today</span>
                    <ArrowRight className="w-3 h-3" />
                  </button>
                )}

                <span className="opacity-20">•</span>

                <button
                  type="button"
                  onClick={handleSwapTodayAndTomorrow}
                  className="mono cursor-pointer opacity-60 hover:opacity-100 hover:underline transition-opacity flex items-center gap-1"
                  title="Swap Today & Tomorrow goals"
                >
                  <ArrowRightLeft className="w-3 h-3" />
                  <span>Swap Days</span>
                </button>
              </div>

              <div className="mono flex items-center gap-1">
                {(['all', 'active', 'completed'] as FilterStatus[]).map((f) => (
                  <span
                    key={f}
                    onClick={() => setFilterStatus(f)}
                    className={`tag cursor-pointer transition-all ${
                      filterStatus === f
                        ? `${activeTheme.accentBg} ${activeTheme.accentText} font-bold border-transparent`
                        : 'opacity-50 hover:opacity-100'
                    }`}
                  >
                    {f === 'completed' ? 'Complete' : f.charAt(0).toUpperCase() + f.slice(1)}
                  </span>
                ))}
              </div>
            </div>
          </div>
        </div>
        )}
      </main>

      {/* Editorial Footer */}
      <footer className="px-6 sm:px-12 lg:px-16 py-5 flex flex-col sm:flex-row justify-between items-center gap-3 border-t border-black/5 dark:border-white/5 bg-black/[0.02] dark:bg-white/[0.02]">
        <div className="flex items-center gap-4 flex-wrap">
          <span className="mono opacity-60">Local Storage Sync: Active</span>
          <span className="mono opacity-60">•</span>
          <button
            type="button"
            onClick={() => setIsReviewModalOpen(true)}
            className="mono text-xs text-indigo-600 dark:text-indigo-400 hover:underline cursor-pointer"
          >
            🌙 Night Review
          </button>
          <span className="mono opacity-60">•</span>
          <button
            type="button"
            onClick={() => setIsWeeklySummaryOpen(true)}
            className="mono text-xs text-emerald-600 dark:text-emerald-400 hover:underline cursor-pointer"
          >
            📊 7-Day Performance
          </button>
          <span className="mono opacity-60">•</span>
          <button
            type="button"
            onClick={() => {
              setAnalyticsInitialTab('analytics');
              setIsAnalyticsModalOpen(true);
            }}
            className="mono text-xs text-purple-600 dark:text-purple-400 font-bold hover:underline cursor-pointer flex items-center gap-1"
          >
            <TrendingUp className="w-3.5 h-3.5" />
            <span>Multi-Graph Visualizer</span>
          </button>
          <span className="mono opacity-60">•</span>
          <button
            type="button"
            onClick={() => {
              setAnalyticsInitialTab('milestones');
              setIsAnalyticsModalOpen(true);
            }}
            className="mono text-xs text-amber-600 dark:text-amber-400 font-bold hover:underline cursor-pointer flex items-center gap-1"
          >
            <Award className="w-3.5 h-3.5 text-amber-500" />
            <span>Milestones Trophy Vault</span>
          </button>
          <span className="mono opacity-60">•</span>
          <button
            type="button"
            onClick={() => {
              setAnalyticsInitialTab('fingerprint');
              setIsAnalyticsModalOpen(true);
            }}
            className="mono text-xs text-purple-600 dark:text-purple-400 font-bold hover:underline cursor-pointer flex items-center gap-1"
          >
            <Compass className="w-3.5 h-3.5 text-purple-500" />
            <span>24H Time Fingerprint</span>
          </button>
        </div>
        <span className="mono opacity-60">Theme: {activeTheme.name}</span>
      </footer>

      {/* Analytics & Multi-Graph Pro Suite & Milestones Vault Modal */}
      <AnalyticsModal
        isOpen={isAnalyticsModalOpen}
        onClose={() => setIsAnalyticsModalOpen(false)}
        theme={activeTheme}
        streakData={streakData}
        dailyHistory={dailyHistory}
        todayStats={todayStats}
        todayGoals={todayGoals}
        tomorrowGoals={tomorrowGoals}
        weeklyPlan={weeklyPlan}
        reflections={reflections}
        milestoneSnapshots={milestoneSnapshots}
        initialTab={analyticsInitialTab}
        onResetAllData={handleResetAllData}
        onManualSnapshot={handleManualSnapshot}
        onThemeChangeSnapshot={handleThemeChangeSnapshot}
      />

      {/* Real-time Milestone Auto-Snapshot Celebration Popup */}
      <MilestoneCelebrationModal
        snapshot={activeCelebrationMilestone}
        onClose={() => setActiveCelebrationMilestone(null)}
        onViewGallery={() => {
          setAnalyticsInitialTab('milestones');
          setIsAnalyticsModalOpen(true);
        }}
        onThemeChange={handleThemeChangeSnapshot}
      />

      {/* End-of-Day Review & Nightly Reflection Modal */}
      <EndOfDayReviewModal
        isOpen={isReviewModalOpen}
        onClose={() => setIsReviewModalOpen(false)}
        theme={activeTheme}
        todayStats={todayStats}
        todayGoals={todayGoals}
        streakData={streakData}
        reflections={reflections}
        onSaveReflection={handleSaveReflection}
      />

      {/* Weekly Summary View & 7-Day Analytics Modal */}
      <WeeklySummaryModal
        isOpen={isWeeklySummaryOpen}
        onClose={() => setIsWeeklySummaryOpen(false)}
        theme={activeTheme}
        completionHistory={computePast7DaysCompletion(dailyHistory, todayStats, weeklyPlan)}
        recurringIncompletes={findRecurringIncompleteGoals(todayGoals, tomorrowGoals, weeklyPlan)}
        streakData={streakData}
        onSendGoalToToday={handleFocusRecurringGoalToday}
        onBreakDownGoal={handleBreakDownRecurringGoal}
        onDeleteStalledGoal={handleDeleteStalledGoal}
        onOpenAnalytics={() => setIsAnalyticsModalOpen(true)}
      />

      {/* Display & Experience Options Modal */}
      <UIOptionsModal
        isOpen={isOptionsModalOpen}
        onClose={() => setIsOptionsModalOpen(false)}
        options={uiOptions}
        onChangeOptions={setUiOptions}
        theme={activeTheme}
        onResetDefaults={handleResetOptions}
        onSimulateDateRollover={handleSimulateDateRollover}
      />

      {/* Theme Studio Drawer */}
      <ThemeSidebar
        isOpen={isThemeSidebarOpen}
        onClose={() => setIsThemeSidebarOpen(false)}
        currentTheme={currentTheme}
        onSelectTheme={setCurrentTheme}
        activeConfig={activeTheme}
      />
    </div>
  );
}
