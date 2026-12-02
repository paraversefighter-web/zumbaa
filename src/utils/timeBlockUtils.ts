import { GoalNode } from '../types';

export const TIME_SLOT_PRESETS = [
  '8:00 - 9:00 AM',
  '9:00 - 10:00 AM',
  '10:00 - 11:30 AM',
  '11:30 - 12:30 PM',
  '1:00 - 2:00 PM',
  '2:00 - 3:30 PM',
  '3:30 - 5:00 PM',
  '5:00 - 6:00 PM',
  '7:00 - 8:30 PM'
];

export const QUICK_TIME_PILLS = [
  '9-10 AM',
  '10-11:30 AM',
  '1-2 PM',
  '2-3:30 PM',
  '4-5 PM',
  '7-8 PM'
];

/**
 * Parses user input to extract time slot and title.
 * E.g. "9-10 AM: DSA" -> { timeSlot: "9-10 AM", title: "DSA" }
 * E.g. "9:00 - 10:00 AM: LeetCode study" -> { timeSlot: "9:00 - 10:00 AM", title: "LeetCode study" }
 * E.g. "DSA" -> { title: "DSA", timeSlot: undefined }
 */
export function parseTimeAndTitle(rawInput: string): { title: string; timeSlot?: string } {
  const input = rawInput.trim();
  if (!input) return { title: '' };

  // Pattern 1: Starts with time slot followed by colon or hyphen or space:
  // e.g. "9-10 AM: DSA", "9:00 - 10:00 AM: DSA", "9am-10am: DSA", "09:00-11:00: DSA"
  const timePrefixPattern = /^(\d{1,2}(?::\d{2})?\s*(?:am|pm|AM|PM)?\s*(?:-|–|to)\s*\d{1,2}(?::\d{2})?\s*(?:am|pm|AM|PM)?)\s*[:–-]?\s*(.*)$/i;
  const matchPrefix = input.match(timePrefixPattern);

  if (matchPrefix && matchPrefix[1] && matchPrefix[2]) {
    const rawSlot = matchPrefix[1].trim();
    const title = matchPrefix[2].trim();
    // Only treat as time slot if title is not empty and rawSlot has digits
    if (title) {
      return {
        title,
        timeSlot: normalizeTimeSlot(rawSlot)
      };
    }
  }

  // Pattern 2: Ends with time slot in brackets or parentheses e.g. "DSA [9-10 AM]" or "DSA (9:00 - 10:00 AM)"
  const timeSuffixPattern = /^(.*?)\s*[\(\[]\s*(\d{1,2}(?::\d{2})?\s*(?:am|pm|AM|PM)?\s*(?:-|–|to)\s*\d{1,2}(?::\d{2})?\s*(?:am|pm|AM|PM)?)\s*[\)\]]$/i;
  const matchSuffix = input.match(timeSuffixPattern);
  if (matchSuffix && matchSuffix[1] && matchSuffix[2]) {
    const title = matchSuffix[1].trim();
    const rawSlot = matchSuffix[2].trim();
    if (title) {
      return {
        title,
        timeSlot: normalizeTimeSlot(rawSlot)
      };
    }
  }

  return { title: input };
}

/**
 * Cleans and standardizes the time slot string
 */
export function normalizeTimeSlot(slot: string): string {
  return slot
    .replace(/\s+/g, ' ')
    .replace(/\s*-\s*|\s*–\s*|\s+to\s+/i, ' - ')
    .toUpperCase();
}

/**
 * Converts a time slot (e.g. "9-10 AM", "14:00 - 15:30") to minutes from midnight of start time.
 * Useful for chronological sorting and time-blocking organization.
 */
export function getTimeSlotStartMinutes(slot?: string): number {
  if (!slot) return 9999; // Sort unscheduled to the end

  // Extract start time part before '-'
  const parts = slot.split(/-|–/);
  const startPart = parts[0]?.trim().toLowerCase();
  if (!startPart) return 9999;

  // Check if AM or PM is in startPart or overall slot
  const isPM = startPart.includes('pm') || (slot.toLowerCase().includes('pm') && !startPart.includes('am'));
  const isAM = startPart.includes('am');

  const digits = startPart.replace(/[^\d:]/g, '');
  if (!digits) return 9999;

  let hours = 0;
  let minutes = 0;

  if (digits.includes(':')) {
    const [h, m] = digits.split(':');
    hours = parseInt(h, 10) || 0;
    minutes = parseInt(m, 10) || 0;
  } else {
    hours = parseInt(digits, 10) || 0;
  }

  if (isPM && hours < 12) {
    hours += 12;
  } else if (isAM && hours === 12) {
    hours = 0;
  }

  return hours * 60 + minutes;
}

/**
 * Categorizes a time slot into a daily block period
 */
export function getTimeSlotPeriod(slot?: string): 'morning' | 'afternoon' | 'evening' | 'unscheduled' {
  if (!slot) return 'unscheduled';
  const mins = getTimeSlotStartMinutes(slot);
  if (mins === 9999) return 'unscheduled';

  if (mins < 12 * 60) return 'morning'; // before 12 PM
  if (mins < 17 * 60) return 'afternoon'; // 12 PM - 5 PM
  return 'evening'; // 5 PM onwards
}

/**
 * Sorts goal nodes chronologically by their time slot.
 * Goals with earlier time slots appear first; goals with identical or no time slots preserve relative order.
 */
