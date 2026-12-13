/**
 * Долговременная статистика режима «Оборона базы» и достижения.
 * Хранится в localStorage; при недоступном хранилище работает в памяти.
 */
export interface DefenseRunSummary {
  kills: number;
  wave: number;
  bestCombo: number;
  bossKills: number;
  trapsTriggered: number;
  timeMs?: number;
}

export interface DefenseStats {
  runs: number;
  totalKills: number;
  bestWave: number;
  bestCombo: number;
  bossKills: number;
  trapsTriggered: number;
  bestTimeMs: number;
  achievements: string[];
}

export interface DefenseAchievement {
  id: string;
  title: string;
  description: string;
  isUnlocked: (stats: DefenseStats) => boolean;
}

export const DEFENSE_ACHIEVEMENTS: DefenseAchievement[] = [
  {
    id: 'first-kill',
    title: 'Первая кровь',
    description: 'убить первого монстра',
    isUnlocked: (stats) => stats.totalKills >= 1,
  },
  {
    id: 'wave-10',
    title: 'Держим строй',
    description: 'дожить до 10-й волны',
    isUnlocked: (stats) => stats.bestWave >= 10,
  },
  {
    id: 'wave-25',
    title: 'Ветеран обороны',
    description: 'дожить до 25-й волны',
    isUnlocked: (stats) => stats.bestWave >= 25,
  },
  {
    id: 'combo-10',
    title: 'Без промаха',
    description: 'собрать серию из 10 слов',
    isUnlocked: (stats) => stats.bestCombo >= 10,
  },
  {
    id: 'boss-hunter',
    title: 'Охотник на боссов',
    description: 'победить первого босса',
    isUnlocked: (stats) => stats.bossKills >= 1,
  },
  {
    id: 'kills-100',
    title: 'Сотня',
    description: 'убить 100 монстров за всё время',
    isUnlocked: (stats) => stats.totalKills >= 100,
  },
  {
    id: 'runs-10',
    title: 'Постоянный защитник',
    description: 'сыграть 10 забегов',
    isUnlocked: (stats) => stats.runs >= 10,
  },
];

const STATS_KEY = 'defense.stats';

function emptyStats(): DefenseStats {
  return {
    runs: 0,
    totalKills: 0,
    bestWave: 0,
    bestCombo: 0,
    bossKills: 0,
    trapsTriggered: 0,
    bestTimeMs: 0,
    achievements: [],
  };
}

function readStats(): DefenseStats {
  if (typeof window === 'undefined') return emptyStats();
  try {
    const raw = window.localStorage.getItem(STATS_KEY);
    if (!raw) return emptyStats();
    const parsed = JSON.parse(raw) as Partial<DefenseStats>;
    return {
      runs: Number.isFinite(parsed.runs) ? Math.max(0, Number(parsed.runs)) : 0,
      totalKills: Number.isFinite(parsed.totalKills) ? Math.max(0, Number(parsed.totalKills)) : 0,
      bestWave: Number.isFinite(parsed.bestWave) ? Math.max(0, Number(parsed.bestWave)) : 0,
      bestCombo: Number.isFinite(parsed.bestCombo) ? Math.max(0, Number(parsed.bestCombo)) : 0,
      bossKills: Number.isFinite(parsed.bossKills) ? Math.max(0, Number(parsed.bossKills)) : 0,
      trapsTriggered: Number.isFinite(parsed.trapsTriggered)
        ? Math.max(0, Number(parsed.trapsTriggered))
        : 0,
      bestTimeMs: Number.isFinite(parsed.bestTimeMs)
        ? Math.max(0, Number(parsed.bestTimeMs))
        : 0,
      achievements: Array.isArray(parsed.achievements)
        ? parsed.achievements.filter((id): id is string => typeof id === 'string')
        : [],
    };
  } catch {
    return emptyStats();
  }
}

let stats = readStats();

function saveStats(): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STATS_KEY, JSON.stringify(stats));
  } catch {
    // Хранилище недоступно — статистика остаётся только в памяти.
  }
}

export function getDefenseStats(): DefenseStats {
  return { ...stats, achievements: [...stats.achievements] };
}

export function isDefenseAchievementUnlocked(id: string): boolean {
  return stats.achievements.includes(id);
}

/** Следующее ещё не открытое достижение — для экрана итогов. */
export function getNextAchievement(): DefenseAchievement | null {
  return (
    DEFENSE_ACHIEVEMENTS.find(
      (achievement) => !stats.achievements.includes(achievement.id),
    ) ?? null
  );
}

export function formatDefenseTime(ms: number): string {
  if (ms <= 0) return '—';
  const totalSeconds = Math.floor(ms / 1000);
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
}

/**
 * Записывает завершённый забег и возвращает достижения,
 * открытые именно этим забегом.
 */
export function recordDefenseRun(run: DefenseRunSummary): DefenseAchievement[] {
  stats.runs += 1;
  stats.totalKills += Math.max(0, run.kills);
  stats.bestWave = Math.max(stats.bestWave, run.wave);
  stats.bestCombo = Math.max(stats.bestCombo, run.bestCombo);
  stats.bossKills += Math.max(0, run.bossKills);
  stats.trapsTriggered += Math.max(0, run.trapsTriggered);
  if (run.timeMs && run.timeMs > 0) {
    stats.bestTimeMs =
      stats.bestTimeMs === 0 ? run.timeMs : Math.min(stats.bestTimeMs, run.timeMs);
  }

  const newlyUnlocked = DEFENSE_ACHIEVEMENTS.filter(
    (achievement) =>
      !stats.achievements.includes(achievement.id) && achievement.isUnlocked(stats),
  );

  for (const achievement of newlyUnlocked) {
    stats.achievements.push(achievement.id);
  }

  saveStats();
  return newlyUnlocked;
}
