import React, { useState } from 'react';
import {
  Palette,
  X,
  Check,
  Moon,
  Sun,
  Sparkles,
  Layers,
  ChevronRight
} from 'lucide-react';
import { ThemeType, ThemeMode } from '../types';
import { THEMES, ThemeConfig } from '../utils/themeConfig';

interface ThemeSidebarProps {
  isOpen: boolean;
  onClose: () => void;
  currentTheme: ThemeType;
  onSelectTheme: (theme: ThemeType) => void;
  activeConfig: ThemeConfig;
}

export default function ThemeSidebar({
  isOpen,
  onClose,
  currentTheme,
  onSelectTheme,
  activeConfig
}: ThemeSidebarProps) {
  const [activeTab, setActiveTab] = useState<ThemeMode>(activeConfig.mode);

  const darkThemes = Object.values(THEMES).filter((t) => t.mode === 'dark');
  const brightThemes = Object.values(THEMES).filter((t) => t.mode === 'bright');

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-black/60 backdrop-blur-sm transition-opacity"
        onClick={onClose}
      />

      {/* Drawer Panel */}
      <aside
        className={`relative z-50 w-full max-w-sm h-full flex flex-col border-l shadow-2xl transition-all duration-300 ${activeConfig.bgPage} ${activeConfig.textMain} ${activeConfig.cardBorder}`}
      >
        {/* Header */}
        <div
          className={`p-4 sm:p-5 border-b flex items-center justify-between ${activeConfig.cardBg} ${activeConfig.cardBorder}`}
        >
          <div className="flex items-center gap-2.5">
            <div
              className={`w-9 h-9 rounded-xl flex items-center justify-center border shadow-sm ${activeConfig.badgeBg} ${activeConfig.cardBorder}`}
            >
              <Palette className="w-5 h-5 text-current" />
            </div>
            <div>
              <h2 className="text-base font-bold tracking-tight">Theme Studio</h2>
              <p className={`text-xs ${activeConfig.textMuted}`}>
                Select Dark or Bright aesthetics
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className={`p-2 rounded-xl hover:bg-black/20 transition-colors ${activeConfig.textMuted} hover:${activeConfig.textMain}`}
            title="Close theme sidebar"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Mode Selector Tabs (Dark vs Bright) */}
        <div className="p-4 border-b border-black/10">
          <div className="grid grid-cols-2 gap-2 p-1 rounded-xl bg-black/20 border border-white/5">
            <button
              type="button"
              onClick={() => setActiveTab('dark')}
              className={`py-2 px-3 rounded-lg text-xs font-bold flex items-center justify-center gap-2 transition-all ${
                activeTab === 'dark'
                  ? `${activeConfig.cardBg} ${activeConfig.textMain} shadow-md border ${activeConfig.cardBorder}`
                  : `opacity-60 hover:opacity-100 ${activeConfig.textMuted}`
              }`}
            >
              <Moon className="w-3.5 h-3.5 text-indigo-400" />
              <span>Dark Themes ({darkThemes.length})</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('bright')}
              className={`py-2 px-3 rounded-lg text-xs font-bold flex items-center justify-center gap-2 transition-all ${
                activeTab === 'bright'
                  ? `${activeConfig.cardBg} ${activeConfig.textMain} shadow-md border ${activeConfig.cardBorder}`
                  : `opacity-60 hover:opacity-100 ${activeConfig.textMuted}`
              }`}
            >
              <Sun className="w-3.5 h-3.5 text-amber-400" />
              <span>Bright Themes ({brightThemes.length})</span>
            </button>
          </div>
        </div>

        {/* Theme List Content */}
        <div className="flex-1 overflow-y-auto p-4 space-y-3">
          {(activeTab === 'dark' ? darkThemes : brightThemes).map((theme) => {
            const isSelected = theme.id === currentTheme;
            return (
              <button
                key={theme.id}
                type="button"
                onClick={() => onSelectTheme(theme.id)}
                className={`w-full text-left p-3.5 rounded-2xl border transition-all duration-200 relative group flex flex-col gap-2 ${
                  theme.cardBg
                } ${theme.cardBorder} ${
                  isSelected
                    ? `ring-2 ring-offset-2 ring-current ${theme.textMain} shadow-lg`
                    : `opacity-80 hover:opacity-100 hover:scale-[1.01]`
                }`}
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2.5">
                    <span className="text-xl">{theme.emoji}</span>
                    <div>
                      <h3 className={`text-sm font-bold ${theme.textMain}`}>
                        {theme.name}
                      </h3>
                      <span className={`text-[10px] uppercase tracking-wider font-mono font-bold ${theme.badgeText}`}>
                        {theme.mode}
                      </span>
                    </div>
                  </div>

                  {/* Swatch & Active check */}
                  <div className="flex items-center gap-2">
                    <div
                      className="w-5 h-5 rounded-full border-2 border-white/40 shadow-sm"
                      style={{ backgroundColor: theme.swatchColor }}
                      title={`Accent: ${theme.swatchColor}`}
                    />
                    {isSelected && (
                      <span className="w-6 h-6 rounded-full bg-emerald-500 text-white flex items-center justify-center shadow-sm">
                        <Check className="w-3.5 h-3.5 stroke-[3]" />
                      </span>
                    )}
                  </div>
                </div>

                <p className={`text-xs line-clamp-2 ${theme.textMuted}`}>
                  {theme.tagline}
                </p>

                {/* Color Palette Mini Preview Dots */}
                <div className="flex items-center gap-1.5 pt-1 border-t border-black/10">
                  <span className={`text-[10px] font-medium opacity-60 ${theme.textMuted}`}>Palette:</span>
                  <div className={`w-3.5 h-3.5 rounded-full ${theme.bgPage} border border-white/20`} title="Page Background" />
                  <div className={`w-3.5 h-3.5 rounded-full ${theme.cardBg} border border-white/20`} title="Card Surface" />
                  <div className={`w-3.5 h-3.5 rounded-full ${theme.badgeBg} border border-white/20`} title="Badges" />
                  <div
                    className="w-3.5 h-3.5 rounded-full border border-white/20"
                    style={{ backgroundColor: theme.swatchColor }}
                    title="Accent Primary"
                  />
                </div>
              </button>
            );
          })}
        </div>

        {/* Live Active Preview Footer */}
        <div
          className={`p-4 border-t ${activeConfig.cardBg} ${activeConfig.cardBorder} space-y-2`}
        >
          <div className="flex items-center justify-between text-xs">
            <span className={`font-semibold ${activeConfig.textMuted}`}>Active Theme:</span>
            <span className={`font-bold flex items-center gap-1 ${activeConfig.textMain}`}>
              <span>{activeConfig.emoji}</span>
              <span>{activeConfig.name}</span>
            </span>
          </div>

          <div
            className={`p-3 rounded-xl border text-xs flex items-center justify-between ${activeConfig.inputBg} ${activeConfig.inputBorder}`}
          >
            <div className="flex items-center gap-2">
              <span className={`w-4 h-4 rounded border flex items-center justify-center ${activeConfig.checkboxChecked}`}>
                <Check className="w-3 h-3 stroke-[3]" />
              </span>
              <span className={`font-medium ${activeConfig.textMain}`}>Sample nested task</span>
            </div>
            <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${activeConfig.badgeBg} ${activeConfig.badgeText}`}>
              100%
            </span>
          </div>
        </div>
      </aside>
    </div>
  );
}
