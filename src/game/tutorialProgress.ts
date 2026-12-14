/**
 * Флаг прохождения обучения. Хранится в localStorage, чтобы опытный игрок
 * не видел тренировку при каждом входе в «Оборону базы».
 */
const TUTORIAL_KEY = 'tutorial.defense.v1';

export function hasSeenTutorial(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return window.localStorage.getItem(TUTORIAL_KEY) === '1';
  } catch {
    return false;
  }
}

export function markTutorialSeen(): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(TUTORIAL_KEY, '1');
  } catch {
    // Хранилище недоступно — обучение просто покажется снова.
  }
}
