import type { PhaseMetrics } from "./score-code";

const RECORDS_KEY = "error-museum:assessment:records:v1";
export const PROJECT_STORAGE_PREFIX = "error-museum:";
const MAX_RECORDS = 10;

export interface StoredAssessmentRecord {
  version: 1;
  completedAt: string;
  setVersion: number;
  pre: PhaseMetrics;
  post: PhaseMetrics;
  code: string;
}

function isPhaseMetrics(value: unknown): value is PhaseMetrics {
  if (!value || typeof value !== "object") return false;
  const metrics = value as Partial<PhaseMetrics>;
  return (
    typeof metrics.location === "number" &&
    typeof metrics.type === "number" &&
    typeof metrics.durationMs === "number" &&
    metrics.total === 6
  );
}

function isStoredRecord(value: unknown): value is StoredAssessmentRecord {
  if (!value || typeof value !== "object") return false;
  const record = value as Partial<StoredAssessmentRecord>;
  return (
    record.version === 1 &&
    typeof record.completedAt === "string" &&
    typeof record.setVersion === "number" &&
    typeof record.code === "string" &&
    isPhaseMetrics(record.pre) &&
    isPhaseMetrics(record.post)
  );
}

export function loadAssessmentRecords(): StoredAssessmentRecord[] {
  try {
    const raw = localStorage.getItem(RECORDS_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(isStoredRecord).slice(0, MAX_RECORDS);
  } catch {
    return [];
  }
}

export function saveAssessmentRecord(record: StoredAssessmentRecord): boolean {
  try {
    const records = loadAssessmentRecords();
    const next = [record, ...records].slice(0, MAX_RECORDS);
    localStorage.setItem(RECORDS_KEY, JSON.stringify(next));
    return true;
  } catch {
    return false;
  }
}

function clearStorageWithPrefix(storage: Storage): number {
  let keys: string[] = [];
  try {
    for (let index = 0; index < storage.length; index += 1) {
      const key = storage.key(index);
      if (key && key.startsWith(PROJECT_STORAGE_PREFIX)) keys.push(key);
    }
  } catch {
    return 0;
  }
  let removed = 0;
  for (const key of keys) {
    try {
      storage.removeItem(key);
      removed += 1;
    } catch {
      // 单个键失败时继续清理其余键。
    }
  }
  return removed;
}

export interface ClearProjectDataResult {
  local: number;
  session: number;
}

/**
 * 只删除本项目命名空间下的键，不调用 clear()，不影响同源其他项目的数据。
 */
export function clearProjectData(): ClearProjectDataResult {
  try {
    return {
      local: clearStorageWithPrefix(localStorage),
      session: clearStorageWithPrefix(sessionStorage),
    };
  } catch {
    return { local: 0, session: 0 };
  }
}
