import React, { useState, useRef, useEffect, useMemo } from 'react';
import {
  TrendingUp,
  BarChart3,
  Calendar,
  Layers,
  PieChart,
  Activity,
  Flame,
  Trophy,
  Download,
  Share2,
  FileSpreadsheet,
  Palette,
  Check,
  X,
  Sparkles,
  ArrowUpRight,
  ArrowDownRight,
  Minus,
  Maximize2,
  Copy,
  Sliders,
  CheckCircle2,
  Info,
  RotateCcw,
  Trash2,
  AlertTriangle,
  Film,
  Compass,
  Clock
} from 'lucide-react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  Legend,
  Cell,
  PieChart as RePieChart,
  Pie,
  RadialBarChart,
  RadialBar
} from 'recharts';
import { toPng } from 'html-to-image';
import { GoalNode, StreakData, WeeklyPlan, DailyReflection } from '../types';
import { DailyHistoryRecord } from '../utils/reflectionUtils';
import { ThemeConfig } from '../utils/themeConfig';
import {
  TimeRangeType,
  GraphType,
  ExportThemeId,
  EXPORT_THEMES,
  buildAnalyticsDataset,
  computeAnalyticsMetrics,
  exportToCSV,
  AnalyticsDataPoint
} from '../utils/analyticsUtils';
import { MilestoneSnapshot } from '../utils/milestoneUtils';
import MilestonesGallery from './MilestonesGallery';
import AnimatedExportModal from './AnimatedExportModal';
import TimeFingerprintChart from './TimeFingerprintChart';
import {
  extractAllCompletionEvents,
  buildTimeFingerprintData,
  clearTimeFingerprintData,
  seedPresetRhythm,
  addManualCompletionHour
} from '../utils/timeFingerprintUtils';

interface AnalyticsModalProps {
  isOpen: boolean;
  onClose: () => void;
  theme: ThemeConfig;
  streakData: StreakData;
  dailyHistory: Record<string, DailyHistoryRecord>;
  todayStats: { total: number; completed: number; percentage: number };
  todayGoals?: GoalNode[];
  tomorrowGoals?: GoalNode[];
  weeklyPlan: WeeklyPlan;
  reflections?: DailyReflection[];
  milestoneSnapshots?: MilestoneSnapshot[];
  initialTab?: 'analytics' | 'recap' | 'milestones' | 'fingerprint';
  onResetAllData?: () => void;
  onManualSnapshot?: () => void;
  onThemeChangeSnapshot?: (snapshotId: string, newTheme: ExportThemeId) => void;
}

