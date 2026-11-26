import { parseProgress, serializeProgress, type Progress } from '../core/progress';

const KEY = 'casse-cou:progress';

/** localStorage for now; on Android this is the spot to swap for Capacitor Preferences. */
export function loadProgress(): Progress {
  try {
    return parseProgress(localStorage.getItem(KEY));
  } catch {
    return parseProgress(null); // storage blocked (private mode)
  }
}

export function saveProgress(p: Progress): void {
  try {
    localStorage.setItem(KEY, serializeProgress(p));
  } catch {
    // storage full or blocked: the game goes on without saving
  }
}

export function clearProgress(): void {
  try {
    localStorage.removeItem(KEY);
  } catch {
    // nothing to clear
  }
}
