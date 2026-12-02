import React, { useState } from 'react';
import {
  ChevronRight,
  ChevronDown,
  Plus,
  Trash2,
  Edit2,
  Check,
  X,
  ArrowRightLeft,
  CornerDownRight,
  Clock,
  ArrowRight,
  GripVertical,
  ArrowUp,
  ArrowDown
} from 'lucide-react';
import { GoalNode, PlanDay, UIOptions, DropPosition } from '../types';
import { ThemeConfig } from '../utils/themeConfig';
import { getNodeProgress } from '../utils/treeUtils';
import { triggerSparkles } from '../utils/confetti';
import { parseTimeAndTitle } from '../utils/timeBlockUtils';
import { parseCategoryAndTitle, DEFAULT_CATEGORIES } from '../utils/categoryUtils';
import CustomTimePicker from './CustomTimePicker';
import CategoryBadge from './CategoryBadge';

interface GoalTreeNodeProps {
  node: GoalNode;
  level: number;
  theme: ThemeConfig;
  currentPlan: PlanDay;
  options: UIOptions;
  onToggleComplete: (id: string) => void;
  onAddSubGoal: (parentId: string, title: string, timeSlot?: string, category?: string) => void;
  onUpdateGoalTitle: (id: string, newTitle: string) => void;
  onUpdateTimeSlot?: (id: string, timeSlot?: string) => void;
  onUpdateCategory?: (id: string, category?: string) => void;
  onDeleteGoal: (id: string) => void;
  onMoveGoalToOtherDay: (id: string) => void;
  onConfirmCarryForward?: (id: string, action: 'continue' | 'tomorrow' | 'breakdown' | 'drop') => void;
  onReorderGoal?: (sourceId: string, targetId: string, position: DropPosition) => void;
  onMovePriority?: (id: string, direction: 'up' | 'down') => void;
  isAllExpanded?: boolean;
}

