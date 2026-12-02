import { GoalNode, DayStats, WeeklyPlan, WeekDay, DropPosition } from '../types';
import { getTodayDateString, getTomorrowDateString } from './streakUtils';

/**
 * Helper to recursively set date on a goal node and all of its descendants.
 */
export function setGoalDateRecursivelyInTree(node: GoalNode, date: string): GoalNode {
  return {
    ...node,
    date,
    children: (node.children || []).map((child) => setGoalDateRecursivelyInTree(child, date))
  };
}

/**
 * Calculates progress for a goal node based on its direct and deep children.
 */
export function getNodeProgress(node: GoalNode): { completed: number; total: number; percentage: number } {
  if (!node.children || node.children.length === 0) {
    return {
      completed: node.completed ? 1 : 0,
      total: 1,
      percentage: node.completed ? 100 : 0
    };
  }

  // Count direct children progress
  const directTotal = node.children.length;
  const directCompleted = node.children.filter((child) => child.completed).length;
  const percentage = Math.round((directCompleted / directTotal) * 100);

  return {
    completed: directCompleted,
    total: directTotal,
    percentage
  };
}

/**
 * Calculates total tasks and completed count across all nodes in the tree recursively.
 */
export function calculateTreeStats(tree: GoalNode[]): DayStats {
  let total = 0;
  let completed = 0;
  let topLevelTotal = tree.length;
  let topLevelCompleted = 0;

  function traverse(nodes: GoalNode[]) {
    for (const node of nodes) {
      total += 1;
      if (node.completed) {
        completed += 1;
      }
      if (node.children && node.children.length > 0) {
        traverse(node.children);
      }
    }
  }

  traverse(tree);

  for (const root of tree) {
    if (root.completed) {
      topLevelCompleted += 1;
    }
  }

  const percentage = total === 0 ? 0 : Math.round((completed / total) * 100);

  return {
    total,
    completed,
    percentage,
    topLevelTotal,
    topLevelCompleted
  };
}

/**
 * Adds a new goal node to the tree. If parentId is provided, adds it under that node;
 * otherwise adds it to the root level.
 */
export function addGoalToTree(
  tree: GoalNode[],
  parentId: string | null,
  newGoal: GoalNode
): GoalNode[] {
  if (!parentId) {
    return [newGoal, ...tree];
  }

  return tree.map((node) => {
    if (node.id === parentId) {
      return {
        ...node,
        children: [...(node.children || []), newGoal]
      };
    }
    if (node.children && node.children.length > 0) {
      return {
        ...node,
        children: addGoalToTree(node.children, parentId, newGoal)
      };
    }
    return node;
  });
}

/**
 * Updates a goal node by ID.
 */
export function updateGoalInTree(
  tree: GoalNode[],
  id: string,
  updates: Partial<GoalNode>
): GoalNode[] {
  return tree.map((node) => {
    if (node.id === id) {
      return { ...node, ...updates };
    }
    if (node.children && node.children.length > 0) {
      return {
        ...node,
        children: updateGoalInTree(node.children, id, updates)
      };
    }
    return node;
  });
}

/**
 * Helper to recursively set completion status on a node and all of its descendants.
 */
function setCompletionRecursively(node: GoalNode, completed: boolean): GoalNode {
  return {
    ...node,
    completed,
    completedAt: completed ? (node.completedAt || Date.now()) : undefined,
    children: (node.children || []).map((child) => setCompletionRecursively(child, completed))
  };
}

/**
 * Toggles a goal's completed state.
 * When toggling a parent to completed, all children also get marked completed.
 */
