/**
 * Пять прокачиваемых способностей «Обороны базы».
 * Каждая выбирается после каждой 2-й волны и улучшается до 5 уровня.
 */
export type DefenseBonusKind =
  | 'chain'
  | 'engineer'
  | 'bombardier'
  | 'comboMaster';

export type DefenseBonusLevels = Record<DefenseBonusKind, number>;

export const MAX_BONUS_LEVEL = 5;

export interface DefenseBonus {
  kind: DefenseBonusKind;
  title: string;
  description: string;
  /** Текущий уровень до выбора; после выбора станет level + 1. */
  level: number;
}

const DEFINITIONS: Omit<DefenseBonus, 'level'>[] = [
  {
    kind: 'chain',
    title: 'Цепная реакция',
    description: 'Убирает буквы у ближайшей цели',
  },
  {
    kind: 'engineer',
    title: 'Инженер базы',
    description: 'Больше щитов и их обновление',
  },
  {
    kind: 'bombardier',
    title: 'Бомбардир',
    description: 'Сильнее радиус взрыва бомб',
  },
  {
    kind: 'comboMaster',
    title: 'Комбо-мастер',
    description: 'Больше награда и лечение за серию',
  },
];

export function createDefenseBonusLevels(): DefenseBonusLevels {
  return {
    chain: 0,
    engineer: 0,
    bombardier: 0,
    comboMaster: 0,
  };
}

/** Все способности с текущими уровнями — используется в обучении. */
export function getAllDefenseBonuses(levels: DefenseBonusLevels): DefenseBonus[] {
  return DEFINITIONS.map((definition) => ({
    ...definition,
    level: levels[definition.kind],
  }));
}

/** Три доступных улучшения; максимальные уровни в выбор не попадают. */
export function pickDefenseBonuses(levels: DefenseBonusLevels): DefenseBonus[] {
  const pool = DEFINITIONS.filter(
    (definition) => levels[definition.kind] < MAX_BONUS_LEVEL,
  ).map((definition) => ({
    ...definition,
    level: levels[definition.kind],
  }));

  const shuffled = [...pool];
  for (let i = shuffled.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }

  return shuffled.slice(0, 3);
}
