export type KanbanStatus = 'todo' | 'in_progress' | 'done';

export interface GoalNode {
  id: string;
  title: string;
  completed: boolean;
  children: GoalNode[];
  createdAt: number;
  completedAt?: number; // Timestamp when goal was checked off
  date?: string; // Explicit local date formatted as YYYY-MM-DD (user local timezone)
  status?: KanbanStatus; // Kanban workflow status
  timeSlot?: string; // Estimated time slot for time-blocking (e.g. "9-10 AM: DSA", "14:00 - 15:30")
  category?: string; // e.g. "Study", "Health", "Personal", "Work", "Finance", "Creative"
  priority?: number; // Optional priority ranking
  isCarriedOver?: boolean; // True if goal was rolled/carried forward from a previous day
  carriedOverFrom?: string; // e.g. YYYY-MM-DD or "yesterday"
  carryForwardConfirmed?: boolean; // Whether user has reviewed/confirmed continuing this goal
  carryOverCount?: number; // How many days/times this goal was carried forward
}

export type DropPosition = 'before' | 'after' | 'inside';

export interface CategoryDefinition {
  id: string;
  name: string;
  emoji: string;
  colorName: string;
  bgClass: string;
  textClass: string;
  borderClass: string;
  dotClass: string;
}

export type ThemeMode = 'dark' | 'bright';

export type DarkThemeType = 'coffee' | 'rage' | 'space' | 'emerald' | 'slate';
export type BrightThemeType = 'editorial' | 'latte' | 'sunbeam' | 'nordic' | 'sage' | 'sunset';

export type ThemeType = DarkThemeType | BrightThemeType;

export type PlanDay = 'today' | 'tomorrow' | 'week' | 'streaks';

export type WeekDay = 'mon' | 'tue' | 'wed' | 'thu' | 'fri' | 'sat' | 'sun';

export type WeeklyPlan = Record<WeekDay, GoalNode[]>;

export type FilterStatus = 'all' | 'active' | 'completed';

export interface DayStats {
  total: number;
  completed: number;
  percentage: number;
  topLevelTotal: number;
  topLevelCompleted: number;
}

export interface StreakData {
  currentStreak: number;
  bestStreak: number;
  lastCompletedDate?: string; // YYYY-MM-DD
  history: Record<string, boolean>; // date -> completedAll
}

export interface DailyReflection {
  id: string;
  date: string; // YYYY-MM-DD
  completionPercentage: number;
  completedCount: number;
  totalCount: number;
  mood: 'great' | 'good' | 'mixed' | 'tough';
  whatWentWell: string;
  whatToDoBetterTomorrow: string;
  tomorrowPriority?: string;
  timestamp: number;
}

export interface DayCompletionRecord {
  date: string; // YYYY-MM-DD
  dayLabel: string; // "Mon", "Tue", etc.
  dayNumber: number;
  monthLabel: string;
  completionRate: number; // 0 to 100
  completedGoals: number;
  totalGoals: number;
  isToday: boolean;
}

export interface IncompleteGoalSummary {
  id: string;
  title: string;
  timeSlot?: string;
  daysStalled: number;
  source: 'today' | 'tomorrow' | 'weekly';
  subGoalCount: number;
  subGoalsCompleted: number;
}

export type LayoutDensity = 'comfortable' | 'compact';
export type CardStyle = 'glass' | 'minimal' | 'elevated';
export type ProgressStyle = 'bar' | 'ring' | 'compact';
export type BranchStyle = 'line' | 'stepped' | 'dots';

export interface UIOptions {
  density: LayoutDensity;
  cardStyle: CardStyle;
  progressStyle: ProgressStyle;
  branchStyle: BranchStyle;
  focusMode: boolean; // Dims completed items to focus on active priorities
  celebrations: boolean; // Sparkle particles on goal completion
  showStatsBanner: boolean;
  showSubGoalCounters: boolean;
}
