import type { GameState } from '../types';

const STORAGE_KEY = 'pole_chudes_state';

export function saveState(state: GameState): void {
  try {
    const serialized = JSON.stringify({
      ...state,
      meta: { ...state.meta, lastSaved: Date.now() },
    });
    localStorage.setItem(STORAGE_KEY, serialized);
  } catch (e) {
    console.error('Failed to save state:', e);
  }
}

export function loadState(): GameState | null {
  try {
    const serialized = localStorage.getItem(STORAGE_KEY);
    if (!serialized) return null;
    const parsed: unknown = JSON.parse(serialized);
    if (!isGameState(parsed)) {
      console.error('Ignoring saved state with unexpected shape');
      return null;
    }
    return parsed;
  } catch (e) {
    console.error('Failed to load state:', e);
    return null;
  }
}

/** Shape check for data read back from storage or a backup file. */
export function isGameState(value: unknown): value is GameState {
  if (typeof value !== 'object' || value === null) return false;
  const v = value as Partial<GameState>;
  return (
    typeof v.config === 'object' && v.config !== null &&
    Array.isArray(v.config.groups) && Array.isArray(v.config.rounds) &&
    Array.isArray(v.players) &&
    typeof v.board === 'object' && v.board !== null &&
    typeof v.turn === 'object' && v.turn !== null &&
    typeof v.gameStatus === 'string'
  );
}

export function clearState(): void {
  localStorage.removeItem(STORAGE_KEY);
}

export function exportState(state: GameState): void {
  const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `pole-chudes-backup-${new Date().toISOString().slice(0, 10)}.json`;
  a.click();
  URL.revokeObjectURL(url);
}

export function importState(file: File): Promise<GameState> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const state: unknown = JSON.parse(e.target?.result as string);
        if (!isGameState(state)) {
          reject(new Error('Неверный формат файла'));
          return;
        }
        resolve(state);
      } catch {
        reject(new Error('Ошибка чтения файла'));
      }
    };
    reader.onerror = () => reject(new Error('Ошибка чтения файла'));
    reader.readAsText(file);
  });
}
