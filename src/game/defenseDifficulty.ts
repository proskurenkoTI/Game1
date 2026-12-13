/**
 * Сложность режима «Оборона базы».
 * Модификаторы применяются только к этому режиму.
 */
export type DefenseDifficultyId = 'calm' | 'normal' | 'hard';

export interface DefenseDifficulty {
  id: DefenseDifficultyId;
  title: string;
  description: string;
  speedMultiplier: number;
  trapMultiplier: number;
  scoreMultiplier: number;
}

export const DEFENSE_DIFFICULTIES: DefenseDifficulty[] = [
  {
    id: 'calm',
    title: '🌿 Спокойная',
    description: 'Монстры медленнее, обманок меньше',
    speedMultiplier: 0.85,
    trapMultiplier: 0.6,
    scoreMultiplier: 0.85,
  },
  {
    id: 'normal',
    title: '⚖️ Обычная',
    description: 'Стандартный баланс игры',
    speedMultiplier: 1,
    trapMultiplier: 1,
    scoreMultiplier: 1,
  },
  {
    id: 'hard',
    title: '🔥 Сложная',
    description: 'Быстрее, больше обманок, больше очков',
    speedMultiplier: 1.15,
    trapMultiplier: 1.35,
    scoreMultiplier: 1.25,
  },
];

export function getDefenseDifficulty(id?: string): DefenseDifficulty {
  return (
    DEFENSE_DIFFICULTIES.find((difficulty) => difficulty.id === id) ??
    DEFENSE_DIFFICULTIES[1]
  );
}
