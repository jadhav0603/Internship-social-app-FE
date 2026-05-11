import {AppStateStatus} from 'react-native';
import {create} from 'zustand';

export type UsageDayPoint = {
  day: string;
  dayKey: string;
  minutes: number;
  isToday: boolean;
};

type AppUsageStore = {
  usageByDaySeconds: Record<string, number>;
  activeSessionStartMs: number | null;
  setUsageByDaySeconds: (usageByDaySeconds: Record<string, number>) => void;
  beginActiveSession: () => void;
  endActiveSession: (endedAtMs?: number) => {startedAtMs: number; endedAtMs: number} | null;
  handleAppStateChange: (nextState: AppStateStatus) => void;
  getUsageByDayWithLiveSession: (nowMs?: number) => Record<string, number>;
};

const DAY_MS = 24 * 60 * 60 * 1000;

const pad2 = (value: number) => String(value).padStart(2, '0');

const toDayKeyFromMs = (timeMs: number): string => {
  const date = new Date(timeMs);
  return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}`;
};

const startOfNextDayMs = (timeMs: number): number => {
  const date = new Date(timeMs);
  return new Date(date.getFullYear(), date.getMonth(), date.getDate() + 1).getTime();
};

const addRangeToUsage = (
  source: Record<string, number>,
  startedAtMs: number,
  endedAtMs: number,
): Record<string, number> => {
  if (!Number.isFinite(startedAtMs) || !Number.isFinite(endedAtMs) || endedAtMs <= startedAtMs) {
    return source;
  }

  const next = {...source};
  let cursor = startedAtMs;

  while (cursor < endedAtMs) {
    const segmentEnd = Math.min(endedAtMs, startOfNextDayMs(cursor));
    const seconds = Math.max(1, Math.floor((segmentEnd - cursor) / 1000));
    const key = toDayKeyFromMs(cursor);
    next[key] = (next[key] ?? 0) + seconds;
    cursor = segmentEnd;
  }

  return next;
};

const WEEKDAY_LABELS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'] as const;

export const buildWeeklyUsage = (usageByDaySeconds: Record<string, number>, nowMs: number = Date.now()): UsageDayPoint[] => {
  const points: UsageDayPoint[] = [];
  const today = new Date(nowMs);

  for (let offset = 6; offset >= 0; offset -= 1) {
    const dayDate = new Date(today.getFullYear(), today.getMonth(), today.getDate() - offset);
    const dayKey = toDayKeyFromMs(dayDate.getTime());
    const minutes = Math.round((usageByDaySeconds[dayKey] ?? 0) / 60);
    const isToday = offset === 0;

    points.push({
      day: isToday ? 'Today' : WEEKDAY_LABELS[dayDate.getDay()],
      dayKey,
      minutes,
      isToday,
    });
  }

  return points;
};

export const useAppUsageStore = create<AppUsageStore>((set, get) => ({
  usageByDaySeconds: {},
  activeSessionStartMs: null,

  setUsageByDaySeconds: (usageByDaySeconds) => {
    set({usageByDaySeconds: trimUsageHistory(usageByDaySeconds)});
  },

  beginActiveSession: () => {
    const currentStart = get().activeSessionStartMs;
    if (currentStart !== null) {
      return;
    }

    set({activeSessionStartMs: Date.now()});
  },

  endActiveSession: (endedAtMs = Date.now()) => {
    const startedAtMs = get().activeSessionStartMs;

    if (startedAtMs === null) {
      return null;
    }

    set(state => ({
      usageByDaySeconds: addRangeToUsage(state.usageByDaySeconds, startedAtMs, endedAtMs),
      activeSessionStartMs: null,
    }));

    return {startedAtMs, endedAtMs};
  },

  handleAppStateChange: (nextState: AppStateStatus) => {
    if (nextState === 'active') {
      get().beginActiveSession();
      return;
    }

    if (nextState === 'background' || nextState === 'inactive') {
      get().endActiveSession();
    }
  },

  getUsageByDayWithLiveSession: (nowMs = Date.now()) => {
    const {usageByDaySeconds, activeSessionStartMs} = get();

    if (activeSessionStartMs === null) {
      return usageByDaySeconds;
    }

    return addRangeToUsage(usageByDaySeconds, activeSessionStartMs, nowMs);
  },
}));

export const getTodayUsageMinutes = (usageByDaySeconds: Record<string, number>, nowMs: number = Date.now()): number => {
  const todayKey = toDayKeyFromMs(nowMs);
  return Math.round((usageByDaySeconds[todayKey] ?? 0) / 60);
};

export const trimUsageHistory = (
  usageByDaySeconds: Record<string, number>,
  nowMs: number = Date.now(),
  keepDays: number = 30,
): Record<string, number> => {
  const keepFromMs = nowMs - (keepDays - 1) * DAY_MS;
  const keepFrom = toDayKeyFromMs(keepFromMs);
  const next: Record<string, number> = {};

  Object.entries(usageByDaySeconds).forEach(([key, value]) => {
    if (key >= keepFrom) {
      next[key] = value;
    }
  });

  return next;
};
