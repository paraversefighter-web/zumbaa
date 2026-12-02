import React from 'react';
import { ThemeType } from '../types';
import { THEMES, ThemeConfig } from '../utils/themeConfig';

interface ThemeSelectorProps {
  currentTheme: ThemeType;
  onSelectTheme: (theme: ThemeType) => void;
  activeThemeConfig: ThemeConfig;
}

export default function ThemeSelector({
  currentTheme,
  onSelectTheme,
  activeThemeConfig
}: ThemeSelectorProps) {
  const themesList: ThemeType[] = ['coffee', 'rage', 'space', 'emerald', 'slate'];

  return (
    <div className="flex items-center gap-1.5 p-1 rounded-xl bg-black/20 border border-white/5 overflow-x-auto">
      {themesList.map((tId) => {
        const t = THEMES[tId];
        const isSelected = tId === currentTheme;
        return (
          <button
            key={tId}
            type="button"
            onClick={() => onSelectTheme(tId)}
            className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-all whitespace-nowrap ${
              isSelected
                ? `${t.cardBg} ${t.textMain} shadow-md border ${t.cardBorder}`
                : `opacity-70 hover:opacity-100 ${activeThemeConfig.textMuted}`
            }`}
            title={t.tagline}
          >
            <span>{t.emoji}</span>
            <span>{t.name}</span>
          </button>
        );
      })}
    </div>
  );
}
