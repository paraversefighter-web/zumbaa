import React, { useState } from 'react';
import {
  CalendarDays,
  Plus,
  ArrowRight,
  Sun,
  Moon,
  CheckCircle2,
  ListTodo,
  Grid,
  Columns,
  Maximize2,
  Minimize2,
  Sparkles,
  Clock,
  X
} from 'lucide-react';
import {
  WeeklyPlan,
  WeekDay,
  GoalNode,
  FilterStatus,
  UIOptions,
  DropPosition
} from '../types';
import { ThemeConfig } from '../utils/themeConfig';
import {
  WEEK_DAYS,
  calculateTreeStats,
  calculateWeeklyAggregateStats,
  addGoalToTree,
  updateGoalInTree,
  toggleCompleteInTree,
  deleteGoalFromTree,
  reorderGoalInTree,
  moveGoalPriority
} from '../utils/treeUtils';
import { parseTimeAndTitle } from '../utils/timeBlockUtils';
import { parseCategoryAndTitle } from '../utils/categoryUtils';
import GoalTreeNode from './GoalTreeNode';
import CustomTimePicker from './CustomTimePicker';

interface WeeklyPlannerProps {
  weeklyPlan: WeeklyPlan;
  setWeeklyPlan: React.Dispatch<React.SetStateAction<WeeklyPlan>>;
  theme: ThemeConfig;
  options: UIOptions;
  filterStatus: FilterStatus;
  onFilterChange: (status: FilterStatus) => void;
  onSendGoalToToday: (goal: GoalNode) => void;
  onSendGoalToTomorrow: (goal: GoalNode) => void;
}

