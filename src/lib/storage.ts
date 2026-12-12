import type {
  AdaptationState,
  EntertainmentState,
  Habit,
  HabitLogs,
  UserProfile,
} from '../types/portal';
import { createInitialAdaptationState } from './adaptation';

const STORAGE_KEYS = {
  profile: 'portal.profile.v1',
  habits: 'portal.habits.v1',
  habitLogs: 'portal.habitLogs.v1',
  adaptation: 'portal.adaptation.v1',
  entertainment: 'portal.entertainment.v1',
} as const;

export const DEFAULT_PROFILE: UserProfile = {
  name: 'Гость',
  birthDate: '1996-05-14',
  interests: ['tech', 'science'],
  updatedAt: new Date().toISOString(),
};

export const DEFAULT_HABITS: Habit[] = [
  { id: 'habit-water', title: 'Выпить стакан воды утром', createdAt: '2026-01-01T08:00:00Z' },
  { id: 'habit-read', title: 'Почитать 20 минут без телефона', createdAt: '2026-01-01T08:00:00Z' },
  { id: 'habit-walk', title: 'Прогулка на свежем воздухе', createdAt: '2026-01-01T08:00:00Z' },
];

export const DEFAULT_ENTERTAINMENT: EntertainmentState = {
  tarotByDate: {},
  diceByDate: {},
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
    // Ignore quota or private-mode storage errors gracefully
  }
}

export function loadProfile(): UserProfile {
  return safeRead<UserProfile>(STORAGE_KEYS.profile, DEFAULT_PROFILE);
}

export function saveProfile(profile: UserProfile): void {
  safeWrite(STORAGE_KEYS.profile, profile);
}

export function loadHabits(): Habit[] {
  return safeRead<Habit[]>(STORAGE_KEYS.habits, DEFAULT_HABITS);
}

export function saveHabits(habits: Habit[]): void {
  safeWrite(STORAGE_KEYS.habits, habits);
}

export function loadHabitLogs(): HabitLogs {
  return safeRead<HabitLogs>(STORAGE_KEYS.habitLogs, {});
}

export function saveHabitLogs(logs: HabitLogs): void {
  safeWrite(STORAGE_KEYS.habitLogs, logs);
}

export function loadAdaptation(): AdaptationState {
  return safeRead<AdaptationState>(STORAGE_KEYS.adaptation, createInitialAdaptationState());
}

export function saveAdaptation(state: AdaptationState): void {
  safeWrite(STORAGE_KEYS.adaptation, state);
}

export function loadEntertainment(): EntertainmentState {
  return safeRead<EntertainmentState>(STORAGE_KEYS.entertainment, DEFAULT_ENTERTAINMENT);
}

export function saveEntertainment(state: EntertainmentState): void {
  safeWrite(STORAGE_KEYS.entertainment, state);
}

export function clearAdaptationStorage(): AdaptationState {
  const initial = createInitialAdaptationState();
  saveAdaptation(initial);
  return initial;
}

export function getStorageKeysInfo(): string[] {
  return Object.values(STORAGE_KEYS);
}