export function sortGoalsChronologically(goals: GoalNode[]): GoalNode[] {
  return [...goals].sort((a, b) => {
    const minA = getTimeSlotStartMinutes(a.timeSlot);
    const minB = getTimeSlotStartMinutes(b.timeSlot);
    if (minA !== minB) {
      return minA - minB;
    }
    return a.createdAt - b.createdAt;
  });
}

/**
 * Converts 24h format "HH:MM" to 12h string "H:MM AM/PM"
 */
export function format24hTo12h(time24: string): string {
  if (!time24) return '';
  const [hStr, mStr] = time24.split(':');
  let hours = parseInt(hStr, 10);
  const minutes = mStr !== undefined ? parseInt(mStr, 10) : 0;
  if (isNaN(hours)) return time24;

  const period = hours >= 12 ? 'PM' : 'AM';
  hours = hours % 12;
  if (hours === 0) hours = 12;

  const minFormatted = minutes === 0 ? '00' : minutes < 10 ? `0${minutes}` : `${minutes}`;
  return `${hours}:${minFormatted} ${period}`;
}

/**
 * Formats a start & end time into a clean human readable time-slot
 * E.g. ("09:00", "10:30") -> "9:00 - 10:30 AM"
 * E.g. ("11:30", "13:00") -> "11:30 AM - 1:00 PM"
 * E.g. ("14:00", "15:30") -> "2:00 - 3:30 PM"
 */
export function formatTimeRangeFrom24h(startTime: string, endTime?: string): string {
  if (!startTime) return '';
  const start12 = format24hTo12h(startTime);
  if (!endTime) return start12;

  const end12 = format24hTo12h(endTime);
  const [startClock, startPeriod] = start12.split(' ');
  const [endClock, endPeriod] = end12.split(' ');

  // If both are the same period (both AM or both PM), compress start period
  if (startPeriod === endPeriod) {
    return `${startClock} - ${endClock} ${endPeriod}`;
  }

  return `${start12} - ${end12}`;
}

/**
 * Adds minutes to a 24h "HH:MM" string
 */
export function addMinutesTo24h(time24: string, minutesToAdd: number): string {
  if (!time24) return '10:00';
  const [hStr, mStr] = time24.split(':');
  let h = parseInt(hStr, 10) || 0;
  let m = parseInt(mStr, 10) || 0;

  let totalMins = h * 60 + m + minutesToAdd;
  if (totalMins < 0) totalMins += 24 * 60;
  totalMins = totalMins % (24 * 60);

  const newH = Math.floor(totalMins / 60);
  const newM = totalMins % 60;

  return `${newH < 10 ? '0' : ''}${newH}:${newM < 10 ? '0' : ''}${newM}`;
}

/**
 * Calculates duration between two 24h times
 */
export function calculateDurationMinutes(startTime: string, endTime: string): number {
  if (!startTime || !endTime) return 0;
  const [h1, m1] = startTime.split(':').map((v) => parseInt(v, 10) || 0);
  const [h2, m2] = endTime.split(':').map((v) => parseInt(v, 10) || 0);

  let diff = (h2 * 60 + m2) - (h1 * 60 + m1);
  if (diff < 0) diff += 24 * 60; // Crosses midnight
  return diff;
}

/**
 * Formats duration in minutes into e.g. "1h 30m" or "45m"
 */
export function formatDuration(minutes: number): string {
  if (minutes <= 0) return '';
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  if (h > 0 && m > 0) return `${h}h ${m}m`;
  if (h > 0) return `${h}h`;
  return `${m}m`;
}

/**
 * Attempts to parse 24h start and end times from an existing slot string
 */
export function parse24hFromSlot(slot?: string): { start: string; end: string } {
  if (!slot) {
    return { start: '09:00', end: '10:00' };
  }

  const parts = slot.split(/-|–/);
  if (parts.length === 0) return { start: '09:00', end: '10:00' };

  const convertPartTo24h = (part: string, fallbackPM: boolean): string => {
    const raw = part.trim().toLowerCase();
    const isPM = raw.includes('pm') || (fallbackPM && !raw.includes('am'));
    const isAM = raw.includes('am');
    const digits = raw.replace(/[^\d:]/g, '');
    if (!digits) return '09:00';

    let h = 0;
    let m = 0;
    if (digits.includes(':')) {
      const [hPart, mPart] = digits.split(':');
      h = parseInt(hPart, 10) || 0;
      m = parseInt(mPart, 10) || 0;
    } else {
      h = parseInt(digits, 10) || 0;
    }

    if (isPM && h < 12) h += 12;
    if (isAM && h === 12) h = 0;

    return `${h < 10 ? '0' : ''}${h}:${m < 10 ? '0' : ''}${m}`;
  };

  const hasSlotPM = slot.toLowerCase().includes('pm');
  const start = convertPartTo24h(parts[0], hasSlotPM && !parts[0].toLowerCase().includes('am'));
  const end = parts[1] ? convertPartTo24h(parts[1], hasSlotPM) : addMinutesTo24h(start, 60);

  return { start, end };
}

/**
 * Returns current time in 24h format rounded to next 5 minutes
 */
export function getCurrent24hTime(): string {
  const now = new Date();
  let hours = now.getHours();
  let minutes = Math.ceil(now.getMinutes() / 5) * 5;
  if (minutes >= 60) {
    hours = (hours + 1) % 24;
    minutes = 0;
  }
  return `${hours < 10 ? '0' : ''}${hours}:${minutes < 10 ? '0' : ''}${minutes}`;
}
