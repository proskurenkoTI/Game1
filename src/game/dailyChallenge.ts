/**
 * Ежедневная цель для «Обороны базы».
 * Выбирается детерминированно по дате и сохраняется в localStorage.
 */
import type { DefenseRunSummary } from './defenseStats';

export interface DailyChallenge {
  id: string;
  title: string;
  description: string;
  check: (run: DefenseRunSummary) => boolean;
}

const CHALLENGES: DailyChallenge[] = [
  {
    id: 'wave-7',
    title: 'Дожить до 7-й волны',
    description: 'Переживи первые шесть волн',
    check: (run) => run.wave >= 7,
  },
  {
    id: 'combo-8',
    title: 'Серия из 8',
    description: 'Собери серию из 8 точных слов',
    check: (run) => run.bestCombo >= 8,
  },
  {
    id: 'boss-1',
    title: 'Победить босса',
    description: 'Убей мини-босса',
    check: (run) => run.bossKills >= 1,
  },
  {
    id: 'kills-30',
    title: 'Тридцать целей',
    description: 'Убей 30 монстров за забег',
    check: (run) => run.kills >= 30,
  },
  {
    id: 'wave-10',
    title: 'Дожить до 10-й волны',
    description: 'Пройди первую половину забега',
    check: (run) => run.wave >= 10,
  },
];

const STORAGE_PREFIX = 'defense.daily.';

function dateKey(date: Date): string {
  return date.toISOString().slice(0, 10);
}

function fixtureIndex(date: Date): number {
  const key = dateKey(date);
  let hash = 0;
  for (const char of key) hash = (hash + char.charCodeAt(0)) % CHALLENGES.length;
  return hash;
}

export function getDailyChallenge(date = new Date()): DailyChallenge {
  return CHALLENGES[fixtureIndex(date)];
}

export function isDailyCompleted(date = new Date()): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return window.localStorage.getItem(STORAGE_PREFIX + dateKey(date)) === '1';
  } catch {
    return false;
  }
}

/** Возвращает true, если цель дня выполнена этим или предыдущим забегом. */
export function recordDailyRun(run: DefenseRunSummary, date = new Date()): boolean {
  if (isDailyCompleted(date)) return true;

  const challenge = getDailyChallenge(date);
  if (!challenge.check(run)) return false;

  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(STORAGE_PREFIX + dateKey(date), '1');
    } catch {
      // Хранилище недоступно — цель останется неотмеченной после перезагрузки.
    }
  }
  return true;
}
