import { GoalNode, WeeklyPlan, DailyReflection } from '../types';
import { DailyHistoryRecord } from './reflectionUtils';

export const TIME_FINGERPRINT_STORAGE_KEY = 'zumba_time_fingerprint_v4';
export const TIME_FINGERPRINT_SCRATCH_KEY = 'zumba_time_fingerprint_scratch_mode_v4';

export interface CompletionEvent {
  id?: string;
  timestamp: number;
  hour: number; // 0 to 23
  category?: string;
  title?: string;
}

export type TimeOfDaySector = 'dawn' | 'morning' | 'afternoon' | 'evening' | 'night';

export interface HourlyActivity {
  hour: number; // 0..23
  label12: string; // "12 AM", "1 AM", ... "11 PM"
  label24: string; // "00:00", "01:00", ... "23:00"
  completedCount: number;
  percentageOfTotal: number;
  intensity: number; // 0.0 to 1.0
  sector: TimeOfDaySector;
  sectorLabel: string; // "Dawn", "Morning Deep Work", etc.
  categoryBreakdown: Record<string, number>;
  isPeak: boolean;
}

export interface CircadianArchetype {
  id: string;
  title: string;
  badge: string;
  tagline: string;
  description: string;
  primaryHours: string;
  peakHour: number;
  peakHourFormatted: string;
  morningPercentage: number;
  afternoonPercentage: number;
  eveningNightPercentage: number;
  consistencyScore: number; // 0..100
  powerZone: string;
  recommendedDeepWork: string;
  energyAdvice: string;
}

export interface TimeFingerprintData {
  hourly: HourlyActivity[];
  totalCompleted: number;
  archetype: CircadianArchetype;
  peakHour: HourlyActivity;
  quietestHour: HourlyActivity;
  morningShare: number; // 5AM - 12PM
  afternoonShare: number; // 12PM - 5PM
  eveningShare: number; // 5PM - 9PM
  nightShare: number; // 9PM - 5AM
  consistencyIndex: number;
  topCategories: { category: string; count: number; percentage: number }[];
}

export const TIME_SECTORS: Record<
  TimeOfDaySector,
  { name: string; start: number; end: number; emoji: string; color: string; desc: string }
> = {
  dawn: {
    name: 'Dawn Awakening',
    start: 5,
    end: 8,
    emoji: '🌅',
    color: '#f97316',
    desc: 'Quiet morning planning & early momentum'
  },
  morning: {
    name: 'Morning Deep Work',
    start: 9,
    end: 12,
    emoji: '☀️',
    color: '#eab308',
    desc: 'High cognitive bandwidth & strategic execution'
  },
  afternoon: {
    name: 'Afternoon Hustle',
    start: 13,
    end: 17,
    emoji: '⚡',
    color: '#3b82f6',
    desc: 'Action sprints, collaboration & tactical tasks'
  },
  evening: {
    name: 'Golden Evening',
    start: 18,
    end: 21,
    emoji: '🌆',
    color: '#a855f7',
    desc: 'Creative flow, reviews & final wrap-ups'
  },
  night: {
    name: 'Night Owl Sprint',
    start: 22,
    end: 4,
    emoji: '🌙',
    color: '#06b6d4',
    desc: 'Uninterrupted deep focus or wind-down'
  }
};

/**
 * Gets sector for an hour (0..23)
 */
export function getSectorForHour(hour: number): { sector: TimeOfDaySector; label: string } {
  if (hour >= 5 && hour < 9) return { sector: 'dawn', label: 'Dawn (5AM - 9AM)' };
  if (hour >= 9 && hour < 13) return { sector: 'morning', label: 'Morning Deep Work (9AM - 1PM)' };
  if (hour >= 13 && hour < 18) return { sector: 'afternoon', label: 'Afternoon Flow (1PM - 6PM)' };
  if (hour >= 18 && hour < 22) return { sector: 'evening', label: 'Evening Golden Hour (6PM - 10PM)' };
  return { sector: 'night', label: 'Night Owl (10PM - 5AM)' };
}

/**
 * Formats hour 0..23 into "9 AM", "12 PM", "11 PM", etc.
 */
export function formatHour12(hour: number): string {
  if (hour === 0) return '12 AM';
  if (hour === 12) return '12 PM';
  if (hour < 12) return `${hour} AM`;
  return `${hour - 12} PM`;
}

/**
 * Formats hour 0..23 into "09:00", "14:00", etc.
 */
