/**
 * Прогресс режима «Азбука»: какой уровень открыт в каждой раскладке.
 *
 * Следующий уровень открывается только после прохождения предыдущего,
 * поэтому на раскладку храним одно число — номер максимального открытого
 * уровня. Уровни меньше него считаются пройденными. Прогресс русской и
 * английской раскладок независим.
 *
 * Значения кладём в localStorage, чтобы прогресс переживал перезагрузку
 * страницы. Если хранилище недоступно (приватный режим), работаем в памяти.
 */
import { ALPHABET_LEVEL_COUNT, type KeyboardLayout } from './alphabetLevels';

const STORAGE_KEYS: Record<KeyboardLayout, string> = {
  ru: 'alphabet.ru.maxUnlockedLevel',
  en: 'alphabet.en.maxUnlockedLevel',
};

/** Отдельные флаги: финальный уровень нельзя открыть «следующим», его нужно пройти. */
const COMPLETED_ALL_KEYS: Record<KeyboardLayout, string> = {
  ru: 'alphabet.ru.completedAll',
  en: 'alphabet.en.completedAll',
};

/** Ключ русской раскладки, который использовался до появления английской. */
const LEGACY_RU_KEY = 'alphabet.maxUnlockedLevel';

function clampLevel(value: number): number {
  return Math.min(Math.max(value, 1), ALPHABET_LEVEL_COUNT);
}

function readStored(layout: KeyboardLayout): number {
  if (typeof window === 'undefined') return 1;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEYS[layout]);
    if (raw === null && layout === 'ru') {
      const legacy = window.localStorage.getItem(LEGACY_RU_KEY);
      const legacyLevel = legacy === null ? NaN : Number.parseInt(legacy, 10);
      return Number.isFinite(legacyLevel) ? clampLevel(legacyLevel) : 1;
    }
    const parsed = raw === null ? NaN : Number.parseInt(raw, 10);
    return Number.isFinite(parsed) ? clampLevel(parsed) : 1;
  } catch {
    return 1;
  }
}

const maxUnlocked: Record<KeyboardLayout, number> = {
  ru: readStored('ru'),
  en: readStored('en'),
};

function writeStored(layout: KeyboardLayout, value: number): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEYS[layout], String(value));
  } catch {
    // Хранилище недоступно — прогресс остаётся только в памяти.
  }
}

function readCompletedAll(layout: KeyboardLayout): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return window.localStorage.getItem(COMPLETED_ALL_KEYS[layout]) === '1';
  } catch {
    return false;
  }
}

function writeCompletedAll(layout: KeyboardLayout): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(COMPLETED_ALL_KEYS[layout], '1');
  } catch {
    // Хранилище недоступно — флаг остаётся только в памяти.
  }
}

const completedAll: Record<KeyboardLayout, boolean> = {
  ru: readCompletedAll('ru'),
  en: readCompletedAll('en'),
};

export function getMaxUnlockedLevel(layout: KeyboardLayout): number {
  return maxUnlocked[layout];
}

export function isLevelUnlocked(layout: KeyboardLayout, level: number): boolean {
  return level <= maxUnlocked[layout];
}

/** Пройден ли уровень: всё, что ниже открытого, уже закрыто ранее. */
export function isLevelCompleted(layout: KeyboardLayout, level: number): boolean {
  if (level < maxUnlocked[layout]) return true;
  return level === ALPHABET_LEVEL_COUNT && completedAll[layout];
}

/** Сколько уровней раскладки пройдено — для подписи на экране выбора. */
export function getCompletedCount(layout: KeyboardLayout): number {
  const passed = maxUnlocked[layout] - 1 + (completedAll[layout] ? 1 : 0);
  return Math.min(ALPHABET_LEVEL_COUNT, Math.max(0, passed));
}

/** Открывает уровень, не двигая прогресс раскладки назад. */
export function unlockLevel(layout: KeyboardLayout, level: number): void {
  const next = clampLevel(level);
  if (next <= maxUnlocked[layout]) return;
  maxUnlocked[layout] = next;
  writeStored(layout, next);
}

/** Засчитывает пройденный уровень: открывает следующий за ним. */
export function completeLevel(layout: KeyboardLayout, level: number): void {
  if (level >= ALPHABET_LEVEL_COUNT) {
    completedAll[layout] = true;
    writeCompletedAll(layout);
  }
  unlockLevel(layout, level + 1);
}
