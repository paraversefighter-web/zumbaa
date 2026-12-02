import { CategoryDefinition, GoalNode } from '../types';

export const DEFAULT_CATEGORIES: CategoryDefinition[] = [
  {
    id: 'study',
    name: 'Study',
    emoji: '📚',
    colorName: 'indigo',
    bgClass: 'bg-indigo-500/10 dark:bg-indigo-500/20',
    textClass: 'text-indigo-700 dark:text-indigo-300',
    borderClass: 'border-indigo-500/30 dark:border-indigo-500/40',
    dotClass: 'bg-indigo-500'
  },
  {
    id: 'health',
    name: 'Health',
    emoji: '🏃',
    colorName: 'amber',
    bgClass: 'bg-amber-500/10 dark:bg-amber-500/20',
    textClass: 'text-amber-700 dark:text-amber-300',
    borderClass: 'border-amber-500/30 dark:border-amber-500/40',
    dotClass: 'bg-amber-500'
  },
  {
    id: 'personal',
    name: 'Personal',
    emoji: '🧘',
    colorName: 'purple',
    bgClass: 'bg-purple-500/10 dark:bg-purple-500/20',
    textClass: 'text-purple-700 dark:text-purple-300',
    borderClass: 'border-purple-500/30 dark:border-purple-500/40',
    dotClass: 'bg-purple-500'
  },
  {
    id: 'work',
    name: 'Work',
    emoji: '💼',
    colorName: 'emerald',
    bgClass: 'bg-emerald-500/10 dark:bg-emerald-500/20',
    textClass: 'text-emerald-700 dark:text-emerald-300',
    borderClass: 'border-emerald-500/30 dark:border-emerald-500/40',
    dotClass: 'bg-emerald-500'
  },
  {
    id: 'finance',
    name: 'Finance',
    emoji: '💳',
    colorName: 'cyan',
    bgClass: 'bg-cyan-500/10 dark:bg-cyan-500/20',
    textClass: 'text-cyan-700 dark:text-cyan-300',
    borderClass: 'border-cyan-500/30 dark:border-cyan-500/40',
    dotClass: 'bg-cyan-500'
  },
  {
    id: 'creative',
    name: 'Creative',
    emoji: '🎨',
    colorName: 'rose',
    bgClass: 'bg-rose-500/10 dark:bg-rose-500/20',
    textClass: 'text-rose-700 dark:text-rose-300',
    borderClass: 'border-rose-500/30 dark:border-rose-500/40',
    dotClass: 'bg-rose-500'
  },
  {
    id: 'urgent',
    name: 'Urgent',
    emoji: '⚡',
    colorName: 'red',
    bgClass: 'bg-red-500/10 dark:bg-red-500/20',
    textClass: 'text-red-700 dark:text-red-300',
    borderClass: 'border-red-500/30 dark:border-red-500/40',
    dotClass: 'bg-red-500'
  }
];

export const FALLBACK_CATEGORY: CategoryDefinition = {
  id: 'general',
  name: 'General',
  emoji: '📌',
  colorName: 'zinc',
  bgClass: 'bg-zinc-500/10 dark:bg-zinc-500/20',
  textClass: 'text-zinc-700 dark:text-zinc-300',
  borderClass: 'border-zinc-500/30 dark:border-zinc-500/40',
  dotClass: 'bg-zinc-400'
};

/**
 * Returns matching category definition by name (case-insensitive) or fallback
 */
export function getCategoryDefinition(categoryName?: string): CategoryDefinition {
  if (!categoryName) return FALLBACK_CATEGORY;

  const normalized = categoryName.trim().toLowerCase();
  const found = DEFAULT_CATEGORIES.find(
    (c) => c.name.toLowerCase() === normalized || c.id === normalized
  );

  if (found) return found;

  // Custom dynamically-generated category
  return {
    id: normalized,
    name: categoryName.trim(),
    emoji: '🏷️',
    colorName: 'blue',
    bgClass: 'bg-blue-500/10 dark:bg-blue-500/20',
    textClass: 'text-blue-700 dark:text-blue-300',
    borderClass: 'border-blue-500/30 dark:border-blue-500/40',
    dotClass: 'bg-blue-500'
  };
}

/**
 * Parses category tag hashtags or brackets from user text
 * e.g. "#study Leetcode Problem", "[Health] Morning Run", "Study: Learn Go"
 */
export function parseCategoryAndTitle(input: string): { title: string; category?: string } {
  let cleaned = input.trim();
  let detectedCategory: string | undefined = undefined;

  // 1. Bracket format: [Study] My Goal
  const bracketMatch = cleaned.match(/^\[([A-Za-z0-9_\s]+)\]\s*(.*)$/);
  if (bracketMatch) {
    const rawCat = bracketMatch[1].trim();
    const matched = DEFAULT_CATEGORIES.find((c) => c.name.toLowerCase() === rawCat.toLowerCase());
    detectedCategory = matched ? matched.name : rawCat;
    cleaned = bracketMatch[2].trim();
    return { title: cleaned, category: detectedCategory };
  }

  // 2. Hashtag format: #study My Goal or My Goal #health
  const hashtagMatch = cleaned.match(/(?:^|\s)#([A-Za-z0-9_]+)(?:\s|$)/);
  if (hashtagMatch) {
    const rawTag = hashtagMatch[1].trim();
    const matched = DEFAULT_CATEGORIES.find((c) => c.name.toLowerCase() === rawTag.toLowerCase());
    detectedCategory = matched ? matched.name : rawTag;
    cleaned = cleaned.replace(hashtagMatch[0], ' ').trim();
    return { title: cleaned, category: detectedCategory };
  }

  // 3. Prefix format: "Study: Build React app" or "Health -"
  const prefixMatch = cleaned.match(/^([A-Za-z]+)\s*[:|-]\s*(.*)$/);
  if (prefixMatch) {
    const rawPrefix = prefixMatch[1].trim();
    const matched = DEFAULT_CATEGORIES.find((c) => c.name.toLowerCase() === rawPrefix.toLowerCase());
    if (matched) {
      detectedCategory = matched.name;
      cleaned = prefixMatch[2].trim();
      return { title: cleaned, category: detectedCategory };
    }
  }

  return { title: cleaned, category: undefined };
}

/**
 * Computes count & completion breakdown grouped by category
 */
export function getCategoryStats(goals: GoalNode[]): Record<string, { total: number; completed: number; category: CategoryDefinition }> {
  const stats: Record<string, { total: number; completed: number; category: CategoryDefinition }> = {};

  function scan(nodes: GoalNode[]) {
    for (const node of nodes) {
      const catDef = getCategoryDefinition(node.category || 'General');
      const key = catDef.name;

      if (!stats[key]) {
        stats[key] = {
          total: 0,
          completed: 0,
          category: catDef
        };
      }

      stats[key].total += 1;
      if (node.completed) {
        stats[key].completed += 1;
      }

      if (node.children && node.children.length > 0) {
        scan(node.children);
      }
    }
  }

  scan(goals);
  return stats;
}
