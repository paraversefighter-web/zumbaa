import React, { useRef, useState } from 'react';
import {
  Download,
  Share2,
  Copy,
  Check,
  Award,
  Sparkles,
  Flame,
  Calendar,
  Layers,
  Palette,
  Eye
} from 'lucide-react';
import { toPng } from 'html-to-image';
import { MilestoneSnapshot } from '../utils/milestoneUtils';
import { EXPORT_THEMES, ExportThemeId } from '../utils/analyticsUtils';

interface MilestoneCardProps {
  snapshot: MilestoneSnapshot;
  onThemeChange?: (snapshotId: string, newTheme: ExportThemeId) => void;
}

export default function MilestoneCard({ snapshot, onThemeChange }: MilestoneCardProps) {
  const [currentThemeId, setCurrentThemeId] = useState<ExportThemeId>(snapshot.themeId || 'spotify');
  const [isExporting, setIsExporting] = useState<boolean>(false);
  const [copied, setCopied] = useState<boolean>(false);
  const [showThemePicker, setShowThemePicker] = useState<boolean>(false);
  const cardRef = useRef<HTMLDivElement>(null);

  const themeConfig = EXPORT_THEMES[currentThemeId] || EXPORT_THEMES.spotify;

  const handleDownloadPNG = async () => {
    if (!cardRef.current) return;
    try {
      setIsExporting(true);
      const dataUrl = await toPng(cardRef.current, {
        cacheBust: true,
        pixelRatio: 2.5,
        quality: 0.98
      });
      const link = document.createElement('a');
      link.download = `zumba-milestone-${snapshot.milestoneId}-${snapshot.dateFormatted.replace(/[\s,]+/g, '-')}.png`;
      link.href = dataUrl;
      link.click();
    } catch (err) {
      console.error('Failed to export milestone snapshot PNG', err);
    } finally {
      setIsExporting(false);
    }
  };

  const handleCopyShare = () => {
    const text = `🏆 MILESTONE UNLOCKED on Zumba!
🌟 ${snapshot.title} (${snapshot.badgeLabel})
"${snapshot.description}"
🔥 Streak: ${snapshot.metrics.streak}d | 🎯 Cleared: ${snapshot.metrics.totalCompleted} quests | ⚡ Rank: ${snapshot.metrics.rankTitle}
Achieved on ${snapshot.dateFormatted}
#ZumbaPlanner #GoalArchitecture #FocusDiscipline`;

    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  };

  const handleSelectTheme = (tid: ExportThemeId) => {
    setCurrentThemeId(tid);
    onThemeChange?.(snapshot.id, tid);
  };

  return (
    <div className="flex flex-col gap-3 group">
      {/* Visual Render Container (Target for PNG export) */}
      <div
        ref={cardRef}
        className="p-5 sm:p-6 rounded-2xl border transition-all relative overflow-hidden flex flex-col justify-between shadow-xl min-h-[360px]"
        style={{
          backgroundColor: themeConfig.cardBg,
          borderColor: themeConfig.borderColor,
          color: themeConfig.textColor,
          boxShadow: themeConfig.glowEffect
        }}
      >
        {/* Top Header & Branding */}
        <div className="flex items-start justify-between gap-3 border-b pb-3.5" style={{ borderColor: themeConfig.borderColor }}>
          <div className="flex items-center gap-2.5">
            <div
              className="w-10 h-10 rounded-xl flex items-center justify-center text-xl shadow-lg shrink-0"
              style={{
                backgroundColor: themeConfig.badgeBg,
                border: `1px solid ${themeConfig.borderColor}`
              }}
            >
              {snapshot.badgeIcon}
            </div>
            <div>
              <div className="flex items-center gap-1.5">
                <span
                  className="mono text-[9px] px-2 py-0.5 rounded-full font-bold uppercase tracking-wider"
                  style={{
                    backgroundColor: themeConfig.badgeBg,
                    color: themeConfig.accentColor
                  }}
                >
                  {snapshot.badgeLabel}
                </span>
                <span className="mono text-[10px] opacity-60">
                  • {snapshot.dateFormatted}
                </span>
              </div>
              <span className="mono text-[10px] opacity-50 block uppercase tracking-widest mt-0.5">
                Official Milestone Snapshot
              </span>
            </div>
          </div>

          <div className="text-right shrink-0">
            <span className="font-editorial text-lg italic font-bold tracking-tight block">
              zumba
            </span>
            <span className="mono text-[8px] opacity-60 block tracking-widest uppercase">
              Milestone Vault
            </span>
          </div>
        </div>

        {/* Milestone Main Body */}
        <div className="my-auto py-4 space-y-2">
          <div className="flex items-center gap-1.5">
            <Award className="w-4 h-4" style={{ color: themeConfig.accentColor }} />
            <span className="mono text-[10px] uppercase tracking-wider font-bold" style={{ color: themeConfig.accentColor }}>
              Milestone Achievement
            </span>
          </div>
          <h3 className="font-editorial text-xl sm:text-2xl font-bold tracking-tight leading-tight">
            {snapshot.title}
          </h3>
          <p className="text-xs opacity-80 leading-relaxed font-sans max-w-md">
            {snapshot.description}
          </p>
        </div>

        {/* Embedded Performance Stats Snapshot */}
        <div
          className="p-3.5 rounded-xl border grid grid-cols-3 gap-2 text-center"
          style={{
            backgroundColor: 'rgba(0, 0, 0, 0.25)',
            borderColor: themeConfig.borderColor
          }}
        >
          <div>
            <span className="mono text-[9px] uppercase opacity-60 block">Daily Streak</span>
            <span className="font-editorial text-base sm:text-lg font-bold flex items-center justify-center gap-1">
              <Flame className="w-3.5 h-3.5 text-amber-500 fill-amber-500" />
              <span>{snapshot.metrics.streak}d</span>
            </span>
          </div>
          <div>
            <span className="mono text-[9px] uppercase opacity-60 block">Quests Done</span>
            <span className="font-editorial text-base sm:text-lg font-bold" style={{ color: themeConfig.accentColor }}>
              {snapshot.metrics.totalCompleted}
            </span>
          </div>
          <div>
            <span className="mono text-[9px] uppercase opacity-60 block">Rank Echelon</span>
            <span className="mono text-[11px] font-bold truncate block mt-0.5" title={snapshot.metrics.rankTitle}>
              {snapshot.metrics.rankTitle.split(' ')[0]}
            </span>
          </div>
        </div>
      </div>

      {/* Action Bar Beneath Card */}
      <div className="flex items-center justify-between gap-2 px-1">
        {/* Theme Swatch Quick Selector */}
        <div className="relative">
          <button
            type="button"
            onClick={() => setShowThemePicker(!showThemePicker)}
            title="Switch card theme style"
            className="mono text-xs px-2.5 py-1.5 rounded-xl border border-black/10 dark:border-white/10 hover:bg-black/5 dark:hover:bg-white/5 transition-all flex items-center gap-1.5 cursor-pointer opacity-80 hover:opacity-100"
          >
            <Palette className="w-3.5 h-3.5" />
            <span
              className="w-2.5 h-2.5 rounded-full inline-block"
              style={{ backgroundColor: themeConfig.accentColor }}
            />
            <span className="text-[11px] font-medium hidden sm:inline">{themeConfig.name.split(' ')[0]}</span>
          </button>

          {showThemePicker && (
            <div className="absolute bottom-full left-0 mb-2 p-2 rounded-xl bg-neutral-900 text-white border border-neutral-700 shadow-2xl flex flex-col gap-1 z-30 min-w-[140px] animate-in fade-in zoom-in-95">
              {(Object.keys(EXPORT_THEMES) as ExportThemeId[]).map((tid) => {
                const t = EXPORT_THEMES[tid];
                return (
                  <button
                    key={tid}
                    type="button"
                    onClick={() => {
                      handleSelectTheme(tid);
                      setShowThemePicker(false);
                    }}
                    className={`px-2 py-1 rounded-lg text-left text-xs mono flex items-center gap-2 cursor-pointer transition-colors ${
                      currentThemeId === tid ? 'bg-white/20 font-bold' : 'hover:bg-white/10'
                    }`}
                  >
                    <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: t.accentColor }} />
                    <span className="truncate">{t.name}</span>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* 1-Click Share & Export Actions */}
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={handleCopyShare}
            title="Copy social recap text"
            className="mono text-xs px-2.5 py-1.5 rounded-xl border border-black/10 dark:border-white/10 hover:bg-black/5 dark:hover:bg-white/5 transition-all flex items-center gap-1.5 cursor-pointer opacity-80 hover:opacity-100"
          >
            {copied ? (
              <>
                <Check className="w-3.5 h-3.5 text-emerald-500" />
                <span className="text-emerald-500 font-bold text-[11px]">Copied</span>
              </>
            ) : (
              <>
                <Copy className="w-3.5 h-3.5" />
                <span className="text-[11px] hidden sm:inline">Copy Post</span>
              </>
            )}
          </button>

          <button
            type="button"
            disabled={isExporting}
            onClick={handleDownloadPNG}
            className="mono text-xs px-3 py-1.5 rounded-xl bg-black text-white dark:bg-white dark:text-black font-bold hover:opacity-90 cursor-pointer shadow-xs flex items-center gap-1.5 transition-all disabled:opacity-50"
          >
            <Download className="w-3.5 h-3.5" />
            <span className="text-[11px]">{isExporting ? 'Saving...' : 'Download PNG'}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
