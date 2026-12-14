/**
 * Экран рекордов и достижений режима «Оборона базы».
 * Данные читаются из defenseStats и сохраняются между перезагрузками.
 *
 * Экран собран из непрозрачных карточек: длинные строки статистики
 * заменены сеткой, а заголовок и кнопка находятся внутри панели.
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

const TITLE = 'Рекорды';
const HOME_LABEL = '← В меню';

export class RecordsScene extends Phaser.Scene {
  constructor() {
    super('RecordsScene');
  }

  create(): void {
    applyCanvasTheme(this);

    const { width, height } = this.scale;
    const centerX = width / 2;
    const portrait = height > width;
    const panelWidth = width - 48;
    const panelHeight = height - 32;
    const stats = getDefenseStats();
    const daily = getDailyChallenge();
    const dailyDone = isDailyCompleted();

    this.add
      .rectangle(centerX, height / 2, panelWidth, panelHeight, SHAPE_COLORS.panel, 1)
      .setStrokeStyle(2, SHAPE_COLORS.buttonBorder);

    this.add
      .text(centerX, portrait ? 54 : 50, TITLE, uiText(portrait ? '32px' : '40px', TEXT_COLORS.accent, true))
      .setOrigin(0.5);

    const statItems: [string, string | number][] = [
      ['Лучший счёт', getBestScore()],
      ['Лучшая волна', stats.bestWave],
      ['Лучшая серия', stats.bestCombo],
      ['Убито монстров', stats.totalKills],
      ['Убито боссов', stats.bossKills],
      ['Задеты обманки', stats.trapsTriggered],
      ['Забегов', stats.runs],
      ['Лучшее время', formatDefenseTime(stats.bestTimeMs)],
    ];

    const columns = portrait ? 2 : 4;
    const cardGap = 10;
    const cardWidth = portrait ? (panelWidth - 24 - cardGap) / 2 : 210;
    const cardHeight = portrait ? 70 : 60;
    const gridWidth = columns * cardWidth + (columns - 1) * cardGap;
    const gridLeft = centerX - gridWidth / 2;
    const gridTop = portrait ? 96 : 92;

    statItems.forEach(([label, value], index) => {
      const col = index % columns;
      const row = Math.floor(index / columns);
      const x = gridLeft + cardWidth / 2 + col * (cardWidth + cardGap);
      const y = gridTop + cardHeight / 2 + row * (cardHeight + cardGap);

      this.add
        .rectangle(x, y, cardWidth, cardHeight, SHAPE_COLORS.panelAlt, 1)
        .setStrokeStyle(2, SHAPE_COLORS.line);
      this.add
        .text(x, y - (portrait ? 14 : 12), label, uiText('14px', TEXT_COLORS.muted))
        .setOrigin(0.5);
      this.add
        .text(x, y + (portrait ? 12 : 10), String(value), uiText('24px', TEXT_COLORS.primary, true))
        .setOrigin(0.5);
    });

    const rows = Math.ceil(statItems.length / columns);
    const statsBottom = gridTop + rows * (cardHeight + cardGap) - cardGap;
    const dailyY = statsBottom + 30;

    this.add
      .rectangle(centerX, dailyY, panelWidth - 40, 40, SHAPE_COLORS.panelAlt, 1)
      .setStrokeStyle(2, SHAPE_COLORS.line);
    this.add
      .text(
        centerX,
        dailyY,
        `Цель дня: ${daily.title}${dailyDone ? ' ✓' : ''}`,
        uiText('18px', dailyDone ? TEXT_COLORS.success : TEXT_COLORS.subtitle, true),
      )
      .setOrigin(0.5);

    const achievementsTitleY = dailyY + 40;
    this.add
      .text(centerX, achievementsTitleY, 'Достижения', uiText('24px', TEXT_COLORS.accent, true))
      .setOrigin(0.5);

    const achievementTop = achievementsTitleY + 28;
    const rowHeight = portrait ? 44 : 35;
    const rowGap = portrait ? 4 : 2;
    const rowWidth = panelWidth - 40;
    const rowLeft = centerX - rowWidth / 2;

    DEFENSE_ACHIEVEMENTS.forEach((achievement, index) => {
      const unlocked = isDefenseAchievementUnlocked(achievement.id);
      const y = achievementTop + rowHeight / 2 + index * (rowHeight + rowGap);

      this.add
        .rectangle(centerX, y, rowWidth, rowHeight, SHAPE_COLORS.panelAlt, 1)
        .setStrokeStyle(1, SHAPE_COLORS.line);
      this.add
        .text(
          rowLeft + 22,
          y,
          unlocked ? '✓' : '·',
          uiText('20px', unlocked ? TEXT_COLORS.success : TEXT_COLORS.muted, true),
        )
        .setOrigin(0.5);
      this.add
        .text(
          rowLeft + 44,
          y - (portrait ? 10 : 8),
          achievement.title,
          uiText(portrait ? '17px' : '15px', unlocked ? TEXT_COLORS.primary : TEXT_COLORS.muted, true),
        )
        .setOrigin(0, 0.5);
      this.add
        .text(
          rowLeft + 44,
          y + (portrait ? 10 : 8),
          achievement.description,
          uiText(portrait ? '14px' : '13px', TEXT_COLORS.muted),
        )
        .setOrigin(0, 0.5);
    });

    createButton(this, centerX, height - 38, {
      label: HOME_LABEL,
      fontSize: '18px',
      width: 220,
      height: 42,
      onPress: () => this.scene.start('MenuScene'),
    });
  }
}