export default function AnalyticsModal({
  isOpen,
  onClose,
  theme,
  streakData,
  dailyHistory,
  todayStats,
  todayGoals = [],
  tomorrowGoals = [],
  weeklyPlan,
  reflections = [],
  milestoneSnapshots = [],
  initialTab = 'analytics',
  onResetAllData,
  onManualSnapshot,
  onThemeChangeSnapshot
}: AnalyticsModalProps) {
  // Navigation & View State
  const [activeTab, setActiveTab] = useState<'analytics' | 'recap' | 'milestones' | 'fingerprint'>(initialTab);
  const [graphType, setGraphType] = useState<GraphType>('area');
  const [timeRange, setTimeRange] = useState<TimeRangeType>('30d');
  const [isCompareMode, setIsCompareMode] = useState<boolean>(false);
  const [isGhostOverlay, setIsGhostOverlay] = useState<boolean>(true);
  const [exportThemeId, setExportThemeId] = useState<ExportThemeId>('spotify');
  const [includeBranding, setIncludeBranding] = useState<boolean>(true);
  const [exportAspect, setExportAspect] = useState<'square' | 'banner'>('square');
  const [isExporting, setIsExporting] = useState<boolean>(false);
  const [copiedNotification, setCopiedNotification] = useState<boolean>(false);
  const [showResetConfirm, setShowResetConfirm] = useState<boolean>(false);
  const [resetSuccessNotice, setResetSuccessNotice] = useState<boolean>(false);
  const [isAnimatedExportOpen, setIsAnimatedExportOpen] = useState<boolean>(false);
  const [animatedGraphTarget, setAnimatedGraphTarget] = useState<'area' | 'bar' | 'heatmap' | 'velocity'>('area');

  // Time Fingerprint Filters
  const [fingerprintTimeFilter, setFingerprintTimeFilter] = useState<'all' | '30d' | '7d' | 'today'>('all');
  const [fingerprintCategory, setFingerprintCategory] = useState<string>('all');

  useEffect(() => {
    if (isOpen && initialTab) {
      setActiveTab(initialTab);
    }
  }, [isOpen, initialTab]);

  // Custom Range Dates
  const [customStart, setCustomStart] = useState<string>(() => {
    const d = new Date();
    d.setDate(d.getDate() - 14);
    return d.toISOString().split('T')[0];
  });
  const [customEnd, setCustomEnd] = useState<string>(() => {
    return new Date().toISOString().split('T')[0];
  });

  // DOM Refs for image generation
  const chartExportRef = useRef<HTMLDivElement>(null);
  const recapExportRef = useRef<HTMLDivElement>(null);

  // Build current dataset
  const dataset = buildAnalyticsDataset(
    timeRange,
    dailyHistory,
    todayStats,
    isCompareMode,
    customStart,
    customEnd
  );

  // Compute metrics & comparisons
  const metrics = computeAnalyticsMetrics(dataset, streakData);
  const currentExportTheme = EXPORT_THEMES[exportThemeId];

  // Category distribution for radial/pie chart
  const categoryCountMap: Record<string, number> = {};
  dataset.forEach((p) => {
    categoryCountMap[p.topCategory] = (categoryCountMap[p.topCategory] || 0) + p.completedGoals;
  });
  const categoryData = Object.entries(categoryCountMap).map(([name, value]) => ({
    name,
    value
  }));
  const categoryColors = ['#10b981', '#3b82f6', '#8b5cf6', '#ec4899', '#f59e0b', '#06b6d4'];

  // Cumulative Velocity Dataset
  let runningTotal = 0;
  let runningCompareTotal = 0;
  const velocityDataset = dataset.map((p) => {
    runningTotal += p.completedGoals;
    if (p.compareCompletedGoals !== undefined) {
      runningCompareTotal += p.compareCompletedGoals;
    }
    return {
      ...p,
      cumulativeCompleted: runningTotal,
      cumulativeCompareCompleted: isCompareMode ? runningCompareTotal : undefined
    };
  });

  // Time Fingerprint Events & Aggregation
  const [fingerprintRev, setFingerprintRev] = useState<number>(0);

  const handleResetFingerprint = (mode: 'scratch' | 'preset', presetId?: string) => {
    if (mode === 'scratch') {
      clearTimeFingerprintData();
    } else if (presetId) {
      seedPresetRhythm(presetId as any);
    }
    setFingerprintRev((r) => r + 1);
  };

  const handleLogCompletionHour = (hour: number, category: string = 'General', title?: string) => {
    addManualCompletionHour(hour, category, title);
    setFingerprintRev((r) => r + 1);
  };

  const allFingerprintEvents = useMemo(() => {
    return extractAllCompletionEvents(todayGoals, tomorrowGoals, weeklyPlan, reflections);
  }, [todayGoals, tomorrowGoals, weeklyPlan, reflections, fingerprintRev]);

  const availableCategories = useMemo(() => {
    const cats = new Set<string>();
    allFingerprintEvents.forEach((e) => {
      if (e.category) cats.add(e.category);
    });
    return Array.from(cats);
  }, [allFingerprintEvents]);

  const fingerprintData = useMemo(() => {
    return buildTimeFingerprintData(allFingerprintEvents, fingerprintTimeFilter, fingerprintCategory);
  }, [allFingerprintEvents, fingerprintTimeFilter, fingerprintCategory]);

  // Export handlers
  const handleExportPNG = async (target: 'chart' | 'recap') => {
    const node = target === 'chart' ? chartExportRef.current : recapExportRef.current;
    if (!node) return;

    try {
      setIsExporting(true);
      const dataUrl = await toPng(node, {
        cacheBust: true,
        pixelRatio: 2.5,
        quality: 0.98
      });

      const link = document.createElement('a');
      link.download = `zumba-${target}-${timeRange}-${exportThemeId}-${new Date().toISOString().slice(0, 10)}.png`;
      link.href = dataUrl;
      link.click();
    } catch (err) {
      console.error('Failed to export PNG', err);
    } finally {
      setIsExporting(false);
    }
  };

  const handleExportCSV = () => {
    exportToCSV(dataset, `zumba-analytics-${timeRange}-${new Date().toISOString().slice(0, 10)}`);
  };

  const handleCopyRecapSummary = () => {
    const summary = `⚡ Zumba Goal Architecture Recap:
🔥 Current Streak: ${metrics.streak} days (Best: ${metrics.bestStreak}d)
🎯 Average Completion: ${metrics.avgRate}%
🏆 Quests Cleared: ${metrics.totalCompleted} tasks
⚡ Rank: ${metrics.rankTitle} (Level ${metrics.rankLevel})
🌟 Best Execution Day: ${metrics.bestDay.label} (${metrics.bestDay.rate}%)
#ZumbaPlanner #DeepWork #FocusArchitecture`;

    navigator.clipboard.writeText(summary);
    setCopiedNotification(true);
    setTimeout(() => setCopiedNotification(false), 2500);
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black/75 backdrop-blur-md z-50 flex items-center justify-center p-2 sm:p-4 animate-in fade-in overflow-y-auto">
      <div
        className={`w-full max-w-5xl rounded-2xl sm:rounded-3xl border p-4 sm:p-6 md:p-8 shadow-2xl my-auto space-y-6 animate-in zoom-in-95 max-h-[92vh] overflow-y-auto ${theme.cardBg} ${theme.cardBorder} ${theme.textMain}`}
      >
        {/* Top Header & Close */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-black/10 dark:border-white/10">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-gradient-to-tr from-indigo-600 via-violet-600 to-emerald-500 text-white flex items-center justify-center shadow-lg shadow-indigo-500/25">
              <TrendingUp className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="font-editorial text-2xl sm:text-3xl font-bold tracking-tight">
                  Analytics & Visualizer
                </h2>
                <span className="mono text-[10px] px-2.5 py-0.5 rounded-full bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 border border-indigo-500/20 font-bold uppercase tracking-wider">
                  Pro Suite
                </span>
              </div>
              <p className="mono text-xs opacity-60 mt-0.5">
                Multi-graph performance dynamics, comparative timeframes & share-ready export cards
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 self-end sm:self-center flex-wrap">
            {/* Reset All Data & Start From Scratch Button */}
            {onResetAllData && (
              <button
                type="button"
                onClick={() => setShowResetConfirm(true)}
                title="Reset all goals, streaks, and analytics to start from scratch"
                className="mono text-xs px-3 py-1.5 rounded-xl border border-rose-500/30 text-rose-600 dark:text-rose-400 bg-rose-500/5 hover:bg-rose-500/15 transition-all flex items-center gap-1.5 cursor-pointer font-medium shadow-xs"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Reset Data</span>
              </button>
            )}

            {/* CSV Export Button */}
            <button
              type="button"
              onClick={handleExportCSV}
              title="Download raw data for Notion / Excel / Spreadsheets"
              className="mono text-xs px-3 py-1.5 rounded-xl border border-black/10 dark:border-white/10 hover:bg-black/5 dark:hover:bg-white/5 transition-all flex items-center gap-1.5 cursor-pointer opacity-80 hover:opacity-100"
            >
              <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
              <span className="hidden sm:inline">Export CSV</span>
            </button>

            {/* Main Close Button */}
            <button
              type="button"
              onClick={onClose}
              className="p-2 rounded-xl opacity-60 hover:opacity-100 hover:bg-black/5 dark:hover:bg-white/5 cursor-pointer transition-all"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Reset Success Notice */}
        {resetSuccessNotice && (
          <div className="p-3.5 rounded-2xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-700 dark:text-emerald-300 mono text-xs flex items-center justify-between animate-in fade-in slide-in-from-top-2">
            <div className="flex items-center gap-2 font-semibold">
              <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
              <span>All goals, habits, streaks, and history logs have been reset to zero. You are now starting completely from scratch!</span>
            </div>
            <button
              type="button"
              onClick={() => setResetSuccessNotice(false)}
              className="opacity-70 hover:opacity-100 p-1 cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {/* Primary View Toggle: Analytics Explorer vs Recap Card vs Milestones Gallery */}
        <div className="flex items-center justify-between gap-3 flex-wrap border-b border-black/10 dark:border-white/10 pb-3">
          <div className="flex items-center gap-2 flex-wrap">
            <button
              type="button"
              onClick={() => setActiveTab('analytics')}
              className={`mono text-xs px-4 py-2 rounded-xl border transition-all flex items-center gap-2 cursor-pointer font-bold ${
                activeTab === 'analytics'
                  ? `${theme.accentBg} ${theme.accentText} border-transparent shadow-xs`
                  : 'border-black/10 dark:border-white/10 opacity-70 hover:opacity-100'
              }`}
            >
              <BarChart3 className="w-4 h-4" />
              <span>Multi-Graph Analytics</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('milestones')}
              className={`mono text-xs px-4 py-2 rounded-xl border transition-all flex items-center gap-2 cursor-pointer font-bold ${
                activeTab === 'milestones'
                  ? 'bg-gradient-to-r from-amber-500 to-orange-500 text-black border-transparent shadow-md shadow-amber-500/20'
                  : 'border-black/10 dark:border-white/10 opacity-70 hover:opacity-100 text-amber-600 dark:text-amber-400'
              }`}
            >
              <Trophy className="w-4 h-4" />
              <span>Milestones Gallery</span>
              {milestoneSnapshots.length > 0 && (
                <span className={`mono text-[10px] px-1.5 py-0.2 rounded-full font-bold ${activeTab === 'milestones' ? 'bg-black/25 text-black' : 'bg-amber-500/20 text-amber-700 dark:text-amber-300'}`}>
                  {milestoneSnapshots.length}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('recap')}
              className={`mono text-xs px-4 py-2 rounded-xl border transition-all flex items-center gap-2 cursor-pointer font-bold ${
                activeTab === 'recap'
                  ? 'bg-gradient-to-r from-emerald-600 to-teal-600 text-white border-transparent shadow-md shadow-emerald-500/20'
                  : 'border-black/10 dark:border-white/10 opacity-70 hover:opacity-100'
              }`}
            >
              <Sparkles className="w-4 h-4 text-amber-400" />
              <span>Spotify-Style Recap</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('fingerprint')}
              className={`mono text-xs px-4 py-2 rounded-xl border transition-all flex items-center gap-2 cursor-pointer font-bold ${
                activeTab === 'fingerprint'
                  ? 'bg-gradient-to-r from-purple-600 to-indigo-600 text-white border-transparent shadow-md shadow-purple-500/20'
                  : 'border-black/10 dark:border-white/10 opacity-70 hover:opacity-100 text-purple-600 dark:text-purple-300'
              }`}
            >
              <Compass className="w-4 h-4" />
              <span>Time Fingerprint</span>
              <span className={`mono text-[9px] px-1.5 py-0.2 rounded-full font-bold ${activeTab === 'fingerprint' ? 'bg-white/20 text-white' : 'bg-purple-500/20 text-purple-700 dark:text-purple-300'}`}>
                24H
              </span>
            </button>
          </div>

          {/* Quick Metrics Bar */}
          <div className="flex items-center gap-3 text-xs mono opacity-75">
            <span className="flex items-center gap-1">
              <Flame className="w-3.5 h-3.5 text-amber-500 fill-amber-500" />
              <b>{metrics.streak}d</b> streak
            </span>
            <span>•</span>
            <span>
              <b>{metrics.avgRate}%</b> avg rate
            </span>
            <span>•</span>
            <span>
              <b>{metrics.totalCompleted}</b> quests done
            </span>
          </div>
        </div>

        {activeTab === 'analytics' ? (
          /* =========================================================================
             1. MULTI-GRAPH ANALYTICS EXPLORER
             ========================================================================= */
          <div className="space-y-6">
            {/* Control Bar: Graph Types & Time Ranges */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-center bg-black/[0.02] dark:bg-white/[0.02] p-3.5 rounded-2xl border border-black/5 dark:border-white/5">
              {/* Feature 1: Multiple Graph Types Selector */}
              <div className="lg:col-span-6 space-y-1">
                <span className="mono text-[10px] uppercase opacity-50 block font-bold">
                  Graph Type Visualization
                </span>
                <div className="flex items-center gap-1.5 flex-wrap">
                  {[
                    { id: 'area', label: 'Area Curve', icon: Activity },
                    { id: 'bar', label: 'Bar Columns', icon: BarChart3 },
                    { id: 'heatmap', label: 'Activity Matrix', icon: Calendar },
                    { id: 'radial', label: 'Ring / Donut', icon: PieChart },
                    { id: 'velocity', label: 'Cumulative Velocity', icon: Layers }
                  ].map((g) => {
                    const Icon = g.icon;
                    const isActive = graphType === g.id;
                    return (
                      <button
                        key={g.id}
                        type="button"
                        onClick={() => setGraphType(g.id as GraphType)}
                        className={`mono text-xs px-2.5 py-1.5 rounded-lg border transition-all flex items-center gap-1.5 cursor-pointer ${
                          isActive
                            ? `${theme.accentBg} ${theme.accentText} border-transparent font-bold shadow-xs`
                            : 'border-black/10 dark:border-white/10 opacity-70 hover:opacity-100 bg-white/40 dark:bg-black/40'
                        }`}
                      >
                        <Icon className="w-3.5 h-3.5" />
                        <span>{g.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Feature 2: Flexible Time Ranges & Ghost Overlay */}
              <div className="lg:col-span-6 space-y-1">
                <div className="flex items-center justify-between flex-wrap gap-2">
                  <span className="mono text-[10px] uppercase opacity-50 block font-bold">
                    Timeframe Range
                  </span>
                  
                  <div className="flex items-center gap-2 flex-wrap">
                    {/* "Best Version of You" Ghost Overlay Toggle */}
                    <label className="flex items-center gap-1.5 cursor-pointer mono text-[11px] select-none text-amber-600 dark:text-amber-400 font-semibold px-2 py-0.5 rounded-lg bg-amber-500/10 border border-amber-500/25 hover:bg-amber-500/20 transition-all shadow-xs">
                      <input
                        type="checkbox"
                        checked={isGhostOverlay}
                        onChange={(e) => setIsGhostOverlay(e.target.checked)}
                        className="rounded accent-amber-500 cursor-pointer"
                      />
                      <span>🏎️ Ghost Record</span>
                    </label>

                    {/* Feature 6: Compare Mode Toggle */}
                    <label className="flex items-center gap-1.5 cursor-pointer mono text-[11px] select-none text-indigo-600 dark:text-indigo-400 font-semibold">
                      <input
                        type="checkbox"
                        checked={isCompareMode}
                        onChange={(e) => setIsCompareMode(e.target.checked)}
                        className="rounded accent-indigo-600 cursor-pointer"
                      />
                      <span>Compare</span>
                    </label>
                  </div>
                </div>

                <div className="flex items-center gap-1.5 flex-wrap">
                  {[
                    { id: '7d', label: '7 Days' },
                    { id: '30d', label: '30 Days' },
                    { id: '90d', label: '90 Days' },
                    { id: 'year', label: 'This Year' },
                    { id: 'all', label: 'All-Time' },
                    { id: 'custom', label: 'Custom' }
                  ].map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => setTimeRange(t.id as TimeRangeType)}
                      className={`mono text-xs px-2.5 py-1.5 rounded-lg border transition-all cursor-pointer ${
                        timeRange === t.id
                          ? `${theme.accentBg} ${theme.accentText} border-transparent font-bold shadow-xs`
                          : 'border-black/10 dark:border-white/10 opacity-70 hover:opacity-100 bg-white/40 dark:bg-black/40'
                      }`}
                    >
                      {t.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Custom Range Selector Sub-Bar (Visible when timeRange === 'custom') */}
            {timeRange === 'custom' && (
              <div className="p-3 bg-indigo-500/5 dark:bg-indigo-500/10 border border-indigo-500/20 rounded-xl flex items-center justify-between gap-4 flex-wrap text-xs mono animate-in fade-in">
                <span className="font-bold flex items-center gap-1.5 text-indigo-600 dark:text-indigo-400">
                  <Calendar className="w-3.5 h-3.5" />
                  Custom Date Range:
                </span>
                <div className="flex items-center gap-3">
                  <label className="flex items-center gap-1.5">
                    <span className="opacity-60">Start:</span>
                    <input
                      type="date"
                      value={customStart}
                      onChange={(e) => setCustomStart(e.target.value)}
                      className="px-2 py-1 rounded border border-black/15 dark:border-white/15 bg-white dark:bg-neutral-900"
                    />
                  </label>
                  <label className="flex items-center gap-1.5">
                    <span className="opacity-60">End:</span>
                    <input
                      type="date"
                      value={customEnd}
                      onChange={(e) => setCustomEnd(e.target.value)}
                      className="px-2 py-1 rounded border border-black/15 dark:border-white/15 bg-white dark:bg-neutral-900"
                    />
                  </label>
                </div>
              </div>
            )}

            {/* Ghost Racer Telemetry HUD (Visible when Ghost Overlay is ON) */}
            {isGhostOverlay && (
              <div className="p-3.5 rounded-xl border border-amber-500/35 bg-gradient-to-r from-amber-500/10 via-yellow-500/10 to-orange-500/10 flex items-center justify-between gap-4 flex-wrap animate-in fade-in">
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-amber-400 to-orange-500 text-black flex items-center justify-center text-sm font-bold shadow-md shadow-amber-500/20 shrink-0">
                    🏎️
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="mono text-xs font-bold block text-amber-900 dark:text-amber-200">
                        "Best Version of You" Ghost Overlay
                      </span>
                      <span className="mono text-[9px] px-1.5 py-0.2 rounded bg-amber-400/25 text-amber-800 dark:text-amber-300 font-bold uppercase tracking-wider">
                        Personal Best
                      </span>
                    </div>
                    <span className="mono text-[10px] opacity-75">
                      Faint dotted gold line represents your peak personal record pace ({metrics.ghostAvgRate}% execution target)
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-3 flex-wrap mono text-xs">
                  <div className="px-2.5 py-1 rounded-lg bg-white/70 dark:bg-black/50 border border-amber-500/20 flex items-center gap-1.5">
                    <span className="opacity-60">Record Delta:</span>
                    <span
                      className={`font-bold flex items-center gap-0.5 ${
                        metrics.ghostDeltaRate >= 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-amber-600 dark:text-amber-400'
                      }`}
                    >
                      {metrics.ghostDeltaRate >= 0 ? `+${metrics.ghostDeltaRate}%` : `${metrics.ghostDeltaRate}%`}
                    </span>
                  </div>

                  <div className="px-2.5 py-1 rounded-lg bg-white/70 dark:bg-black/50 border border-amber-500/20 flex items-center gap-1.5">
                    <span className="opacity-60">Quests vs Ghost:</span>
                    <span
                      className={`font-bold ${
                        metrics.ghostDeltaTasks >= 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-amber-600 dark:text-amber-400'
                      }`}
                    >
                      {metrics.ghostDeltaTasks >= 0 ? `+${metrics.ghostDeltaTasks}` : metrics.ghostDeltaTasks}
                    </span>
                  </div>

                  <div
                    className={`px-2.5 py-1 rounded-lg font-bold border ${
                      metrics.isAheadOfGhost
                        ? 'bg-emerald-500/20 text-emerald-700 dark:text-emerald-300 border-emerald-500/30'
                        : 'bg-amber-500/20 text-amber-700 dark:text-amber-300 border-amber-500/30'
                    }`}
                  >
                    {metrics.ghostPacingMessage}
                  </div>
                </div>
              </div>
            )}

            {/* Comparison Overview Pills (Visible when Compare Mode is ON) */}
            {isCompareMode && (
              <div className="p-3.5 rounded-xl border border-indigo-500/30 bg-gradient-to-r from-indigo-500/10 via-purple-500/10 to-pink-500/10 flex items-center justify-between gap-4 flex-wrap animate-in fade-in">
                <div className="flex items-center gap-2.5">
                  <div className="w-7 h-7 rounded-lg bg-indigo-600 text-white flex items-center justify-center text-xs font-bold shadow-xs">
                    VS
                  </div>
                  <div>
                    <span className="mono text-xs font-bold block">
                      Comparative Performance Analysis
                    </span>
                    <span className="mono text-[10px] opacity-70">
                      Solid line/bar = Current Window • Dashed cyan line/bar = Prior Window
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-3 flex-wrap mono text-xs">
                  <div className="px-2.5 py-1 rounded-lg bg-white/70 dark:bg-black/50 border border-black/5 flex items-center gap-1.5">
                    <span className="opacity-60">Rate Delta:</span>
                    <span
                      className={`font-bold flex items-center gap-0.5 ${
                        metrics.compareDeltaRate >= 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-500'
                      }`}
                    >
                      {metrics.compareDeltaRate >= 0 ? (
                        <ArrowUpRight className="w-3.5 h-3.5" />
                      ) : (
                        <ArrowDownRight className="w-3.5 h-3.5" />
                      )}
                      {metrics.compareDeltaRate >= 0 ? `+${metrics.compareDeltaRate}%` : `${metrics.compareDeltaRate}%`}
                    </span>
                  </div>

                  <div className="px-2.5 py-1 rounded-lg bg-white/70 dark:bg-black/50 border border-black/5 flex items-center gap-1.5">
                    <span className="opacity-60">Tasks Delta:</span>
                    <span
                      className={`font-bold ${
                        metrics.compareDeltaTasks >= 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-500'
                      }`}
                    >
                      {metrics.compareDeltaTasks >= 0 ? `+${metrics.compareDeltaTasks}` : metrics.compareDeltaTasks}
                    </span>
                  </div>

                  <div className="px-2.5 py-1 rounded-lg bg-indigo-500/20 text-indigo-700 dark:text-indigo-300 font-bold border border-indigo-500/30">
                    Status: {metrics.trendStatus === 'Improving' ? '🚀 Accelerating' : metrics.trendStatus === 'Declining' ? '⚠️ Slumping' : '⚡ Stable Momentum'}
                  </div>
                </div>
              </div>
            )}

            {/* Feature 3 & 4: Export Card Theme Selector & Controls */}
            <div className="flex items-center justify-between gap-4 flex-wrap pt-1 border-t border-black/5 dark:border-white/5">
              {/* Export Theme Swatches */}
              <div className="flex items-center gap-2 flex-wrap">
                <span className="mono text-xs opacity-60 flex items-center gap-1">
                  <Palette className="w-3.5 h-3.5" />
                  <span>Card Theme:</span>
                </span>
                {(Object.keys(EXPORT_THEMES) as ExportThemeId[]).map((tid) => {
                  const t = EXPORT_THEMES[tid];
                  const isSelected = exportThemeId === tid;
                  return (
                    <button
                      key={tid}
                      type="button"
                      onClick={() => setExportThemeId(tid)}
                      className={`mono text-[11px] px-2.5 py-1 rounded-lg border transition-all flex items-center gap-1.5 cursor-pointer ${
                        isSelected
                          ? 'border-indigo-500 ring-2 ring-indigo-500/30 font-bold bg-black/5 dark:bg-white/10'
                          : 'border-black/10 dark:border-white/10 opacity-70 hover:opacity-100'
                      }`}
                    >
                      <span
                        className="w-2.5 h-2.5 rounded-full"
                        style={{ backgroundColor: t.accentColor }}
                      />
                      <span>{t.name}</span>
                    </button>
                  );
                })}
              </div>

              {/* Branding & 1-Click PNG Download */}
              <div className="flex items-center gap-3 flex-wrap">
                <label className="flex items-center gap-1.5 cursor-pointer mono text-xs select-none opacity-80 hover:opacity-100">
                  <input
                    type="checkbox"
                    checked={includeBranding}
                    onChange={(e) => setIncludeBranding(e.target.checked)}
                    className="rounded accent-indigo-600 cursor-pointer"
                  />
                  <span>"zumba" Watermark</span>
                </label>

                <button
                  type="button"
                  onClick={() => {
                    const targetGraph = graphType === 'radial' ? 'area' : graphType;
                    setAnimatedGraphTarget(targetGraph);
                    setIsAnimatedExportOpen(true);
                  }}
                  className="mono text-xs px-3.5 py-1.5 rounded-xl bg-gradient-to-r from-purple-600 via-indigo-600 to-purple-700 hover:from-purple-500 hover:to-indigo-500 text-white font-bold cursor-pointer shadow-md shadow-purple-500/20 flex items-center gap-1.5 transition-all"
                  title="Export animated drawing video (MP4/WebM) or animated GIF"
                >
                  <Film className="w-3.5 h-3.5 text-purple-200" />
                  <span>Animated Video / GIF</span>
                </button>

                <button
                  type="button"
                  disabled={isExporting}
                  onClick={() => handleExportPNG('chart')}
                  className="mono text-xs px-3.5 py-1.5 rounded-xl bg-black text-white dark:bg-white dark:text-black font-bold hover:opacity-90 cursor-pointer shadow-sm flex items-center gap-1.5 transition-all disabled:opacity-50"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>{isExporting ? 'Rendering...' : 'Export Graph PNG'}</span>
                </button>
              </div>
            </div>

            {/* =========================================================================
                THE MAIN EXPORTABLE GRAPH CONTAINER (Canvas target for PNG export)
                ========================================================================= */}
            <div
              ref={chartExportRef}
              className="p-5 sm:p-7 rounded-2xl border transition-all relative overflow-hidden"
              style={{
                backgroundColor: currentExportTheme.cardBg,
                borderColor: currentExportTheme.borderColor,
                color: currentExportTheme.textColor,
                boxShadow: currentExportTheme.glowEffect
              }}
            >
              {/* Header inside the rendered chart */}
              <div className="flex items-start justify-between gap-4 pb-4 border-b mb-6" style={{ borderColor: currentExportTheme.borderColor }}>
                <div>
                  <div className="flex items-center gap-2">
                    <span
                      className="mono text-[11px] px-2.5 py-0.5 rounded-full uppercase tracking-wider font-bold"
                      style={{
                        backgroundColor: currentExportTheme.badgeBg,
                        color: currentExportTheme.accentColor
                      }}
                    >
                      Execution Performance
                    </span>
                    <span className="mono text-xs opacity-60">
                      • {timeRange === '7d' ? '7-Day Window' : timeRange === '30d' ? '30-Day Window' : timeRange === '90d' ? 'Quarterly (90d)' : timeRange === 'year' ? 'Yearly Overview' : 'Custom Timeline'}
                    </span>
                  </div>
                  <h3 className="font-editorial text-2xl sm:text-3xl font-bold mt-1 tracking-tight">
                    {graphType === 'area' && 'Daily Completion Rate Flow'}
                    {graphType === 'bar' && 'Goal Volume & Execution Depth'}
                    {graphType === 'heatmap' && 'Consistency & Activity Matrix'}
                    {graphType === 'radial' && 'Focus Distribution & Radial Metrics'}
                    {graphType === 'velocity' && 'Cumulative Execution Velocity'}
                  </h3>
                </div>

                {includeBranding && (
                  <div className="text-right flex-shrink-0">
                    <span className="font-editorial text-xl italic font-bold tracking-tight block">
                      zumba
                    </span>
                    <span className="mono text-[9px] opacity-60 block">
                      Goal Architecture
                    </span>
                  </div>
                )}
              </div>

              {/* RENDER GRAPH BASED ON GRAPH TYPE */}
              {graphType === 'area' && (
                <div className="h-[280px] sm:h-[340px] w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={dataset} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                      <defs>
                        <linearGradient id="areaGradient" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor={currentExportTheme.accentColor} stopOpacity={0.4} />
                          <stop offset="95%" stopColor={currentExportTheme.accentColor} stopOpacity={0.0} />
                        </linearGradient>
                        <linearGradient id="compareAreaGradient" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor={currentExportTheme.chartCompareColor} stopOpacity={0.2} />
                          <stop offset="95%" stopColor={currentExportTheme.chartCompareColor} stopOpacity={0.0} />
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" stroke={currentExportTheme.borderColor} opacity={0.4} vertical={false} />
                      <XAxis
                        dataKey="label"
                        stroke={currentExportTheme.subtextColor}
                        fontSize={10}
                        tickLine={false}
                        interval={dataset.length > 20 ? Math.floor(dataset.length / 8) : 0}
                      />
                      <YAxis
                        stroke={currentExportTheme.subtextColor}
                        fontSize={10}
                        tickLine={false}
                        domain={[0, 100]}
                        unit="%"
                      />
                      <Tooltip
                        contentStyle={{
                          backgroundColor: currentExportTheme.cardBg,
                          borderColor: currentExportTheme.borderColor,
                          borderRadius: '12px',
                          color: currentExportTheme.textColor,
                          fontSize: '12px',
                          fontFamily: 'monospace',
                          boxShadow: '0 10px 25px rgba(0,0,0,0.5)'
                        }}
                        formatter={(val: any, name?: any) => {
                          if (name === 'ghostCompletionRate' || name === '🏎️ Ghost Record Pace') {
                            return [`${val}% (Personal Record Pace)`, '🏎️ Ghost Benchmark'];
                          }
                          return [
                            `${val}%`,
                            name === 'completionRate' ? 'Current Period' : 'Prior Period'
                          ];
                        }}
                      />
                      {isCompareMode && (
                        <Area
                          type="monotone"
                          dataKey="compareCompletionRate"
                          stroke={currentExportTheme.chartCompareColor}
                          strokeWidth={2}
                          strokeDasharray="4 4"
                          fillOpacity={1}
                          fill="url(#compareAreaGradient)"
                          name="compareCompletionRate"
                        />
                      )}
                      {/* "Best Version of You" Ghost Overlay Curve */}
                      {isGhostOverlay && (
                        <Line
                          type="monotone"
                          dataKey="ghostCompletionRate"
                          stroke="#f59e0b"
                          strokeWidth={2}
                          strokeDasharray="4 4"
                          dot={{ r: 2.5, fill: '#fbbf24', stroke: '#78350f', strokeWidth: 1 }}
                          activeDot={{ r: 4, fill: '#fbbf24' }}
                          name="🏎️ Ghost Record Pace"
                        />
                      )}
                      <Area
                        type="monotone"
                        dataKey="completionRate"
                        stroke={currentExportTheme.chartLineColor}
                        strokeWidth={2.5}
                        fillOpacity={1}
                        fill="url(#areaGradient)"
                        name="completionRate"
                      />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              )}

              {graphType === 'bar' && (
                <div className="h-[280px] sm:h-[340px] w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={dataset} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke={currentExportTheme.borderColor} opacity={0.4} vertical={false} />
                      <XAxis
                        dataKey="label"
                        stroke={currentExportTheme.subtextColor}
                        fontSize={10}
                        tickLine={false}
                        interval={dataset.length > 20 ? Math.floor(dataset.length / 8) : 0}
                      />
                      <YAxis
                        stroke={currentExportTheme.subtextColor}
                        fontSize={10}
                        tickLine={false}
                      />
                      <Tooltip
                        contentStyle={{
                          backgroundColor: currentExportTheme.cardBg,
                          borderColor: currentExportTheme.borderColor,
                          borderRadius: '12px',
                          color: currentExportTheme.textColor,
                          fontSize: '12px',
                          fontFamily: 'monospace'
                        }}
                        formatter={(val: any, name?: any) => {
                          if (name === 'ghostCompletedGoals' || name === 'Ghost Record Pace') {
                            return [`${val} tasks`, '🏎️ Ghost Record Target'];
                          }
                          return [`${val} tasks`, name === 'completedGoals' ? 'Completed Goals' : 'Prior Period Completed'];
                        }}
                      />
                      {isGhostOverlay && (
                        <Bar
                          dataKey="ghostCompletedGoals"
                          name="Ghost Record Pace"
                          fill="#f59e0b"
                          opacity={0.35}
                          radius={[4, 4, 0, 0]}
                        />
                      )}
                      {isCompareMode && (
                        <Bar
                          dataKey="compareCompletedGoals"
                          name="Prior Completed"
                          fill={currentExportTheme.chartCompareColor}
                          opacity={0.5}
                          radius={[4, 4, 0, 0]}
                        />
                      )}
                      <Bar
                        dataKey="completedGoals"
                        name="Completed Goals"
                        fill={currentExportTheme.accentColor}
                        radius={[4, 4, 0, 0]}
                      />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              )}

              {graphType === 'heatmap' && (
                <div className="space-y-4 py-2">
                  <div className="grid grid-cols-7 sm:grid-cols-10 md:grid-cols-14 lg:grid-cols-20 gap-2">
                    {dataset.map((d, idx) => {
                      const rate = d.completionRate;
                      let bg = 'rgba(255,255,255,0.05)';
                      if (rate >= 90) bg = currentExportTheme.accentColor;
                      else if (rate >= 70) bg = `${currentExportTheme.accentColor}aa`;
                      else if (rate >= 40) bg = `${currentExportTheme.accentColor}55`;
                      else if (rate > 0) bg = `${currentExportTheme.accentColor}25`;

                      return (
                        <div
                          key={idx}
                          title={`${d.fullDateLabel}: ${d.completedGoals}/${d.totalGoals} goals (${d.completionRate}%)`}
                          className="aspect-square rounded-lg border border-white/5 flex flex-col items-center justify-center p-1 text-center transition-transform hover:scale-110 cursor-pointer"
                          style={{ backgroundColor: bg }}
                        >
                          <span className="mono text-[9px] font-bold opacity-80" style={{ color: rate >= 70 ? '#ffffff' : currentExportTheme.textColor }}>
                            {d.dayOfWeek.slice(0, 1)}
                          </span>
                          <span className="mono text-[8px] opacity-70" style={{ color: rate >= 70 ? '#ffffff' : currentExportTheme.subtextColor }}>
                            {d.date.slice(8)}
                          </span>
                        </div>
                      );
                    })}
                  </div>

                  <div className="flex items-center justify-between text-xs mono opacity-75 pt-3 border-t" style={{ borderColor: currentExportTheme.borderColor }}>
                    <span>Activity Intensity Matrix</span>
                    <div className="flex items-center gap-1.5">
                      <span className="text-[10px] opacity-60">0%</span>
                      <span className="w-3 h-3 rounded bg-white/10" />
                      <span className="w-3 h-3 rounded" style={{ backgroundColor: `${currentExportTheme.accentColor}40` }} />
                      <span className="w-3 h-3 rounded" style={{ backgroundColor: `${currentExportTheme.accentColor}80` }} />
                      <span className="w-3 h-3 rounded" style={{ backgroundColor: currentExportTheme.accentColor }} />
                      <span className="text-[10px] opacity-60">100%</span>
                    </div>
                  </div>
                </div>
              )}

              {graphType === 'radial' && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-center py-2">
                  <div className="h-[240px] w-full flex items-center justify-center">
                    <ResponsiveContainer width="100%" height="100%">
                      <RePieChart>
                        <Pie
                          data={categoryData}
                          cx="50%"
                          cy="50%"
                          innerRadius={60}
                          outerRadius={90}
                          paddingAngle={5}
                          dataKey="value"
                        >
                          {categoryData.map((_, index) => (
                            <Cell key={`cell-${index}`} fill={categoryColors[index % categoryColors.length]} />
                          ))}
                        </Pie>
                        <Tooltip
                          contentStyle={{
                            backgroundColor: currentExportTheme.cardBg,
                            borderColor: currentExportTheme.borderColor,
                            borderRadius: '12px',
                            color: currentExportTheme.textColor,
                            fontSize: '12px',
                            fontFamily: 'monospace'
                          }}
                        />
                      </RePieChart>
                    </ResponsiveContainer>
                  </div>

                  <div className="space-y-3">
                    <span className="mono text-xs uppercase font-bold tracking-wider opacity-60">
                      Category Execution Breakdown
                    </span>
                    <div className="space-y-2">
                      {categoryData.map((c, i) => (
                        <div key={c.name} className="flex items-center justify-between text-xs mono">
                          <div className="flex items-center gap-2">
                            <span
                              className="w-2.5 h-2.5 rounded-full"
                              style={{ backgroundColor: categoryColors[i % categoryColors.length] }}
                            />
                            <span>{c.name}</span>
                          </div>
                          <span className="font-bold opacity-80">{c.value} tasks</span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {graphType === 'velocity' && (
                <div className="h-[280px] sm:h-[340px] w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={velocityDataset} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke={currentExportTheme.borderColor} opacity={0.4} vertical={false} />
                      <XAxis
                        dataKey="label"
                        stroke={currentExportTheme.subtextColor}
                        fontSize={10}
                        tickLine={false}
                        interval={dataset.length > 20 ? Math.floor(dataset.length / 8) : 0}
                      />
                      <YAxis
                        stroke={currentExportTheme.subtextColor}
                        fontSize={10}
                        tickLine={false}
                      />
                      <Tooltip
                        contentStyle={{
                          backgroundColor: currentExportTheme.cardBg,
                          borderColor: currentExportTheme.borderColor,
                          borderRadius: '12px',
                          color: currentExportTheme.textColor,
                          fontSize: '12px',
                          fontFamily: 'monospace'
                        }}
                        formatter={(val: any, name?: any) => {
                          if (name === 'ghostCumulativeCompleted' || name === '🏎️ Ghost Record Velocity') {
                            return [`${val} total tasks`, '🏎️ Ghost Record Pace'];
                          }
                          return [`${val} total tasks`, name === 'cumulativeCompleted' ? 'Cumulative Cleared' : 'Prior Window Velocity'];
                        }}
                      />
                      {/* Ghost Cumulative Trajectory */}
                      {isGhostOverlay && (
                        <Line
                          type="monotone"
                          dataKey="ghostCumulativeCompleted"
                          name="🏎️ Ghost Record Velocity"
                          stroke="#f59e0b"
                          strokeDasharray="4 4"
                          strokeWidth={2.5}
                          dot={false}
                        />
                      )}
                      {isCompareMode && (
                        <Line
                          type="monotone"
                          dataKey="cumulativeCompareCompleted"
                          name="Prior Window Velocity"
                          stroke={currentExportTheme.chartCompareColor}
                          strokeDasharray="4 4"
                          strokeWidth={2}
                          dot={false}
                        />
                      )}
                      <Line
                        type="monotone"
                        dataKey="cumulativeCompleted"
                        name="Cumulative Cleared"
                        stroke={currentExportTheme.accentColor}
                        strokeWidth={3}
                        dot={{ r: 3, fill: currentExportTheme.accentColor }}
                      />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              )}

              {/* Bottom Card Footer Summary */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-5 mt-4 border-t" style={{ borderColor: currentExportTheme.borderColor }}>
                <div>
                  <span className="mono text-[10px] uppercase opacity-50 block">Success Rate</span>
                  <span className="font-editorial text-xl sm:text-2xl font-bold" style={{ color: currentExportTheme.accentColor }}>
                    {metrics.avgRate}%
                  </span>
                </div>
                <div>
                  <span className="mono text-[10px] uppercase opacity-50 block">Tasks Cleared</span>
                  <span className="font-editorial text-xl sm:text-2xl font-bold">
                    {metrics.totalCompleted} <span className="text-xs font-sans opacity-50">/ {metrics.totalPlanned}</span>
                  </span>
                </div>
                <div>
                  <span className="mono text-[10px] uppercase opacity-50 block">Best Peak Day</span>
                  <span className="font-editorial text-xl sm:text-2xl font-bold">
                    {metrics.bestDay.label}
                  </span>
                </div>
                <div>
                  <span className="mono text-[10px] uppercase opacity-50 block">Deep Work Est</span>
                  <span className="font-editorial text-xl sm:text-2xl font-bold">
                    {metrics.totalFocusHours} hrs
                  </span>
                </div>
              </div>
            </div>
          </div>
        ) : (
          /* =========================================================================
             2. SPOTIFY-STYLE RECAP CARD EXPORT VIEW
             ========================================================================= */
          <div className="space-y-6">
            <div className="flex items-center justify-between gap-4 flex-wrap">
              <div className="flex items-center gap-2">
                <span className="mono text-xs opacity-60">Card Theme:</span>
                {(Object.keys(EXPORT_THEMES) as ExportThemeId[]).map((tid) => {
                  const t = EXPORT_THEMES[tid];
                  const isSelected = exportThemeId === tid;
                  return (
                    <button
                      key={tid}
                      type="button"
                      onClick={() => setExportThemeId(tid)}
                      className={`mono text-[11px] px-2.5 py-1 rounded-lg border transition-all flex items-center gap-1.5 cursor-pointer ${
                        isSelected
                          ? 'border-indigo-500 ring-2 ring-indigo-500/30 font-bold bg-black/5 dark:bg-white/10'
                          : 'border-black/10 dark:border-white/10 opacity-70 hover:opacity-100'
                      }`}
                    >
                      <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: t.accentColor }} />
                      <span>{t.name}</span>
                    </button>
                  );
                })}
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleCopyRecapSummary}
                  className="mono text-xs px-3.5 py-1.5 rounded-xl border border-black/10 dark:border-white/10 hover:bg-black/5 dark:hover:bg-white/5 transition-all flex items-center gap-1.5 cursor-pointer"
                >
                  {copiedNotification ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-emerald-500" />
                      <span className="text-emerald-600 font-bold">Copied text!</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" />
                      <span>Copy Summary</span>
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setAnimatedGraphTarget('area');
                    setIsAnimatedExportOpen(true);
                  }}
                  className="mono text-xs px-3.5 py-1.5 rounded-xl bg-gradient-to-r from-purple-600 via-indigo-600 to-purple-700 hover:from-purple-500 hover:to-indigo-500 text-white font-bold cursor-pointer shadow-md shadow-purple-500/20 flex items-center gap-1.5 transition-all"
                  title="Export animated drawing video (MP4/WebM) or animated GIF"
                >
                  <Film className="w-3.5 h-3.5 text-purple-200" />
                  <span>Animated Story (Video/GIF)</span>
                </button>

                <button
                  type="button"
                  disabled={isExporting}
                  onClick={() => handleExportPNG('recap')}
                  className="mono text-xs px-4 py-1.5 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 text-white font-bold hover:opacity-90 cursor-pointer shadow-md shadow-emerald-500/20 flex items-center gap-1.5 transition-all disabled:opacity-50"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>{isExporting ? 'Generating Image...' : 'Download Recap Card (PNG)'}</span>
                </button>
              </div>
            </div>

            {/* THE SPOTIFY WRAPPED RECAP CARD */}
            <div className="flex justify-center py-2">
              <div
                ref={recapExportRef}
                className="w-full max-w-[480px] rounded-3xl p-7 sm:p-8 relative overflow-hidden shadow-2xl space-y-6"
                style={{
                  backgroundColor: currentExportTheme.cardBg,
                  color: currentExportTheme.textColor,
                  border: `1.5px solid ${currentExportTheme.borderColor}`,
                  boxShadow: currentExportTheme.glowEffect
                }}
              >
                {/* Background decorative radiant blur */}
                <div
                  className="absolute -top-24 -right-24 w-60 h-60 rounded-full blur-3xl pointer-events-none opacity-25"
                  style={{ backgroundColor: currentExportTheme.accentColor }}
                />
                <div
                  className="absolute -bottom-24 -left-24 w-60 h-60 rounded-full blur-3xl pointer-events-none opacity-20"
                  style={{ backgroundColor: currentExportTheme.accentSecondary }}
                />

                {/* Card Top Branding & Timeframe */}
                <div className="relative z-10 flex items-center justify-between border-b pb-4" style={{ borderColor: currentExportTheme.borderColor }}>
                  <div>
                    <span className="mono text-[10px] tracking-widest uppercase font-bold opacity-60 block">
                      Execution Wrapped
                    </span>
                    <h4 className="font-editorial text-2xl font-bold tracking-tight mt-0.5">
                      Strategic Performance
                    </h4>
                  </div>
                  <div className="text-right">
                    <span className="font-editorial text-2xl font-bold italic block" style={{ color: currentExportTheme.accentColor }}>
                      zumba
                    </span>
                    <span className="mono text-[9px] opacity-60 block">
                      ARCHETYPE {new Date().getFullYear()}
                    </span>
                  </div>
                </div>

                {/* Focus Rank & Level Hero Banner */}
                <div
                  className="relative z-10 p-4 rounded-2xl border flex items-center justify-between gap-3"
                  style={{
                    backgroundColor: currentExportTheme.badgeBg,
                    borderColor: currentExportTheme.borderColor
                  }}
                >
                  <div className="flex items-center gap-3">
                    <div
                      className="w-12 h-12 rounded-2xl flex items-center justify-center text-white shadow-md"
                      style={{ backgroundColor: currentExportTheme.accentColor }}
                    >
                      <Trophy className="w-6 h-6" />
                    </div>
                    <div>
                      <span className="mono text-[10px] uppercase opacity-70 block font-bold">
                        Productivity Archetype
                      </span>
                      <span className="font-editorial text-xl font-bold block leading-tight">
                        {metrics.rankTitle}
                      </span>
                      <span className="mono text-[10px] opacity-60">Level {metrics.rankLevel} Strategic Master</span>
                    </div>
                  </div>
                  <div className="text-right flex-shrink-0">
                    <span className="mono text-2xl font-bold block" style={{ color: currentExportTheme.accentColor }}>
                      {metrics.avgRate}%
                    </span>
                    <span className="mono text-[9px] opacity-60">Efficiency</span>
                  </div>
                </div>

                {/* Grid of Key Performance Highlights */}
                <div className="relative z-10 grid grid-cols-2 gap-3">
                  {/* Streak Card */}
                  <div
                    className="p-4 rounded-2xl border"
                    style={{
                      backgroundColor: 'rgba(255,255,255,0.03)',
                      borderColor: currentExportTheme.borderColor
                    }}
                  >
                    <div className="flex items-center gap-1.5 opacity-60 mono text-[10px] uppercase font-bold mb-1">
                      <Flame className="w-3.5 h-3.5 text-amber-500 fill-amber-500" />
                      <span>Streak Power</span>
                    </div>
                    <div className="font-editorial text-3xl font-bold text-amber-500">
                      {metrics.streak} <span className="text-sm font-sans opacity-70">days</span>
                    </div>
                    <span className="mono text-[10px] opacity-60">All-time peak: {metrics.bestStreak}d</span>
                  </div>

                  {/* Quests Cleared */}
                  <div
                    className="p-4 rounded-2xl border"
                    style={{
                      backgroundColor: 'rgba(255,255,255,0.03)',
                      borderColor: currentExportTheme.borderColor
                    }}
                  >
                    <div className="flex items-center gap-1.5 opacity-60 mono text-[10px] uppercase font-bold mb-1">
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />
                      <span>Quests Executed</span>
                    </div>
                    <div className="font-editorial text-3xl font-bold" style={{ color: currentExportTheme.accentColor }}>
                      {metrics.totalCompleted}
                    </div>
                    <span className="mono text-[10px] opacity-60">of {metrics.totalPlanned} objectives</span>
                  </div>

                  {/* Peak Execution Day */}
                  <div
                    className="p-4 rounded-2xl border"
                    style={{
                      backgroundColor: 'rgba(255,255,255,0.03)',
                      borderColor: currentExportTheme.borderColor
                    }}
                  >
                    <div className="flex items-center gap-1.5 opacity-60 mono text-[10px] uppercase font-bold mb-1">
                      <Sparkles className="w-3.5 h-3.5 text-indigo-400" />
                      <span>Peak Flow Day</span>
                    </div>
                    <div className="font-editorial text-2xl font-bold">
                      {metrics.bestDay.label}
                    </div>
                    <span className="mono text-[10px] opacity-60">{metrics.bestDay.rate}% completion rate</span>
                  </div>

                  {/* Deep Work Hours */}
                  <div
                    className="p-4 rounded-2xl border"
                    style={{
                      backgroundColor: 'rgba(255,255,255,0.03)',
                      borderColor: currentExportTheme.borderColor
                    }}
                  >
                    <div className="flex items-center gap-1.5 opacity-60 mono text-[10px] uppercase font-bold mb-1">
                      <Activity className="w-3.5 h-3.5 text-cyan-400" />
                      <span>Deep Focus Est.</span>
                    </div>
                    <div className="font-editorial text-2xl font-bold">
                      {metrics.totalFocusHours} <span className="text-xs font-sans opacity-70">hrs</span>
                    </div>
                    <span className="mono text-[10px] opacity-60">High-leverage time</span>
                  </div>
                </div>

                {/* Bottom Watermark / Quote */}
                <div
                  className="relative z-10 pt-3 border-t flex items-center justify-between text-[10px] mono opacity-60"
                  style={{ borderColor: currentExportTheme.borderColor }}
                >
                  <span>Generated with Zumba Goal Engine</span>
                  <span>{new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}</span>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* VIEW 3: MILESTONE AUTO-SNAPSHOTS GALLERY */}
        {activeTab === 'milestones' && (
          <MilestonesGallery
            theme={theme}
            streakData={streakData}
            dailyHistory={dailyHistory}
            todayStats={todayStats}
            reflections={reflections}
            snapshots={milestoneSnapshots}
            onManualSnapshot={onManualSnapshot}
            onThemeChange={onThemeChangeSnapshot}
          />
        )}

        {/* VIEW 4: 24-HOUR TIME-OF-DAY CIRCADIAN FINGERPRINT */}
        {activeTab === 'fingerprint' && (
          <TimeFingerprintChart
            data={fingerprintData}
            timeFilter={fingerprintTimeFilter}
            onChangeTimeFilter={setFingerprintTimeFilter}
            selectedCategory={fingerprintCategory}
            onChangeCategory={setFingerprintCategory}
            availableCategories={availableCategories}
            theme={theme}
            onResetData={handleResetFingerprint}
            onLogCompletionHour={handleLogCompletionHour}
            onOpenAnimatedExport={(graph) => {
              setAnimatedGraphTarget(graph);
              setIsAnimatedExportOpen(true);
            }}
          />
        )}
        {/* Confirmation Modal for Resetting All Data */}
        {showResetConfirm && (
          <div className="fixed inset-0 z-70 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 animate-in fade-in">
            <div className="w-full max-w-md rounded-2xl border border-rose-500/30 bg-neutral-900 text-neutral-100 p-6 shadow-2xl space-y-4 animate-in zoom-in-95">
              <div className="flex items-center gap-3 text-rose-500">
                <div className="w-10 h-10 rounded-xl bg-rose-500/15 border border-rose-500/30 flex items-center justify-center shrink-0">
                  <AlertTriangle className="w-5 h-5 text-rose-500" />
                </div>
                <div>
                  <h3 className="text-base font-bold font-editorial tracking-tight text-white">Reset All Data?</h3>
                  <p className="mono text-[11px] text-rose-400 font-semibold">Start completely from scratch</p>
                </div>
              </div>

              <p className="text-xs text-neutral-300 leading-relaxed">
                This action will wipe all your <strong>Today & Tomorrow tasks</strong>, <strong>Weekly Plan</strong>, <strong>Habit Streaks</strong>, <strong>Reflection Logs</strong>, and <strong>Analytics History</strong> back to zero.
              </p>

              <div className="p-3 rounded-xl bg-rose-950/40 border border-rose-800/40 text-[11px] mono text-rose-200/90 flex items-center gap-2">
                <RotateCcw className="w-3.5 h-3.5 shrink-0 text-rose-400" />
                <span>Your canvas, graphs, and counters will be reset to a clean slate.</span>
              </div>

              <div className="flex items-center justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setShowResetConfirm(false)}
                  className="px-4 py-2 rounded-xl text-xs mono font-medium border border-white/10 hover:bg-white/5 cursor-pointer text-neutral-300 transition-all"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onResetAllData?.();
                    setShowResetConfirm(false);
                    setResetSuccessNotice(true);
                    setTimeout(() => setResetSuccessNotice(false), 4000);
                  }}
                  className="px-4 py-2 rounded-xl text-xs mono font-bold bg-rose-600 hover:bg-rose-500 text-white flex items-center gap-1.5 cursor-pointer transition-all shadow-lg shadow-rose-900/30"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Yes, Reset & Start Fresh</span>
                </button>
              </div>
            </div>
          </div>
        )}
        {/* Animated Video & GIF Exporter Modal */}
        <AnimatedExportModal
          isOpen={isAnimatedExportOpen}
          onClose={() => setIsAnimatedExportOpen(false)}
          dataset={dataset}
          initialGraphType={animatedGraphTarget}
          theme={theme}
          streak={metrics.streak}
          avgCompletionRate={metrics.avgRate}
          totalCompleted={metrics.totalCompleted}
          totalPlanned={metrics.totalPlanned}
          rankTitle={metrics.rankTitle}
        />
      </div>
    </div>
  );
}
