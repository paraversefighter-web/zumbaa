import React, { useState } from 'react';
import {
  Check,
  Plus,
  Trash2,
  Edit2,
  Clock,
  ArrowRightLeft,
  ChevronDown,
  ChevronRight,
  ArrowRight,
  ArrowLeft,
  X,
  Sparkles,
  Layers,
  Circle,
  Clock3,
  CheckCircle2
} from 'lucide-react';
import { GoalNode, KanbanStatus, PlanDay, UIOptions } from '../types';
import { ThemeConfig } from '../utils/themeConfig';
import { getNodeProgress } from '../utils/treeUtils';
import { triggerSparkles } from '../utils/confetti';
import { parseTimeAndTitle } from '../utils/timeBlockUtils';
import { parseCategoryAndTitle } from '../utils/categoryUtils';
import CustomTimePicker from './CustomTimePicker';
import CategoryBadge from './CategoryBadge';

interface KanbanBoardProps {
  goals: GoalNode[];
  theme: ThemeConfig;
  options: UIOptions;
  currentPlan: PlanDay;
  onToggleComplete: (id: string) => void;
  onUpdateStatus: (id: string, newStatus: KanbanStatus) => void;
  onAddGoal: (title: string, status: KanbanStatus, timeSlot?: string, category?: string) => void;
  onAddSubGoal: (parentId: string, title: string, timeSlot?: string, category?: string) => void;
  onUpdateGoalTitle: (id: string, newTitle: string) => void;
  onUpdateTimeSlot?: (id: string, timeSlot?: string) => void;
  onUpdateCategory?: (id: string, category?: string) => void;
  onDeleteGoal: (id: string) => void;
  onMoveGoalToOtherDay: (id: string) => void;
  onConfirmCarryForward?: (id: string, action: 'continue' | 'tomorrow' | 'breakdown' | 'drop') => void;
}

export function getGoalKanbanStatus(goal: GoalNode): KanbanStatus {
  if (goal.completed) return 'done';
  if (goal.status) return goal.status;
  // If not completed but has partially completed subgoals, treat as in_progress
  if (goal.children && goal.children.length > 0) {
    const hasCompletedChildren = goal.children.some((c) => c.completed);
    if (hasCompletedChildren) return 'in_progress';
  }
  return 'todo';
}

const COLUMNS: { id: KanbanStatus; title: string; subtitle: string; icon: React.ElementType; color: string; badgeBg: string }[] = [
  {
    id: 'todo',
    title: 'To Do',
    subtitle: 'Backlog & next up',
    icon: Circle,
    color: 'text-neutral-500 dark:text-neutral-400',
    badgeBg: 'bg-neutral-100 dark:bg-neutral-800 text-neutral-600 dark:text-neutral-300'
  },
  {
    id: 'in_progress',
    title: 'In Progress',
    subtitle: 'Active focus',
    icon: Clock3,
    color: 'text-amber-500 dark:text-amber-400',
    badgeBg: 'bg-amber-100 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300'
  },
  {
    id: 'done',
    title: 'Done',
    subtitle: 'Completed priorities',
    icon: CheckCircle2,
    color: 'text-emerald-500 dark:text-emerald-400',
    badgeBg: 'bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300'
  }
];

