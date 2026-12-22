export interface LiveCookState {
  isLive: boolean;
  completedIds: string[];
  shiftMinutes: number;
}

const STORAGE_KEY = 'emberback-live-cook';

const DEFAULT_STATE: LiveCookState = {
  isLive: false,
  completedIds: [],
  shiftMinutes: 0,
};

export function loadLiveCookState(): LiveCookState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_STATE;
    const parsed = JSON.parse(raw);
    return {
      isLive: Boolean(parsed?.isLive),
      completedIds: Array.isArray(parsed?.completedIds) ? parsed.completedIds : [],
      shiftMinutes: Number.isFinite(parsed?.shiftMinutes) ? parsed.shiftMinutes : 0,
    };
  } catch {
    return DEFAULT_STATE;
  }
}

export function saveLiveCookState(state: LiveCookState): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors
  }
}