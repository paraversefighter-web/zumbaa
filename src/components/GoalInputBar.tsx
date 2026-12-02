import React, { useState } from 'react';
import { Plus, Sparkles, ArrowRight } from 'lucide-react';
import { ThemeConfig } from '../utils/themeConfig';
import { PlanDay, UIOptions } from '../types';

interface GoalInputBarProps {
  theme: ThemeConfig;
  currentPlan: PlanDay;
  options: UIOptions;
  onAddGoal: (title: string) => void;
}

export default function GoalInputBar({
  theme,
  currentPlan,
  options,
  onAddGoal
}: GoalInputBarProps) {
  const [title, setTitle] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    onAddGoal(title.trim());
    setTitle('');
  };

  const placeholderText =
    currentPlan === 'today'
      ? "Add today's high-priority objective... (e.g. 'Deploy release v2', 'Write research paper')"
      : "Schedule objective for tomorrow... (e.g. 'Client presentation', 'Deep study session')";

  const getContainerStyle = () => {
    switch (options.cardStyle) {
      case 'glass':
        return `${theme.cardBg} bg-opacity-70 backdrop-blur-xl border border-white/10 shadow-lg`;
      case 'elevated':
        return `${theme.cardBg} ${theme.cardBorder} border shadow-xl shadow-black/10`;
      case 'minimal':
      default:
        return `${theme.cardBg} ${theme.cardBorder} border shadow-xs`;
    }
  };

  const isCompact = options.density === 'compact';

  return (
    <form
      onSubmit={handleSubmit}
      className={`rounded-2xl flex items-center gap-2 transition-all ${getContainerStyle()} ${
        isCompact ? 'p-2' : 'p-2.5 sm:p-3'
      }`}
    >
      <div className="relative flex-1 flex items-center">
        <input
          type="text"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder={placeholderText}
          className={`w-full bg-black/15 border px-3.5 sm:px-4 py-2 sm:py-2.5 rounded-xl text-xs sm:text-sm font-medium focus:outline-none transition-all placeholder:opacity-45 ${theme.inputBorder} ${theme.textMain} focus:ring-2 focus:ring-current`}
        />
        {title.trim() && (
          <span className={`hidden sm:inline-block absolute right-3 text-[10px] font-mono opacity-50 ${theme.textMuted}`}>
            Press Enter ↵
          </span>
        )}
      </div>

      <button
        type="submit"
        disabled={!title.trim()}
        className={`px-3.5 sm:px-4 py-2 sm:py-2.5 rounded-xl font-bold text-xs flex items-center gap-1.5 transition-all shadow-sm flex-shrink-0 ${
          title.trim()
            ? `${theme.accentBg} ${theme.accentText} cursor-pointer hover:scale-[1.02]`
            : 'opacity-35 cursor-not-allowed bg-black/20 text-slate-500'
        }`}
      >
        <Plus className="w-4 h-4 stroke-[2.5]" />
        <span className="hidden sm:inline">Add Objective</span>
      </button>
    </form>
  );
}
