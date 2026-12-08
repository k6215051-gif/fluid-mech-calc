import {
  CalculationHistoryEntry,
  LabSettings,
  ObservationRecord,
} from '../types/experiment';

const STORAGE_KEYS = {
  OBSERVATIONS: 'fmlc_observations_v1',
  HISTORY: 'fmlc_calculation_history_v1',
  RECENT_EXPERIMENTS: 'fmlc_recent_experiments_v1',
  SETTINGS: 'fmlc_settings_v1',
} as const;

export const DEFAULT_LAB_SETTINGS: LabSettings = {
  labName: 'Aerospace Fluid Mechanics Laboratory',
  departmentName: 'Department of Aerospace Engineering',
  studentName: '',
  rollNumber: '',
  significantFigures: 4,
  showIllustrativeBadges: true,
};

function safeRead<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function safeWrite<T>(key: string, value: T): void {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota errors gracefully
  }
}

export function loadAllObservations(): Record<string, ObservationRecord[]> {
  return safeRead<Record<string, ObservationRecord[]>>(STORAGE_KEYS.OBSERVATIONS, {});
}

export function loadExperimentObservations(experimentId: string): ObservationRecord[] {
  const all = loadAllObservations();
  return all[experimentId] ?? [];
}

export function saveExperimentObservations(
  experimentId: string,
  records: ObservationRecord[]
): void {
  const all = loadAllObservations();
  all[experimentId] = records;
  safeWrite(STORAGE_KEYS.OBSERVATIONS, all);
}

export function clearExperimentObservations(experimentId: string): void {
  const all = loadAllObservations();
  delete all[experimentId];
  safeWrite(STORAGE_KEYS.OBSERVATIONS, all);
}

export function loadCalculationHistory(): CalculationHistoryEntry[] {
  return safeRead<CalculationHistoryEntry[]>(STORAGE_KEYS.HISTORY, []);
}

export function appendCalculationHistory(entry: CalculationHistoryEntry): CalculationHistoryEntry[] {
  const current = loadCalculationHistory();
  const updated = [entry, ...current].slice(0, 200);
  safeWrite(STORAGE_KEYS.HISTORY, updated);
  return updated;
}

export function loadRecentExperiments(): string[] {
  return safeRead<string[]>(STORAGE_KEYS.RECENT_EXPERIMENTS, []);
}

export function recordRecentExperiment(experimentId: string): string[] {
  const current = loadRecentExperiments().filter((id) => id !== experimentId);
  const updated = [experimentId, ...current].slice(0, 8);
  safeWrite(STORAGE_KEYS.RECENT_EXPERIMENTS, updated);
  return updated;
}

export function loadLabSettings(): LabSettings {
  return { ...DEFAULT_LAB_SETTINGS, ...safeRead<Partial<LabSettings>>(STORAGE_KEYS.SETTINGS, {}) };
}

export function saveLabSettings(settings: LabSettings): void {
  safeWrite(STORAGE_KEYS.SETTINGS, settings);
}

export interface LabBackupPayload {
  schemaVersion: number;
  exportedAt: string;
  observations: Record<string, ObservationRecord[]>;
  history: CalculationHistoryEntry[];
  recentExperiments: string[];
  settings: LabSettings;
}

export function exportLabBackupJson(): string {
  const payload: LabBackupPayload = {
    schemaVersion: 1,
    exportedAt: new Date().toISOString(),
    observations: loadAllObservations(),
    history: loadCalculationHistory(),
    recentExperiments: loadRecentExperiments(),
    settings: loadLabSettings(),
  };
  return JSON.stringify(payload, null, 2);
}

export function restoreLabBackupJson(jsonText: string): { ok: boolean; message: string } {
  try {
    const parsed = JSON.parse(jsonText) as Partial<LabBackupPayload>;
    if (!parsed || typeof parsed !== 'object' || parsed.schemaVersion !== 1) {
      return { ok: false, message: 'Invalid backup file format or unsupported schema version.' };
    }
    if (parsed.observations && typeof parsed.observations === 'object') {
      safeWrite(STORAGE_KEYS.OBSERVATIONS, parsed.observations);
    }
    if (Array.isArray(parsed.history)) {
      safeWrite(STORAGE_KEYS.HISTORY, parsed.history);
    }
    if (Array.isArray(parsed.recentExperiments)) {
      safeWrite(STORAGE_KEYS.RECENT_EXPERIMENTS, parsed.recentExperiments);
    }
    if (parsed.settings && typeof parsed.settings === 'object') {
      safeWrite(STORAGE_KEYS.SETTINGS, { ...DEFAULT_LAB_SETTINGS, ...parsed.settings });
    }
    return { ok: true, message: 'Laboratory data restored successfully.' };
  } catch (err) {
    return {
      ok: false,
      message: err instanceof Error ? err.message : 'Failed to parse backup JSON.',
    };
  }
}

export function clearAllLabData(): void {
  window.localStorage.removeItem(STORAGE_KEYS.OBSERVATIONS);
  window.localStorage.removeItem(STORAGE_KEYS.HISTORY);
  window.localStorage.removeItem(STORAGE_KEYS.RECENT_EXPERIMENTS);
}