export function formatHour24(hour: number): string {
  return `${hour.toString().padStart(2, '0')}:00`;
}

/**
 * Extracts hour integer (0..23) from a timeSlot string like "9-10 AM: DSA", "14:00 - 15:30", "8:30pm"
 */
export function parseHourFromTimeSlot(timeSlot?: string): number | null {
  if (!timeSlot) return null;
  const str = timeSlot.trim().toLowerCase();

  // Pattern: "14:00", "09:30"
  const match24 = str.match(/\b([01]?\d|2[0-3]):[0-5]\d\b/);
  if (match24) {
    const [h] = match24[0].split(':');
    return parseInt(h, 10);
  }

  // Pattern: "9 am", "9am", "9:30 am", "11pm", "2-4 pm"
  const match12 = str.match(/\b([1-9]|1[0-2])(?::[0-5]\d)?\s*(am|pm)\b/);
  if (match12) {
    let hour = parseInt(match12[1], 10);
    const isPm = match12[2] === 'pm';
    if (isPm && hour < 12) hour += 12;
    if (!isPm && hour === 12) hour = 0;
    return hour;
  }

  // Fallback simple numbers with AM/PM e.g. "9-10 am"
  const matchAmPm = str.match(/(\d+)\s*(?:-|to)\s*(\d+)\s*(am|pm)/);
  if (matchAmPm) {
    let hour = parseInt(matchAmPm[1], 10);
    const isPm = matchAmPm[3] === 'pm';
    if (isPm && hour < 12) hour += 12;
    if (!isPm && hour === 12) hour = 0;
    return hour;
  }

  return null;
}

/**
 * Logs a new goal completion event to local storage log
 */
