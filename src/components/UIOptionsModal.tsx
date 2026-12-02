import React from 'react';
import {
  SlidersHorizontal,
  X,
  Check,
  Eye,
  Sparkles,
  LayoutGrid,
  Minimize2,
  Maximize2,
  PieChart,
  GitBranch,
  Layers,
  RotateCcw,
  Calendar,
  FastForward,
  CheckCircle2,
  Clock
} from 'lucide-react';
import {
  UIOptions,
  LayoutDensity,
  CardStyle,
  ProgressStyle,
  BranchStyle
} from '../types';
import { ThemeConfig } from '../utils/themeConfig';

interface UIOptionsModalProps {
  isOpen: boolean;
  onClose: () => void;
  options: UIOptions;
  onChangeOptions: React.Dispatch<React.SetStateAction<UIOptions>>;
  theme: ThemeConfig;
  onResetDefaults: () => void;
  onSimulateDateRollover?: (days: number) => void;
}

export default function UIOptionsModal({
  isOpen,
  onClose,
  options,
  onChangeOptions,
  theme,
  onResetDefaults,
  onSimulateDateRollover
}: UIOptionsModalProps) {
  if (!isOpen) return null;

  const setOption = <K extends keyof UIOptions>(key: K, value: UIOptions[K]) => {
    onChangeOptions((prev) => ({ ...prev, [key]: value }));
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6">
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-black/65 backdrop-blur-md transition-opacity animate-in fade-in"
        onClick={onClose}
      />

      {/* Modal Container */}
      <div
        className={`relative z-50 w-full max-w-xl max-h-[90vh] overflow-y-auto rounded-3xl border shadow-2xl transition-all ${theme.bgPage} ${theme.textMain} ${theme.cardBorder} animate-in zoom-in-95 duration-200`}
      >
        {/* Header */}
        <div
          className={`sticky top-0 z-10 px-6 py-4 border-b flex items-center justify-between backdrop-blur-xl ${theme.cardBg} bg-opacity-90 ${theme.cardBorder}`}
        >
          <div className="flex items-center gap-3">
            <div
              className={`w-9 h-9 rounded-2xl flex items-center justify-center border shadow-sm ${theme.badgeBg} ${theme.cardBorder}`}
            >
              <SlidersHorizontal className="w-4 h-4 text-current" />
            </div>
            <div>
              <h2 className="text-base font-bold tracking-tight">Display & Experience Options</h2>
              <p className={`text-xs ${theme.textMuted}`}>
                Fine-tune interface density, surface aesthetics & animations
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className={`p-2 rounded-xl hover:bg-black/20 transition-colors ${theme.textMuted} hover:${theme.textMain}`}
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Options Body */}
        <div className="p-6 space-y-6 text-sm">
          {/* Option 1: Layout Density */}
          <div className="space-y-2.5">
            <label className="text-xs font-bold uppercase tracking-wider flex items-center gap-2 opacity-80">
              <LayoutGrid className="w-3.5 h-3.5" />
              <span>Layout Density</span>
            </label>
            <div className="grid grid-cols-2 gap-2.5">
              {[
                {
                  id: 'comfortable' as LayoutDensity,
                  title: 'Comfortable',
                  desc: 'Generous padding, high negative space & relaxed breathing room'
                },
                {
                  id: 'compact' as LayoutDensity,
                  title: 'Compact',
                  desc: 'Streamlined heights, tight margins & maximized viewport density'
                }
              ].map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setOption('density', item.id)}
                  className={`p-3.5 rounded-2xl border text-left transition-all ${
                    theme.cardBg
                  } ${
                    options.density === item.id
                      ? `border-current ring-1 ring-current shadow-md ${theme.textMain}`
                      : `${theme.cardBorder} opacity-70 hover:opacity-100`
                  }`}
                >
                  <div className="flex items-center justify-between mb-1">
                    <span className="font-bold text-xs">{item.title}</span>
                    {options.density === item.id && (
                      <Check className="w-3.5 h-3.5 text-emerald-400 stroke-[3]" />
                    )}
                  </div>
                  <p className={`text-[11px] leading-relaxed ${theme.textMuted}`}>
                    {item.desc}
                  </p>
                </button>
              ))}
            </div>
          </div>

          {/* Option 2: Surface Styling */}
          <div className="space-y-2.5">
            <label className="text-xs font-bold uppercase tracking-wider flex items-center gap-2 opacity-80">
              <Layers className="w-3.5 h-3.5" />
              <span>Surface Finish & Depth</span>
            </label>
            <div className="grid grid-cols-3 gap-2.5">
              {[
                {
                  id: 'glass' as CardStyle,
                  name: 'Frosted Glass',
                  desc: 'Subtle backdrop blur & specular edge'
                },
                {
                  id: 'minimal' as CardStyle,
                  name: 'Pure Matte',
                  desc: 'Solid opaque contrast with crisp borders'
                },
                {
                  id: 'elevated' as CardStyle,
                  name: 'Layered Depth',
                  desc: 'Gentle ambient shadows & floating cards'
                }
              ].map((style) => (
                <button
                  key={style.id}
                  type="button"
                  onClick={() => setOption('cardStyle', style.id)}
                  className={`p-3 rounded-2xl border text-left transition-all ${
                    theme.cardBg
                  } ${
                    options.cardStyle === style.id
                      ? `border-current ring-1 ring-current shadow-md ${theme.textMain}`
                      : `${theme.cardBorder} opacity-70 hover:opacity-100`
                  }`}
                >
                  <div className="flex items-center justify-between mb-1">
                    <span className="font-bold text-xs">{style.name}</span>
                    {options.cardStyle === style.id && (
                      <Check className="w-3.5 h-3.5 text-emerald-400 stroke-[3]" />
                    )}
                  </div>
                  <p className={`text-[10px] leading-relaxed ${theme.textMuted}`}>
                    {style.desc}
                  </p>
                </button>
              ))}
            </div>
          </div>

          {/* Option 3: Progress Meter Visualization */}
          <div className="space-y-2.5">
            <label className="text-xs font-bold uppercase tracking-wider flex items-center gap-2 opacity-80">
              <PieChart className="w-3.5 h-3.5" />
              <span>Progress Meter Archetype</span>
            </label>
            <div className="grid grid-cols-3 gap-2.5">
              {[
                {
                  id: 'bar' as ProgressStyle,
                  name: 'Precision Bar',
                  desc: 'Gradient linear track'
                },
                {
                  id: 'ring' as ProgressStyle,
                  name: 'Radial Ring',
                  desc: 'Circular donut gauge'
                },
                {
                  id: 'compact' as ProgressStyle,
                  name: 'Numeric Pill',
                  desc: 'Discrete fraction badge'
                }
              ].map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => setOption('progressStyle', p.id)}
                  className={`p-3 rounded-2xl border text-left transition-all ${
                    theme.cardBg
                  } ${
                    options.progressStyle === p.id
                      ? `border-current ring-1 ring-current shadow-md ${theme.textMain}`
                      : `${theme.cardBorder} opacity-70 hover:opacity-100`
                  }`}
                >
                  <div className="flex items-center justify-between mb-1">
                    <span className="font-bold text-xs">{p.name}</span>
                    {options.progressStyle === p.id && (
                      <Check className="w-3.5 h-3.5 text-emerald-400 stroke-[3]" />
                    )}
                  </div>
                  <p className={`text-[10px] leading-relaxed ${theme.textMuted}`}>
                    {p.desc}
                  </p>
                </button>
              ))}
            </div>
          </div>

          {/* Option 4: Tree Hierarchy Branch Style */}
          <div className="space-y-2.5">
            <label className="text-xs font-bold uppercase tracking-wider flex items-center gap-2 opacity-80">
              <GitBranch className="w-3.5 h-3.5" />
              <span>Tree Branch Connecting Style</span>
            </label>
            <div className="grid grid-cols-3 gap-2.5">
              {[
                {
                  id: 'line' as BranchStyle,
                  name: 'Precision Rails',
                  desc: 'Clean subtle guide lines linking nodes'
                },
                {
                  id: 'stepped' as BranchStyle,
                  name: 'Clean Indents',
                  desc: 'Pure whitespace progressive margins'
                },
                {
                  id: 'dots' as BranchStyle,
                  name: 'Glowing Nodes',
                  desc: 'Subtle glowing depth markers'
                }
              ].map((b) => (
                <button
                  key={b.id}
                  type="button"
                  onClick={() => setOption('branchStyle', b.id)}
                  className={`p-3 rounded-2xl border text-left transition-all ${
                    theme.cardBg
                  } ${
                    options.branchStyle === b.id
                      ? `border-current ring-1 ring-current shadow-md ${theme.textMain}`
                      : `${theme.cardBorder} opacity-70 hover:opacity-100`
                  }`}
                >
                  <div className="flex items-center justify-between mb-1">
                    <span className="font-bold text-xs">{b.name}</span>
                    {options.branchStyle === b.id && (
                      <Check className="w-3.5 h-3.5 text-emerald-400 stroke-[3]" />
                    )}
                  </div>
                  <p className={`text-[10px] leading-relaxed ${theme.textMuted}`}>
                    {b.desc}
                  </p>
                </button>
              ))}
            </div>
          </div>

          {/* Option 5: Toggles (Focus Mode, Celebrations, Stats Banner) */}
          <div className="space-y-3 pt-2 border-t border-black/10">
            {/* Focus Mode */}
            <div className="flex items-center justify-between p-3 rounded-2xl bg-black/10 border border-white/5">
              <div className="space-y-0.5">
                <div className="font-bold text-xs flex items-center gap-1.5">
                  <Eye className="w-3.5 h-3.5 text-amber-400" />
                  <span>Focus Mode (Dim Completed Tasks)</span>
                </div>
                <p className={`text-[11px] ${theme.textMuted}`}>
                  Dims finished items to 40% opacity to highlight remaining priorities.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setOption('focusMode', !options.focusMode)}
                className={`w-11 h-6 rounded-full transition-colors relative flex items-center p-1 ${
                  options.focusMode ? 'bg-emerald-500' : 'bg-black/40'
                }`}
              >
                <div
                  className={`w-4 h-4 rounded-full bg-white transition-transform ${
                    options.focusMode ? 'translate-x-5' : 'translate-x-0'
                  }`}
                />
              </button>
            </div>

            {/* Micro-Celebrations */}
            <div className="flex items-center justify-between p-3 rounded-2xl bg-black/10 border border-white/5">
              <div className="space-y-0.5">
                <div className="font-bold text-xs flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5 text-purple-400" />
                  <span>Completion Celebrations</span>
                </div>
                <p className={`text-[11px] ${theme.textMuted}`}>
                  Subtle particle sparkles burst when completing goals.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setOption('celebrations', !options.celebrations)}
                className={`w-11 h-6 rounded-full transition-colors relative flex items-center p-1 ${
                  options.celebrations ? 'bg-emerald-500' : 'bg-black/40'
                }`}
              >
                <div
                  className={`w-4 h-4 rounded-full bg-white transition-transform ${
                    options.celebrations ? 'translate-x-5' : 'translate-x-0'
                  }`}
                />
              </button>
            </div>

            {/* Show/Hide Stats Banner */}
            <div className="flex items-center justify-between p-3 rounded-2xl bg-black/10 border border-white/5">
              <div className="space-y-0.5">
                <div className="font-bold text-xs flex items-center gap-1.5">
                  <PieChart className="w-3.5 h-3.5 text-blue-400" />
                  <span>Overview Stats Banner</span>
                </div>
                <p className={`text-[11px] ${theme.textMuted}`}>
                  Show top analytics summary card with progress calculations.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setOption('showStatsBanner', !options.showStatsBanner)}
                className={`w-11 h-6 rounded-full transition-colors relative flex items-center p-1 ${
                  options.showStatsBanner ? 'bg-emerald-500' : 'bg-black/40'
                }`}
              >
                <div
                  className={`w-4 h-4 rounded-full bg-white transition-transform ${
                    options.showStatsBanner ? 'translate-x-5' : 'translate-x-0'
                  }`}
                />
              </button>
            </div>
          </div>

          {/* Date Rollover Simulation & Diagnostics (User Requirement 5) */}
          {onSimulateDateRollover && (
            <div className="p-4 rounded-2xl border border-amber-500/30 bg-amber-500/[0.06] space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Calendar className="w-4 h-4 text-amber-500" />
                  <span className="text-xs font-bold uppercase tracking-wider">Date-Based Rollover Engine</span>
                </div>
                <span className="mono text-[10px] px-2 py-0.5 rounded bg-amber-500/20 text-amber-700 dark:text-amber-300 font-bold">
                  Active
                </span>
              </div>
              <p className={`text-[11px] ${theme.textMuted}`}>
                Tasks are tracked by local calendar date (<code className="font-mono text-[10px]">YYYY-MM-DD</code>). When the day advances, "Tomorrow" tasks automatically move to "Today", and yesterday's tasks are archived to history.
              </p>
              <div className="flex items-center gap-2 pt-1 flex-wrap">
                <button
                  type="button"
                  onClick={() => {
                    onSimulateDateRollover(1);
                    onClose();
                  }}
                  className="mono text-xs px-3 py-1.5 rounded-xl bg-amber-500 hover:bg-amber-600 text-white font-bold flex items-center gap-1.5 cursor-pointer shadow-xs transition-colors"
                >
                  <FastForward className="w-3.5 h-3.5" />
                  <span>Simulate Next Day (+1d)</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onSimulateDateRollover(2);
                    onClose();
                  }}
                  className="mono text-xs px-3 py-1.5 rounded-xl border border-amber-500/40 hover:bg-amber-500/10 font-bold flex items-center gap-1.5 cursor-pointer transition-colors"
                >
                  <Clock className="w-3.5 h-3.5" />
                  <span>Simulate +2 Days</span>
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div
          className={`px-6 py-4 border-t flex items-center justify-between ${theme.cardBg} ${theme.cardBorder}`}
        >
          <button
            type="button"
            onClick={onResetDefaults}
            className={`flex items-center gap-1.5 text-xs font-semibold hover:underline ${theme.textMuted}`}
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset to Clean Defaults</span>
          </button>

          <button
            type="button"
            onClick={onClose}
            className={`px-5 py-2 rounded-xl text-xs font-bold shadow-md transition-all ${theme.accentBg} ${theme.accentText}`}
          >
            Apply & Save
          </button>
        </div>
      </div>
    </div>
  );
}
