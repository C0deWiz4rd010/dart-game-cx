import { defaultPersistedState } from '../state/defaults';
import type { PersistedState } from '../state/types';

const STORAGE_KEY = 'dart-strike-state-v1';

export class StorageManager {
  load(): PersistedState {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) {
        return defaultPersistedState();
      }

      const parsed = JSON.parse(raw) as Partial<PersistedState>;
      const base = defaultPersistedState();
      return {
        ...base,
        ...parsed,
        settings: {
          ...base.settings,
          ...(parsed.settings ?? {})
        },
        dartConfig: {
          ...base.dartConfig,
          ...(parsed.dartConfig ?? {})
        },
        bestScores: {
          ...base.bestScores,
          ...(parsed.bestScores ?? {})
        }
      };
    } catch {
      return defaultPersistedState();
    }
  }

  save(state: PersistedState): void {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  }

  reset(): PersistedState {
    const fresh = defaultPersistedState();
    this.save(fresh);
    return fresh;
  }
}
