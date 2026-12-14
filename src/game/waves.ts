/**
 * Прогресс волны: сколько монстров породили, сколько разобрали,
 * когда можно спавнить следующего и закончена ли волна.
 * Волны бесконечны — конечного номера нет, условия только внутри волны.
 */
import {
  EMPTY_FIELD_DELAY_MS,
  FIRST_SPAWN_DELAY_MS,
  SPAWN_COOLDOWN_MS,
  getWaveConfig,
  type WaveConfig,
} from './gameConfig';

export class WaveRunner {
  wave = 1;
  config: WaveConfig = getWaveConfig(1);
  spawned = 0;
  resolved = 0;

  private cooldown = 0;
  private emptyElapsed = 0;

  /** Запускает волну с указанным номером (нумерация с 1, без верхней границы). */
  start(wave: number): void {
    this.wave = wave;
    this.config = getWaveConfig(wave);
    this.spawned = 0;
    this.resolved = 0;
    this.cooldown = FIRST_SPAWN_DELAY_MS;
    this.emptyElapsed = 0;
  }

  /**
   * Отсчитывает паузу между спавнами.
   * true — можно породить ещё одного монстра.
   */
  tick(delta: number, aliveCount: number, pace = 1): boolean {
    const empty = aliveCount === 0;

    if (empty) {
      this.emptyElapsed += delta * pace;
    } else {
      this.emptyElapsed = 0;
      this.cooldown -= delta * pace;
    }

    if (this.spawned >= this.config.totalMonsters) return false;
    if (aliveCount >= this.config.maxConcurrent) return false;

    // Даже пустое поле получает короткую паузу: игрок успевает прочитать
    // новое слово, а первые волны не превращаются в бесконечный поток.
    if (empty) {
      const delay = this.spawned === 0 ? FIRST_SPAWN_DELAY_MS : EMPTY_FIELD_DELAY_MS;
      if (this.emptyElapsed < delay) return false;
    } else if (this.cooldown > 0) {
      return false;
    }

    this.cooldown = SPAWN_COOLDOWN_MS;
    this.emptyElapsed = 0;
    return true;
  }

  onSpawned(): void {
    this.spawned += 1;
  }

  onResolved(): void {
    this.resolved += 1;
  }

  /** Сколько монстров волны осталось разобрать (для HUD). */
  remaining(): number {
    return Math.max(0, this.config.totalMonsters - this.resolved);
  }

  /** Волна закончена, когда все породились и все разобрались. */
  isFinished(aliveCount: number): boolean {
    return this.spawned >= this.config.totalMonsters && aliveCount === 0;
  }
}
