import { STATIC_STUDY_SETS } from '../data/studySets';
import type { StudySet, StudySetProgress } from '../types';

const STORAGE_KEY = 'reviewerist_state_v1';

export interface PersistedState {
  customSets: StudySet[];
  staticOverrides: Record<string, StudySet>;
  deletedStaticIds: string[];
  progressBySetId: Record<string, StudySetProgress>;
}

const DEFAULT_PERSISTED_STATE: PersistedState = {
  customSets: [],
  staticOverrides: {},
  deletedStaticIds: [],
  progressBySetId: {},
};

export function createDefaultProgress(): StudySetProgress {
  return {
    masteredCardIds: [],
    sortOrder: 'oldest',
    activeRound: null,
  };
}

export function loadPersistedState(): PersistedState {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return { ...DEFAULT_PERSISTED_STATE };
    const parsed = JSON.parse(raw) as Partial<PersistedState>;
    return {
      customSets: Array.isArray(parsed.customSets) ? parsed.customSets : [],
      staticOverrides:
        parsed.staticOverrides && typeof parsed.staticOverrides === 'object'
          ? parsed.staticOverrides
          : {},
      deletedStaticIds: Array.isArray(parsed.deletedStaticIds)
        ? parsed.deletedStaticIds
        : [],
      progressBySetId:
        parsed.progressBySetId && typeof parsed.progressBySetId === 'object'
          ? parsed.progressBySetId
          : {},
    };
  } catch {
    return { ...DEFAULT_PERSISTED_STATE };
  }
}

export function savePersistedState(state: PersistedState): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage errors (e.g. private mode / quota exceeded)
  }
}

/**
 * Combines static repository Study Sets with local overrides and user-created sets.
 * Newly committed static PDF sets automatically appear across all devices.
 */
export function resolveStudySets(state: PersistedState): StudySet[] {
  const deletedSet = new Set(state.deletedStaticIds);
  const resolvedStatic: StudySet[] = STATIC_STUDY_SETS.filter(
    (s) => !deletedSet.has(s.id),
  ).map((staticSet) => {
    const override = state.staticOverrides[staticSet.id];
    return override ? { ...override, isStatic: true } : staticSet;
  });

  return [...resolvedStatic, ...state.customSets];
}

export function generateId(prefix = 'id'): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}_${crypto.randomUUID().slice(0, 8)}`;
  }
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
}
