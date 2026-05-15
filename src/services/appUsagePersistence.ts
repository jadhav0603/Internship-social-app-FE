const USAGE_BY_DAY_KEY_BASE = '@socialapp/time-usage/daily-seconds/v1';
const PENDING_SEGMENTS_KEY_BASE = '@socialapp/time-usage/pending-segments/v1';
const LEGACY_USAGE_BY_DAY_KEY = '@socialapp/time-usage/daily-seconds/v1';
const LEGACY_PENDING_SEGMENTS_KEY = '@socialapp/time-usage/pending-segments/v1';
const MIGRATION_MARKER_BASE = '@socialapp/time-usage/migration-v2';

export type PendingUsageSegment = {
  startedAtMs: number;
  endedAtMs: number;
  timezoneOffsetMinutes?: number;
};

type StorageLike = {
  getItem: (key: string) => Promise<string | null>;
  setItem: (key: string, value: string) => Promise<void>;
  removeItem?: (key: string) => Promise<void>;
};

let storageCache: StorageLike | null | undefined;
let memoryUsageByDaySeconds: Record<string, number> = {};
let memoryPendingSegments: PendingUsageSegment[] = [];
let currentScope = 'anonymous';

const toScopeKey = (scope: string | null | undefined): string => {
  if (typeof scope !== 'string') {
    return 'anonymous';
  }

  const cleaned = scope.trim();
  if (!cleaned) {
    return 'anonymous';
  }

  return cleaned.replace(/[^a-zA-Z0-9._-]/g, '_');
};

const getUsageByDayKey = () => `${USAGE_BY_DAY_KEY_BASE}/${currentScope}`;
const getPendingSegmentsKey = () => `${PENDING_SEGMENTS_KEY_BASE}/${currentScope}`;
const getMigrationMarkerKey = () => `${MIGRATION_MARKER_BASE}/${currentScope}`;

export const setUsagePersistenceScope = (scope: string | null | undefined): void => {
  const nextScope = toScopeKey(scope);
  if (nextScope === currentScope) {
    return;
  }

  currentScope = nextScope;
  memoryUsageByDaySeconds = {};
  memoryPendingSegments = [];
};

const isUsageMapEmpty = (raw: string | null): boolean => {
  if (!raw) {
    return true;
  }

  const parsed = safeParse<Record<string, number>>(raw, {});
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    return true;
  }

  return Object.keys(parsed).length === 0;
};

const isPendingSegmentsEmpty = (raw: string | null): boolean => {
  if (!raw) {
    return true;
  }

  const parsed = safeParse<PendingUsageSegment[]>(raw, []);
  return !Array.isArray(parsed) || parsed.length === 0;
};

export const migrateLegacyUsageIntoCurrentScope = async (): Promise<void> => {
  const storage = getStorage();

  if (!storage || currentScope === 'anonymous') {
    return;
  }

  const markerKey = getMigrationMarkerKey();
  const marker = await storage.getItem(markerKey);
  if (marker === 'done') {
    return;
  }

  const [legacyUsageRaw, legacyPendingRaw, scopedUsageRaw, scopedPendingRaw] = await Promise.all([
    storage.getItem(LEGACY_USAGE_BY_DAY_KEY),
    storage.getItem(LEGACY_PENDING_SEGMENTS_KEY),
    storage.getItem(getUsageByDayKey()),
    storage.getItem(getPendingSegmentsKey()),
  ]);

  let migrated = false;

  if (legacyUsageRaw && isUsageMapEmpty(scopedUsageRaw)) {
    await storage.setItem(getUsageByDayKey(), legacyUsageRaw);
    memoryUsageByDaySeconds = safeParse<Record<string, number>>(legacyUsageRaw, {});
    migrated = true;
  }

  if (legacyPendingRaw && isPendingSegmentsEmpty(scopedPendingRaw)) {
    await storage.setItem(getPendingSegmentsKey(), legacyPendingRaw);
    memoryPendingSegments = safeParse<PendingUsageSegment[]>(legacyPendingRaw, []);
    migrated = true;
  }

  if (migrated) {
    await storage.removeItem?.(LEGACY_USAGE_BY_DAY_KEY);
    await storage.removeItem?.(LEGACY_PENDING_SEGMENTS_KEY);
  }

  await storage.setItem(markerKey, 'done');
};

const getStorage = (): StorageLike | null => {
  if (storageCache !== undefined) {
    return storageCache;
  }

  try {
    // Lazy require so app does not crash when native module is missing in current build.
    const moduleRef = require('@react-native-async-storage/async-storage');
    storageCache = (moduleRef?.default ?? moduleRef) as StorageLike;
  } catch {
    storageCache = null;
  }

  return storageCache;
};

const safeParse = <T>(value: string | null, fallback: T): T => {
  if (!value) {
    return fallback;
  }

  try {
    return JSON.parse(value) as T;
  } catch {
    return fallback;
  }
};

export const loadPersistedUsageByDaySeconds = async (): Promise<Record<string, number>> => {
  const storage = getStorage();

  if (!storage) {
    return memoryUsageByDaySeconds;
  }

  try {
    const raw = await storage.getItem(getUsageByDayKey());
    const parsed = safeParse<Record<string, number>>(raw, {});
    memoryUsageByDaySeconds = parsed && typeof parsed === 'object' ? parsed : {};
    return memoryUsageByDaySeconds;
  } catch {
    return memoryUsageByDaySeconds;
  }
};

export const savePersistedUsageByDaySeconds = async (
  usageByDaySeconds: Record<string, number>,
): Promise<void> => {
  memoryUsageByDaySeconds = usageByDaySeconds;
  const storage = getStorage();

  if (!storage) {
    return;
  }

  try {
    await storage.setItem(getUsageByDayKey(), JSON.stringify(usageByDaySeconds));
  } catch {
    // Best effort local cache.
  }
};

export const loadPendingUsageSegments = async (): Promise<PendingUsageSegment[]> => {
  const storage = getStorage();

  if (!storage) {
    return memoryPendingSegments;
  }

  try {
    const raw = await storage.getItem(getPendingSegmentsKey());
    const parsed = safeParse<PendingUsageSegment[]>(raw, []);

    if (!Array.isArray(parsed)) {
      return memoryPendingSegments;
    }

    memoryPendingSegments = parsed
      .filter(
        item =>
          item &&
          Number.isFinite(item.startedAtMs) &&
          Number.isFinite(item.endedAtMs) &&
          item.endedAtMs > item.startedAtMs,
      )
      .map(item => {
        const normalized: PendingUsageSegment = {
          startedAtMs: item.startedAtMs,
          endedAtMs: item.endedAtMs,
        };

        if (Number.isFinite(item.timezoneOffsetMinutes)) {
          const roundedOffset = Math.round(Number(item.timezoneOffsetMinutes));
          if (roundedOffset >= -840 && roundedOffset <= 840) {
            normalized.timezoneOffsetMinutes = roundedOffset;
          }
        }

        return normalized;
      });
    return memoryPendingSegments;
  } catch {
    return memoryPendingSegments;
  }
};

export const savePendingUsageSegments = async (segments: PendingUsageSegment[]): Promise<void> => {
  memoryPendingSegments = segments;
  const storage = getStorage();

  if (!storage) {
    return;
  }

  try {
    await storage.setItem(getPendingSegmentsKey(), JSON.stringify(segments));
  } catch {
    // Best effort queue persistence.
  }
};

export const appendPendingUsageSegment = async (segment: PendingUsageSegment): Promise<void> => {
  const segments = await loadPendingUsageSegments();
  segments.push(segment);
  await savePendingUsageSegments(segments);
};
