/**
 * Очки, комбо и лучший результат сессии.
 * Чистая игровая математика без Phaser-объектов.
 */
import {
  COMBO_STREAK,
  HEAL_STREAK,
  SCORE_COMBO,
  SCORE_SPEED,
  SCORE_WORD,
  SPEED_BONUS_MS,
} from './gameConfig';

export interface WordAward {
  /** Очки за сам монстра (с быстрым бонусом). */
  points: number;
  /** Разовый бонус за серию, 0 если серии не было. */
  comboBonus: number;
  /** Серия достигла порога — игрок получает дополнительную жизнь. */
  lifeBonus: boolean;
}

export class ScoreKeeper {
  score = 0;
  combo = 0;
  /** Множитель очков, который растёт от бонусов за волны. */
  scoreMultiplier = 1;
  /** Максимальная серия за партию — для итогового экрана. */
  bestCombo = 0;
  /** Уровень «Комбо-мастера»: сильнее бонус и ниже порог лечения. */
  comboMasterLevel = 0;

  /** Серия, после которой возвращается жизнь. */
  get healStreak(): number {
    return Math.max(3, HEAL_STREAK - Math.floor(this.comboMasterLevel / 2));
  }

  /** Начисляет очки за убитого монстра и продвигает серию. */
  awardWord(now: number, firstTypedAt: number | null, bonusPoints = 0): WordAward {
    let basePoints = SCORE_WORD + bonusPoints;
    if (firstTypedAt !== null && now - firstTypedAt < SPEED_BONUS_MS) {
      basePoints += SCORE_SPEED;
    }

    const points = Math.round(basePoints * this.scoreMultiplier);
    this.score += points;
    this.combo += 1;
    this.bestCombo = Math.max(this.bestCombo, this.combo);

    // Бонус за серию выдаём ровно один раз — на третьем слове подряд.
    let comboBonus = 0;
    if (this.combo === COMBO_STREAK) {
      comboBonus = Math.round(
        (SCORE_COMBO + this.comboMasterLevel * 5) * this.scoreMultiplier,
      );
      this.score += comboBonus;
    }

    // Порог лечения снижается с уровнем «Комбо-мастера».
    let lifeBonus = false;
    if (this.combo >= this.healStreak) {
      lifeBonus = true;
      this.combo = 0;
    }

    return { points, comboBonus, lifeBonus };
  }

  /** Очки за монстра, убитого цепным взрывом бомбы. Комбо не продвигается. */
  awardChainKill(multiplier = 1): WordAward {
    const points = Math.round(SCORE_WORD * this.scoreMultiplier * multiplier);
    this.score += points;
    return { points, comboBonus: 0, lifeBonus: false };
  }

  /** Серия прерывается любой ошибкой. */
  breakCombo(): void {
    this.combo = 0;
  }

  setScoreMultiplier(value: number): void {
    this.scoreMultiplier = Math.max(0.5, value);
  }

  setComboMasterLevel(level: number): void {
    this.comboMasterLevel = Math.min(5, Math.max(0, level));
  }

  reset(): void {
    this.score = 0;
    this.combo = 0;
    this.scoreMultiplier = 1;
    this.bestCombo = 0;
    this.comboMasterLevel = 0;
  }
}

let bestScore = 0; // лучший счёт за всё время

const BEST_SCORE_KEY = 'game.bestScore';

function readBestScore(): number {
  if (typeof window === 'undefined') return 0;
  try {
    const parsed = Number.parseInt(window.localStorage.getItem(BEST_SCORE_KEY) ?? '', 10);
    return Number.isFinite(parsed) && parsed > 0 ? parsed : 0;
  } catch {
    return 0;
  }
}

bestScore = readBestScore();

export function rememberBestScore(score: number): void {
  if (score <= bestScore) return;
  bestScore = score;
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(BEST_SCORE_KEY, String(bestScore));
  } catch {
    // Хранилище недоступно — значение остаётся только в памяти.
  }
}

export function getBestScore(): number {
  return bestScore;
}
