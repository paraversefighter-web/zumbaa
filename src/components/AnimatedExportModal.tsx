import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  Film,
  Play,
  Pause,
  RotateCcw,
  Download,
  Sparkles,
  X,
  Layers,
  Settings2,
  CheckCircle2,
  Share2,
  TrendingUp,
  BarChart3,
  Calendar,
  Rocket,
  Palette,
  Eye,
  Sliders,
  Check
} from 'lucide-react';
import {
  AnalyticsDataPoint,
  ExportThemeConfig,
  EXPORT_THEMES,
  ExportThemeId
} from '../utils/analyticsUtils';
import {
  AnimatedExportOptions,
  renderAnimatedChartFrame,
  exportAnimatedVideo,
  exportAnimatedGIF
} from '../utils/animatedChartRenderer';
import { ThemeConfig } from '../utils/themeConfig';

interface AnimatedExportModalProps {
  isOpen: boolean;
  onClose: () => void;
  dataset: AnalyticsDataPoint[];
  initialGraphType?: 'area' | 'bar' | 'heatmap' | 'velocity';
  theme: ThemeConfig;
  streak: number;
  avgCompletionRate: number;
  totalCompleted: number;
  totalPlanned: number;
  rankTitle: string;
}

export default function AnimatedExportModal({
  isOpen,
  onClose,
  dataset,
  initialGraphType = 'area',
  theme: appTheme,
  streak,
  avgCompletionRate,
  totalCompleted,
  totalPlanned,
  rankTitle
}: AnimatedExportModalProps) {
  // Config state
  const [selectedGraph, setSelectedGraph] = useState<'area' | 'bar' | 'heatmap' | 'velocity'>(initialGraphType);
  const [selectedThemeId, setSelectedThemeId] = useState<ExportThemeId>('spotify');
  const [aspectRatio, setAspectRatio] = useState<'square' | 'banner'>('square');
  const [durationSec, setDurationSec] = useState<number>(3.0);
  const [includeGhost, setIncludeGhost] = useState<boolean>(true);
  const [includeBranding, setIncludeBranding] = useState<boolean>(true);
  const [speedMultiplier, setSpeedMultiplier] = useState<number>(1.0);

  // Playback & Scrubber state
  const [isPlaying, setIsPlaying] = useState<boolean>(true);
  const [playbackProgress, setPlaybackProgress] = useState<number>(0);

  // Export progress & status
  const [isExporting, setIsExporting] = useState<boolean>(false);
  const [exportType, setExportType] = useState<'video' | 'gif' | null>(null);
  const [exportProgress, setExportProgress] = useState<number>(0);
  const [exportedUrl, setExportedUrl] = useState<string | null>(null);
  const [exportedFileType, setExportedFileType] = useState<'mp4' | 'webm' | 'gif'>('mp4');

  // Canvas refs
  const previewCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const exportCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const animFrameIdRef = useRef<number | null>(null);
  const lastTimestampRef = useRef<number | null>(null);

  const activeThemeConfig = EXPORT_THEMES[selectedThemeId] || EXPORT_THEMES.spotify;

  const currentOptions: AnimatedExportOptions = {
    dataset,
    graphType: selectedGraph,
    theme: activeThemeConfig,
    isGhostOverlay: includeGhost,
    isCompareMode: false,
    includeBranding,
    aspectRatio,
    durationSeconds: durationSec,
    fps: 60,
    metrics: {
      avgRate: avgCompletionRate,
      totalCompleted,
      totalPlanned,
      streak,
      rankTitle,
      ghostAvgRate: 94
    }
  };

  // Sync initial graph type if modal opens
  useEffect(() => {
    if (isOpen) {
      setSelectedGraph(initialGraphType);
      setPlaybackProgress(0);
      setIsPlaying(true);
      setExportedUrl(null);
    }
  }, [isOpen, initialGraphType]);

  // Real-time animation loop for preview canvas
  useEffect(() => {
    if (!isOpen) return;

    const canvas = previewCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const width = aspectRatio === 'square' ? 720 : 960;
    const height = aspectRatio === 'square' ? 720 : 540;
    canvas.width = width;
    canvas.height = height;

    const render = (timestamp: number) => {
      if (lastTimestampRef.current === null) {
        lastTimestampRef.current = timestamp;
      }
      const delta = (timestamp - lastTimestampRef.current) / 1000;
      lastTimestampRef.current = timestamp;

      if (isPlaying) {
        setPlaybackProgress((prev) => {
          const step = (delta / durationSec) * speedMultiplier;
          const next = prev + step;
          if (next >= 1.0) {
            // Loop with brief pause at full
            return 0;
          }
          return next;
        });
      }

      renderAnimatedChartFrame(ctx, width, height, currentOptions, playbackProgress);

      animFrameIdRef.current = requestAnimationFrame(render);
    };

    animFrameIdRef.current = requestAnimationFrame(render);

    return () => {
      if (animFrameIdRef.current) cancelAnimationFrame(animFrameIdRef.current);
      lastTimestampRef.current = null;
    };
  }, [
    isOpen,
    isPlaying,
    playbackProgress,
    durationSec,
    speedMultiplier,
    aspectRatio,
    selectedGraph,
    selectedThemeId,
    includeGhost,
    includeBranding,
    dataset,
    avgCompletionRate,
    totalCompleted,
    streak,
    rankTitle
  ]);

  // Handle Video Export
  const handleExportVideo = async () => {
    const hiddenCanvas = exportCanvasRef.current;
    if (!hiddenCanvas) return;

    try {
      setIsExporting(true);
      setExportType('video');
      setExportProgress(0);
      setExportedUrl(null);

      const result = await exportAnimatedVideo(hiddenCanvas, currentOptions, (p) => {
        setExportProgress(p);
      });

      const fileExt = result.mimeType.includes('mp4') ? 'mp4' : 'webm';
      setExportedFileType(fileExt as any);
      setExportedUrl(result.blobUrl);

      // Auto trigger download
      const link = document.createElement('a');
      link.href = result.blobUrl;
      link.download = `zumba-animated-${selectedGraph}-${selectedThemeId}.${fileExt}`;
      link.click();
    } catch (err) {
      console.error('Video export error:', err);
    } finally {
      setIsExporting(false);
    }
  };

  // Handle GIF Export
  const handleExportGIF = async () => {
    const hiddenCanvas = exportCanvasRef.current;
    if (!hiddenCanvas) return;

    try {
      setIsExporting(true);
      setExportType('gif');
      setExportProgress(0);
      setExportedUrl(null);

      const gifDataUrl = await exportAnimatedGIF(hiddenCanvas, currentOptions, (p) => {
        setExportProgress(p);
      });

      setExportedFileType('gif');
      setExportedUrl(gifDataUrl);

      // Auto trigger download
      const link = document.createElement('a');
      link.href = gifDataUrl;
      link.download = `zumba-animated-${selectedGraph}-${selectedThemeId}.gif`;
      link.click();
    } catch (err) {
      console.error('GIF export error:', err);
    } finally {
      setIsExporting(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-80 bg-black/85 backdrop-blur-md flex items-center justify-center p-3 sm:p-6 animate-in fade-in overflow-y-auto">
      <div className="w-full max-w-5xl rounded-3xl border border-white/15 bg-neutral-950 text-neutral-100 p-5 sm:p-7 shadow-2xl space-y-6 animate-in zoom-in-95 my-auto max-h-[92vh] overflow-y-auto">
        {/* Hidden Canvas for High-Res Recording */}
        <canvas ref={exportCanvasRef} className="hidden" />

        {/* Modal Header */}
        <div className="flex items-start justify-between gap-4 pb-3 border-b border-white/10">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-gradient-to-tr from-pink-500 via-purple-600 to-indigo-500 text-white flex items-center justify-center shadow-lg shadow-purple-500/25 shrink-0">
              <Film className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="font-editorial text-2xl font-bold tracking-tight text-white">
                  Animated Video & GIF Exporter
                </h2>
                <span className="mono text-[10px] px-2.5 py-0.5 rounded-full bg-purple-500/20 text-purple-300 border border-purple-500/30 font-bold uppercase tracking-wider">
                  60 FPS Smooth
                </span>
              </div>
              <p className="mono text-xs text-neutral-400 mt-0.5">
                Generate dynamic drawing animations of your progress — perfect for Twitter, Instagram Reels, and Stories!
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl text-neutral-400 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Main Grid: Left = Live Animated Canvas Player, Right = Customization & Controls */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* LEFT: Live Canvas Player (7 cols) */}
          <div className="lg:col-span-7 space-y-3">
            <div className="relative rounded-2xl overflow-hidden border border-white/15 bg-black/60 shadow-2xl flex items-center justify-center aspect-square sm:aspect-[4/3] max-h-[460px]">
              <canvas
                ref={previewCanvasRef}
                className="w-full h-full object-contain max-h-[450px]"
              />

              {/* Live Overlay Badge */}
              <div className="absolute top-3 left-3 px-2.5 py-1 rounded-lg bg-black/70 backdrop-blur-md border border-white/10 flex items-center gap-1.5 mono text-[10px] text-neutral-300">
                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                <span>Live Canvas Preview</span>
              </div>
            </div>

            {/* Playback Controls & Scrubber */}
            <div className="p-3 rounded-2xl border border-white/10 bg-neutral-900/60 space-y-2.5">
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => setIsPlaying(!isPlaying)}
                  className="w-8 h-8 rounded-xl bg-white/10 hover:bg-white/20 text-white flex items-center justify-center transition-all cursor-pointer"
                  title={isPlaying ? 'Pause' : 'Play'}
                >
                  {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4 ml-0.5" />}
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setPlaybackProgress(0);
                    setIsPlaying(true);
                  }}
                  className="w-8 h-8 rounded-xl bg-white/5 hover:bg-white/15 text-neutral-300 flex items-center justify-center transition-all cursor-pointer"
                  title="Replay from start"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                </button>

                {/* Scrubber Slider */}
                <div className="flex-1 flex items-center gap-2">
                  <input
                    type="range"
                    min="0"
                    max="1"
                    step="0.01"
                    value={playbackProgress}
                    onChange={(e) => {
                      setIsPlaying(false);
                      setPlaybackProgress(parseFloat(e.target.value));
                    }}
                    className="w-full h-1.5 bg-neutral-800 rounded-lg appearance-none cursor-pointer accent-purple-500"
                  />
                  <span className="mono text-[11px] text-neutral-400 w-10 text-right">
                    {Math.round(playbackProgress * 100)}%
                  </span>
                </div>

                {/* Speed Toggle */}
                <div className="flex items-center gap-1 bg-black/40 p-1 rounded-xl border border-white/10">
                  {[0.5, 1.0, 1.5, 2.0].map((s) => (
                    <button
                      key={s}
                      type="button"
                      onClick={() => setSpeedMultiplier(s)}
                      className={`mono text-[10px] px-1.5 py-0.5 rounded-lg cursor-pointer ${
                        speedMultiplier === s
                          ? 'bg-purple-500 text-white font-bold'
                          : 'text-neutral-400 hover:text-white'
                      }`}
                    >
                      {s}x
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* RIGHT: Customization Options & Exporters (5 cols) */}
          <div className="lg:col-span-5 space-y-4">
            {/* 1. Graph Animation Type */}
            <div className="space-y-1.5">
              <label className="mono text-[11px] text-neutral-400 uppercase tracking-wider font-semibold block">
                Graph Animation Style
              </label>
              <div className="grid grid-cols-2 gap-2">
                {[
                  { id: 'area', label: 'Curve Draw-in', icon: TrendingUp, desc: 'Left-to-right neon trace' },
                  { id: 'bar', label: 'Pillar Surge', icon: BarChart3, desc: 'Bouncy upward surge' },
                  { id: 'heatmap', label: 'Matrix Cascade', icon: Calendar, desc: 'Wave ripple tiles' },
                  { id: 'velocity', label: 'Rocket Ascent', icon: Rocket, desc: 'Cumulative climb' }
                ].map((g) => {
                  const Icon = g.icon;
                  return (
                    <button
                      key={g.id}
                      type="button"
                      onClick={() => setSelectedGraph(g.id as any)}
                      className={`p-2.5 rounded-xl border text-left transition-all cursor-pointer ${
                        selectedGraph === g.id
                          ? 'border-purple-500 bg-purple-500/15 text-white shadow-sm'
                          : 'border-white/10 bg-white/[0.03] text-neutral-400 hover:text-neutral-200'
                      }`}
                    >
                      <div className="flex items-center gap-1.5 font-bold text-xs">
                        <Icon className="w-3.5 h-3.5 text-purple-400" />
                        <span>{g.label}</span>
                      </div>
                      <span className="text-[10px] opacity-60 block mt-0.5">{g.desc}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* 2. Color Themes */}
            <div className="space-y-1.5">
              <label className="mono text-[11px] text-neutral-400 uppercase tracking-wider font-semibold block">
                Export Color Theme
              </label>
              <div className="grid grid-cols-3 gap-1.5">
                {(Object.keys(EXPORT_THEMES) as ExportThemeId[]).map((themeKey) => {
                  const cfg = EXPORT_THEMES[themeKey];
                  return (
                    <button
                      key={themeKey}
                      type="button"
                      onClick={() => setSelectedThemeId(themeKey)}
                      className={`p-2 rounded-xl border flex items-center gap-2 text-left cursor-pointer transition-all ${
                        selectedThemeId === themeKey
                          ? 'border-white bg-white/10 text-white font-bold'
                          : 'border-white/10 text-neutral-400 hover:text-neutral-200 bg-black/20'
                      }`}
                    >
                      <span
                        className="w-3 h-3 rounded-full shrink-0 shadow-xs"
                        style={{ backgroundColor: cfg.accentColor }}
                      />
                      <span className="text-xs truncate">{cfg.name}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* 3. Aspect Ratio & Duration */}
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <label className="mono text-[11px] text-neutral-400 uppercase tracking-wider font-semibold block">
                  Frame Ratio
                </label>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setAspectRatio('square')}
                    className={`flex-1 py-1.5 rounded-xl border text-xs mono cursor-pointer transition-all text-center ${
                      aspectRatio === 'square'
                        ? 'bg-purple-500/20 border-purple-500 text-white font-bold'
                        : 'border-white/10 text-neutral-400 hover:text-neutral-200'
                    }`}
                  >
                    1:1 Square
                  </button>
                  <button
                    type="button"
                    onClick={() => setAspectRatio('banner')}
                    className={`flex-1 py-1.5 rounded-xl border text-xs mono cursor-pointer transition-all text-center ${
                      aspectRatio === 'banner'
                        ? 'bg-purple-500/20 border-purple-500 text-white font-bold'
                        : 'border-white/10 text-neutral-400 hover:text-neutral-200'
                    }`}
                  >
                    16:9 Banner
                  </button>
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="mono text-[11px] text-neutral-400 uppercase tracking-wider font-semibold block">
                  Duration
                </label>
                <div className="flex items-center gap-1.5">
                  {[2.0, 3.0, 4.0].map((d) => (
                    <button
                      key={d}
                      type="button"
                      onClick={() => setDurationSec(d)}
                      className={`flex-1 py-1.5 rounded-xl border text-xs mono cursor-pointer transition-all text-center ${
                        durationSec === d
                          ? 'bg-purple-500/20 border-purple-500 text-white font-bold'
                          : 'border-white/10 text-neutral-400 hover:text-neutral-200'
                      }`}
                    >
                      {d}s
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* 4. Toggles (Ghost Overlay & Branding) */}
            <div className="p-3 rounded-2xl border border-white/10 bg-black/30 space-y-2">
              <label className="flex items-center justify-between cursor-pointer">
                <span className="mono text-xs text-neutral-300 flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5 text-amber-400" />
                  <span>Ghost Racer Benchmark Overlay</span>
                </span>
                <input
                  type="checkbox"
                  checked={includeGhost}
                  onChange={(e) => setIncludeGhost(e.target.checked)}
                  className="rounded border-white/20 text-purple-500 focus:ring-0 cursor-pointer"
                />
              </label>

              <label className="flex items-center justify-between cursor-pointer pt-1 border-t border-white/5">
                <span className="mono text-xs text-neutral-300 flex items-center gap-1.5">
                  <Palette className="w-3.5 h-3.5 text-indigo-400" />
                  <span>Include "zumba" App Watermark</span>
                </span>
                <input
                  type="checkbox"
                  checked={includeBranding}
                  onChange={(e) => setIncludeBranding(e.target.checked)}
                  className="rounded border-white/20 text-purple-500 focus:ring-0 cursor-pointer"
                />
              </label>
            </div>

            {/* 5. Export Action Buttons */}
            <div className="space-y-2 pt-2">
              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  disabled={isExporting}
                  onClick={handleExportVideo}
                  className="p-3 rounded-2xl bg-gradient-to-r from-purple-600 via-indigo-600 to-purple-700 hover:from-purple-500 hover:to-indigo-500 text-white font-bold mono text-xs flex items-center justify-center gap-2 cursor-pointer shadow-lg shadow-purple-500/25 transition-all disabled:opacity-50"
                >
                  <Film className="w-4 h-4" />
                  <span>Export Video (MP4/WebM)</span>
                </button>

                <button
                  type="button"
                  disabled={isExporting}
                  onClick={handleExportGIF}
                  className="p-3 rounded-2xl border border-purple-500/40 bg-purple-500/10 hover:bg-purple-500/20 text-purple-300 font-bold mono text-xs flex items-center justify-center gap-2 cursor-pointer transition-all disabled:opacity-50"
                >
                  <Sparkles className="w-4 h-4" />
                  <span>Export Animated GIF</span>
                </button>
              </div>

              {/* Export Status Progress Bar */}
              {isExporting && (
                <div className="p-3 rounded-xl border border-purple-500/30 bg-purple-500/10 space-y-1.5 animate-in fade-in">
                  <div className="flex items-center justify-between mono text-[11px] text-purple-300">
                    <span className="flex items-center gap-1.5">
                      <span className="w-2 h-2 rounded-full bg-purple-400 animate-ping" />
                      <span>
                        {exportType === 'video'
                          ? 'Recording 60 FPS Video...'
                          : 'Compiling Animated GIF Frames...'}
                      </span>
                    </span>
                    <span className="font-bold">{exportProgress}%</span>
                  </div>
                  <div className="w-full h-1.5 bg-black/40 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-gradient-to-r from-purple-500 to-indigo-400 rounded-full transition-all duration-200"
                      style={{ width: `${exportProgress}%` }}
                    />
                  </div>
                </div>
              )}

              {/* Download Ready Banner */}
              {exportedUrl && !isExporting && (
                <div className="p-3 rounded-xl border border-emerald-500/30 bg-emerald-500/10 flex items-center justify-between gap-2 animate-in fade-in">
                  <span className="mono text-xs text-emerald-300 flex items-center gap-1.5">
                    <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                    <span>Export saved successfully!</span>
                  </span>

                  <a
                    href={exportedUrl}
                    download={`zumba-animated-${selectedGraph}.${exportedFileType}`}
                    className="mono text-[11px] font-bold px-3 py-1 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-black flex items-center gap-1 cursor-pointer transition-colors"
                  >
                    <Download className="w-3 h-3" />
                    <span>Re-download</span>
                  </a>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
