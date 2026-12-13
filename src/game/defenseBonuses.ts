/**
 * Бонусы, которые игрок выбирает после каждой второй волны.
 * Только режим «Оборона базы»; «Азбука» этот модуль не использует.
 */
import {
  BASE_SHIELD_MAX,
  FREEZE_CHARGES_MAX,
  MAX_LIVES,
  SECOND_WIND_MAX,
} from './gameConfig';

export type DefenseBonusKind =
  | 'life'
  | 'freeze'
  | 'shield'
  | 'secondWind'
  | 'slow'
  | 'score';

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
    kind: 'freeze',
    title: '❄️ Заморозка',
    description: '+1 заряд: остановить всех монстров',
  },
  {
    kind: 'shield',
    title: '🛡️ Щит базы',
    description: '+1 заряд: поглотить прорыв',
  },
  {
    kind: 'secondWind',
    title: '🕯️ Второй шанс',
    description: 'Один раз пережить смертельный удар',
  },
  {
    kind: 'slow',
    title: '🐢 Замедление',
    description: 'Монстры падают медленнее',
  },
  {
    kind: 'score',
    title: '⭐ Усиление очков',
    description: '+20% очков за слова',
  },
];

/** Три разных бонуса; недоступные по лимитам убираем. */
export function pickDefenseBonuses(
  lives: number,
  shieldCharges: number,
  freezeCharges: number,
  secondWindCharges: number,
): DefenseBonus[] {
  const pool = BONUSES.filter((bonus) => {
    if (bonus.kind === 'life') return lives < MAX_LIVES;
    if (bonus.kind === 'shield') return shieldCharges < BASE_SHIELD_MAX;
    if (bonus.kind === 'freeze') return freezeCharges < FREEZE_CHARGES_MAX;
    if (bonus.kind === 'secondWind') return secondWindCharges < SECOND_WIND_MAX;
    return true;
  });

  const shuffled = [...pool];
  for (let i = shuffled.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }

  return shuffled.slice(0, 3);
}
