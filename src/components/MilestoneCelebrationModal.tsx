import React from 'react';
import { Award, Sparkles, Download, X, Eye, Flame, ArrowRight } from 'lucide-react';
import { MilestoneSnapshot } from '../utils/milestoneUtils';
import MilestoneCard from './MilestoneCard';
import { ExportThemeId } from '../utils/analyticsUtils';

interface MilestoneCelebrationModalProps {
  snapshot: MilestoneSnapshot | null;
  onClose: () => void;
  onViewGallery: () => void;
  onThemeChange?: (snapshotId: string, newTheme: ExportThemeId) => void;
}

export default function MilestoneCelebrationModal({
  snapshot,
  onClose,
  onViewGallery,
  onThemeChange
}: MilestoneCelebrationModalProps) {
  if (!snapshot) return null;

  return (
    <div className="fixed inset-0 z-70 bg-black/85 backdrop-blur-md flex items-center justify-center p-3 sm:p-6 animate-in fade-in overflow-y-auto">
      <div className="w-full max-w-lg rounded-3xl border border-amber-500/40 bg-neutral-950 text-neutral-100 p-6 sm:p-8 shadow-2xl space-y-6 animate-in zoom-in-95 my-auto relative overflow-hidden">
        {/* Ambient Top Glow */}
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-64 h-24 bg-gradient-to-b from-amber-500/20 to-transparent blur-2xl pointer-events-none" />

        {/* Header Celebration */}
        <div className="flex items-start justify-between gap-4 relative z-10">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-amber-500 via-orange-500 to-yellow-400 text-black flex items-center justify-center text-2xl font-bold shadow-xl shadow-amber-500/30">
              {snapshot.badgeIcon}
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="mono text-[10px] px-2.5 py-0.5 rounded-full bg-amber-400 text-black font-bold uppercase tracking-wider">
                  Milestone Unlocked!
                </span>
                <span className="mono text-[11px] text-amber-400 font-semibold">
                  Auto-Snapshot Captured
                </span>
              </div>
              <h2 className="font-editorial text-2xl font-bold text-white tracking-tight mt-1">
                {snapshot.title}
              </h2>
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

        {/* Render Themed Snapshot Card */}
        <div className="relative z-10">
          <MilestoneCard snapshot={snapshot} onThemeChange={onThemeChange} />
        </div>

        {/* Footer Navigation */}
        <div className="flex items-center justify-between gap-3 pt-2 border-t border-white/10 relative z-10">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl text-xs mono border border-white/15 text-neutral-300 hover:bg-white/5 cursor-pointer transition-all"
          >
            Keep Crushing Goals
          </button>

          <button
            type="button"
            onClick={() => {
              onClose();
              onViewGallery();
            }}
            className="px-4 py-2 rounded-xl text-xs mono font-bold bg-amber-500 hover:bg-amber-400 text-black flex items-center gap-1.5 cursor-pointer shadow-lg shadow-amber-500/20 transition-all"
          >
            <Eye className="w-3.5 h-3.5" />
            <span>Open Milestones Vault</span>
            <ArrowRight className="w-3.5 h-3.5 ml-0.5" />
          </button>
        </div>
      </div>
    </div>
  );
}
