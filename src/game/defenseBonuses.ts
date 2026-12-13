/**
 * Бонусы, которые игрок выбирает после каждой третьей волны.
 * Только режим «Оборона базы»; «Азбука» этот модуль не использует.
 */
import { BASE_SHIELD_MAX, MAX_LIVES } from './gameConfig';

export type DefenseBonusKind = 'life' | 'slow' | 'shield' | 'score' | 'risk' | 'fortress';

export interface DefenseBonus {
  kind: DefenseBonusKind;
  title: string;
  description: string;
}

const BONUSES: DefenseBonus[] = [
  {
    kind: 'life',
    title: '❤️ +1 жизнь',
    description: 'Восстановить запас жизней',
  },
  {
    kind: 'slow',
    title: '🐢 −10% скорость',
    description: 'Монстры падают медленнее',
  },
  {
    kind: 'shield',
    title: '🛡️ +1 щит базы',
    description: 'Поглощает один прорыв монстра',
  },
  {
    kind: 'score',
    title: '⭐ +20% очков',
    description: 'Больше очков за каждое слово',
  },
  {
    kind: 'risk',
    title: '⚡ Риск',
    description: '+40% очков, но монстры быстрее',
  },
  {
    kind: 'fortress',
    title: '🏰 Крепость',
    description: '+1 щит, но −10% очков',
  },
];

/** Три разных бонуса; недоступные (максимум жизней/щитов) убираем. */
export function pickDefenseBonuses(
  lives: number,
  shieldCharges: number,
): DefenseBonus[] {
  const pool = BONUSES.filter((bonus) => {
    if (bonus.kind === 'life') return lives < MAX_LIVES;
    if (bonus.kind === 'shield' || bonus.kind === 'fortress') {
      return shieldCharges < BASE_SHIELD_MAX;
    }
    return true;
  });

  const shuffled = [...pool];
  for (let i = shuffled.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }

  return shuffled.slice(0, 3);
}