export default function KanbanBoard({
  goals,
  theme,
  options,
  currentPlan,
  onToggleComplete,
  onUpdateStatus,
  onAddGoal,
  onAddSubGoal,
  onUpdateGoalTitle,
  onUpdateTimeSlot,
  onUpdateCategory,
  onDeleteGoal,
  onMoveGoalToOtherDay,
  onConfirmCarryForward
}: KanbanBoardProps) {
  const [draggedGoalId, setDraggedGoalId] = useState<string | null>(null);
  const [dragOverColumn, setDragOverColumn] = useState<KanbanStatus | null>(null);

  // Quick add per column state
  const [addingInColumn, setAddingInColumn] = useState<KanbanStatus | null>(null);
  const [quickTitle, setQuickTitle] = useState('');

  // Group top-level goals into 3 columns
  const todoGoals = goals.filter((g) => getGoalKanbanStatus(g) === 'todo');
  const inProgressGoals = goals.filter((g) => getGoalKanbanStatus(g) === 'in_progress');
  const doneGoals = goals.filter((g) => getGoalKanbanStatus(g) === 'done');

  const columnGoalsMap: Record<KanbanStatus, GoalNode[]> = {
    todo: todoGoals,
    in_progress: inProgressGoals,
    done: doneGoals
  };

  const handleDragStart = (e: React.DragEvent, id: string) => {
    e.dataTransfer.setData('text/plain', id);
    e.dataTransfer.effectAllowed = 'move';
    setDraggedGoalId(id);
  };

  const handleDragEnd = () => {
    setDraggedGoalId(null);
    setDragOverColumn(null);
  };

  const handleDragOver = (e: React.DragEvent, status: KanbanStatus) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
    if (dragOverColumn !== status) {
      setDragOverColumn(status);
    }
  };

  const handleDrop = (e: React.DragEvent, targetStatus: KanbanStatus) => {
    e.preventDefault();
    const id = e.dataTransfer.getData('text/plain') || draggedGoalId;
    if (id) {
      if (targetStatus === 'done' && options.celebrations) {
        triggerSparkles(e.clientX, e.clientY);
      }
      onUpdateStatus(id, targetStatus);
    }
    setDraggedGoalId(null);
    setDragOverColumn(null);
  };

  const handleQuickAddSubmit = (e: React.FormEvent, status: KanbanStatus) => {
    e.preventDefault();
    if (!quickTitle.trim()) return;

    const { title: titleWithoutTime, timeSlot } = parseTimeAndTitle(quickTitle.trim());
    const { title: cleanTitle, category } = parseCategoryAndTitle(titleWithoutTime);

    onAddGoal(cleanTitle, status, timeSlot, category);
    setQuickTitle('');
    setAddingInColumn(null);
  };

  return (
    <div className="w-full space-y-4">
      {/* 3 Columns Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 lg:gap-5 items-start">
        {COLUMNS.map((col) => {
          const colGoals = columnGoalsMap[col.id];
          const isTargeted = dragOverColumn === col.id;
          const IconComponent = col.icon;

          return (
            <div
              key={col.id}
              onDragOver={(e) => handleDragOver(e, col.id)}
              onDragLeave={() => setDragOverColumn(null)}
              onDrop={(e) => handleDrop(e, col.id)}
              className={`rounded-2xl border transition-all duration-200 flex flex-col min-h-[380px] ${
                isTargeted
                  ? 'border-indigo-400 dark:border-indigo-400 bg-indigo-500/[0.04] ring-2 ring-indigo-400/20'
                  : 'border-black/5 dark:border-white/5 bg-black/[0.015] dark:bg-white/[0.015]'
              }`}
            >
              {/* Column Header */}
              <div className="p-3.5 pb-2.5 flex items-center justify-between border-b border-black/5 dark:border-white/5">
                <div className="flex items-center gap-2">
                  <IconComponent className={`w-4 h-4 ${col.color}`} />
                  <div>
                    <span className="font-semibold text-xs tracking-wide uppercase font-sans">
                      {col.title}
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-1.5">
                  <span className={`mono text-[11px] font-bold px-2 py-0.5 rounded-full ${col.badgeBg}`}>
                    {colGoals.length}
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setAddingInColumn(addingInColumn === col.id ? null : col.id);
                      setQuickTitle('');
                    }}
                    className="p-1 rounded-md opacity-50 hover:opacity-100 hover:bg-black/5 dark:hover:bg-white/5 transition-opacity"
                    title={`Add task to ${col.title}`}
                  >
                    <Plus className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              {/* Inline Add Field in Column */}
              {addingInColumn === col.id && (
                <form
                  onSubmit={(e) => handleQuickAddSubmit(e, col.id)}
                  className="p-3 border-b border-black/5 dark:border-white/5 bg-black/[0.02] dark:bg-white/[0.02] animate-in fade-in duration-150"
                >
                  <input
                    type="text"
                    autoFocus
                    value={quickTitle}
                    onChange={(e) => setQuickTitle(e.target.value)}
                    placeholder={`Add to ${col.title}... (e.g. 2pm Study)`}
                    className="w-full text-xs px-2.5 py-1.5 rounded-lg border border-black/10 dark:border-white/10 bg-white dark:bg-neutral-900 focus:outline-none focus:ring-1 focus:ring-black/30 dark:focus:ring-white/30"
                  />
                  <div className="flex justify-end gap-1.5 mt-2">
                    <button
                      type="button"
                      onClick={() => {
                        setAddingInColumn(null);
                        setQuickTitle('');
                      }}
                      className="mono text-[10px] px-2 py-1 rounded hover:bg-black/5 dark:hover:bg-white/5 opacity-60"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={!quickTitle.trim()}
                      className="mono text-[10px] px-2.5 py-1 rounded bg-black text-white dark:bg-white dark:text-black font-medium disabled:opacity-30"
                    >
                      Add
                    </button>
                  </div>
                </form>
              )}

              {/* Card List */}
              <div className="p-2.5 space-y-2.5 flex-1 overflow-y-auto max-h-[640px]">
                {colGoals.length === 0 ? (
                  <div className="py-12 flex flex-col items-center justify-center text-center opacity-40 px-4">
                    <p className="font-editorial text-sm italic">
                      {col.id === 'todo'
                        ? 'All caught up'
                        : col.id === 'in_progress'
                        ? 'No active focus'
                        : 'No completed tasks yet'}
                    </p>
                    <button
                      type="button"
                      onClick={() => setAddingInColumn(col.id)}
                      className="mt-2 text-[11px] mono underline hover:opacity-100 cursor-pointer"
                    >
                      + Add task
                    </button>
                  </div>
                ) : (
                  colGoals.map((goal) => (
                    <KanbanCard
                      key={goal.id}
                      goal={goal}
                      columnStatus={col.id}
                      theme={theme}
                      options={options}
                      currentPlan={currentPlan}
                      isDragging={draggedGoalId === goal.id}
                      onDragStart={(e) => handleDragStart(e, goal.id)}
                      onDragEnd={handleDragEnd}
                      onToggleComplete={onToggleComplete}
                      onUpdateStatus={onUpdateStatus}
                      onAddSubGoal={onAddSubGoal}
                      onUpdateGoalTitle={onUpdateGoalTitle}
                      onUpdateTimeSlot={onUpdateTimeSlot}
                      onUpdateCategory={onUpdateCategory}
                      onDeleteGoal={onDeleteGoal}
                      onMoveGoalToOtherDay={onMoveGoalToOtherDay}
                      onConfirmCarryForward={onConfirmCarryForward}
                    />
                  ))
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

interface KanbanCardProps {
  goal: GoalNode;
  columnStatus: KanbanStatus;
  theme: ThemeConfig;
  options: UIOptions;
  currentPlan: PlanDay;
  isDragging: boolean;
  onDragStart: (e: React.DragEvent) => void;
  onDragEnd: () => void;
  onToggleComplete: (id: string) => void;
  onUpdateStatus: (id: string, newStatus: KanbanStatus) => void;
  onAddSubGoal: (parentId: string, title: string, timeSlot?: string, category?: string) => void;
  onUpdateGoalTitle: (id: string, newTitle: string) => void;
  onUpdateTimeSlot?: (id: string, timeSlot?: string) => void;
  onUpdateCategory?: (id: string, category?: string) => void;
  onDeleteGoal: (id: string) => void;
  onMoveGoalToOtherDay: (id: string) => void;
  onConfirmCarryForward?: (id: string, action: 'continue' | 'tomorrow' | 'breakdown' | 'drop') => void;
}

function KanbanCard({
  goal,
  columnStatus,
  theme,
  options,
  currentPlan,
  isDragging,
  onDragStart,
  onDragEnd,
  onToggleComplete,
  onUpdateStatus,
  onAddSubGoal,
  onUpdateGoalTitle,
  onUpdateTimeSlot,
  onUpdateCategory,
  onDeleteGoal,
  onMoveGoalToOtherDay,
  onConfirmCarryForward
}: KanbanCardProps) {
  const [isEditingTitle, setIsEditingTitle] = useState(false);
  const [editedTitle, setEditedTitle] = useState(goal.title);
  const [isSubgoalsExpanded, setIsSubgoalsExpanded] = useState(false);
  const [isAddingSubGoal, setIsAddingSubGoal] = useState(false);
  const [subGoalTitle, setSubGoalTitle] = useState('');
  const [isTimePickerOpen, setIsTimePickerOpen] = useState(false);

  const progress = getNodeProgress(goal);
  const hasSubgoals = goal.children && goal.children.length > 0;

  const handleTitleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (editedTitle.trim()) {
      onUpdateGoalTitle(goal.id, editedTitle.trim());
    }
    setIsEditingTitle(false);
  };

  const handleAddSubGoalSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (subGoalTitle.trim()) {
      const { title: titleWithoutTime, timeSlot } = parseTimeAndTitle(subGoalTitle.trim());
      const { title: finalTitle, category } = parseCategoryAndTitle(titleWithoutTime);
      onAddSubGoal(goal.id, finalTitle, timeSlot, category || goal.category);
      setSubGoalTitle('');
      setIsAddingSubGoal(false);
      setIsSubgoalsExpanded(true);
    }
  };

  return (
    <div
      draggable
      onDragStart={onDragStart}
      onDragEnd={onDragEnd}
      className={`rounded-xl border p-3 transition-all duration-200 cursor-grab active:cursor-grabbing group select-none ${
        theme.cardBg
      } ${theme.cardBorder} ${
        isDragging ? 'opacity-30 scale-95 border-dashed border-indigo-400' : 'hover:shadow-md hover:border-black/20 dark:hover:border-white/20'
      } ${goal.completed && options.focusMode ? 'opacity-50' : 'opacity-100'}`}
    >
      {/* Top row: Status mover & Checkbox + Badges */}
      <div className="flex items-start justify-between gap-2 mb-2">
        <div className="flex items-center gap-2">
          {/* Checkbox */}
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              if (!goal.completed && options.celebrations) {
                triggerSparkles(e.clientX, e.clientY);
              }
              onToggleComplete(goal.id);
            }}
            className={`w-4 h-4 rounded-md border flex items-center justify-center transition-all flex-shrink-0 cursor-pointer ${
              goal.completed
                ? `${theme.accentBg} ${theme.accentText} border-transparent shadow-xs`
                : 'border-black/25 dark:border-white/25 hover:border-black/50 dark:hover:border-white/50'
            }`}
            title={goal.completed ? 'Mark incomplete' : 'Mark complete'}
          >
            {goal.completed && <Check className="w-2.5 h-2.5 stroke-[3]" />}
          </button>

          {/* Quick status cycle button */}
          <div className="flex items-center gap-1">
            {columnStatus !== 'todo' && (
              <button
                type="button"
                onClick={() =>
                  onUpdateStatus(goal.id, columnStatus === 'done' ? 'in_progress' : 'todo')
                }
                className="p-1 rounded opacity-0 group-hover:opacity-70 hover:!opacity-100 hover:bg-black/5 dark:hover:bg-white/5 transition-opacity"
                title={`Move to ${columnStatus === 'done' ? 'In Progress' : 'To Do'}`}
              >
                <ArrowLeft className="w-3 h-3" />
              </button>
            )}
            {columnStatus !== 'done' && (
              <button
                type="button"
                onClick={(e) => {
                  if (columnStatus === 'in_progress' && options.celebrations) {
                    triggerSparkles(e.clientX, e.clientY);
                  }
                  onUpdateStatus(goal.id, columnStatus === 'todo' ? 'in_progress' : 'done');
                }}
                className="p-1 rounded opacity-0 group-hover:opacity-70 hover:!opacity-100 hover:bg-black/5 dark:hover:bg-white/5 transition-opacity"
                title={`Move to ${columnStatus === 'todo' ? 'In Progress' : 'Done'}`}
              >
                <ArrowRight className="w-3 h-3" />
              </button>
            )}
          </div>
        </div>

        {/* Action icons */}
        <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
          <button
            type="button"
            onClick={() => onMoveGoalToOtherDay(goal.id)}
            className="p-1 rounded hover:bg-black/5 dark:hover:bg-white/5 opacity-70 hover:opacity-100 transition-opacity"
            title={`Move to ${currentPlan === 'today' ? 'Tomorrow' : 'Today'}`}
          >
            <ArrowRightLeft className="w-3 h-3" />
          </button>
          <button
            type="button"
            onClick={() => setIsEditingTitle(true)}
            className="p-1 rounded hover:bg-black/5 dark:hover:bg-white/5 opacity-70 hover:opacity-100 transition-opacity"
            title="Edit title"
          >
            <Edit2 className="w-3 h-3" />
          </button>
          <button
            type="button"
            onClick={() => onDeleteGoal(goal.id)}
            className="p-1 rounded hover:bg-red-500/10 text-red-600 dark:text-red-400 opacity-70 hover:opacity-100 transition-opacity"
            title="Delete goal"
          >
            <Trash2 className="w-3 h-3" />
          </button>
        </div>
      </div>

      {/* Goal Title */}
      {isEditingTitle ? (
        <form onSubmit={handleTitleSubmit} className="mb-2">
          <input
            type="text"
            autoFocus
            value={editedTitle}
            onChange={(e) => setEditedTitle(e.target.value)}
            onBlur={handleTitleSubmit}
            className="w-full text-xs font-medium px-2 py-1 rounded border border-black/15 dark:border-white/15 bg-white dark:bg-neutral-900 focus:outline-none"
          />
        </form>
      ) : (
        <p
          onDoubleClick={() => setIsEditingTitle(true)}
          className={`text-xs font-medium leading-snug cursor-text mb-2 ${
            goal.completed
              ? 'line-through opacity-50'
              : 'text-neutral-900 dark:text-neutral-100'
          }`}
        >
          {goal.title}
        </p>
      )}

      {/* Meta row: Category + Time + Rollover */}
      <div className="flex flex-wrap items-center gap-1.5 text-[10px]">
        {/* Category Badge */}
        <CategoryBadge
          category={goal.category}
          onSelectCategory={(cat) => onUpdateCategory && onUpdateCategory(goal.id, cat)}
          size="sm"
        />

        {/* Time Slot Badge */}
        <div className="relative">
          <button
            type="button"
            onClick={() => setIsTimePickerOpen(!isTimePickerOpen)}
            className={`mono px-2 py-0.5 rounded-full border flex items-center gap-1 transition-all ${
              goal.timeSlot
                ? `${theme.accentBg} ${theme.accentText} border-transparent font-medium`
                : 'border-black/10 dark:border-white/10 opacity-60 hover:opacity-100'
            }`}
          >
            <Clock className="w-2.5 h-2.5" />
            <span>{goal.timeSlot || 'Time'}</span>
          </button>

          {isTimePickerOpen && (
            <div className="absolute top-full left-0 mt-1 z-30">
              <CustomTimePicker
                initialValue={goal.timeSlot}
                onSave={(slot) => {
                  onUpdateTimeSlot && onUpdateTimeSlot(goal.id, slot);
                  setIsTimePickerOpen(false);
                }}
                onClose={() => setIsTimePickerOpen(false)}
                theme={theme}
                title="Edit Time Block"
              />
            </div>
          )}
        </div>

        {/* Carried forward tag */}
        {goal.isCarriedOver && (
          <span
            className="mono px-1.5 py-0.5 rounded bg-amber-500/10 text-amber-700 dark:text-amber-300 font-semibold"
            title="Carried over from previous day"
          >
            Rolled
          </span>
        )}
      </div>

      {/* Sub-goals Progress & Drawer */}
      {hasSubgoals && (
        <div className="mt-2.5 pt-2 border-t border-black/5 dark:border-white/5 space-y-1.5">
          <div className="flex items-center justify-between">
            <button
              type="button"
              onClick={() => setIsSubgoalsExpanded(!isSubgoalsExpanded)}
              className="flex items-center gap-1 text-[11px] mono opacity-70 hover:opacity-100 transition-opacity"
            >
              {isSubgoalsExpanded ? (
                <ChevronDown className="w-3 h-3" />
              ) : (
                <ChevronRight className="w-3 h-3" />
              )}
              <span>
                {progress.completed}/{progress.total} sub-goals
              </span>
            </button>

            {/* Micro Progress Bar */}
            <div className="w-14 h-1.5 rounded-full bg-black/10 dark:bg-white/10 overflow-hidden">
              <div
                className={`h-full transition-all duration-300 ${theme.accentBg}`}
                style={{ width: `${progress.percentage}%` }}
              />
            </div>
          </div>

          {/* Sub-goals List */}
          {isSubgoalsExpanded && (
            <div className="space-y-1 pt-1 pl-2 border-l border-black/10 dark:border-white/10 animate-in fade-in duration-150">
              {goal.children.map((sub) => (
                <div
                  key={sub.id}
                  className="flex items-center justify-between gap-1.5 text-[11px] group/sub"
                >
                  <div className="flex items-center gap-1.5 min-w-0">
                    <button
                      type="button"
                      onClick={() => onToggleComplete(sub.id)}
                      className={`w-3 h-3 rounded-xs border flex items-center justify-center flex-shrink-0 ${
                        sub.completed
                          ? `${theme.accentBg} ${theme.accentText} border-transparent`
                          : 'border-black/20 dark:border-white/20'
                      }`}
                    >
                      {sub.completed && <Check className="w-2 h-2 stroke-[3]" />}
                    </button>
                    <span
                      className={`truncate ${
                        sub.completed ? 'line-through opacity-40' : 'opacity-85'
                      }`}
                    >
                      {sub.title}
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={() => onDeleteGoal(sub.id)}
                    className="opacity-0 group-hover/sub:opacity-100 p-0.5 text-red-500 hover:bg-red-500/10 rounded"
                    title="Delete sub-task"
                  >
                    <X className="w-2.5 h-2.5" />
                  </button>
                </div>
              ))}

              {/* Add sub-goal form */}
              {isAddingSubGoal ? (
                <form onSubmit={handleAddSubGoalSubmit} className="pt-1">
                  <input
                    type="text"
                    autoFocus
                    value={subGoalTitle}
                    onChange={(e) => setSubGoalTitle(e.target.value)}
                    placeholder="Sub-task name..."
                    className="w-full text-[11px] px-2 py-1 rounded border border-black/15 dark:border-white/15 bg-white dark:bg-neutral-900 focus:outline-none"
                  />
                  <div className="flex justify-end gap-1 mt-1">
                    <button
                      type="button"
                      onClick={() => setIsAddingSubGoal(false)}
                      className="mono text-[9px] px-1.5 py-0.5 opacity-60"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={!subGoalTitle.trim()}
                      className="mono text-[9px] px-2 py-0.5 bg-black text-white dark:bg-white dark:text-black rounded font-medium disabled:opacity-30"
                    >
                      Add
                    </button>
                  </div>
                </form>
              ) : (
                <button
                  type="button"
                  onClick={() => setIsAddingSubGoal(true)}
                  className="mono text-[10px] opacity-60 hover:opacity-100 flex items-center gap-1 pt-1"
                >
                  <Plus className="w-2.5 h-2.5" />
                  <span>Add sub-task</span>
                </button>
              )}
            </div>
          )}
        </div>
      )}

      {/* If no subgoals, allow quick add sub-task */}
      {!hasSubgoals && (
        <div className="mt-2 pt-1.5 border-t border-black/5 dark:border-white/5 flex items-center justify-between">
          {isAddingSubGoal ? (
            <form onSubmit={handleAddSubGoalSubmit} className="w-full">
              <input
                type="text"
                autoFocus
                value={subGoalTitle}
                onChange={(e) => setSubGoalTitle(e.target.value)}
                placeholder="Sub-task title..."
                className="w-full text-[11px] px-2 py-1 rounded border border-black/15 dark:border-white/15 bg-white dark:bg-neutral-900 focus:outline-none"
              />
              <div className="flex justify-end gap-1 mt-1">
                <button
                  type="button"
                  onClick={() => setIsAddingSubGoal(false)}
                  className="mono text-[9px] px-1.5 py-0.5 opacity-60"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={!subGoalTitle.trim()}
                  className="mono text-[9px] px-2 py-0.5 bg-black text-white dark:bg-white dark:text-black rounded font-medium disabled:opacity-30"
                >
                  Add
                </button>
              </div>
            </form>
          ) : (
            <button
              type="button"
              onClick={() => setIsAddingSubGoal(true)}
              className="mono text-[10px] opacity-0 group-hover:opacity-70 hover:!opacity-100 flex items-center gap-1 transition-opacity"
            >
              <Plus className="w-2.5 h-2.5" />
              <span>+ Sub-task</span>
            </button>
          )}
        </div>
      )}
    </div>
  );
}