export default function GoalTreeNode({
  node,
  level,
  theme,
  currentPlan,
  options,
  onToggleComplete,
  onAddSubGoal,
  onUpdateGoalTitle,
  onUpdateTimeSlot,
  onUpdateCategory,
  onDeleteGoal,
  onMoveGoalToOtherDay,
  onConfirmCarryForward,
  onReorderGoal,
  onMovePriority,
  isAllExpanded
}: GoalTreeNodeProps) {
  const hasChildren = node.children && node.children.length > 0;
  const [isExpanded, setIsExpanded] = useState<boolean>(true);
  const [isAddingChild, setIsAddingChild] = useState<boolean>(false);
  const [newSubGoalTitle, setNewSubGoalTitle] = useState<string>('');
  const [subGoalCategory, setSubGoalCategory] = useState<string | undefined>(node.category);
  const [isEditingTitle, setIsEditingTitle] = useState<boolean>(false);
  const [editedTitle, setEditedTitle] = useState<string>(node.title);
  const [editedTimeSlot, setEditedTimeSlot] = useState<string>(node.timeSlot || '');
  const [isTimePickerOpen, setIsTimePickerOpen] = useState<boolean>(false);
  const [subGoalTimeSlot, setSubGoalTimeSlot] = useState<string | undefined>();
  const [isSubGoalTimePickerOpen, setIsSubGoalTimePickerOpen] = useState<boolean>(false);

  // Drag and Drop state
  const [isDragging, setIsDragging] = useState<boolean>(false);
  const [dropPosition, setDropPosition] = useState<DropPosition | null>(null);

  React.useEffect(() => {
    if (isAllExpanded !== undefined) {
      setIsExpanded(isAllExpanded);
    }
  }, [isAllExpanded]);

  React.useEffect(() => {
    setEditedTitle(node.title);
    setEditedTimeSlot(node.timeSlot || '');
  }, [node.title, node.timeSlot]);

  const progress = getNodeProgress(node);

  const handleToggle = (e: React.MouseEvent) => {
    if (!node.completed && options.celebrations) {
      triggerSparkles(e.clientX, e.clientY);
    }
    onToggleComplete(node.id);
  };

  const handleSubGoalSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newSubGoalTitle.trim()) return;
    const { title: parsedCategoryTitle, category: detectedCat } = parseCategoryAndTitle(newSubGoalTitle.trim());
    const { title: parsedTitle, timeSlot: parsedTime } = parseTimeAndTitle(parsedCategoryTitle);
    
    onAddSubGoal(
      node.id,
      parsedTitle || newSubGoalTitle.trim(),
      subGoalTimeSlot || parsedTime,
      subGoalCategory || detectedCat
    );
    setNewSubGoalTitle('');
    setSubGoalTimeSlot(undefined);
    setSubGoalCategory(node.category);
    setIsSubGoalTimePickerOpen(false);
    setIsAddingChild(false);
    setIsExpanded(true);
  };

  const handleTitleSave = () => {
    if (editedTitle.trim() && editedTitle.trim() !== node.title) {
      const { title: parsedCatTitle, category: detectedCat } = parseCategoryAndTitle(editedTitle.trim());
      const { title: finalTitle, timeSlot: detectedTime } = parseTimeAndTitle(parsedCatTitle);
      
      onUpdateGoalTitle(node.id, finalTitle || editedTitle.trim());
      if (detectedCat && onUpdateCategory) {
        onUpdateCategory(node.id, detectedCat);
      }
      if (detectedTime && onUpdateTimeSlot) {
        onUpdateTimeSlot(node.id, detectedTime);
      }
    }
    if (onUpdateTimeSlot && editedTimeSlot !== (node.timeSlot || '')) {
      onUpdateTimeSlot(node.id, editedTimeSlot.trim() || undefined);
    }
    setIsEditingTitle(false);
  };

  // Drag-and-Drop Handlers
  const handleDragStart = (e: React.DragEvent) => {
    setIsDragging(true);
    e.dataTransfer.setData('text/plain', node.id);
    e.dataTransfer.effectAllowed = 'move';
  };

  const handleDragEnd = () => {
    setIsDragging(false);
    setDropPosition(null);
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    e.dataTransfer.dropEffect = 'move';

    const rect = e.currentTarget.getBoundingClientRect();
    const offsetY = e.clientY - rect.top;
    const heightRatio = offsetY / rect.height;

    if (heightRatio < 0.25) {
      setDropPosition('before');
    } else if (heightRatio > 0.75) {
      setDropPosition('after');
    } else {
      setDropPosition('inside');
    }
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    setDropPosition(null);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    const sourceId = e.dataTransfer.getData('text/plain');
    if (sourceId && sourceId !== node.id && dropPosition && onReorderGoal) {
      onReorderGoal(sourceId, node.id, dropPosition);
    }
    setDropPosition(null);
    setIsDragging(false);
  };

  const isCompact = options.density === 'compact';
  const isDimmed = options.focusMode && node.completed;

  // Surface finish and depth classes
  const getCardStyleClasses = () => {
    const isCarriedHighlight = node.isCarriedOver && !node.completed;
    const carriedBorderClass = isCarriedHighlight
      ? 'border-amber-500/70 bg-gradient-to-r from-amber-500/[0.08] via-amber-500/[0.03] to-transparent ring-1 ring-amber-500/30'
      : '';

    const dropIndicatorClass =
      dropPosition === 'inside'
        ? 'ring-2 ring-indigo-500 bg-indigo-500/10 dark:bg-indigo-500/20 border-indigo-500/60'
        : '';

    switch (options.cardStyle) {
      case 'glass':
        return `backdrop-blur-xl bg-white/70 dark:bg-slate-900/60 border border-white/40 dark:border-white/15 shadow-[0_8px_24px_rgba(0,0,0,0.06)] hover:border-white/70 ${carriedBorderClass} ${dropIndicatorClass}`;
      case 'elevated':
        return `${theme.cardBg} ${theme.cardBorder} border shadow-[0_8px_20px_-4px_rgba(0,0,0,0.1),0_6px_8px_-4px_rgba(0,0,0,0.06)] dark:shadow-[0_12px_24px_rgba(0,0,0,0.45)] hover:shadow-xl hover:-translate-y-0.5 transition-all duration-200 ${carriedBorderClass} ${dropIndicatorClass}`;
      case 'minimal':
      default:
        return `${theme.cardBg} ${theme.cardBorder} border shadow-none hover:border-current/30 ${carriedBorderClass} ${dropIndicatorClass}`;
    }
  };

  return (
    <div
      className={`relative group/node select-none transition-all ${
        isDimmed ? 'opacity-30 hover:opacity-75' : ''
      } ${isDragging ? 'opacity-40 scale-[0.98]' : ''}`}
    >
      {/* Drop indicator: Before (Line above) */}
      {dropPosition === 'before' && (
        <div className="absolute -top-1.5 inset-x-0 h-1 bg-indigo-500 dark:bg-indigo-400 rounded-full shadow-[0_0_10px_rgba(99,102,241,0.8)] z-40 animate-pulse pointer-events-none" />
      )}

      {/* Precision Rails: Horizontal connecting elbow to the parent rail */}
      {level > 0 && options.branchStyle === 'line' && (
        <div className="absolute -left-4 sm:-left-5 top-5 w-4 sm:w-5 h-0.5 bg-black/15 dark:bg-white/20 pointer-events-none rounded-full" />
      )}

      {/* Glowing Nodes: Depth marker beacon on the dotted rail */}
      {level > 0 && options.branchStyle === 'dots' && (
        <div className="absolute -left-[19px] sm:-left-[23px] top-5 -translate-y-1/2 flex items-center justify-center pointer-events-none">
          <span className="relative flex h-2.5 w-2.5">
            <span className={`animate-ping absolute inline-flex h-full w-full rounded-full opacity-60 ${theme.accentBg}`} />
            <span className={`relative inline-flex rounded-full h-2 w-2 ${theme.accentBg} shadow-[0_0_8px_currentColor]`} />
          </span>
        </div>
      )}

      {/* Main Node Card */}
      <div
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        className={`relative flex flex-col transition-all ${getCardStyleClasses()} ${
          isCompact ? 'p-2 sm:p-2.5 my-1 rounded-lg' : 'p-3 sm:p-3.5 my-1.5 rounded-xl'
        }`}
      >
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 flex-1 min-w-0">
            {/* Drag Handle */}
            <div
              draggable={true}
              onDragStart={handleDragStart}
              onDragEnd={handleDragEnd}
              className="p-1 -ml-1 text-black/30 dark:text-white/30 hover:text-black dark:hover:text-white cursor-grab active:cursor-grabbing opacity-40 group-hover/node:opacity-100 transition-opacity flex-shrink-0"
              title="Drag to reorder priority or nest as sub-goal"
            >
              <GripVertical className="w-3.5 h-3.5" />
            </div>

            {/* Expand/Collapse Chevron */}
            {hasChildren ? (
              <button
                type="button"
                onClick={() => setIsExpanded(!isExpanded)}
                className="p-1 rounded text-xs opacity-50 hover:opacity-100 transition-opacity flex-shrink-0"
                title={isExpanded ? 'Collapse sub-goals' : 'Expand sub-goals'}
              >
                {isExpanded ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronRight className="w-3.5 h-3.5" />}
              </button>
            ) : (
              <div className="w-4 flex items-center justify-center flex-shrink-0">
                <span className={`w-1 h-1 rounded-full ${node.completed ? 'bg-emerald-500' : 'bg-current opacity-30'}`} />
              </div>
            )}

            {/* Checkbox */}
            <button
              type="button"
              onClick={handleToggle}
              className={`w-4 h-4 rounded-sm border flex items-center justify-center transition-all flex-shrink-0 ${
                node.completed
                  ? 'bg-black text-white dark:bg-white dark:text-black border-transparent'
                  : 'border-black/30 dark:border-white/30 hover:border-black dark:hover:border-white'
              }`}
              title={node.completed ? 'Mark incomplete' : 'Mark complete'}
            >
              {node.completed && <Check className="w-3 h-3 stroke-[3]" />}
            </button>

            {/* Goal Title / Inline Editor */}
            {isEditingTitle ? (
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-1.5 flex-1">
                <input
                  type="text"
                  value={editedTitle}
                  onChange={(e) => setEditedTitle(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') handleTitleSave();
                    if (e.key === 'Escape') setIsEditingTitle(false);
                  }}
                  autoFocus
                  placeholder="Objective title (use #tag or [category])..."
                  className="flex-1 px-2 py-0.5 rounded border border-black/20 dark:border-white/20 text-xs font-serif bg-transparent focus:outline-none"
                />
                <div className="flex items-center gap-1">
                  <Clock className="w-3 h-3 opacity-50 flex-shrink-0" />
                  <input
                    type="text"
                    value={editedTimeSlot}
                    onChange={(e) => setEditedTimeSlot(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') handleTitleSave();
                      if (e.key === 'Escape') setIsEditingTitle(false);
                    }}
                    placeholder="Time (e.g. 9-10 AM)"
                    className="w-28 px-2 py-0.5 rounded border border-black/20 dark:border-white/20 text-[10px] font-mono bg-transparent focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={handleTitleSave}
                    className="p-1 text-emerald-600 hover:opacity-80 cursor-pointer"
                    title="Save"
                  >
                    <Check className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setIsEditingTitle(false)}
                    className="p-1 text-rose-500 hover:opacity-80 cursor-pointer"
                    title="Cancel"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ) : (
              <div className="flex items-center gap-2 flex-1 min-w-0 flex-wrap sm:flex-nowrap">
                {/* Category / Label Tag Badge */}
                <CategoryBadge
                  category={node.category}
                  onSelectCategory={(cat) => onUpdateCategory?.(node.id, cat)}
                  theme={theme}
                  size="sm"
                  allowEdit={true}
                />

                {/* Time-block Badge */}
                {node.timeSlot && (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setIsTimePickerOpen(!isTimePickerOpen);
                    }}
                    className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-mono font-bold tracking-tight border transition-all flex-shrink-0 cursor-pointer ${
                      node.completed ? 'opacity-40' : 'opacity-90 hover:opacity-100 hover:scale-[1.03]'
                    } ${theme.badgeBg} ${theme.badgeText} ${theme.cardBorder}`}
                    title="Click to adjust estimated time block"
                  >
                    <Clock className="w-2.5 h-2.5 opacity-85 text-amber-500" />
                    <span>{node.timeSlot}</span>
                  </button>
                )}

                <span
                  onDoubleClick={() => setIsEditingTitle(true)}
                  className={`font-serif text-base sm:text-lg tracking-tight truncate cursor-pointer transition-all ${
                    node.completed ? 'line-through opacity-45' : 'opacity-90 hover:opacity-100'
                  }`}
                  title="Double-click to edit title and time block"
                >
                  {node.title}
                </span>

                {/* Carried Over Badge */}
                {node.isCarriedOver && !node.completed && (
                  <span
                    className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[9px] font-mono font-bold bg-amber-500/15 text-amber-700 dark:text-amber-300 border border-amber-500/30 flex-shrink-0"
                    title={`Carried forward from yesterday${node.carryOverCount && node.carryOverCount > 1 ? ` (${node.carryOverCount} times)` : ''}`}
                  >
                    ⏳ Carried Over {node.carryOverCount && node.carryOverCount > 1 ? `(x${node.carryOverCount})` : ''}
                  </span>
                )}

                {/* Progress Archetype: Radial Ring */}
                {hasChildren && options.progressStyle === 'ring' && (
                  <div
                    className="flex items-center gap-1.5 flex-shrink-0 ml-auto sm:ml-0"
                    title={`${progress.completed}/${progress.total} sub-tasks completed (${progress.percentage}%)`}
                  >
                    <div className="relative w-6 h-6 flex items-center justify-center">
                      <svg className="w-6 h-6 -rotate-90" viewBox="0 0 32 32">
                        <circle
                          cx="16"
                          cy="16"
                          r="12"
                          className="stroke-current opacity-15"
                          strokeWidth="3"
                          fill="none"
                        />
                        <circle
                          cx="16"
                          cy="16"
                          r="12"
                          className="stroke-emerald-500 transition-all duration-500 ease-out"
                          strokeWidth="3"
                          strokeDasharray={2 * Math.PI * 12}
                          strokeDashoffset={2 * Math.PI * 12 - (progress.percentage / 100) * 2 * Math.PI * 12}
                          strokeLinecap="round"
                          fill="none"
                        />
                      </svg>
                      <span className="absolute text-[8px] font-mono font-bold leading-none">
                        {progress.percentage}%
                      </span>
                    </div>
                    <span className="mono text-[9px] opacity-60 hidden sm:inline">
                      {progress.completed}/{progress.total}
                    </span>
                  </div>
                )}

                {/* Progress Archetype: Numeric Pill */}
                {hasChildren && options.progressStyle === 'compact' && (
                  <span
                    className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-mono font-bold border shadow-xs ml-auto sm:ml-0 ${theme.badgeBg} ${theme.badgeText} ${theme.cardBorder}`}
                    title={`${progress.completed} of ${progress.total} sub-tasks completed`}
                  >
                    <span className="w-1.5 h-1.5 rounded-full bg-current opacity-80" />
                    {progress.completed}/{progress.total}
                  </span>
                )}

                {/* Progress Archetype: Precision Bar */}
                {hasChildren && options.progressStyle === 'bar' && (
                  <span className="mono text-[9px] opacity-60 tracking-wider ml-auto sm:ml-0">
                    [{progress.completed}/{progress.total} • {progress.percentage}%]
                  </span>
                )}
              </div>
            )}
          </div>

          {/* Action Toolbar */}
          <div className="flex items-center gap-0.5 opacity-80 sm:opacity-0 sm:group-hover/node:opacity-100 transition-opacity">
            {/* Quick Priority Reorder (Up / Down) */}
            {onMovePriority && (
              <div className="flex items-center">
                <button
                  type="button"
                  onClick={() => onMovePriority(node.id, 'up')}
                  className="p-1 rounded text-xs opacity-50 hover:opacity-100 hover:bg-black/5 dark:hover:bg-white/5 transition-all cursor-pointer"
                  title="Move Priority Up"
                >
                  <ArrowUp className="w-3 h-3" />
                </button>
                <button
                  type="button"
                  onClick={() => onMovePriority(node.id, 'down')}
                  className="p-1 rounded text-xs opacity-50 hover:opacity-100 hover:bg-black/5 dark:hover:bg-white/5 transition-all cursor-pointer"
                  title="Move Priority Down"
                >
                  <ArrowDown className="w-3 h-3" />
                </button>
              </div>
            )}

            {/* Quick Time Block Button */}
            <button
              type="button"
              onClick={() => setIsTimePickerOpen(!isTimePickerOpen)}
              className={`p-1 rounded text-xs transition-all cursor-pointer ${
                node.timeSlot
                  ? 'opacity-80 text-amber-500 hover:opacity-100 hover:bg-amber-500/10'
                  : 'opacity-50 hover:opacity-100 hover:bg-black/5 dark:hover:bg-white/5'
              }`}
              title={node.timeSlot ? `Adjust time block (${node.timeSlot})` : 'Set estimated time slot (e.g. 9-10 AM)'}
            >
              <Clock className="w-3.5 h-3.5" />
            </button>

            <button
              type="button"
              onClick={() => {
                setIsAddingChild(!isAddingChild);
                setIsExpanded(true);
              }}
              className="p-1 rounded text-xs opacity-60 hover:opacity-100 hover:bg-black/5 dark:hover:bg-white/5 transition-all cursor-pointer"
              title="Add sub-goal"
            >
              <Plus className="w-3.5 h-3.5" />
            </button>

            {!isEditingTitle && (
              <button
                type="button"
                onClick={() => setIsEditingTitle(true)}
                className="p-1 rounded text-xs opacity-60 hover:opacity-100 hover:bg-black/5 dark:hover:bg-white/5 transition-all cursor-pointer"
                title="Edit goal title & time"
              >
                <Edit2 className="w-3.5 h-3.5" />
              </button>
            )}

            <button
              type="button"
              onClick={() => onMoveGoalToOtherDay(node.id)}
              className="p-1 rounded text-xs opacity-60 hover:opacity-100 hover:bg-black/5 dark:hover:bg-white/5 transition-all cursor-pointer"
              title={`Transfer to ${currentPlan === 'today' ? 'Tomorrow' : 'Today'}`}
            >
              <ArrowRightLeft className="w-3.5 h-3.5" />
            </button>

            <button
              type="button"
              onClick={() => onDeleteGoal(node.id)}
              className="p-1 rounded text-xs opacity-40 hover:opacity-100 text-rose-500 transition-all cursor-pointer"
              title="Delete goal"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Inline Time-Block Popover Picker */}
        {isTimePickerOpen && (
          <div className="mt-2.5 z-30">
            <CustomTimePicker
              initialValue={node.timeSlot}
              onSave={(slot) => {
                if (onUpdateTimeSlot) onUpdateTimeSlot(node.id, slot);
                setIsTimePickerOpen(false);
              }}
              onClose={() => setIsTimePickerOpen(false)}
              theme={theme}
              title={`Time Slot for "${node.title}"`}
            />
          </div>
        )}

        {/* Interactive Carry-Forward Decision Prompt */}
        {node.isCarriedOver && !node.completed && !node.carryForwardConfirmed && (
          <div className="mt-2.5 p-2.5 rounded-xl bg-amber-500/10 border border-amber-500/30 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 animate-in fade-in">
            <div className="flex items-center gap-2">
              <span className="text-base">⏳</span>
              <div>
                <p className="text-xs font-serif font-bold text-amber-900 dark:text-amber-200">
                  Incomplete from yesterday • Do you want to continue this?
                </p>
                <p className="mono text-[9px] opacity-60">
                  Choose an action to resolve this carried-forward objective
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1.5 flex-wrap flex-shrink-0">
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onConfirmCarryForward?.(node.id, 'continue');
                }}
                className="px-2.5 py-1 rounded-lg bg-amber-500 hover:bg-amber-600 text-white text-[10px] font-mono font-bold cursor-pointer flex items-center gap-1 shadow-xs transition-colors"
                title="Keep active on today's schedule"
              >
                <Check className="w-3 h-3" /> Continue Today
              </button>

              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onConfirmCarryForward?.(node.id, 'tomorrow');
                }}
                className="px-2.5 py-1 rounded-lg bg-black/10 dark:bg-white/10 hover:bg-black/20 dark:hover:bg-white/20 text-[10px] font-mono font-medium cursor-pointer flex items-center gap-1 transition-colors"
                title="Reschedule to tomorrow"
              >
                <ArrowRight className="w-3 h-3" /> Tomorrow
              </button>

              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setIsAddingChild(true);
                  setIsExpanded(true);
                  onConfirmCarryForward?.(node.id, 'breakdown');
                }}
                className="px-2.5 py-1 rounded-lg bg-indigo-500/15 text-indigo-700 dark:text-indigo-300 hover:bg-indigo-500/25 text-[10px] font-mono font-medium cursor-pointer flex items-center gap-1 transition-colors"
                title="Break this big task into smaller steps"
              >
                <Plus className="w-3 h-3" /> Break Down
              </button>

              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onConfirmCarryForward?.(node.id, 'drop');
                }}
                className="px-2 py-1 rounded-lg text-rose-500 hover:bg-rose-500/10 text-[10px] font-mono cursor-pointer transition-colors"
                title="Drop / Dismiss goal"
              >
                Drop
              </button>
            </div>
          </div>
        )}

        {/* Sub-goals Linear Track for Precision Bar Archetype */}
        {hasChildren && options.progressStyle === 'bar' && (
          <div className="mt-2 pt-1.5 border-t border-black/5 dark:border-white/5">
            <div className={`w-full h-1.5 rounded-full overflow-hidden ${theme.progressBg}`}>
              <div
                className={`h-full rounded-full transition-all duration-500 ease-out ${theme.progressFill}`}
                style={{ width: `${progress.percentage}%` }}
              />
            </div>
          </div>
        )}
      </div>

      {/* Drop indicator: After (Line below) */}
      {dropPosition === 'after' && (
        <div className="absolute -bottom-1.5 inset-x-0 h-1 bg-indigo-500 dark:bg-indigo-400 rounded-full shadow-[0_0_10px_rgba(99,102,241,0.8)] z-40 animate-pulse pointer-events-none" />
      )}

      {/* Inline Sub-Goal Input Form */}
      {isAddingChild && (
        <div className="mt-2 ml-4 sm:ml-6">
          <form
            onSubmit={handleSubGoalSubmit}
            className="p-2.5 rounded-xl border border-black/10 dark:border-white/10 flex flex-col gap-2 bg-white dark:bg-[#131b29] shadow-sm animate-in fade-in"
          >
            <div className="flex items-center gap-2 flex-wrap sm:flex-nowrap">
              <CornerDownRight className="w-3.5 h-3.5 opacity-50 flex-shrink-0" />
              <input
                type="text"
                value={newSubGoalTitle}
                onChange={(e) => setNewSubGoalTitle(e.target.value)}
                placeholder={`Add sub-goal under "${node.title}"... (use #tag or [category])`}
                autoFocus
                className="flex-1 min-w-[140px] bg-transparent border-b border-black/20 dark:border-white/20 px-2 py-1 text-xs font-serif focus:outline-none"
              />

              {subGoalTimeSlot && (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[9px] font-mono font-bold bg-amber-500/15 text-amber-600 dark:text-amber-400 border border-amber-500/30 flex-shrink-0">
                  <Clock className="w-2.5 h-2.5" />
                  {subGoalTimeSlot}
                  <button
                    type="button"
                    onClick={() => setSubGoalTimeSlot(undefined)}
                    className="p-0.5 hover:opacity-100 opacity-60 ml-0.5 cursor-pointer"
                    title="Remove sub-goal time"
                  >
                    <X className="w-2 h-2" />
                  </button>
                </span>
              )}

              <button
                type="button"
                onClick={() => setIsSubGoalTimePickerOpen(!isSubGoalTimePickerOpen)}
                className={`p-1 rounded text-xs transition-colors cursor-pointer ${
                  subGoalTimeSlot
                    ? 'text-amber-500 bg-amber-500/10'
                    : 'opacity-50 hover:opacity-100 hover:bg-black/5 dark:hover:bg-white/5'
                }`}
                title="Pick custom time for sub-goal"
              >
                <Clock className="w-3.5 h-3.5" />
              </button>

              <button
                type="submit"
                className="mono px-3 py-1 bg-black dark:bg-white text-white dark:text-black rounded-full text-[10px] font-semibold cursor-pointer"
              >
                Add
              </button>
              <button
                type="button"
                onClick={() => {
                  setIsAddingChild(false);
                  setNewSubGoalTitle('');
                  setSubGoalTimeSlot(undefined);
                  setIsSubGoalTimePickerOpen(false);
                }}
                className="p-1 opacity-50 hover:opacity-100 cursor-pointer"
                title="Cancel"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>

            {/* Quick category chips in sub-goal addition */}
            <div className="flex items-center gap-1.5 flex-wrap pt-1 border-t border-black/5 dark:border-white/5">
              <span className="text-[9px] font-mono opacity-50">Category:</span>
              {DEFAULT_CATEGORIES.slice(0, 5).map((cat) => {
                const isSelected = subGoalCategory?.toLowerCase() === cat.name.toLowerCase();
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setSubGoalCategory(isSelected ? undefined : cat.name)}
                    className={`px-2 py-0.5 rounded-full text-[9px] font-mono transition-all cursor-pointer flex items-center gap-1 ${
                      isSelected
                        ? `${cat.bgClass} ${cat.textClass} font-bold ring-1 ring-current`
                        : 'opacity-60 hover:opacity-100 hover:bg-black/5 dark:hover:bg-white/5'
                    }`}
                  >
                    <span>{cat.emoji}</span>
                    <span>{cat.name}</span>
                  </button>
                );
              })}
            </div>
          </form>

          {isSubGoalTimePickerOpen && (
            <div className="mt-2">
              <CustomTimePicker
                initialValue={subGoalTimeSlot}
                onSave={(slot) => {
                  setSubGoalTimeSlot(slot);
                  setIsSubGoalTimePickerOpen(false);
                }}
                onClose={() => setIsSubGoalTimePickerOpen(false)}
                theme={theme}
                title="Pick Time for Sub-Goal"
              />
            </div>
          )}
        </div>
      )}

      {/* Nested Children */}
      {hasChildren && isExpanded && (
        <div
          className={`relative mt-1 transition-all ${
            options.branchStyle === 'stepped'
              ? 'pl-5 sm:pl-7 border-none' // Clean Indents: Pure whitespace progressive margins
              : options.branchStyle === 'dots'
              ? 'pl-5 sm:pl-6 border-l-2 border-dotted border-black/20 dark:border-white/25 ml-3 sm:ml-4' // Glowing Nodes: Dotted guide rail
              : 'pl-4 sm:pl-5 border-l-2 border-black/15 dark:border-white/20 ml-3 sm:ml-4' // Precision Rails: Continuous vertical guide rail
          }`}
        >
          {node.children.map((child) => (
            <GoalTreeNode
              key={child.id}
              node={child}
              level={level + 1}
              theme={theme}
              currentPlan={currentPlan}
              options={options}
              onToggleComplete={onToggleComplete}
              onAddSubGoal={onAddSubGoal}
              onUpdateGoalTitle={onUpdateGoalTitle}
              onUpdateTimeSlot={onUpdateTimeSlot}
              onUpdateCategory={onUpdateCategory}
              onDeleteGoal={onDeleteGoal}
              onMoveGoalToOtherDay={onMoveGoalToOtherDay}
              onConfirmCarryForward={onConfirmCarryForward}
              onReorderGoal={onReorderGoal}
              onMovePriority={onMovePriority}
              isAllExpanded={isAllExpanded}
            />
          ))}
        </div>
      )}
    </div>
  );
}
