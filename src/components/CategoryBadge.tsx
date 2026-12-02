import React, { useState, useRef, useEffect } from 'react';
import { Tag, Check, X, Plus } from 'lucide-react';
import { DEFAULT_CATEGORIES, getCategoryDefinition } from '../utils/categoryUtils';
import { ThemeConfig } from '../utils/themeConfig';

interface CategoryBadgeProps {
  category?: string;
  onSelectCategory: (category?: string) => void;
  theme?: ThemeConfig;
  size?: 'sm' | 'md';
  allowEdit?: boolean;
}

export default function CategoryBadge({
  category,
  onSelectCategory,
  size = 'md',
  allowEdit = true
}: CategoryBadgeProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [customInput, setCustomInput] = useState('');
  const [isAddingCustom, setIsAddingCustom] = useState(false);
  const popoverRef = useRef<HTMLDivElement>(null);

  const catDef = category ? getCategoryDefinition(category) : null;

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (popoverRef.current && !popoverRef.current.contains(e.target as Node)) {
        setIsOpen(false);
        setIsAddingCustom(false);
      }
    }
    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [isOpen]);

  const handleCustomSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (customInput.trim()) {
      onSelectCategory(customInput.trim());
      setCustomInput('');
      setIsAddingCustom(false);
      setIsOpen(false);
    }
  };

  const isSmall = size === 'sm';

  return (
    <div className="relative inline-flex items-center" ref={popoverRef}>
      {catDef ? (
        <button
          type="button"
          onClick={(e) => {
            if (!allowEdit) return;
            e.stopPropagation();
            setIsOpen(!isOpen);
          }}
          className={`inline-flex items-center gap-1 font-mono font-medium rounded-full border transition-all flex-shrink-0 ${
            allowEdit ? 'cursor-pointer hover:scale-[1.03] hover:shadow-xs active:scale-95' : 'cursor-default'
          } ${catDef.bgClass} ${catDef.textClass} ${catDef.borderClass} ${
            isSmall ? 'px-1.5 py-0.2 text-[9px]' : 'px-2 py-0.5 text-[10px]'
          }`}
          title={allowEdit ? `Category: ${catDef.name} (click to change)` : `Category: ${catDef.name}`}
        >
          <span className="text-[10px] leading-none">{catDef.emoji}</span>
          <span className="font-semibold">{catDef.name}</span>
        </button>
      ) : allowEdit ? (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            setIsOpen(!isOpen);
          }}
          className={`inline-flex items-center gap-1 font-mono rounded-full border border-dashed border-black/25 dark:border-white/25 opacity-50 hover:opacity-100 hover:border-solid hover:bg-black/5 dark:hover:bg-white/5 transition-all cursor-pointer ${
            isSmall ? 'px-1.5 py-0.2 text-[9px]' : 'px-2 py-0.5 text-[10px]'
          }`}
          title="Tag category (Study, Health, Work, Personal, etc.)"
        >
          <Tag className="w-2.5 h-2.5" />
          <span>+ Tag</span>
        </button>
      ) : null}

      {/* Category Selection Popover */}
      {isOpen && allowEdit && (
        <div
          onClick={(e) => e.stopPropagation()}
          className="absolute left-0 top-full mt-1.5 z-50 w-52 p-2 rounded-xl bg-white dark:bg-[#1a2333] border border-black/10 dark:border-white/15 shadow-xl backdrop-blur-md animate-in fade-in zoom-in-95 duration-150"
        >
          <div className="flex items-center justify-between pb-1.5 mb-1.5 border-b border-black/10 dark:border-white/10 px-1">
            <span className="text-[10px] font-mono font-bold tracking-wider opacity-60 uppercase">
              Assign Category
            </span>
            {category && (
              <button
                type="button"
                onClick={() => {
                  onSelectCategory(undefined);
                  setIsOpen(false);
                }}
                className="text-[9px] font-mono text-rose-500 hover:underline cursor-pointer"
              >
                Clear
              </button>
            )}
          </div>

          {/* Categories Grid */}
          <div className="grid grid-cols-1 gap-1 max-h-48 overflow-y-auto pr-0.5">
            {DEFAULT_CATEGORIES.map((cat) => {
              const isSelected = category?.toLowerCase() === cat.name.toLowerCase();
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => {
                    onSelectCategory(cat.name);
                    setIsOpen(false);
                  }}
                  className={`flex items-center justify-between px-2 py-1 rounded-lg text-xs font-mono text-left transition-colors cursor-pointer ${
                    isSelected
                      ? `${cat.bgClass} ${cat.textClass} font-bold ring-1 ring-current`
                      : 'hover:bg-black/5 dark:hover:bg-white/5 opacity-80 hover:opacity-100'
                  }`}
                >
                  <div className="flex items-center gap-1.5">
                    <span className="text-sm">{cat.emoji}</span>
                    <span>{cat.name}</span>
                  </div>
                  {isSelected && <Check className="w-3.5 h-3.5" />}
                </button>
              );
            })}
          </div>

          {/* Custom Category Input */}
          <div className="mt-2 pt-1.5 border-t border-black/10 dark:border-white/10">
            {isAddingCustom ? (
              <form onSubmit={handleCustomSubmit} className="flex items-center gap-1">
                <input
                  type="text"
                  value={customInput}
                  onChange={(e) => setCustomInput(e.target.value)}
                  placeholder="Custom label..."
                  autoFocus
                  className="flex-1 px-2 py-1 text-xs rounded border border-black/20 dark:border-white/20 bg-transparent focus:outline-none font-mono"
                />
                <button
                  type="submit"
                  className="p-1 text-emerald-600 hover:bg-emerald-500/10 rounded cursor-pointer"
                  title="Save custom category"
                >
                  <Check className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => setIsAddingCustom(false)}
                  className="p-1 text-rose-500 hover:bg-rose-500/10 rounded cursor-pointer"
                  title="Cancel"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </form>
            ) : (
              <button
                type="button"
                onClick={() => setIsAddingCustom(true)}
                className="w-full flex items-center justify-center gap-1 py-1 rounded-lg text-[10px] font-mono opacity-60 hover:opacity-100 hover:bg-black/5 dark:hover:bg-white/5 transition-colors cursor-pointer"
              >
                <Plus className="w-3 h-3" /> Custom Category
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