export function toggleCompleteInTree(tree: GoalNode[], id: string): GoalNode[] {
  return tree.map((node) => {
    if (node.id === id) {
      const nextCompleted = !node.completed;
      return setCompletionRecursively(node, nextCompleted);
    }
    if (node.children && node.children.length > 0) {
      const updatedChildren = toggleCompleteInTree(node.children, id);
      // If all children are now completed, should we auto-complete parent?
      const allChildrenDone = updatedChildren.length > 0 && updatedChildren.every((c) => c.completed);
      return {
        ...node,
        completed: allChildrenDone ? true : node.completed,
        children: updatedChildren
      };
    }
    return node;
  });
}

/**
 * Deletes a goal node (and its whole sub-tree) from the tree.
 */
export function deleteGoalFromTree(tree: GoalNode[], id: string): GoalNode[] {
  return tree
    .filter((node) => node.id !== id)
    .map((node) => {
      if (node.children && node.children.length > 0) {
        return {
          ...node,
          children: deleteGoalFromTree(node.children, id)
        };
      }
      return node;
    });
}

/**
 * Moves a top-level goal from one plan to another (e.g. Tomorrow to Today, or Today to Tomorrow).
 */
export function moveGoalBetweenTrees(
  sourceTree: GoalNode[],
  targetTree: GoalNode[],
  goalId: string,
  targetDate?: string
): { updatedSource: GoalNode[]; updatedTarget: GoalNode[] } {
  let goalToMove: GoalNode | null = null;

  // Search in sourceTree
  function extractGoal(nodes: GoalNode[]): GoalNode[] {
    const result: GoalNode[] = [];
    for (const node of nodes) {
      if (node.id === goalId) {
        goalToMove = node;
      } else {
        const remainingChildren = node.children ? extractGoal(node.children) : [];
        result.push({
          ...node,
          children: remainingChildren
        });
      }
    }
    return result;
  }

  const updatedSource = extractGoal(sourceTree);

  if (!goalToMove) {
    return { updatedSource: sourceTree, updatedTarget: targetTree };
  }

  const updatedNode = targetDate ? setGoalDateRecursivelyInTree(goalToMove, targetDate) : goalToMove;
  const updatedTarget = [updatedNode, ...targetTree];
  return { updatedSource, updatedTarget };
}

/**
 * Recursively checks if targetId is inside node or any of its descendants.
 */
export function isDescendant(node: GoalNode, targetId: string): boolean {
  if (node.id === targetId) return true;
  if (node.children) {
    for (const child of node.children) {
      if (isDescendant(child, targetId)) return true;
    }
  }
  return false;
}

/**
 * Finds a goal node anywhere in the tree by its ID.
 */
export function findGoalInTree(tree: GoalNode[], id: string): GoalNode | null {
  for (const n of tree) {
    if (n.id === id) return n;
    if (n.children && n.children.length > 0) {
      const found = findGoalInTree(n.children, id);
      if (found) return found;
    }
  }
  return null;
}

/**
 * Reorders a goal node to before, after, or inside another goal node in the tree.
 * Prevents invalid drops into one's own descendants.
 */
