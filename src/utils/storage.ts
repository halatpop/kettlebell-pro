import {
  ALL_EXERCISES,
  DEFAULT_SETTINGS,
  Exercise,
  Preset,
  WorkoutHistoryEntry,
  WorkoutSettings,
} from '../data/exercises';

const LEGACY_SETTINGS_KEY = 'kb_app_settings_v10';
const PREV_SETTINGS_KEY = 'kb_app_settings_v11';
const CURRENT_SETTINGS_KEY = 'kb_app_settings_v11_circuit';
const CUSTOM_EXERCISES_KEY = 'kb_app_custom_exercises_v1';
const CUSTOM_PRESETS_KEY = 'kb_app_custom_presets_v1';
const HISTORY_KEY = 'kb_app_history_v1';

export function loadCustomExercises(): Exercise[] {
  try {
    const raw = localStorage.getItem(CUSTOM_EXERCISES_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((e) => e && typeof e.id === 'string' && typeof e.jp === 'string');
  } catch {
    return [];
  }
}

export function saveCustomExercises(exercises: Exercise[]): void {
  try {
    localStorage.setItem(CUSTOM_EXERCISES_KEY, JSON.stringify(exercises));
  } catch {
    // Ignore quota errors
  }
}

export function loadCustomPresets(): Preset[] {
  try {
    const raw = localStorage.getItem(CUSTOM_PRESETS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((p) => p && typeof p.id === 'string' && Array.isArray(p.exerciseIds));
  } catch {
    return [];
  }
}

export function saveCustomPresets(presets: Preset[]): void {
  try {
    localStorage.setItem(CUSTOM_PRESETS_KEY, JSON.stringify(presets));
  } catch {
    // Ignore quota errors
  }
}

export function loadSettings(allExercises: Exercise[]): WorkoutSettings {
  const validIdSet = new Set(allExercises.map((e) => e.id));

  try {
    const curRaw = localStorage.getItem(CURRENT_SETTINGS_KEY);
    if (curRaw) {
      const data = JSON.parse(curRaw);
      const validIds = Array.isArray(data.activeExIds)
        ? data.activeExIds.filter((id: string) => validIdSet.has(id))
        : [];
      return {
        activeExIds: validIds.length > 0 ? validIds : [...DEFAULT_SETTINGS.activeExIds],
        workSec: typeof data.workSec === 'number' ? data.workSec : DEFAULT_SETTINGS.workSec,
        restSec: typeof data.restSec === 'number' ? data.restSec : DEFAULT_SETTINGS.restSec,
        setRestSec: typeof data.setRestSec === 'number' ? data.setRestSec : DEFAULT_SETTINGS.setRestSec,
        totalSets: typeof data.totalSets === 'number' ? data.totalSets : DEFAULT_SETTINGS.totalSets,
        countdownSec: typeof data.countdownSec === 'number' ? data.countdownSec : DEFAULT_SETTINGS.countdownSec,
        soundMode: data.soundMode === 'voice' || data.soundMode === 'mute' ? data.soundMode : 'beep',
        targetMinutes: typeof data.targetMinutes === 'number' ? data.targetMinutes : null,
      };
    }

    // Carry over timing/audio preferences from previous version while switching active circuit to v11
    const prevRaw = localStorage.getItem(PREV_SETTINGS_KEY);
    if (prevRaw) {
      const data = JSON.parse(prevRaw);
      return {
        ...DEFAULT_SETTINGS,
        workSec: typeof data.workSec === 'number' ? data.workSec : DEFAULT_SETTINGS.workSec,
        restSec: typeof data.restSec === 'number' ? data.restSec : DEFAULT_SETTINGS.restSec,
        setRestSec: typeof data.setRestSec === 'number' ? data.setRestSec : DEFAULT_SETTINGS.setRestSec,
        totalSets: typeof data.totalSets === 'number' ? data.totalSets : DEFAULT_SETTINGS.totalSets,
        countdownSec: typeof data.countdownSec === 'number' ? data.countdownSec : DEFAULT_SETTINGS.countdownSec,
        soundMode: data.soundMode === 'voice' || data.soundMode === 'mute' ? data.soundMode : 'beep',
        targetMinutes: typeof data.targetMinutes === 'number' ? data.targetMinutes : null,
      };
    }

    const legacyRaw = localStorage.getItem(LEGACY_SETTINGS_KEY);
    if (legacyRaw) {
      const legacy = JSON.parse(legacyRaw);
      return {
        ...DEFAULT_SETTINGS,
        workSec: typeof legacy.WORK === 'number' ? legacy.WORK : DEFAULT_SETTINGS.workSec,
        restSec: typeof legacy.REST === 'number' ? legacy.REST : DEFAULT_SETTINGS.restSec,
        totalSets: typeof legacy.TOTAL_SETS === 'number' ? legacy.TOTAL_SETS : DEFAULT_SETTINGS.totalSets,
      };
    }
  } catch {
    // Fall back to defaults
  }

  return {
    ...DEFAULT_SETTINGS,
    activeExIds: DEFAULT_SETTINGS.activeExIds.filter(
      (id) => validIdSet.has(id) || ALL_EXERCISES.some((e) => e.id === id)
    ),
  };
}

export function saveSettings(settings: WorkoutSettings): void {
  try {
    localStorage.setItem(CURRENT_SETTINGS_KEY, JSON.stringify(settings));
  } catch {
    // Ignore storage errors
  }
}

export function loadHistory(): WorkoutHistoryEntry[] {
  try {
    const raw = localStorage.getItem(HISTORY_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveHistory(entries: WorkoutHistoryEntry[]): void {
  try {
    localStorage.setItem(HISTORY_KEY, JSON.stringify(entries.slice(0, 60)));
  } catch {
    // Ignore storage errors
  }
}