export function logCompletionEvent(goal: GoalNode): void {
  try {
    const raw = localStorage.getItem(TIME_FINGERPRINT_STORAGE_KEY);
    const events: CompletionEvent[] = raw ? JSON.parse(raw) : [];

    const now = new Date();
    const event: CompletionEvent = {
      id: `evt-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
      timestamp: now.getTime(),
      hour: now.getHours(),
      category: goal.category || 'General',
      title: goal.title
    };

    events.push(event);
    // Keep last 1000 events
    const trimmed = events.slice(-1000);
    localStorage.setItem(TIME_FINGERPRINT_STORAGE_KEY, JSON.stringify(trimmed));
  } catch (e) {
    console.error('Failed to log completion event', e);
  }
}

/**
 * Checks if scratch mode is active
 */
export function isScratchMode(): boolean {
  try {
    return localStorage.getItem(TIME_FINGERPRINT_SCRATCH_KEY) === 'true';
  } catch {
    return false;
  }
}

/**
 * Completely clears all stored fingerprint completion logs and sets scratch mode
 */
export function clearTimeFingerprintData(): void {
  try {
    localStorage.setItem(TIME_FINGERPRINT_STORAGE_KEY, JSON.stringify([]));
    localStorage.setItem(TIME_FINGERPRINT_SCRATCH_KEY, 'true');
  } catch (e) {
    console.error('Failed to clear fingerprint data', e);
  }
}

/**
 * Manually logs a completion event at a specific hour (0..23)
 */
export function addManualCompletionHour(
  hour: number,
  category: string = 'General',
  title?: string
): CompletionEvent {
  const safeHour = Math.max(0, Math.min(23, Math.floor(hour)));
  const now = new Date();
  const eventTime = new Date();
  eventTime.setHours(safeHour, Math.floor(Math.random() * 50) + 5, 0, 0);

  const event: CompletionEvent = {
    id: `manual-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
    timestamp: eventTime.getTime(),
    hour: safeHour,
    category: category || 'General',
    title: title || `Focus Quest Completed (${formatHour12(safeHour)})`
  };

  try {
    const raw = localStorage.getItem(TIME_FINGERPRINT_STORAGE_KEY);
    const events: CompletionEvent[] = raw ? JSON.parse(raw) : [];
    events.push(event);
    localStorage.setItem(TIME_FINGERPRINT_STORAGE_KEY, JSON.stringify(events.slice(-1000)));
  } catch (e) {
    console.error('Failed to add manual completion hour', e);
  }

  return event;
}

/**
 * Generates custom preset distribution rhythms for instant seeding
 */
export function seedPresetRhythm(
  presetId: 'early_lark' | 'high_noon' | 'twilight' | 'night_owl' | 'steady_flow'
): CompletionEvent[] {
  const events: CompletionEvent[] = [];
  const now = Date.now();
  const dayMs = 24 * 60 * 60 * 1000;
  const categories = ['Work', 'Study', 'Health', 'Creative', 'Finance', 'Personal'];

  const presetProfiles: Record<string, Record<number, number>> = {
    early_lark: {
      5: 3, 6: 8, 7: 15, 8: 18, 9: 16, 10: 12, 11: 7,
      12: 3, 13: 2, 14: 4, 15: 3, 16: 2, 17: 1, 18: 1, 19: 0, 20: 0, 21: 0, 22: 0, 23: 0, 0: 0, 1: 0, 2: 0, 3: 0, 4: 0
    },
    high_noon: {
      7: 1, 8: 2, 9: 5, 10: 8, 11: 16, 12: 18, 13: 17, 14: 15, 15: 12, 16: 6,
      17: 3, 18: 2, 19: 1, 20: 1, 21: 0, 22: 0, 23: 0, 0: 0, 1: 0, 2: 0, 3: 0, 4: 0, 5: 0, 6: 0
    },
    twilight: {
      8: 1, 9: 2, 10: 3, 11: 3, 12: 2, 13: 4, 14: 6, 15: 9, 16: 15, 17: 19, 18: 18, 19: 14, 20: 10,
      21: 4, 22: 1, 23: 0, 0: 0, 1: 0, 2: 0, 3: 0, 4: 0, 5: 0, 6: 0, 7: 0
    },
    night_owl: {
      12: 1, 13: 1, 14: 2, 15: 3, 16: 4, 17: 5, 18: 6, 19: 8, 20: 11, 21: 15, 22: 18, 23: 17, 0: 14, 1: 9, 2: 4,
      3: 0, 4: 0, 5: 0, 6: 0, 7: 0, 8: 0, 9: 0, 10: 0, 11: 0
    },
    steady_flow: {
      7: 3, 8: 6, 9: 10, 10: 11, 11: 10, 12: 7, 13: 8, 14: 10, 15: 11, 16: 10, 17: 8, 18: 7, 19: 5, 20: 4, 21: 2,
      22: 1, 23: 0, 0: 0, 1: 0, 2: 0, 3: 0, 4: 0, 5: 0, 6: 1
    }
  };

  const weights = presetProfiles[presetId] || presetProfiles.early_lark;

  for (let dayOffset = 10; dayOffset >= 0; dayOffset--) {
    const dayTimestamp = now - dayOffset * dayMs;
    for (let h = 0; h < 24; h++) {
      const weight = weights[h] || 0;
      const count = Math.floor(Math.random() * weight * 0.45);
      for (let i = 0; i < count; i++) {
        const cat = categories[Math.floor(Math.random() * categories.length)];
        events.push({
          id: `preset-${presetId}-${dayOffset}-${h}-${i}`,
          timestamp: dayTimestamp + h * 3600000 + Math.random() * 3600000,
          hour: h,
          category: cat,
          title: `Completed ${cat} Focus Block`
        });
      }
    }
  }

  try {
    localStorage.setItem(TIME_FINGERPRINT_STORAGE_KEY, JSON.stringify(events));
    localStorage.removeItem(TIME_FINGERPRINT_SCRATCH_KEY);
  } catch (e) {
    console.error('Failed to seed preset rhythm', e);
  }

  return events;
}

/**
 * Generates realistic initial seed distribution if the user has a fresh account
 */
function getRealisticSeedEvents(): CompletionEvent[] {
  const events: CompletionEvent[] = [];
  const now = Date.now();
  const dayMs = 24 * 60 * 60 * 1000;

  // Hourly weight profile (Circadian standard peak 9-11 AM and 3-5 PM, plus evening)
  const hourlyWeights: Record<number, number> = {
    0: 1, 1: 0, 2: 0, 3: 0, 4: 0,
    5: 1, 6: 3, 7: 5, 8: 8,
    9: 14, 10: 16, 11: 13,
    12: 8, 13: 9, 14: 11, 15: 15, 16: 14, 17: 9,
    18: 7, 19: 8, 20: 10, 21: 7, 22: 4, 23: 2
  };

  const categories = ['Work', 'Study', 'Health', 'Creative', 'Finance', 'Personal'];

  for (let dayOffset = 14; dayOffset >= 0; dayOffset--) {
    const dayTimestamp = now - dayOffset * dayMs;
    for (let h = 0; h < 24; h++) {
      const count = Math.floor(Math.random() * (hourlyWeights[h] || 0) * 0.4);
      for (let i = 0; i < count; i++) {
        const cat = categories[Math.floor(Math.random() * categories.length)];
        events.push({
          id: `seed-${dayOffset}-${h}-${i}`,
          timestamp: dayTimestamp + h * 3600000 + Math.random() * 3600000,
          hour: h,
          category: cat,
          title: `Completed Goal in ${cat}`
        });
      }
    }
  }

  return events;
}

/**
 * Collects all completed events from goals tree, reflections, and persistent logs
 */
export function extractAllCompletionEvents(
  todayGoals: GoalNode[],
  tomorrowGoals: GoalNode[],
  weeklyPlan: WeeklyPlan,
  reflections: DailyReflection[]
): CompletionEvent[] {
  let storedEvents: CompletionEvent[] = [];
  try {
    const raw = localStorage.getItem(TIME_FINGERPRINT_STORAGE_KEY);
    if (raw) {
      storedEvents = JSON.parse(raw);
    }
  } catch (e) {
    console.error('Error reading fingerprint logs', e);
  }

  const liveEvents: CompletionEvent[] = [];

  const traverse = (node: GoalNode) => {
    if (node.completed) {
      let hour: number | null = null;
      if (node.completedAt) {
        hour = new Date(node.completedAt).getHours();
      } else if (node.timeSlot) {
        hour = parseHourFromTimeSlot(node.timeSlot);
      }
      if (hour !== null) {
        liveEvents.push({
          timestamp: node.completedAt || node.createdAt || Date.now(),
          hour,
          category: node.category || 'General',
          title: node.title
        });
      }
    }
    if (node.children) {
      node.children.forEach(traverse);
    }
  };

  todayGoals.forEach(traverse);
  tomorrowGoals.forEach(traverse);
  Object.values(weeklyPlan).forEach((dayGoals) => dayGoals.forEach(traverse));

  // Add reflection timestamps (typically night reviews)
  reflections.forEach((ref) => {
    if (ref.timestamp) {
      const hour = new Date(ref.timestamp).getHours();
      liveEvents.push({
        timestamp: ref.timestamp,
        hour,
        category: 'Reflection',
        title: 'Daily Reflection Completed'
      });
    }
  });

  // Combine and deduplicate
  const combined = [...storedEvents, ...liveEvents];
  
  // If user explicitly reset or is in scratch mode, return exact live data without synthetic seeding
  if (isScratchMode()) {
    return combined;
  }

  // If brand new and no history, provide sample seed
  if (combined.length === 0) {
    return getRealisticSeedEvents();
  }

  return combined;
}

/**
 * Determines the Circadian Archetype based on hourly distribution
 */
export function determineCircadianArchetype(
  hourly: HourlyActivity[],
  morningShare: number,
  afternoonShare: number,
  eveningNightShare: number,
  peakHour: number
): CircadianArchetype {
  // Variance / Consistency calculation
  const values = hourly.map((h) => h.completedCount);
  const total = values.reduce((a, b) => a + b, 0);

  // Clean Slate for Scratch Mode / 0 Completed Tasks
  if (total === 0) {
    return {
      id: 'clean_slate',
      title: 'Clean Slate · Calibrating',
      badge: '🧭',
      tagline: 'Your 24-hour productivity fingerprint will form live as you complete tasks',
      description:
        'No completion timestamps recorded yet. Check off active goals or click any hour around the 24-hour clock face to start mapping your circadian rhythm.',
      primaryHours: 'Live Calibration',
      peakHour: 9,
      peakHourFormatted: 'Awaiting tasks',
      morningPercentage: 0,
      afternoonPercentage: 0,
      eveningNightPercentage: 0,
      consistencyScore: 0,
      powerZone: '🎯 Fresh Start Dial',
      recommendedDeepWork: 'Complete your first task today to unlock peak power window detection!',
      energyAdvice: 'Every completed goal instantly sharpens and illuminates your 24-hour clock face.'
    };
  }

  // Peak hour formatted
  const peakHourFormatted = formatHour12(peakHour);
  const max = Math.max(...values, 1);
  const peakConcentration = (max / Math.max(1, total)) * 100;
  const consistencyScore = Math.min(98, Math.max(45, Math.round(60 + peakConcentration * 1.5)));

  // 1. Early Lark (Morning heavy 5 AM - 11 AM)
  if (morningShare >= 45 || (peakHour >= 5 && peakHour <= 10)) {
    return {
      id: 'early_lark',
      title: 'Dawn Architect & Early Lark',
      badge: '🌅',
      tagline: 'High morning velocity, conquering priorities before midday',
      description:
        'Your biological peak ignites in the early hours. You thrive by tackling high-friction, complex decisions before the rest of the world wakes up.',
      primaryHours: '06:00 AM – 11:00 AM',
      peakHour,
      peakHourFormatted,
      morningPercentage: morningShare,
      afternoonPercentage: afternoonShare,
      eveningNightPercentage: eveningNightShare,
      consistencyScore,
      powerZone: '🌅 Morning Deep Work Zone',
      recommendedDeepWork: '07:30 AM – 10:30 AM',
      energyAdvice: 'Protect your morning block from notifications and administrative clutter.'
    };
  }

  // 2. High-Noon Dynamo (11 AM - 3 PM)
  if (peakHour >= 11 && peakHour <= 15) {
    return {
      id: 'high_noon',
      title: 'High-Noon Dynamo',
      badge: '⚡',
      tagline: 'Unstoppable midday focus and tactical power execution',
      description:
        'You warm up steadily and hit maximum cognitive clarity in the middle of the day. Complex problem-solving and rapid goal clearing peak around lunch hours.',
      primaryHours: '11:00 AM – 03:30 PM',
      peakHour,
      peakHourFormatted,
      morningPercentage: morningShare,
      afternoonPercentage: afternoonShare,
      eveningNightPercentage: eveningNightShare,
      consistencyScore,
      powerZone: '☀️ Midday Apex Zone',
      recommendedDeepWork: '11:00 AM – 02:00 PM',
      energyAdvice: 'Schedule tactical time-blocks and deep research during your midday window.'
    };
  }

  // 3. Twilight Closer (4 PM - 8 PM)
  if (peakHour >= 16 && peakHour <= 20) {
    return {
      id: 'twilight_closer',
      title: 'Twilight Closer',
      badge: '🌆',
      tagline: 'Late-afternoon surge, delivering clutch finishes and wrap-ups',
      description:
        'You build momentum throughout the afternoon and deliver massive finishing power as the day closes. Perfect for wrapping ambitious projects.',
      primaryHours: '04:00 PM – 08:30 PM',
      peakHour,
      peakHourFormatted,
      morningPercentage: morningShare,
      afternoonPercentage: afternoonShare,
      eveningNightPercentage: eveningNightShare,
      consistencyScore,
      powerZone: '🌆 Golden Hour Sprint',
      recommendedDeepWork: '04:30 PM – 07:30 PM',
      energyAdvice: 'Use morning for lighter warmup tasks, reserving peak creative projects for dusk.'
    };
  }

  // 4. Night Owl Visionary (9 PM - 3 AM)
  if (eveningNightShare >= 40 || peakHour >= 21 || peakHour <= 4) {
    return {
      id: 'night_owl',
      title: 'Night Owl Visionary',
      badge: '🦉',
      tagline: 'Solitary evening genius, deeply focused when the world is quiet',
      description:
        'You enter hyper-focus when distractions vanish after dark. Late night silence unlocks your most creative and uninterrupted breakthroughs.',
      primaryHours: '09:00 PM – 01:30 AM',
      peakHour,
      peakHourFormatted,
      morningPercentage: morningShare,
      afternoonPercentage: afternoonShare,
      eveningNightPercentage: eveningNightShare,
      consistencyScore,
      powerZone: '🌙 Midnight Deep Flow',
      recommendedDeepWork: '09:30 PM – 12:30 AM',
      energyAdvice: 'Keep ambient warm lighting and batch tasks to maintain flow state late at night.'
    };
  }

  // 5. Steady Flow Master (Balanced all day)
  return {
    id: 'steady_flow',
    title: 'Harmonic Flow Master',
    badge: '🌊',
    tagline: 'Balanced all-day execution rhythm with consistent hourly output',
    description:
      'You maintain an exceptional, steady circadian output throughout the waking day without sudden energy crashes.',
    primaryHours: '09:00 AM – 06:00 PM',
    peakHour,
    peakHourFormatted,
    morningPercentage: morningShare,
    afternoonPercentage: afternoonShare,
    eveningNightPercentage: eveningNightShare,
    consistencyScore,
    powerZone: '🌊 Sustained Flow State',
    recommendedDeepWork: '10:00 AM – 01:00 PM & 03:00 PM – 05:00 PM',
    energyAdvice: 'Take structured micro-breaks every 90 minutes to keep your rhythm sustainable.'
  };
}

/**
 * Builds the complete 24-hour time fingerprint dataset
 */
export function buildTimeFingerprintData(
  events: CompletionEvent[],
  timeFilter: 'all' | '30d' | '7d' | 'today' = 'all',
  categoryFilter: string = 'all'
): TimeFingerprintData {
  const now = Date.now();
  const dayMs = 24 * 60 * 60 * 1000;

  // Filter events by timeframe
  const filtered = events.filter((e) => {
    if (timeFilter === 'today') {
      const eventDate = new Date(e.timestamp);
      const todayDate = new Date();
      if (
        eventDate.getDate() !== todayDate.getDate() ||
        eventDate.getMonth() !== todayDate.getMonth() ||
        eventDate.getFullYear() !== todayDate.getFullYear()
      ) {
        return false;
      }
    } else if (timeFilter === '7d') {
      if (now - e.timestamp > 7 * dayMs) return false;
    } else if (timeFilter === '30d') {
      if (now - e.timestamp > 30 * dayMs) return false;
    }

    if (categoryFilter !== 'all' && e.category && e.category !== categoryFilter) {
      return false;
    }

    return true;
  });

  // Buckets for 0..23
  const counts = new Array(24).fill(0);
  const catBreakdowns: Record<string, number>[] = Array.from({ length: 24 }, () => ({}));
  const globalCats: Record<string, number> = {};

  filtered.forEach((e) => {
    const h = e.hour >= 0 && e.hour < 24 ? e.hour : 0;
    counts[h]++;

    const cat = e.category || 'General';
    catBreakdowns[h][cat] = (catBreakdowns[h][cat] || 0) + 1;
    globalCats[cat] = (globalCats[cat] || 0) + 1;
  });

  const totalTasks = counts.reduce((a, b) => a + b, 0);
  const maxCount = Math.max(...counts, 1);

  // Peak index
  let peakIdx = 0;
  let maxVal = -1;
  counts.forEach((c, idx) => {
    if (c > maxVal) {
      maxVal = c;
      peakIdx = idx;
    }
  });

  // Build hourly array
  const hourly: HourlyActivity[] = counts.map((count, hour) => {
    const { sector, label } = getSectorForHour(hour);
    const pct = totalTasks > 0 ? Math.round((count / totalTasks) * 100) : 0;
    const intensity = count / maxCount;

    return {
      hour,
      label12: formatHour12(hour),
      label24: formatHour24(hour),
      completedCount: count,
      percentageOfTotal: pct,
      intensity,
      sector,
      sectorLabel: label,
      categoryBreakdown: catBreakdowns[hour],
      isPeak: hour === peakIdx && count > 0
    };
  });

  // Calculate sector shares
  let morningSum = 0; // 5..11
  let afternoonSum = 0; // 12..16
  let eveningSum = 0; // 17..20
  let nightSum = 0; // 21..4

  hourly.forEach((h) => {
    if (h.hour >= 5 && h.hour <= 11) morningSum += h.completedCount;
    else if (h.hour >= 12 && h.hour <= 16) afternoonSum += h.completedCount;
    else if (h.hour >= 17 && h.hour <= 20) eveningSum += h.completedCount;
    else nightSum += h.completedCount;
  });

  const safeTotal = Math.max(1, totalTasks);
  const morningShare = Math.round((morningSum / safeTotal) * 100);
  const afternoonShare = Math.round((afternoonSum / safeTotal) * 100);
  const eveningShare = Math.round((eveningSum / safeTotal) * 100);
  const nightShare = Math.round((nightSum / safeTotal) * 100);

  const archetype = determineCircadianArchetype(
    hourly,
    morningShare,
    afternoonShare,
    eveningShare + nightShare,
    peakIdx
  );

  // Top categories
  const topCategories = Object.entries(globalCats)
    .map(([category, count]) => ({
      category,
      count,
      percentage: Math.round((count / safeTotal) * 100)
    }))
    .sort((a, b) => b.count - a.count);

  const peakHour = hourly[peakIdx];
  const quietestHour = [...hourly].sort((a, b) => a.completedCount - b.completedCount)[0];

  return {
    hourly,
    totalCompleted: totalTasks,
    archetype,
    peakHour,
    quietestHour,
    morningShare,
    afternoonShare,
    eveningShare,
    nightShare,
    consistencyIndex: archetype.consistencyScore,
    topCategories
  };
}