export function reorderGoalInTree(
  tree: GoalNode[],
  sourceId: string,
  targetId: string,
  position: DropPosition
): GoalNode[] {
  if (sourceId === targetId) return tree;

  // 1. Find and verify source node
  function findNode(nodes: GoalNode[], id: string): GoalNode | null {
    for (const n of nodes) {
      if (n.id === id) return n;
      if (n.children && n.children.length > 0) {
        const found = findNode(n.children, id);
        if (found) return found;
      }
    }
    return null;
  }

  const existingSource = findNode(tree, sourceId);
  if (!existingSource) return tree;

  // Check if target is inside source's subtree (illegal cycle)
  if (isDescendant(existingSource, targetId)) {
    return tree;
  }

  let sourceNode: GoalNode | null = null;

  // Extract source node from tree
  function extractNode(nodes: GoalNode[]): GoalNode[] {
    const nextList: GoalNode[] = [];
    for (const n of nodes) {
      if (n.id === sourceId) {
        sourceNode = n;
      } else {
        const nextChildren = n.children ? extractNode(n.children) : [];
        nextList.push({
          ...n,
          children: nextChildren
        });
      }
    }
    return nextList;
  }

  const treeWithoutSource = extractNode(tree);
  if (!sourceNode) return tree;

  // 2. Insert sourceNode at the target position
  if (position === 'inside') {
    function insertInside(nodes: GoalNode[]): GoalNode[] {
      return nodes.map((n) => {
        if (n.id === targetId) {
          return {
            ...n,
            children: [...(n.children || []), sourceNode!]
          };
        }
        if (n.children && n.children.length > 0) {
          return {
            ...n,
            children: insertInside(n.children)
          };
        }
        return n;
      });
    }
    return insertInside(treeWithoutSource);
  }

  // Position is 'before' or 'after'
  function insertSibling(nodes: GoalNode[]): { updated: GoalNode[]; inserted: boolean } {
    const targetIdx = nodes.findIndex((n) => n.id === targetId);
    if (targetIdx !== -1) {
      const newNodes = [...nodes];
      const insertIdx = position === 'before' ? targetIdx : targetIdx + 1;
      newNodes.splice(insertIdx, 0, sourceNode!);
      return { updated: newNodes, inserted: true };
    }

    let didInsert = false;
    const updated = nodes.map((n) => {
      if (n.children && n.children.length > 0 && !didInsert) {
        const result = insertSibling(n.children);
        if (result.inserted) {
          didInsert = true;
          return { ...n, children: result.updated };
        }
      }
      return n;
    });

    return { updated, inserted: didInsert };
  }

  const { updated } = insertSibling(treeWithoutSource);
  return updated;
}

/**
 * Moves a goal up or down among its immediate sibling list.
 */
export function moveGoalPriority(
  tree: GoalNode[],
  id: string,
  direction: 'up' | 'down'
): GoalNode[] {
  function swapInList(nodes: GoalNode[]): { updated: GoalNode[]; swapped: boolean } {
    const idx = nodes.findIndex((n) => n.id === id);
    if (idx !== -1) {
      const targetIdx = direction === 'up' ? idx - 1 : idx + 1;
      if (targetIdx >= 0 && targetIdx < nodes.length) {
        const copy = [...nodes];
        const temp = copy[idx];
        copy[idx] = copy[targetIdx];
        copy[targetIdx] = temp;
        return { updated: copy, swapped: true };
      }
      return { updated: nodes, swapped: true };
    }

    let didSwap = false;
    const updated = nodes.map((n) => {
      if (n.children && n.children.length > 0 && !didSwap) {
        const result = swapInList(n.children);
        if (result.swapped) {
          didSwap = true;
          return { ...n, children: result.updated };
        }
      }
      return n;
    });

    return { updated, swapped: didSwap };
  }

  const { updated } = swapInList(tree);
  return updated;
}

/**
 * Rollover: takes all incomplete top-level goals from Today and moves them to Tomorrow's plan.
 */
export function rolloverIncomplete(
  todayTree: GoalNode[],
  tomorrowTree: GoalNode[],
  tomorrowDate: string = getTomorrowDateString()
): { updatedToday: GoalNode[]; updatedTomorrow: GoalNode[]; movedCount: number } {
  const incomplete: GoalNode[] = [];
  const completedToday: GoalNode[] = [];

  for (const node of todayTree) {
    if (!node.completed) {
      incomplete.push(
        setGoalDateRecursivelyInTree(
          {
            ...node,
            isCarriedOver: true,
            carryForwardConfirmed: false,
            carryOverCount: (node.carryOverCount || 0) + 1
          },
          tomorrowDate
        )
      );
    } else {
      completedToday.push(node);
    }
  }

  return {
    updatedToday: completedToday,
    updatedTomorrow: [...incomplete, ...tomorrowTree],
    movedCount: incomplete.length
  };
}

/**
 * Sample initial data factory functions ensuring dynamic today / tomorrow local dates
 */
