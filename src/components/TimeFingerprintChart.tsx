import React, { useState, useMemo, useRef } from 'react';
import {
  Clock,
  Sparkles,
  Zap,
  Sun,
  Sunrise,
  Sunset,
  Moon,
  TrendingUp,
  Download,
  Share2,
  CheckCircle2,
  Copy,
  Info,
  Layers,
  Filter,
  Flame,
  Award,
  Calendar,
  Compass,
  Film,
  RotateCcw,
  Trash2,
  AlertTriangle,
  Plus,
  Check,
  Play
} from 'lucide-react';
import {
  HourlyActivity,
  TimeFingerprintData,
  CircadianArchetype,
  TIME_SECTORS,
  TimeOfDaySector,
  formatHour12,
  formatHour24
} from '../utils/timeFingerprintUtils';
import { ThemeConfig } from '../utils/themeConfig';
import { toPng } from 'html-to-image';

interface TimeFingerprintChartProps {
  data: TimeFingerprintData;
  timeFilter: 'all' | '30d' | '7d' | 'today';
  onChangeTimeFilter: (filter: 'all' | '30d' | '7d' | 'today') => void;
  selectedCategory: string;
  onChangeCategory: (category: string) => void;
  availableCategories: string[];
  theme: ThemeConfig;
  onResetData?: (mode: 'scratch' | 'preset', presetId?: string) => void;
  onLogCompletionHour?: (hour: number, category?: string, title?: string) => void;
  onOpenAnimatedExport?: (graphType: 'area' | 'bar' | 'heatmap' | 'velocity') => void;
}

