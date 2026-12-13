/**
 * Экран рекордов и достижений режима «Оборона базы».
 * Данные читаются из defenseStats и сохраняются между перезагрузками.
 */
import Phaser from 'phaser';
import {
  DEFENSE_ACHIEVEMENTS,
  formatDefenseTime,
  getDefenseStats,
  isDefenseAchievementUnlocked,
} from './defenseStats';
import { getDailyChallenge, isDailyCompleted } from './dailyChallenge';
import { getBestScore } from './scoring';
import { SHAPE_COLORS, TEXT_COLORS, applyCanvasTheme, uiText } from './theme';
import { createButton } from './uiButton';

const TITLE = 'Рекорды обороны';
const HOME_LABEL = '← В меню';
const TITLE_Y = 48;
const STATS_Y = 112;
const ACHIEVEMENTS_TITLE_Y = 214;
const FIRST_ACHIEVEMENT_Y = 254;
const ACHIEVEMENT_GAP = 38;
const HOME_Y = 596;

export class RecordsScene extends Phaser.Scene {
  constructor() {
    super('RecordsScene');
  }

  create(): void {
    applyCanvasTheme(this);

    const { width, height } = this.scale;
    const centerX = width / 2;
    const stats = getDefenseStats();
    const daily = getDailyChallenge();
    const dailyDone = isDailyCompleted();

    this.add
      .rectangle(width / 2, height / 2, width - 80, height - 80, SHAPE_COLORS.panel, 0.45)
      .setStrokeStyle(1, SHAPE_COLORS.line);

    this.add
      .text(centerX, TITLE_Y, TITLE, uiText('40px', TEXT_COLORS.accent, true))
      .setOrigin(0.5);

    this.add
      .text(
        centerX,
        STATS_Y,
        `Лучший счёт: ${getBestScore()}  ·  Лучшая волна: ${stats.bestWave}  ·  Лучшая серия: ${stats.bestCombo}`,
        uiText('18px', TEXT_COLORS.primary),
      )
      .setOrigin(0.5);

    this.add
      .text(
        centerX,
        STATS_Y + 34,
        `Убито: ${stats.totalKills}  ·  Боссов: ${stats.bossKills}  ·  Обманок: ${stats.trapsTriggered}  ·  Забегов: ${stats.runs}  ·  Время: ${formatDefenseTime(stats.bestTimeMs)}`,
        uiText('17px', TEXT_COLORS.muted),
      )
      .setOrigin(0.5);

    this.add
      .text(
        centerX,
        STATS_Y + 64,
        `Цель дня: ${daily.title}${dailyDone ? ' ✓' : ''}`,
        uiText('16px', dailyDone ? TEXT_COLORS.success : TEXT_COLORS.hint),
      )
      .setOrigin(0.5);

    this.add
      .text(centerX, ACHIEVEMENTS_TITLE_Y, 'Достижения', uiText('24px', TEXT_COLORS.accent, true))
      .setOrigin(0.5);

    DEFENSE_ACHIEVEMENTS.forEach((achievement, index) => {
      const mark = isDefenseAchievementUnlocked(achievement.id) ? '✓' : '·';
      this.add
        .text(
          centerX,
          FIRST_ACHIEVEMENT_Y + index * ACHIEVEMENT_GAP,
          `${mark} ${achievement.title} — ${achievement.description}`,
          uiText('16px', isDefenseAchievementUnlocked(achievement.id) ? TEXT_COLORS.success : TEXT_COLORS.muted),
        )
        .setOrigin(0.5);
    });

    createButton(this, centerX, HOME_Y, {
      label: HOME_LABEL,
      width: 220,
      height: 48,
      onPress: () => this.scene.start('MenuScene'),
    });
  }
}