export function getInitialTodayGoals(todayDate: string = getTodayDateString()): GoalNode[] {
  return [
    {
      id: 'goal-today-dsa',
      title: 'DSA: Graph Algorithms & Dynamic Programming',
      timeSlot: '9:00 - 10:30 AM',
      category: 'Study',
      completed: false,
      date: todayDate,
      createdAt: Date.now() - 3600000 * 4,
      children: [
        {
          id: 'goal-today-dsa-1',
          title: 'Solve 2 Medium LeetCode problems (BFS/DFS)',
          timeSlot: '9:00 - 9:45 AM',
          category: 'Study',
          completed: true,
          date: todayDate,
          createdAt: Date.now() - 3600000 * 3,
          children: []
        },
        {
          id: 'goal-today-dsa-2',
          title: 'Analyze time complexity & edge cases',
          timeSlot: '9:45 - 10:30 AM',
          category: 'Study',
          completed: false,
          date: todayDate,
          createdAt: Date.now() - 3600000 * 3,
          children: []
        }
      ]
    },
    {
      id: 'goal-today-1',
      title: 'Complete Software Architecture Review',
      timeSlot: '11:00 - 12:30 PM',
      category: 'Work',
      completed: false,
      date: todayDate,
      isCarriedOver: true,
      carriedOverFrom: 'yesterday',
      carryForwardConfirmed: false,
      carryOverCount: 1,
      createdAt: Date.now() - 3600000 * 3,
      children: [
        {
          id: 'goal-today-1-1',
          title: 'Review database indexing strategy',
          timeSlot: '11:00 - 11:45 AM',
          category: 'Work',
          completed: true,
          date: todayDate,
          createdAt: Date.now() - 3600000 * 2,
          children: []
        },
        {
          id: 'goal-today-1-2',
          title: 'Draft API security guidelines',
          timeSlot: '11:45 - 12:30 PM',
          category: 'Work',
          completed: false,
          date: todayDate,
          createdAt: Date.now() - 3600000 * 2,
          children: [
            {
              id: 'goal-today-1-2-1',
              title: 'Audit token expiration & rotation policy',
              category: 'Work',
              completed: false,
              date: todayDate,
              createdAt: Date.now() - 3600000,
              children: []
            },
            {
              id: 'goal-today-1-2-2',
              title: 'Add rate-limiting thresholds',
              category: 'Work',
              completed: true,
              date: todayDate,
              createdAt: Date.now() - 3600000,
              children: []
            }
          ]
        }
      ]
    },
    {
      id: 'goal-today-2',
      title: 'Health & Wellness Routine',
      timeSlot: '7:30 - 8:30 AM',
      category: 'Health',
      completed: true,
      date: todayDate,
      createdAt: Date.now() - 3600000 * 5,
      children: [
        {
          id: 'goal-today-2-1',
          title: 'Morning 30-minute cardio run',
          timeSlot: '7:30 - 8:00 AM',
          category: 'Health',
          completed: true,
          date: todayDate,
          createdAt: Date.now() - 3600000 * 4,
          children: []
        },
        {
          id: 'goal-today-2-2',
          title: 'Hydration & Mindful stretching',
          timeSlot: '8:00 - 8:30 AM',
          category: 'Health',
          completed: true,
          date: todayDate,
          createdAt: Date.now() - 3600000 * 3,
          children: []
        }
      ]
    }
  ];
}