export default function TimeFingerprintChart({
  data,
  timeFilter,
  onChangeTimeFilter,
  selectedCategory,
  onChangeCategory,
  availableCategories,
  theme,
  onResetData,
  onLogCompletionHour,
  onOpenAnimatedExport
}: TimeFingerprintChartProps) {
  const [hoveredHour, setHoveredHour] = useState<HourlyActivity | null>(null);
  const [activeViewMode, setActiveViewMode] = useState<'flame' | 'petals' | 'ring'>('flame');
  const [copiedSummary, setCopiedSummary] = useState(false);
  const [isExportingPng, setIsExportingPng] = useState(false);
  const [showResetModal, setShowResetModal] = useState(false);
  const [stampFeedback, setStampFeedback] = useState<string | null>(null);
  const [customStampCategory, setCustomStampCategory] = useState<string>('Work');

  const cardRef = useRef<HTMLDivElement | null>(null);

  // Current real-time hour of the day for live indicator
  const now = new Date();
  const currentHourExact = now.getHours() + now.getMinutes() / 60;
  const currentHourInt = now.getHours();

  // Clock dimensions
  const size = 480;
  const center = size / 2;
  const outerRadius = 190;
  const innerRadius = 46;
  const maxRadiusSpread = outerRadius - innerRadius;

  // Selected or hovered hour
  const inspectedHour = hoveredHour || (data.totalCompleted > 0 ? data.peakHour : data.hourly[currentHourInt]) || data.hourly[10];

  // Polar to Cartesian conversion (0 hour = top / 12 o'clock midnight)
  const polarToCartesian = (angleDeg: number, radius: number) => {
    // Angle: 0 deg at top (minus 90 deg from standard cartesian)
    const angleRad = ((angleDeg - 90) * Math.PI) / 180;
    return {
      x: center + radius * Math.cos(angleRad),
      y: center + radius * Math.sin(angleRad)
    };
  };

  // Generate smooth closed polar curve path for "flame" mode
  const flamePath = useMemo(() => {
    const points: { x: number; y: number }[] = [];
    const count = data.hourly.length; // 24

    for (let i = 0; i < count; i++) {
      const h = data.hourly[i];
      const angle = (h.hour / 24) * 360;
      // Minimum radius floor so empty hours still form a subtle smooth base
      const r = innerRadius + (h.intensity > 0 ? h.intensity * maxRadiusSpread : (data.totalCompleted === 0 ? 2 : 5));
      points.push(polarToCartesian(angle, r));
    }

    if (points.length === 0) return '';

    // Catmull-Rom or cubic spline to close loop smoothly
    let d = `M ${points[0].x} ${points[0].y}`;
    for (let i = 0; i < points.length; i++) {
      const p0 = points[(i - 1 + points.length) % points.length];
      const p1 = points[i];
      const p2 = points[(i + 1) % points.length];
      const p3 = points[(i + 2) % points.length];

      const cp1x = p1.x + (p2.x - p0.x) / 6;
      const cp1y = p1.y + (p2.y - p0.y) / 6;
      const cp2x = p2.x - (p3.x - p1.x) / 6;
      const cp2y = p2.y - (p3.y - p1.y) / 6;

      d += ` C ${cp1x} ${cp1y}, ${cp2x} ${cp2y}, ${p2.x} ${p2.y}`;
    }
    d += ' Z';
    return d;
  }, [data.hourly, data.totalCompleted]);

  // Handle stamping a completed task at an hour
  const handleStampHour = (hour: number, cat?: string) => {
    const categoryToUse = cat || customStampCategory || 'General';
    if (onLogCompletionHour) {
      onLogCompletionHour(hour, categoryToUse, `Manual Stamped Focus Block (${formatHour12(hour)})`);
      const hObj = data.hourly[hour];
      setHoveredHour(hObj);
      setStampFeedback(`+1 Logged at ${formatHour12(hour)}!`);
      setTimeout(() => setStampFeedback(null), 2200);
    }
  };

  // Copy textual fingerprint summary to clipboard
  const handleCopySummary = () => {
    const text = `🕒 Zumba Circadian Fingerprint: ${data.archetype.title} ${data.archetype.badge}
⚡ Power Window: ${data.archetype.primaryHours} (Peak: ${data.archetype.peakHourFormatted})
📊 Consistency Score: ${data.archetype.consistencyScore}%
🌅 Morning: ${data.morningShare}% | ⚡ Afternoon: ${data.afternoonShare}% | 🌙 Evening/Night: ${data.eveningShare + data.nightShare}%
🎯 Deep Work Recommendation: ${data.archetype.recommendedDeepWork}
Tracked with Zumba Goal Architecture 🚀`;

    navigator.clipboard.writeText(text);
    setCopiedSummary(true);
    setTimeout(() => setCopiedSummary(false), 2500);
  };

  // Download high-resolution PNG
  const handleDownloadPng = async () => {
    if (!cardRef.current) return;
    try {
      setIsExportingPng(true);
      const dataUrl = await toPng(cardRef.current, {
        pixelRatio: 2,
        backgroundColor: '#09090b',
        cacheBust: true
      });
      const link = document.createElement('a');
      link.href = dataUrl;
      link.download = `zumba-circadian-fingerprint-${data.archetype.id}.png`;
      link.click();
    } catch (e) {
      console.error('PNG export failed', e);
    } finally {
      setIsExportingPng(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Filter & Toolbar Bar */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 p-3.5 rounded-2xl bg-black/5 dark:bg-white/5 border border-black/10 dark:border-white/10">
        <div className="flex items-center gap-2 flex-wrap">
          <div className="flex items-center gap-1 bg-black/10 dark:bg-black/40 p-1 rounded-xl border border-black/10 dark:border-white/10">
            <span className="mono text-[10px] uppercase font-bold opacity-60 px-2 flex items-center gap-1">
              <Calendar className="w-3 h-3" /> Timeframe:
            </span>
            {(['all', '30d', '7d', 'today'] as const).map((tf) => (
              <button
                key={tf}
                type="button"
                onClick={() => onChangeTimeFilter(tf)}
                className={`mono text-xs px-2.5 py-1 rounded-lg transition-all cursor-pointer ${
                  timeFilter === tf
                    ? 'bg-purple-600 text-white font-bold shadow-xs'
                    : 'opacity-70 hover:opacity-100'
                }`}
              >
                {tf === 'all' ? 'All Time' : tf === '30d' ? '30 Days' : tf === '7d' ? '7 Days' : 'Today'}
              </button>
            ))}
          </div>

          {/* Category Dropdown Filter */}
          {availableCategories.length > 0 && (
            <div className="flex items-center gap-1 bg-black/10 dark:bg-black/40 p-1 rounded-xl border border-black/10 dark:border-white/10">
              <span className="mono text-[10px] uppercase font-bold opacity-60 px-2 flex items-center gap-1">
                <Filter className="w-3 h-3" /> Category:
              </span>
              <select
                value={selectedCategory}
                onChange={(e) => onChangeCategory(e.target.value)}
                aria-label="Filter tasks by category"
                className="mono text-xs bg-transparent border-none outline-none font-semibold cursor-pointer pr-2 text-purple-600 dark:text-purple-300"
              >
                <option value="all">All Categories</option>
                {availableCategories.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>

        {/* View Mode, Reset & Export Actions */}
        <div className="flex items-center gap-2 flex-wrap self-end sm:self-auto">
          {/* View Modes */}
          <div className="flex items-center gap-0.5 bg-black/10 dark:bg-black/40 p-1 rounded-xl border border-black/10 dark:border-white/10">
            <button
              type="button"
              onClick={() => setActiveViewMode('flame')}
              className={`mono text-xs px-2.5 py-1 rounded-lg flex items-center gap-1 cursor-pointer transition-all ${
                activeViewMode === 'flame'
                  ? 'bg-purple-600 text-white font-bold'
                  : 'opacity-70 hover:opacity-100'
              }`}
              title="Smooth radial organic flame ribbon"
            >
              <Flame className="w-3.5 h-3.5" />
              <span>Flame</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveViewMode('petals')}
              className={`mono text-xs px-2.5 py-1 rounded-lg flex items-center gap-1 cursor-pointer transition-all ${
                activeViewMode === 'petals'
                  ? 'bg-purple-600 text-white font-bold'
                  : 'opacity-70 hover:opacity-100'
              }`}
              title="24-Hour Rose Petal radial bars"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>Petals</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveViewMode('ring')}
              className={`mono text-xs px-2.5 py-1 rounded-lg flex items-center gap-1 cursor-pointer transition-all ${
                activeViewMode === 'ring'
                  ? 'bg-purple-600 text-white font-bold'
                  : 'opacity-70 hover:opacity-100'
              }`}
              title="Circadian segmented heat ring"
            >
              <Layers className="w-3.5 h-3.5" />
              <span>Ring</span>
            </button>
          </div>

          {/* Reset / Scratch Button */}
          {onResetData && (
            <button
              type="button"
              onClick={() => setShowResetModal(true)}
              className="mono text-xs px-3 py-1.5 rounded-xl border border-rose-500/30 text-rose-600 dark:text-rose-400 hover:bg-rose-500/10 font-bold flex items-center gap-1.5 cursor-pointer transition-all"
              title="Reset fingerprint data to start from scratch or load preset"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset to Scratch</span>
            </button>
          )}

          {/* Animated Export Trigger */}
          {onOpenAnimatedExport && (
            <button
              type="button"
              onClick={() => onOpenAnimatedExport('heatmap')}
              className="mono text-xs px-3 py-1.5 rounded-xl bg-gradient-to-r from-purple-600 via-indigo-600 to-purple-700 hover:from-purple-500 hover:to-indigo-500 text-white font-bold flex items-center gap-1.5 cursor-pointer shadow-sm transition-all"
              title="Export animated drawing video or GIF"
            >
              <Film className="w-3.5 h-3.5" />
              <span>Animate (Video/GIF)</span>
            </button>
          )}

          {/* Copy Summary */}
          <button
            type="button"
            onClick={handleCopySummary}
            className="mono text-xs px-3 py-1.5 rounded-xl bg-black/10 dark:bg-white/10 hover:bg-black/20 dark:hover:bg-white/20 font-bold flex items-center gap-1.5 cursor-pointer transition-all"
          >
            {copiedSummary ? <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
            <span>{copiedSummary ? 'Copied!' : 'Copy Summary'}</span>
          </button>

          {/* Export PNG */}
          <button
            type="button"
            disabled={isExportingPng}
            onClick={handleDownloadPng}
            className="mono text-xs px-3 py-1.5 rounded-xl bg-black text-white dark:bg-white dark:text-black font-bold hover:opacity-90 flex items-center gap-1.5 cursor-pointer shadow-sm transition-all disabled:opacity-50"
          >
            <Download className="w-3.5 h-3.5" />
            <span>{isExportingPng ? 'Rendering...' : 'Download Card'}</span>
          </button>
        </div>
      </div>

      {/* Scratch Clean Slate Live Guidance Banner */}
      {data.totalCompleted === 0 ? (
        <div className="p-4 sm:p-5 rounded-2xl border border-purple-500/40 bg-gradient-to-r from-purple-950/40 via-indigo-950/30 to-purple-950/40 text-neutral-100 flex flex-col md:flex-row items-start md:items-center justify-between gap-4 animate-in fade-in">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <span className="text-xl">✨</span>
              <h4 className="font-editorial text-base sm:text-lg font-bold text-white">
                Clean Slate Mode · Build Your Fingerprint From Scratch
              </h4>
            </div>
            <p className="text-xs text-neutral-300 max-w-xl">
              Your 24-hour clock face is ready. Click any hour on the dial below to stamp focus quests, or use the quick stamp button to log your current live momentum.
            </p>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <button
              type="button"
              onClick={() => handleStampHour(currentHourInt)}
              className="mono text-xs px-3.5 py-2 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white font-bold flex items-center gap-1.5 cursor-pointer shadow-md transition-all"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>+ Stamp Live ({formatHour12(currentHourInt)})</span>
            </button>

            <button
              type="button"
              onClick={() => setShowResetModal(true)}
              className="mono text-xs px-3.5 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-white font-semibold flex items-center gap-1.5 cursor-pointer transition-all"
            >
              <Sparkles className="w-3.5 h-3.5 text-amber-400" />
              <span>Load Preset Archetype</span>
            </button>
          </div>
        </div>
      ) : (
        /* Interactive Quick Stamp Toolbar */
        <div className="p-3 rounded-xl border border-purple-500/20 bg-purple-950/15 flex items-center justify-between gap-3 text-xs flex-wrap">
          <div className="flex items-center gap-2 text-neutral-300">
            <span className="mono text-[10px] uppercase font-bold text-purple-400">💡 Interactive Dial:</span>
            <span>Click any hour on the clock face to stamp a quest (+1).</span>
            {stampFeedback && (
              <span className="mono text-xs px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 font-bold animate-in fade-in">
                {stampFeedback}
              </span>
            )}
          </div>

          <div className="flex items-center gap-2 ml-auto">
            <span className="mono text-[10px] text-neutral-400">Tag Category:</span>
            <select
              value={customStampCategory}
              onChange={(e) => setCustomStampCategory(e.target.value)}
              className="mono text-xs bg-black/40 border border-white/10 rounded-lg px-2 py-1 text-white outline-none cursor-pointer"
            >
              <option value="Work">Work</option>
              <option value="Study">Study</option>
              <option value="Health">Health</option>
              <option value="Creative">Creative</option>
              <option value="Finance">Finance</option>
              <option value="Personal">Personal</option>
            </select>

            <button
              type="button"
              onClick={() => handleStampHour(currentHourInt)}
              className="mono text-xs px-2.5 py-1 rounded-lg bg-purple-600 hover:bg-purple-500 text-white font-bold flex items-center gap-1 cursor-pointer transition-all"
              title="Stamp a completed quest at your current local time"
            >
              <Plus className="w-3 h-3" />
              <span>+ Now ({formatHour12(currentHourInt)})</span>
            </button>
          </div>
        </div>
      )}

      {/* Main Container Card to Export */}
      <div
        ref={cardRef}
        className="p-5 sm:p-7 rounded-3xl border border-black/10 dark:border-white/10 bg-gradient-to-b from-neutral-900/90 via-neutral-950 to-black text-neutral-100 shadow-2xl space-y-6"
      >
        {/* Header Ribbon & Archetype Badge */}
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 pb-5 border-b border-white/10">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <span className="text-3xl">{data.archetype.badge}</span>
              <h3 className="font-editorial text-2xl sm:text-3xl font-bold tracking-tight text-white">
                {data.archetype.title}
              </h3>
            </div>
            <p className="mono text-xs text-neutral-400 max-w-xl">
              {data.archetype.tagline}. Based on {data.totalCompleted} completed tasks across your circadian cycle.
            </p>
          </div>

          <div className="flex items-center gap-3 bg-white/5 border border-white/10 px-4 py-2.5 rounded-2xl">
            <div className="text-right">
              <span className="mono text-[10px] text-neutral-400 block uppercase font-bold">
                Circadian Consistency
              </span>
              <span className="mono text-xl font-bold text-amber-400">
                {data.archetype.consistencyScore}%
              </span>
            </div>
            <div className="w-10 h-10 rounded-xl bg-amber-500/20 text-amber-400 flex items-center justify-center font-bold">
              <Compass className="w-5 h-5" />
            </div>
          </div>
        </div>

        {/* Center Grid: Clock Face Dial (Left) + Chrono Analytics & Hour Inspector (Right) */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          {/* Radial Clock Face Canvas (7 Cols) */}
          <div className="lg:col-span-7 flex flex-col items-center justify-center relative">
            {/* Ambient Backlight Glow */}
            <div
              className="absolute w-72 h-72 rounded-full blur-3xl opacity-30 pointer-events-none"
              style={{
                backgroundColor:
                  inspectedHour.sector === 'dawn'
                    ? '#f97316'
                    : inspectedHour.sector === 'morning'
                    ? '#eab308'
                    : inspectedHour.sector === 'afternoon'
                    ? '#3b82f6'
                    : inspectedHour.sector === 'evening'
                    ? '#a855f7'
                    : '#06b6d4'
              }}
            />

            <svg
              viewBox={`0 0 ${size} ${size}`}
              className="w-full max-w-[440px] aspect-square overflow-visible select-none drop-shadow-2xl"
            >
              <defs>
                {/* Radial Multi-Color Gradient for Flame */}
                <linearGradient id="flameGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#ec4899" stopOpacity="0.8" />
                  <stop offset="35%" stopColor="#a855f7" stopOpacity="0.85" />
                  <stop offset="70%" stopColor="#3b82f6" stopOpacity="0.9" />
                  <stop offset="100%" stopColor="#06b6d4" stopOpacity="0.8" />
                </linearGradient>

                <linearGradient id="flameStroke" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#f472b6" />
                  <stop offset="50%" stopColor="#c084fc" />
                  <stop offset="100%" stopColor="#38bdf8" />
                </linearGradient>

                <filter id="glowEffect" x="-30%" y="-30%" width="160%" height="160%">
                  <feGaussianBlur stdDeviation="6" result="blur" />
                  <feMerge>
                    <feMergeNode in="blur" />
                    <feMergeNode in="SourceGraphic" />
                  </feMerge>
                </filter>
              </defs>

              {/* 1. Concentric Guide Rings */}
              {[0.25, 0.5, 0.75, 1.0].map((frac) => (
                <circle
                  key={frac}
                  cx={center}
                  cy={center}
                  r={innerRadius + frac * maxRadiusSpread}
                  fill="none"
                  stroke="rgba(255,255,255,0.06)"
                  strokeWidth="1"
                  strokeDasharray={frac === 1.0 ? '0' : '4 4'}
                />
              ))}

              {/* Inner Core Dial */}
              <circle
                cx={center}
                cy={center}
                r={innerRadius}
                fill="#18181b"
                stroke="rgba(255,255,255,0.15)"
                strokeWidth="1.5"
              />

              {/* Inner Dial Branding */}
              <text
                x={center}
                y={center - 8}
                textAnchor="middle"
                className="mono text-[10px] fill-neutral-400 font-bold uppercase tracking-widest"
              >
                24-HR DIAL
              </text>
              <text
                x={center}
                y={center + 12}
                textAnchor="middle"
                className="font-editorial text-sm font-bold fill-white tracking-tight"
              >
                {data.totalCompleted} Done
              </text>

              {/* 2. 24 Hourly Radial Spokes */}
              {data.hourly.map((h) => {
                const angle = (h.hour / 24) * 360;
                const innerPt = polarToCartesian(angle, innerRadius);
                const outerPt = polarToCartesian(angle, outerRadius + 4);
                const isSelected = inspectedHour.hour === h.hour;
                const isMajor = h.hour % 3 === 0;

                return (
                  <line
                    key={`spoke-${h.hour}`}
                    x1={innerPt.x}
                    y1={innerPt.y}
                    x2={outerPt.x}
                    y2={outerPt.y}
                    stroke={
                      isSelected
                        ? '#a855f7'
                        : isMajor
                        ? 'rgba(255,255,255,0.15)'
                        : 'rgba(255,255,255,0.04)'
                    }
                    strokeWidth={isSelected ? 2.5 : isMajor ? 1.2 : 0.8}
                    className="transition-all duration-200 cursor-pointer"
                    onClick={() => handleStampHour(h.hour)}
                  />
                );
              })}

              {/* 3. Fingerprint Geometry Rendering (Flame / Petals / Ring) */}
              {activeViewMode === 'flame' && (
                <>
                  {/* Filled Glow Spline */}
                  <path
                    d={flamePath}
                    fill="url(#flameGrad)"
                    stroke="url(#flameStroke)"
                    strokeWidth={data.totalCompleted === 0 ? '1.5' : '3.5'}
                    strokeDasharray={data.totalCompleted === 0 ? '4 4' : '0'}
                    filter={data.totalCompleted > 0 ? 'url(#glowEffect)' : undefined}
                    opacity={data.totalCompleted === 0 ? 0.4 : 0.9}
                    className="transition-all duration-500"
                  />

                  {/* Hour peak stars */}
                  {data.hourly
                    .filter((h) => h.isPeak)
                    .map((h) => {
                      const angle = (h.hour / 24) * 360;
                      const r = innerRadius + h.intensity * maxRadiusSpread;
                      const pt = polarToCartesian(angle, r);
                      return (
                        <g key={`star-${h.hour}`} className="animate-bounce">
                          <circle cx={pt.x} cy={pt.y} r="7" fill="#fbbf24" filter="url(#glowEffect)" />
                          <circle cx={pt.x} cy={pt.y} r="3" fill="#ffffff" />
                        </g>
                      );
                    })}
                </>
              )}

              {activeViewMode === 'petals' &&
                data.hourly.map((h) => {
                  const angle = (h.hour / 24) * 360;
                  const r = innerRadius + Math.max(0.08, h.intensity) * maxRadiusSpread;
                  const basePt = polarToCartesian(angle, innerRadius);
                  const tipPt = polarToCartesian(angle, r);
                  const isSelected = inspectedHour.hour === h.hour;

                  return (
                    <g key={`petal-${h.hour}`} className="cursor-pointer" onClick={() => handleStampHour(h.hour)}>
                      <line
                        x1={basePt.x}
                        y1={basePt.y}
                        x2={tipPt.x}
                        y2={tipPt.y}
                        stroke={
                          h.isPeak
                            ? '#f59e0b'
                            : isSelected
                            ? '#ec4899'
                            : h.intensity > 0.6
                            ? '#a855f7'
                            : h.intensity > 0.2
                            ? '#3b82f6'
                            : 'rgba(255,255,255,0.15)'
                        }
                        strokeWidth={isSelected ? 6 : h.isPeak ? 5 : Math.max(2, h.intensity * 6)}
                        strokeLinecap="round"
                        filter={isSelected || h.isPeak ? 'url(#glowEffect)' : undefined}
                      />
                      <circle
                        cx={tipPt.x}
                        cy={tipPt.y}
                        r={isSelected ? 5 : h.isPeak ? 4.5 : Math.max(2, h.intensity * 4)}
                        fill={isSelected ? '#ffffff' : h.isPeak ? '#fbbf24' : '#a855f7'}
                      />
                    </g>
                  );
                })}

              {activeViewMode === 'ring' &&
                data.hourly.map((h) => {
                  const startAngle = (h.hour / 24) * 360 - 7;
                  const endAngle = (h.hour / 24) * 360 + 7;
                  const isSelected = inspectedHour.hour === h.hour;
                  const r = innerRadius + Math.max(0.15, h.intensity) * maxRadiusSpread;

                  const p1 = polarToCartesian(startAngle, innerRadius + 10);
                  const p2 = polarToCartesian(startAngle, r);
                  const p3 = polarToCartesian(endAngle, r);
                  const p4 = polarToCartesian(endAngle, innerRadius + 10);

                  const pathD = `M ${p1.x} ${p1.y} L ${p2.x} ${p2.y} A ${r} ${r} 0 0 1 ${p3.x} ${p3.y} L ${p4.x} ${p4.y} A ${innerRadius + 10} ${innerRadius + 10} 0 0 0 ${p1.x} ${p1.y} Z`;

                  return (
                    <path
                      key={`ring-seg-${h.hour}`}
                      d={pathD}
                      fill={
                        h.isPeak
                          ? '#f59e0b'
                          : isSelected
                          ? '#a855f7'
                          : h.intensity > 0.7
                          ? '#ec4899'
                          : h.intensity > 0.4
                          ? '#8b5cf6'
                          : h.intensity > 0.15
                          ? '#3b82f6'
                          : 'rgba(255,255,255,0.05)'
                      }
                      stroke="rgba(0,0,0,0.5)"
                      strokeWidth="1"
                      className="cursor-pointer transition-all hover:opacity-100 opacity-85"
                      onClick={() => handleStampHour(h.hour)}
                      onMouseEnter={() => setHoveredHour(h)}
                    />
                  );
                })}

              {/* 4. Interactive Radial Hour Touch Nodes */}
              {data.hourly.map((h) => {
                const angle = (h.hour / 24) * 360;
                const labelRadius = outerRadius + 22;
                const pos = polarToCartesian(angle, labelRadius);
                const nodeRadius = outerRadius + 4;
                const nodePos = polarToCartesian(angle, nodeRadius);
                const isSelected = inspectedHour.hour === h.hour;
                const isMajor = h.hour % 3 === 0;

                return (
                  <g
                    key={`node-${h.hour}`}
                    className="cursor-pointer group"
                    onClick={() => handleStampHour(h.hour)}
                    onMouseEnter={() => setHoveredHour(h)}
                  >
                    {/* Invisible large touch target */}
                    <circle
                      cx={nodePos.x}
                      cy={nodePos.y}
                      r="14"
                      fill="transparent"
                      className="cursor-pointer"
                    />

                    {/* Outer node dot */}
                    <circle
                      cx={nodePos.x}
                      cy={nodePos.y}
                      r={isSelected ? 6 : h.isPeak ? 5 : isMajor ? 3.5 : 2}
                      fill={
                        isSelected
                          ? '#ffffff'
                          : h.isPeak
                          ? '#f59e0b'
                          : h.intensity > 0.5
                          ? '#c084fc'
                          : 'rgba(255,255,255,0.4)'
                      }
                      stroke={isSelected ? '#a855f7' : h.isPeak ? '#b45309' : 'transparent'}
                      strokeWidth={isSelected ? 2 : 1}
                      filter={isSelected || h.isPeak ? 'url(#glowEffect)' : undefined}
                      className="transition-all duration-200"
                    />

                    {/* Hour Labels on Dial */}
                    {isMajor && (
                      <text
                        x={pos.x}
                        y={pos.y + 4}
                        textAnchor="middle"
                        className={`mono text-[11px] font-bold select-none transition-all ${
                          isSelected
                            ? 'fill-purple-400 font-extrabold text-[12px]'
                            : h.isPeak
                            ? 'fill-amber-400 font-bold'
                            : 'fill-neutral-400 group-hover:fill-white'
                        }`}
                      >
                        {formatHour12(h.hour)}
                      </text>
                    )}
                  </g>
                );
              })}

              {/* 5. Live Real-Time Current Hour Indicator */}
              {(() => {
                const liveAngle = (currentHourExact / 24) * 360;
                const livePt = polarToCartesian(liveAngle, outerRadius + 8);
                return (
                  <g filter="url(#glowEffect)">
                    <line
                      x1={center}
                      y1={center}
                      x2={livePt.x}
                      y2={livePt.y}
                      stroke="#10b981"
                      strokeWidth="2"
                      strokeDasharray="3 3"
                    />
                    <circle
                      cx={livePt.x}
                      cy={livePt.y}
                      r="4.5"
                      fill="#10b981"
                      stroke="#ffffff"
                      strokeWidth="1.5"
                      className="animate-pulse"
                    />
                  </g>
                );
              })()}
            </svg>

            {/* Live Indicator Legend under clock */}
            <div className="flex items-center gap-4 mt-2 mono text-[11px] text-neutral-400 flex-wrap justify-center">
              <span className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-ping" />
                <span>Live Time: {formatHour12(now.getHours())}</span>
              </span>
              <span className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-amber-400" />
                <span>Apex Peak Hour</span>
              </span>
              <span className="flex items-center gap-1.5 text-purple-300">
                <span>🖱️ Click Dial to Stamp +1</span>
              </span>
            </div>
          </div>

          {/* Right Chrono Analytics & Hour Inspector (5 Cols) */}
          <div className="lg:col-span-5 space-y-4">
            {/* Inspected Hour Spotlight Card */}
            <div className="p-4 sm:p-5 rounded-2xl border border-purple-500/30 bg-purple-950/20 backdrop-blur-md space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="text-xl">
                    {TIME_SECTORS[inspectedHour.sector]?.emoji || '⏰'}
                  </span>
                  <div>
                    <span className="mono text-[10px] text-purple-300 uppercase font-bold tracking-wider block">
                      {inspectedHour.sectorLabel}
                    </span>
                    <h4 className="mono text-lg font-bold text-white flex items-center gap-1.5">
                      <span>
                        {inspectedHour.label12} ({inspectedHour.label24})
                      </span>
                      {inspectedHour.isPeak && (
                        <span className="mono text-[9px] px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-300 border border-amber-500/30 font-bold uppercase">
                          🔥 Peak Hour
                        </span>
                      )}
                    </h4>
                  </div>
                </div>

                <div className="text-right">
                  <span className="mono text-2xl font-bold text-purple-400">
                    {inspectedHour.completedCount}
                  </span>
                  <span className="mono text-[10px] text-neutral-400 block">
                    tasks done ({inspectedHour.percentageOfTotal}%)
                  </span>
                </div>
              </div>

              {/* Progress Bar for Inspected Hour Output */}
              <div className="space-y-1">
                <div className="flex justify-between mono text-[10px] text-neutral-400">
                  <span>Relative Output Intensity</span>
                  <span className="font-bold text-purple-300">
                    {Math.round(inspectedHour.intensity * 100)}%
                  </span>
                </div>
                <div className="w-full h-1.5 bg-black/40 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-purple-500 to-indigo-400 rounded-full transition-all duration-300"
                    style={{ width: `${Math.max(5, inspectedHour.intensity * 100)}%` }}
                  />
                </div>
              </div>

              {/* Quick Stamp Action for Inspected Hour */}
              {onLogCompletionHour && (
                <div className="pt-2 flex items-center justify-between gap-2 border-t border-white/10">
                  <button
                    type="button"
                    onClick={() => handleStampHour(inspectedHour.hour)}
                    className="w-full mono text-xs py-1.5 px-3 rounded-xl bg-purple-600/30 hover:bg-purple-600/50 border border-purple-500/40 text-purple-200 font-bold flex items-center justify-center gap-1.5 cursor-pointer transition-all"
                  >
                    <Plus className="w-3.5 h-3.5 text-purple-300" />
                    <span>Stamp +1 Quest at {inspectedHour.label12}</span>
                  </button>
                </div>
              )}

              {/* Category Breakdown in Inspected Hour */}
              {Object.keys(inspectedHour.categoryBreakdown).length > 0 && (
                <div className="pt-2 border-t border-white/5 space-y-1.5">
                  <span className="mono text-[10px] text-neutral-400 uppercase font-bold block">
                    Category Breakdown:
                  </span>
                  <div className="flex items-center gap-1.5 flex-wrap">
                    {Object.entries(inspectedHour.categoryBreakdown).map(([cat, count]) => (
                      <span
                        key={cat}
                        className="mono text-[11px] px-2 py-0.5 rounded-lg bg-white/10 text-neutral-200 flex items-center gap-1"
                      >
                        <span className="font-semibold">{cat}:</span>
                        <span className="font-bold text-purple-300">{count}</span>
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Circadian Quadrant Ratios */}
            <div className="p-4 rounded-2xl border border-white/10 bg-black/30 space-y-3">
              <span className="mono text-xs font-bold uppercase tracking-wider text-neutral-300 flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5 text-purple-400" />
                <span>Circadian Phase Distribution</span>
              </span>

              <div className="grid grid-cols-3 gap-2">
                {/* Morning */}
                <div className="p-2.5 rounded-xl border border-amber-500/20 bg-amber-500/5 text-center">
                  <span className="text-sm">☀️</span>
                  <span className="mono text-[10px] text-amber-300 block font-bold uppercase mt-0.5">
                    Morning
                  </span>
                  <span className="mono text-lg font-bold text-white">
                    {data.morningShare}%
                  </span>
                  <span className="mono text-[9px] text-neutral-400 block">5AM – 12PM</span>
                </div>

                {/* Afternoon */}
                <div className="p-2.5 rounded-xl border border-blue-500/20 bg-blue-500/5 text-center">
                  <span className="text-sm">⚡</span>
                  <span className="mono text-[10px] text-blue-300 block font-bold uppercase mt-0.5">
                    Afternoon
                  </span>
                  <span className="mono text-lg font-bold text-white">
                    {data.afternoonShare}%
                  </span>
                  <span className="mono text-[9px] text-neutral-400 block">12PM – 5PM</span>
                </div>

                {/* Evening / Night */}
                <div className="p-2.5 rounded-xl border border-purple-500/20 bg-purple-500/5 text-center">
                  <span className="text-sm">🌙</span>
                  <span className="mono text-[10px] text-purple-300 block font-bold uppercase mt-0.5">
                    Night / Eve
                  </span>
                  <span className="mono text-lg font-bold text-white">
                    {data.eveningShare + data.nightShare}%
                  </span>
                  <span className="mono text-[9px] text-neutral-400 block">5PM – 5AM</span>
                </div>
              </div>
            </div>

            {/* Empirical Chrono Advice & Power Window */}
            <div className="p-4 rounded-2xl border border-white/10 bg-black/30 space-y-2">
              <div className="flex items-center gap-1.5 text-xs font-bold text-white">
                <Zap className="w-3.5 h-3.5 text-amber-400" />
                <span>Recommended Deep Work Block</span>
              </div>
              <p className="mono text-xs text-purple-300 font-bold">
                🎯 {data.archetype.recommendedDeepWork}
              </p>
              <p className="text-xs text-neutral-400 leading-relaxed">
                {data.archetype.energyAdvice}
              </p>
            </div>
          </div>
        </div>

        {/* Footer Archetype Summary Bar */}
        <div className="pt-4 border-t border-white/10 flex flex-col sm:flex-row items-center justify-between gap-3 mono text-xs text-neutral-400">
          <div className="flex items-center gap-2">
            <Award className="w-4 h-4 text-purple-400" />
            <span>
              Peak Velocity Window: <strong className="text-white">{data.archetype.primaryHours}</strong>
            </span>
          </div>

          <div className="flex items-center gap-2">
            <span className="italic">Zumba Circadian Fingerprint Engine</span>
            <span>•</span>
            <span className="text-neutral-500">24-Hour Polar Visualizer</span>
          </div>
        </div>
      </div>

      {/* Reset / Scratch / Preset Configuration Modal */}
      {showResetModal && (
        <div className="fixed inset-0 z-70 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 animate-in fade-in">
          <div className="w-full max-w-lg rounded-3xl border border-rose-500/30 bg-neutral-900 text-neutral-100 p-6 sm:p-7 shadow-2xl space-y-5 animate-in zoom-in-95">
            <div className="flex items-center gap-3 text-rose-500">
              <div className="w-10 h-10 rounded-xl bg-rose-500/15 border border-rose-500/30 flex items-center justify-center shrink-0">
                <RotateCcw className="w-5 h-5 text-rose-500" />
              </div>
              <div>
                <h3 className="text-lg font-bold font-editorial tracking-tight text-white">
                  Reset Fingerprint Data
                </h3>
                <p className="mono text-xs text-neutral-400">
                  Choose clean scratch mode or load a specialized archetype
                </p>
              </div>
            </div>

            {/* Option 1: Clean Scratch Slate */}
            <div className="p-4 rounded-2xl border border-rose-500/25 bg-rose-500/5 space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="text-lg">🧹</span>
                  <div>
                    <h4 className="mono text-xs font-bold text-white uppercase tracking-wider">
                      Clean Scratch Slate (0 Tasks)
                    </h4>
                    <p className="text-xs text-neutral-300">
                      Wipes all historical completion stamps so you can build your 24-hour fingerprint purely from scratch.
                    </p>
                  </div>
                </div>
              </div>

              <button
                type="button"
                onClick={() => {
                  if (onResetData) {
                    onResetData('scratch');
                    setShowResetModal(false);
                  }
                }}
                className="w-full py-2 px-4 rounded-xl bg-rose-600 hover:bg-rose-700 text-white mono text-xs font-bold flex items-center justify-center gap-2 cursor-pointer shadow-md transition-all"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Confirm Reset to Clean Scratch Slate</span>
              </button>
            </div>

            {/* Option 2: Seed Preset Profiles */}
            <div className="p-4 rounded-2xl border border-purple-500/25 bg-purple-500/5 space-y-3">
              <div className="flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-purple-400" />
                <h4 className="mono text-xs font-bold text-white uppercase tracking-wider">
                  Or Load An Archetype Rhythm Preset
                </h4>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {[
                  { id: 'early_lark', label: '🌅 Early Lark (6–10 AM)', desc: 'Morning high velocity' },
                  { id: 'high_noon', label: '⚡ High-Noon (11 AM–3 PM)', desc: 'Midday sprint focus' },
                  { id: 'twilight', label: '🌆 Twilight (4–8 PM)', desc: 'Golden evening momentum' },
                  { id: 'night_owl', label: '🦉 Night Owl (9 PM–2 AM)', desc: 'Late night flow breakthroughs' },
                  { id: 'steady_flow', label: '🌊 Harmonic Flow (All Day)', desc: 'Balanced steady execution' }
                ].map((preset) => (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => {
                      if (onResetData) {
                        onResetData('preset', preset.id);
                        setShowResetModal(false);
                      }
                    }}
                    className="p-2.5 rounded-xl border border-white/10 hover:border-purple-500/50 bg-black/40 hover:bg-purple-950/30 text-left cursor-pointer transition-all"
                  >
                    <div className="mono text-xs font-bold text-white">{preset.label}</div>
                    <div className="text-[10px] text-neutral-400">{preset.desc}</div>
                  </button>
                ))}
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-white/10">
              <button
                type="button"
                onClick={() => setShowResetModal(false)}
                className="px-4 py-2 rounded-xl mono text-xs font-semibold hover:bg-white/10 text-neutral-300 cursor-pointer"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
