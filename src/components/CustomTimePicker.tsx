import React, { useState } from 'react';
import {
  Clock,
  Sunrise,
  SunMedium,
  Sunset,
  Check,
  X,
  RotateCcw,
  Sparkles
} from 'lucide-react';
import { ThemeConfig } from '../utils/themeConfig';
import {
  formatTimeRangeFrom24h,
  addMinutesTo24h,
  calculateDurationMinutes,
  formatDuration,
  parse24hFromSlot,
  getCurrent24hTime,
  getTimeSlotPeriod,
  QUICK_TIME_PILLS
} from '../utils/timeBlockUtils';

interface CustomTimePickerProps {
  initialValue?: string;
  onSave: (timeSlot?: string) => void;
  onClose: () => void;
  theme?: ThemeConfig;
  title?: string;
}

export default function CustomTimePicker({
  initialValue,
  onSave,
  onClose,
  theme,
  title = 'Select Goal Time'
}: CustomTimePickerProps) {
  // Parse initial 24h start and end times
  const parsed = parse24hFromSlot(initialValue);
  const [startTime, setStartTime] = useState<string>(parsed.start);
  const [endTime, setEndTime] = useState<string>(parsed.end);
  const [customText, setCustomText] = useState<string>(initialValue || '');
  const [activeTab, setActiveTab] = useState<'picker' | 'presets' | 'text'>('picker');

  // Compute live duration & formatted slot
  const durationMins = calculateDurationMinutes(startTime, endTime);
  const formattedSlot = formatTimeRangeFrom24h(startTime, endTime);
  const currentSlotToSave = activeTab === 'text' ? customText.trim() : formattedSlot;
  const period = getTimeSlotPeriod(currentSlotToSave);

  const handleSetNow = () => {
    const now = getCurrent24hTime();
    setStartTime(now);
    setEndTime(addMinutesTo24h(now, 60));
  };

  const handleApplyDuration = (minutes: number) => {
    setEndTime(addMinutesTo24h(startTime, minutes));
  };

  const handlePresetSelect = (preset: string) => {
    const p = parse24hFromSlot(preset);
    setStartTime(p.start);
    setEndTime(p.end);
    setCustomText(preset);
    onSave(preset);
    onClose();
  };

  const handleSave = () => {
    if (activeTab === 'text') {
      onSave(customText.trim() || undefined);
    } else {
      onSave(formattedSlot || undefined);
    }
    onClose();
  };

  const handleClear = () => {
    onSave(undefined);
    onClose();
  };

  return (
    <div className="p-4 rounded-xl border shadow-xl animate-in fade-in zoom-in-95 bg-white dark:bg-[#131b29] text-slate-900 dark:text-slate-100 border-black/15 dark:border-white/15 w-full max-w-sm text-left">
      {/* Header */}
      <div className="flex items-center justify-between pb-3 mb-3 border-b border-black/10 dark:border-white/10">
        <div className="flex items-center gap-2">
          <Clock className="w-4 h-4 text-amber-500" />
          <h4 className="mono text-xs font-bold tracking-tight">{title}</h4>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="p-1 rounded opacity-50 hover:opacity-100 hover:bg-black/5 dark:hover:bg-white/5 cursor-pointer"
          title="Close"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Mode Tabs */}
      <div className="flex gap-1 p-1 mb-3 rounded-lg bg-black/5 dark:bg-white/5 text-[11px] mono">
        <button
          type="button"
          onClick={() => setActiveTab('picker')}
          className={`flex-1 py-1 rounded text-center transition-all cursor-pointer ${
            activeTab === 'picker'
              ? 'bg-white dark:bg-black font-bold shadow-xs'
              : 'opacity-60 hover:opacity-100'
          }`}
        >
          Custom Clock
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('presets')}
          className={`flex-1 py-1 rounded text-center transition-all cursor-pointer ${
            activeTab === 'presets'
              ? 'bg-white dark:bg-black font-bold shadow-xs'
              : 'opacity-60 hover:opacity-100'
          }`}
        >
          Quick Slots
        </button>
        <button
          type="button"
          onClick={() => {
            setActiveTab('text');
            if (!customText) setCustomText(formattedSlot);
          }}
          className={`flex-1 py-1 rounded text-center transition-all cursor-pointer ${
            activeTab === 'text'
              ? 'bg-white dark:bg-black font-bold shadow-xs'
              : 'opacity-60 hover:opacity-100'
          }`}
        >
          Free Text
        </button>
      </div>

      {/* Tab 1: Interactive Clock Picker */}
      {activeTab === 'picker' && (
        <div className="space-y-3">
          {/* Start and End Time Inputs */}
          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="mono text-[10px] opacity-70">Start Time</label>
                <button
                  type="button"
                  onClick={handleSetNow}
                  className="mono text-[9px] text-amber-500 hover:underline cursor-pointer flex items-center gap-0.5"
                >
                  <Sparkles className="w-2.5 h-2.5" /> Now
                </button>
              </div>
              <input
                type="time"
                value={startTime}
                onChange={(e) => {
                  setStartTime(e.target.value);
                  // Keep end time ahead
                  if (e.target.value >= endTime) {
                    setEndTime(addMinutesTo24h(e.target.value, 60));
                  }
                }}
                className="w-full bg-black/5 dark:bg-white/5 border border-black/15 dark:border-white/15 px-2.5 py-1.5 rounded-lg mono text-xs font-semibold focus:outline-none focus:border-amber-500"
              />
            </div>

            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="mono text-[10px] opacity-70">End Time</label>
                <span className="mono text-[9px] opacity-50">
                  {formatDuration(durationMins)}
                </span>
              </div>
              <input
                type="time"
                value={endTime}
                onChange={(e) => setEndTime(e.target.value)}
                className="w-full bg-black/5 dark:bg-white/5 border border-black/15 dark:border-white/15 px-2.5 py-1.5 rounded-lg mono text-xs font-semibold focus:outline-none focus:border-amber-500"
              />
            </div>
          </div>

          {/* Quick Duration Additions */}
          <div>
            <span className="mono text-[10px] opacity-60 block mb-1">
              Quick Duration:
            </span>
            <div className="flex gap-1 flex-wrap">
              {[
                { label: '+30m', mins: 30 },
                { label: '+45m', mins: 45 },
                { label: '+1h', mins: 60 },
                { label: '+1.5h', mins: 90 },
                { label: '+2h', mins: 120 },
                { label: '+3h', mins: 180 }
              ].map(({ label, mins }) => (
                <button
                  key={label}
                  type="button"
                  onClick={() => handleApplyDuration(mins)}
                  className={`mono text-[10px] px-2 py-0.5 rounded border border-black/15 dark:border-white/15 transition-all cursor-pointer ${
                    durationMins === mins
                      ? 'bg-black dark:bg-white text-white dark:text-black font-bold border-transparent'
                      : 'opacity-75 hover:opacity-100 hover:border-black dark:hover:border-white'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Tab 2: Presets */}
      {activeTab === 'presets' && (
        <div className="space-y-2">
          <span className="mono text-[10px] opacity-60 block">
            Select a common time window:
          </span>
          <div className="grid grid-cols-2 gap-1.5">
            {QUICK_TIME_PILLS.map((pill) => (
              <button
                key={pill}
                type="button"
                onClick={() => handlePresetSelect(pill)}
                className={`mono text-xs px-2.5 py-2 rounded-lg border text-left transition-all cursor-pointer flex items-center justify-between ${
                  initialValue === pill
                    ? 'bg-black dark:bg-white text-white dark:text-black font-bold border-transparent'
                    : 'border-black/15 dark:border-white/15 hover:border-black dark:hover:border-white opacity-80 hover:opacity-100'
                }`}
              >
                <span>{pill}</span>
                {initialValue === pill && <Check className="w-3 h-3" />}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Tab 3: Freeform Text */}
      {activeTab === 'text' && (
        <div className="space-y-2">
          <span className="mono text-[10px] opacity-60 block">
            Type your exact time slot freely:
          </span>
          <input
            type="text"
            value={customText}
            onChange={(e) => setCustomText(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') handleSave();
              if (e.key === 'Escape') onClose();
            }}
            placeholder="e.g. 7:15 - 8:30 AM, 14:00 - 15:30, Night Shift"
            className="w-full bg-black/5 dark:bg-white/5 border border-black/15 dark:border-white/15 px-3 py-2 rounded-lg mono text-xs font-semibold focus:outline-none focus:border-amber-500"
            autoFocus
          />
          <p className="mono text-[10px] opacity-50">
            Accepts any custom format e.g. "9:15-10:45 AM", "3:00 PM", "Night Shift 10-11 PM".
          </p>
        </div>
      )}

      {/* Live Formatted Preview & Period Indicator */}
      <div className="mt-3.5 pt-2.5 border-t border-black/10 dark:border-white/10 flex items-center justify-between">
        <div className="flex items-center gap-1.5 text-xs">
          {period === 'morning' && <Sunrise className="w-3.5 h-3.5 text-amber-500" />}
          {period === 'afternoon' && <SunMedium className="w-3.5 h-3.5 text-orange-400" />}
          {period === 'evening' && <Sunset className="w-3.5 h-3.5 text-indigo-400" />}
          <span className="font-mono font-bold text-[11px] text-amber-600 dark:text-amber-400">
            {currentSlotToSave || 'No time set'}
          </span>
          {activeTab === 'picker' && durationMins > 0 && (
            <span className="mono text-[10px] opacity-50">
              ({formatDuration(durationMins)})
            </span>
          )}
        </div>
      </div>

      {/* Action Buttons */}
      <div className="flex items-center justify-between gap-2 mt-3 pt-2 border-t border-black/10 dark:border-white/10">
        <div>
          {initialValue ? (
            <button
              type="button"
              onClick={handleClear}
              className="mono text-[10px] text-rose-500 hover:underline cursor-pointer"
            >
              Clear Time
            </button>
          ) : (
            <button
              type="button"
              onClick={onClose}
              className="mono text-[10px] opacity-50 hover:opacity-100 cursor-pointer"
            >
              Cancel
            </button>
          )}
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={onClose}
            className="mono text-[11px] px-2.5 py-1 rounded border border-black/15 dark:border-white/15 opacity-70 hover:opacity-100 cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleSave}
            className="mono text-[11px] px-3.5 py-1 rounded bg-black dark:bg-white text-white dark:text-black font-bold cursor-pointer hover:opacity-90 transition-opacity"
          >
            Set Goal Time
          </button>
        </div>
      </div>
    </div>
  );
}