export function getInitialTomorrowGoals(tomorrowDate: string = getTomorrowDateString()): GoalNode[] {
  return [
    {
      id: 'goal-tom-1',
      title: 'Deep Work: Launch Product Feature',
      timeSlot: '9:00 - 11:30 AM',
      category: 'Work',
      completed: false,
      date: tomorrowDate,
      createdAt: Date.now(),
      children: [
        {
          id: 'goal-tom-1-1',
          title: 'Frontend Component Refinements',
          timeSlot: '9:00 - 10:30 AM',
          category: 'Work',
          completed: false,
          date: tomorrowDate,
          createdAt: Date.now(),
          children: [
            {
              id: 'goal-tom-1-1-1',
              title: 'Verify responsive mobile touchpoints',
              completed: false,
              date: tomorrowDate,
              createdAt: Date.now(),
              children: []
            },
            {
              id: 'goal-tom-1-1-2',
              title: 'Add smooth transition states',
              completed: false,
              date: tomorrowDate,
              createdAt: Date.now(),
              children: []
            }
          ]
        },
        {
          id: 'goal-tom-1-2',
          title: 'Write release changelog & documentation',
          timeSlot: '10:30 - 11:30 AM',
          category: 'Work',
          completed: false,
          date: tomorrowDate,
          createdAt: Date.now(),
          children: []
        }
      ]
    },
    {
      id: 'goal-tom-2',
      title: 'Organize Workspace & Personal Review',
      timeSlot: '3:00 - 4:30 PM',
      category: 'Personal',
      completed: false,
      date: tomorrowDate,
      createdAt: Date.now(),
      children: [
        {
          id: 'goal-tom-2-1',
          title: 'Clear desktop downloads & temporary notes',
          timeSlot: '3:00 - 3:30 PM',
          category: 'Personal',
          completed: false,
          date: tomorrowDate,
          createdAt: Date.now(),
          children: []
        },
        {
          id: 'goal-tom-2-2',
          title: 'Reflect on accomplishments & high-impact priorities',
          timeSlot: '3:30 - 4:30 PM',
          category: 'Personal',
          completed: false,
          date: tomorrowDate,
          createdAt: Date.now(),
          children: []
        }
      ]
    }
  ];
}

export const INITIAL_TODAY_GOALS: GoalNode[] = getInitialTodayGoals();
export const INITIAL_TOMORROW_GOALS: GoalNode[] = getInitialTomorrowGoals();

export interface WeekDayMeta {
  key: WeekDay;
  name: string;
  short: string;
  emoji: string;
}

export const WEEK_DAYS: WeekDayMeta[] = [
  { key: 'mon', name: 'Monday', short: 'Mon', emoji: '🎯' },
  { key: 'tue', name: 'Tuesday', short: 'Tue', emoji: '⚡' },
  { key: 'wed', name: 'Wednesday', short: 'Wed', emoji: '🚀' },
  { key: 'thu', name: 'Thursday', short: 'Thu', emoji: '💎' },
  { key: 'fri', name: 'Friday', short: 'Fri', emoji: '🔥' },
  { key: 'sat', name: 'Saturday', short: 'Sat', emoji: '🌿' },
  { key: 'sun', name: 'Sunday', short: 'Sun', emoji: '✨' }
];