export default function WeeklyPlanner({
  weeklyPlan,
  setWeeklyPlan,
  theme,
  options,
  filterStatus,
  onFilterChange,
  onSendGoalToToday,
  onSendGoalToTomorrow
}: WeeklyPlannerProps) {
  const [selectedDay, setSelectedDay] = useState<WeekDay>('mon');
  const [viewMode, setViewMode] = useState<'grid' | 'focused'>('grid');
  const [newGoalTitles, setNewGoalTitles] = useState<Record<WeekDay, string>>({
    mon: '',
    tue: '',
    wed: '',
    thu: '',
    fri: '',
    sat: '',
    sun: ''
  });
  const [isAllExpanded, setIsAllExpanded] = useState<boolean>(true);
  const [feedbackToast, setFeedbackToast] = useState<string | null>(null);

  const aggregateStats = calculateWeeklyAggregateStats(weeklyPlan);

  const showToast = (msg: string) => {
    setFeedbackToast(msg);
    setTimeout(() => setFeedbackToast(null), 3000);
  };

  // Node actions for a given day
  const handleAddGoalToDay = (day: WeekDay, e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const rawTitle = newGoalTitles[day]?.trim();
    if (!rawTitle) return;

    const { title: parsedCategoryTitle, category: parsedCat } = parseCategoryAndTitle(rawTitle);
    const { title: parsedTitle, timeSlot: parsedTime } = parseTimeAndTitle(parsedCategoryTitle);

    const newGoal: GoalNode = {
      id: `goal-wk-${day}-${Date.now()}-${Math.random().toString(36).substr(2, 4)}`,
      title: parsedTitle || parsedCategoryTitle || rawTitle,
      timeSlot: parsedTime,
      category: parsedCat,
      completed: false,
      children: [],
      createdAt: Date.now()
    };

    setWeeklyPlan((prev) => ({
      ...prev,
      [day]: addGoalToTree(prev[day] || [], null, newGoal)
    }));

    setNewGoalTitles((prev) => ({ ...prev, [day]: '' }));
  };

  const handleAddSubGoal = (day: WeekDay, parentId: string, title: string, timeSlot?: string) => {
    const { title: parsedCategoryTitle, category: parsedCat } = parseCategoryAndTitle(title);
    const { title: parsedTitle, timeSlot: parsedTime } = parseTimeAndTitle(parsedCategoryTitle);
    const newSubGoal: GoalNode = {
      id: `goal-wk-${day}-${Date.now()}-${Math.random().toString(36).substr(2, 4)}`,
      title: parsedTitle || parsedCategoryTitle || title,
      timeSlot: timeSlot || parsedTime,
      category: parsedCat,
      completed: false,
      children: [],
      createdAt: Date.now()
    };

    setWeeklyPlan((prev) => ({
      ...prev,
      [day]: addGoalToTree(prev[day] || [], parentId, newSubGoal)
    }));
  };

  const handleToggleComplete = (day: WeekDay, id: string) => {
    setWeeklyPlan((prev) => ({
      ...prev,
      [day]: toggleCompleteInTree(prev[day] || [], id)
    }));
  };

  const handleUpdateTitle = (day: WeekDay, id: string, newTitle: string) => {
    setWeeklyPlan((prev) => ({
      ...prev,
      [day]: updateGoalInTree(prev[day] || [], id, { title: newTitle })
    }));
  };

  const handleUpdateTimeSlot = (day: WeekDay, id: string, timeSlot?: string) => {
    setWeeklyPlan((prev) => ({
      ...prev,
      [day]: updateGoalInTree(prev[day] || [], id, { timeSlot })
    }));
  };

  const handleUpdateCategory = (day: WeekDay, id: string, category?: string) => {
    setWeeklyPlan((prev) => ({
      ...prev,
      [day]: updateGoalInTree(prev[day] || [], id, { category })
    }));
  };

  const handleReorderGoal = (day: WeekDay, sourceId: string, targetId: string, position: DropPosition) => {
    setWeeklyPlan((prev) => ({
      ...prev,
      [day]: reorderGoalInTree(prev[day] || [], sourceId, targetId, position)
    }));
    showToast('Reordered priority!');
  };

  const handleMovePriority = (day: WeekDay, id: string, direction: 'up' | 'down') => {
    setWeeklyPlan((prev) => ({
      ...prev,
      [day]: moveGoalPriority(prev[day] || [], id, direction)
    }));
  };

  const handleDeleteGoal = (day: WeekDay, id: string) => {
    setWeeklyPlan((prev) => ({
      ...prev,
      [day]: deleteGoalFromTree(prev[day] || [], id)
    }));
  };

  const handleMoveGoalBetweenDays = (fromDay: WeekDay, goalId: string) => {
    // Find goal in fromDay
    let extracted: GoalNode | null = null;
    function extract(nodes: GoalNode[]): GoalNode[] {
      const res: GoalNode[] = [];
      for (const n of nodes) {
        if (n.id === goalId) {
          extracted = n;
        } else {
          res.push({
            ...n,
            children: n.children ? extract(n.children) : []
          });
        }
      }
      return res;
    }

    const updatedSource = extract(weeklyPlan[fromDay] || []);
    if (!extracted) return;

    // Send to next day or to today
    onSendGoalToToday(extracted);
    setWeeklyPlan((prev) => ({
      ...prev,
      [fromDay]: updatedSource
    }));
    showToast(`Transferred goal to Today's Plan!`);
  };

  // Filter goals
  const filterNodes = (nodes: GoalNode[]) => {
    return nodes.filter((n) => {
      if (filterStatus === 'active') return !n.completed;
      if (filterStatus === 'completed') return n.completed;
      return true;
    });
  };

  return (
    <div className="space-y-6">
      {/* Toast */}
      {feedbackToast && (
        <div
          className={`p-3 rounded-xl border flex items-center gap-2 text-xs font-semibold shadow-lg animate-in fade-in slide-in-from-top-2 ${theme.cardBg} ${theme.cardBorder} text-emerald-400`}
        >
          <CheckCircle2 className="w-4 h-4" />
          <span>{feedbackToast}</span>
        </div>
      )}

      {/* Weekly Progress Banner */}
      <div
        className={`p-4 sm:p-5 rounded-2xl border transition-all ${theme.cardBg} ${theme.cardBorder} shadow-lg space-y-4`}
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <CalendarDays className="w-5 h-5 text-indigo-400" />
              <h2 className={`text-base font-bold ${theme.textMain}`}>
                Weekly Roadmap & Master Planning
              </h2>
              <span
                className={`px-2 py-0.5 rounded-full text-[11px] font-mono font-bold ${theme.badgeBg} ${theme.badgeText}`}
              >
                {aggregateStats.percentage}% Done
              </span>
            </div>
            <p className={`text-xs ${theme.textMuted}`}>
              {aggregateStats.completed} of {aggregateStats.total} weekly tasks completed across 7 days.
            </p>
          </div>

          {/* View Mode & Expand Controls */}
          <div className="flex items-center gap-2 flex-wrap">
            <div className="flex items-center p-1 rounded-xl bg-black/20 border border-white/5 text-xs">
              <button
                type="button"
                onClick={() => setViewMode('grid')}
                className={`px-2.5 py-1.5 rounded-lg font-bold flex items-center gap-1.5 transition-all ${
                  viewMode === 'grid'
                    ? `${theme.cardBg} ${theme.textMain} shadow border ${theme.cardBorder}`
                    : `opacity-60 hover:opacity-100 ${theme.textMuted}`
                }`}
              >
                <Grid className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">7-Day Grid</span>
              </button>

              <button
                type="button"
                onClick={() => setViewMode('focused')}
                className={`px-2.5 py-1.5 rounded-lg font-bold flex items-center gap-1.5 transition-all ${
                  viewMode === 'focused'
                    ? `${theme.cardBg} ${theme.textMain} shadow border ${theme.cardBorder}`
                    : `opacity-60 hover:opacity-100 ${theme.textMuted}`
                }`}
              >
                <Columns className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Single Day</span>
              </button>
            </div>

            <button
              type="button"
              onClick={() => setIsAllExpanded(!isAllExpanded)}
              className={`px-3 py-1.5 rounded-xl text-xs font-medium border flex items-center gap-1.5 transition-colors ${theme.cardBorder} hover:bg-black/20 ${theme.textMuted}`}
            >
              {isAllExpanded ? (
                <>
                  <Minimize2 className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Collapse</span>
                </>
              ) : (
                <>
                  <Maximize2 className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Expand</span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* Weekly Progress Bar */}
        <div className="space-y-1.5">
          <div className={`w-full h-2.5 rounded-full overflow-hidden ${theme.progressBg}`}>
            <div
              className={`h-full rounded-full transition-all duration-500 ease-out ${theme.progressFill}`}
              style={{ width: `${aggregateStats.percentage}%` }}
            />
          </div>

          <div className="flex items-center justify-between text-[11px]">
            <span className={theme.textMuted}>
              Total Goals Scheduled: <strong className={theme.textMain}>{aggregateStats.total}</strong>
            </span>

            {/* Filter Pills */}
            <div className="flex items-center gap-1">
              {(['all', 'active', 'completed'] as FilterStatus[]).map((f) => (
                <button
                  key={f}
                  type="button"
                  onClick={() => onFilterChange(f)}
                  className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase transition-colors ${
                    filterStatus === f
                      ? `${theme.badgeBg} ${theme.badgeText} border ${theme.cardBorder}`
                      : `opacity-50 hover:opacity-100 ${theme.textMuted}`
                  }`}
                >
                  {f}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* 7-Day Mini Sparkbar Cards */}
        <div className="grid grid-cols-7 gap-1.5 pt-2 border-t border-black/10">
          {WEEK_DAYS.map((day) => {
            const dayStats = calculateTreeStats(weeklyPlan[day.key] || []);
            const isDaySelected = selectedDay === day.key;
            return (
              <button
                key={day.key}
                type="button"
                onClick={() => {
                  setSelectedDay(day.key);
                  if (viewMode === 'focused') {
                    // stays focused
                  }
                }}
                className={`p-2 rounded-xl text-center border transition-all flex flex-col items-center gap-1 ${
                  isDaySelected
                    ? `${theme.cardBg} border-current shadow-md`
                    : `bg-black/10 ${theme.cardBorder} opacity-70 hover:opacity-100`
                }`}
              >
                <div className="flex items-center gap-1">
                  <span className="text-xs">{day.emoji}</span>
                  <span className={`text-[11px] font-bold ${theme.textMain}`}>
                    {day.short}
                  </span>
                </div>
                <div className={`w-full h-1 rounded-full overflow-hidden ${theme.progressBg}`}>
                  <div
                    className={`h-full rounded-full ${theme.progressFill}`}
                    style={{ width: `${dayStats.percentage}%` }}
                  />
                </div>
                <span className={`text-[9px] font-mono ${theme.textMuted}`}>
                  {dayStats.completed}/{dayStats.total}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Grid View: All 7 Days */}
      {viewMode === 'grid' && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {WEEK_DAYS.map((day) => {
            const dayGoals = weeklyPlan[day.key] || [];
            const dayStats = calculateTreeStats(dayGoals);
            const filteredDayGoals = filterNodes(dayGoals);

            return (
              <div
                key={day.key}
                className={`p-4 rounded-2xl border flex flex-col justify-between transition-all ${
                  theme.cardBg
                } ${theme.cardBorder} ${
                  options.cardStyle === 'glass'
                    ? 'backdrop-blur-xl bg-white/70 dark:bg-slate-900/60 border-white/40 dark:border-white/15 shadow-[0_8px_24px_rgba(0,0,0,0.06)]'
                    : options.cardStyle === 'elevated'
                    ? 'shadow-[0_8px_20px_-4px_rgba(0,0,0,0.1),0_6px_8px_-4px_rgba(0,0,0,0.06)] dark:shadow-[0_12px_24px_rgba(0,0,0,0.45)] hover:shadow-xl hover:-translate-y-0.5'
                    : 'shadow-none'
                }`}
              >
                <div className="space-y-3">
                  {/* Day Header */}
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span className="text-base">{day.emoji}</span>
                      <h3 className={`text-sm font-bold ${theme.textMain}`}>
                        {day.name}
                      </h3>
                    </div>
                    <span
                      className={`px-2 py-0.5 rounded text-[10px] font-mono font-bold ${theme.badgeBg} ${theme.badgeText}`}
                    >
                      {dayStats.percentage}% ({dayStats.completed}/{dayStats.total})
                    </span>
                  </div>

                  {/* Day Mini Progress Line */}
                  <div className={`w-full h-1.5 rounded-full overflow-hidden ${theme.progressBg}`}>
                    <div
                      className={`h-full rounded-full transition-all ${theme.progressFill}`}
                      style={{ width: `${dayStats.percentage}%` }}
                    />
                  </div>

                  {/* Add Goal Form for this Day */}
                  <form
                    onSubmit={(e) => handleAddGoalToDay(day.key, e)}
                    className="flex items-center gap-1.5"
                  >
                    <input
                      type="text"
                      value={newGoalTitles[day.key] || ''}
                      onChange={(e) =>
                        setNewGoalTitles((prev) => ({
                          ...prev,
                          [day.key]: e.target.value
                        }))
                      }
                      placeholder={`Add to ${day.short}...`}
                      className={`flex-1 bg-black/20 border px-2.5 py-1.5 rounded-lg text-xs font-medium focus:outline-none ${theme.inputBorder} ${theme.textMain}`}
                    />
                    <button
                      type="submit"
                      disabled={!newGoalTitles[day.key]?.trim()}
                      className={`p-1.5 rounded-lg text-xs font-bold transition-all ${
                        newGoalTitles[day.key]?.trim()
                          ? `${theme.accentBg} ${theme.accentText}`
                          : 'opacity-40 cursor-not-allowed bg-black/20 text-slate-500'
                      }`}
                      title="Add goal"
                    >
                      <Plus className="w-3.5 h-3.5" />
                    </button>
                  </form>

                  {/* Day's Nested Goal Tree */}
                  <div className="space-y-1 mt-2">
                    {filteredDayGoals.length === 0 ? (
                      <p className={`text-xs py-4 text-center italic ${theme.textMuted} opacity-60`}>
                        No goals planned for {day.name}
                      </p>
                    ) : (
                      filteredDayGoals.map((node) => (
                        <div key={node.id} className="relative group/weekitem">
                          <GoalTreeNode
                            node={node}
                            level={0}
                            theme={theme}
                            currentPlan="week"
                            options={options}
                            onToggleComplete={(id) => handleToggleComplete(day.key, id)}
                            onAddSubGoal={(parentId, title, timeSlot, category) =>
                              handleAddSubGoal(day.key, parentId, title, timeSlot)
                            }
                            onUpdateGoalTitle={(id, title) =>
                              handleUpdateTitle(day.key, id, title)
                            }
                            onUpdateTimeSlot={(id, timeSlot) =>
                              handleUpdateTimeSlot(day.key, id, timeSlot)
                            }
                            onUpdateCategory={(id, category) =>
                              handleUpdateCategory(day.key, id, category)
                            }
                            onReorderGoal={(srcId, tgtId, pos) =>
                              handleReorderGoal(day.key, srcId, tgtId, pos)
                            }
                            onMovePriority={(id, dir) =>
                              handleMovePriority(day.key, id, dir)
                            }
                            onDeleteGoal={(id) => handleDeleteGoal(day.key, id)}
                            onMoveGoalToOtherDay={(id) =>
                              handleMoveGoalBetweenDays(day.key, id)
                            }
                            isAllExpanded={isAllExpanded}
                          />
                        </div>
                      ))
                    )}
                  </div>
                </div>

                {/* Day Quick Action Footer */}
                <div className="pt-3 mt-3 border-t border-black/10 flex items-center justify-between text-[11px]">
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedDay(day.key);
                      setViewMode('focused');
                    }}
                    className={`font-semibold hover:underline ${theme.textMuted}`}
                  >
                    Focus Day →
                  </button>

                  <span className={`text-[10px] font-mono ${theme.textMuted}`}>
                    {dayGoals.length} top goal{dayGoals.length === 1 ? '' : 's'}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Focused View: Single Day Deep Mode */}
      {viewMode === 'focused' && (
        <div className="space-y-4">
          {/* Day Selector Pills */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
            {WEEK_DAYS.map((day) => {
              const isSelected = selectedDay === day.key;
              const stats = calculateTreeStats(weeklyPlan[day.key] || []);
              return (
                <button
                  key={day.key}
                  type="button"
                  onClick={() => setSelectedDay(day.key)}
                  className={`px-3 py-2 rounded-xl text-xs font-bold flex items-center gap-2 transition-all whitespace-nowrap ${
                    isSelected
                      ? `${theme.accentBg} ${theme.accentText} shadow-md`
                      : `${theme.cardBg} ${theme.cardBorder} border ${theme.textMuted} hover:${theme.textMain}`
                  }`}
                >
                  <span>{day.emoji}</span>
                  <span>{day.name}</span>
                  <span className="font-mono text-[10px] opacity-80">
                    ({stats.completed}/{stats.total})
                  </span>
                </button>
              );
            })}
          </div>

          {/* Focused Day Card */}
          <div
            className={`p-5 rounded-2xl border ${theme.cardBg} ${theme.cardBorder} shadow-lg space-y-4`}
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <span className="text-2xl">
                  {WEEK_DAYS.find((d) => d.key === selectedDay)?.emoji}
                </span>
                <div>
                  <h3 className={`text-base font-bold ${theme.textMain}`}>
                    {WEEK_DAYS.find((d) => d.key === selectedDay)?.name} Focus
                  </h3>
                  <p className={`text-xs ${theme.textMuted}`}>
                    Infinitely-deep sub-goal planning for this day
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    // Send first top goal to Today
                    const firstGoal = weeklyPlan[selectedDay]?.[0];
                    if (firstGoal) {
                      onSendGoalToToday(firstGoal);
                      showToast(`Sent "${firstGoal.title}" to Today's Plan!`);
                    }
                  }}
                  disabled={!weeklyPlan[selectedDay]?.length}
                  className={`px-3 py-1.5 rounded-xl text-xs font-medium border flex items-center gap-1.5 transition-colors ${theme.cardBorder} hover:bg-black/20 ${theme.textMuted} disabled:opacity-40`}
                  title="Send top goal to Today's Plan"
                >
                  <Sun className="w-3.5 h-3.5 text-amber-400" />
                  <span>Send to Today</span>
                </button>
              </div>
            </div>

            {/* Input Bar for Focused Day */}
            <form
              onSubmit={(e) => handleAddGoalToDay(selectedDay, e)}
              className={`p-2 rounded-xl border flex items-center gap-2 bg-black/20 ${theme.inputBorder}`}
            >
              <input
                type="text"
                value={newGoalTitles[selectedDay] || ''}
                onChange={(e) =>
                  setNewGoalTitles((prev) => ({
                    ...prev,
                    [selectedDay]: e.target.value
                  }))
                }
                placeholder={`Add priority for ${
                  WEEK_DAYS.find((d) => d.key === selectedDay)?.name
                }...`}
                className={`flex-1 bg-transparent px-3 py-2 text-xs font-medium focus:outline-none ${theme.textMain}`}
              />
              <button
                type="submit"
                disabled={!newGoalTitles[selectedDay]?.trim()}
                className={`px-3 py-2 rounded-lg text-xs font-bold transition-all shadow-sm ${
                  newGoalTitles[selectedDay]?.trim()
                    ? `${theme.accentBg} ${theme.accentText}`
                    : 'opacity-40 cursor-not-allowed bg-black/20 text-slate-500'
                }`}
              >
                Add Goal
              </button>
            </form>

            {/* Render Tree for Focused Day */}
            <div className="space-y-1 pt-2">
              {filterNodes(weeklyPlan[selectedDay] || []).length === 0 ? (
                <div className="p-8 text-center border border-dashed rounded-xl border-black/20 space-y-2">
                  <p className={`text-xs ${theme.textMuted}`}>
                    No goals planned for this day yet.
                  </p>
                </div>
              ) : (
                filterNodes(weeklyPlan[selectedDay] || []).map((node) => (
                  <GoalTreeNode
                    key={node.id}
                    node={node}
                    level={0}
                    theme={theme}
                    currentPlan="week"
                    options={options}
                    onToggleComplete={(id) => handleToggleComplete(selectedDay, id)}
                    onAddSubGoal={(parentId, title, timeSlot, category) =>
                      handleAddSubGoal(selectedDay, parentId, title, timeSlot)
                    }
                    onUpdateGoalTitle={(id, title) =>
                      handleUpdateTitle(selectedDay, id, title)
                    }
                    onUpdateTimeSlot={(id, timeSlot) =>
                      handleUpdateTimeSlot(selectedDay, id, timeSlot)
                    }
                    onUpdateCategory={(id, category) =>
                      handleUpdateCategory(selectedDay, id, category)
                    }
                    onReorderGoal={(srcId, tgtId, pos) =>
                      handleReorderGoal(selectedDay, srcId, tgtId, pos)
                    }
                    onMovePriority={(id, dir) =>
                      handleMovePriority(selectedDay, id, dir)
                    }
                    onDeleteGoal={(id) => handleDeleteGoal(selectedDay, id)}
                    onMoveGoalToOtherDay={(id) =>
                      handleMoveGoalBetweenDays(selectedDay, id)
                    }
                    isAllExpanded={isAllExpanded}
                  />
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
