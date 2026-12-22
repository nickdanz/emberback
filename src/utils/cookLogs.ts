import type { CookerType, CookStyle, MeatItem, SmokerTemp, WrapMethod } from '../engine/bbqMath';

export interface CookLog {
  id: string;
  savedAt: string;
  title: string;
  notes: string;
  smokerTemp: SmokerTemp;
  cookerType: CookerType;
  coldStart?: boolean;
  cookStyle?: CookStyle;
  wrapMethod?: WrapMethod;
  targetTotalHours?: number;
  items: MeatItem[];
}

const STORAGE_KEY = 'emberback-cook-logs';

export function loadCookLogs(): CookLog[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveCookLog(log: Omit<CookLog, 'id' | 'savedAt'>): CookLog[] {
  const existing = loadCookLogs();
  const next: CookLog = {
    ...log,
    id: `log-${Date.now()}`,
    savedAt: new Date().toLocaleDateString([], { month: 'short', day: 'numeric', year: 'numeric' }),
  };
  const updated = [next, ...existing].slice(0, 20);
  localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
  return updated;
}

export function deleteCookLog(id: string): CookLog[] {
  const updated = loadCookLogs().filter((l) => l.id !== id);
  localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
  return updated;
}