export const INITIAL_WEEKLY_PLAN: WeeklyPlan = {
  mon: [
    {
      id: 'wk-mon-1',
      title: 'Weekly Sprint Kickoff & Team Sync',
      completed: true,
      createdAt: Date.now(),
      children: [
        {
          id: 'wk-mon-1-1',
          title: 'Review backlog and prioritize tickets',
          completed: true,
          createdAt: Date.now(),
          children: []
        },
        {
          id: 'wk-mon-1-2',
          title: 'Publish sprint goals to channel',
          completed: true,
          createdAt: Date.now(),
          children: []
        }
      ]
    },
    {
      id: 'wk-mon-2',
      title: 'Deep Focus: Backend Data Pipeline',
      completed: false,
      createdAt: Date.now(),
      children: [
        {
          id: 'wk-mon-2-1',
          title: 'Optimize query throughput & caching',
          completed: false,
          createdAt: Date.now(),
          children: []
        }
      ]
    }
  ],
  tue: [
    {
      id: 'wk-tue-1',
      title: 'Client Product Demo & Architecture Walkthrough',
      completed: false,
      createdAt: Date.now(),
      children: [
        {
          id: 'wk-tue-1-1',
          title: 'Prepare presentation deck & demo environment',
          completed: true,
          createdAt: Date.now(),
          children: []
        },
        {
          id: 'wk-tue-1-2',
          title: 'Rehearse end-to-end interactive flow',
          completed: false,
          createdAt: Date.now(),
          children: []
        }
      ]
    }
  ],
  wed: [
    {
      id: 'wk-wed-1',
      title: 'Mid-Week Milestone Review',
      completed: false,
      createdAt: Date.now(),
      children: [
        {
          id: 'wk-wed-1-1',
          title: 'Check blocker statuses across modules',
          completed: false,
          createdAt: Date.now(),
          children: []
        },
        {
          id: 'wk-wed-1-2',
          title: 'Code review for incoming merge requests',
          completed: false,
          createdAt: Date.now(),
          children: []
        }
      ]
    }
  ],
  thu: [
    {
      id: 'wk-thu-1',
      title: 'Performance Optimization & QA Testing',
      completed: false,
      createdAt: Date.now(),
      children: [
        {
          id: 'wk-thu-1-1',
          title: 'Automated end-to-end test run verification',
          completed: false,
          createdAt: Date.now(),
          children: []
        },
        {
          id: 'wk-thu-1-2',
          title: 'Lighthouse audit & accessibility check',
          completed: false,
          createdAt: Date.now(),
          children: []
        }
      ]
    }
  ],
  fri: [
    {
      id: 'wk-fri-1',
      title: 'Sprint Release & Weekly Wrap-up',
      completed: false,
      createdAt: Date.now(),
      children: [
        {
          id: 'wk-fri-1-1',
          title: 'Deploy to staging and run smoke tests',
          completed: false,
          createdAt: Date.now(),
          children: []
        },
        {
          id: 'wk-fri-1-2',
          title: 'Document release notes and retrospective notes',
          completed: false,
          createdAt: Date.now(),
          children: []
        }
      ]
    }
  ],
  sat: [
    {
      id: 'wk-sat-1',
      title: 'Personal Learning & Creative Projects',
      completed: false,
      createdAt: Date.now(),
      children: [
        {
          id: 'wk-sat-1-1',
          title: 'Read 2 chapters on distributed systems',
          completed: false,
          createdAt: Date.now(),
          children: []
        },
        {
          id: 'wk-sat-1-2',
          title: 'Outdoor hiking or workout session',
          completed: false,
          createdAt: Date.now(),
          children: []
        }
      ]
    }
  ],
  sun: [
    {
      id: 'wk-sun-1',
      title: 'Weekly Reflection & Strategic Planning',
      completed: false,
      createdAt: Date.now(),
      children: [
        {
          id: 'wk-sun-1-1',
          title: 'Review highlights, wins, and improvement areas',
          completed: false,
          createdAt: Date.now(),
          children: []
        },
        {
          id: 'wk-sun-1-2',
          title: 'Outline top 3 non-negotiables for upcoming week',
          completed: false,
          createdAt: Date.now(),
          children: []
        }
      ]
    }
  ]
};

export function calculateWeeklyAggregateStats(weeklyPlan: WeeklyPlan): DayStats {
  let total = 0;
  let completed = 0;
  let topLevelTotal = 0;
  let topLevelCompleted = 0;

  for (const day of WEEK_DAYS) {
    const dayTree = weeklyPlan[day.key] || [];
    const stats = calculateTreeStats(dayTree);
    total += stats.total;
    completed += stats.completed;
    topLevelTotal += stats.topLevelTotal;
    topLevelCompleted += stats.topLevelCompleted;
  }

  const percentage = total === 0 ? 0 : Math.round((completed / total) * 100);

  return {
    total,
    completed,
    percentage,
    topLevelTotal,
    topLevelCompleted
  };
}

