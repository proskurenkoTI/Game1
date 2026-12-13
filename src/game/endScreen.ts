/**
 * Экран конца игры: затемнение, итог, лучший счёт и кнопки рестарта / дома.
 * Владеет собственными GameObject'ами и умеет их убирать одним вызовом.
 */
import Phaser from 'phaser';
import { formatDefenseTime } from './defenseStats';
import { SHAPE_COLORS, TEXT_COLORS, uiText } from './theme';
import { createButton } from './uiButton';

export type EndReason = 'win' | 'lose';

export interface EndScreenData {
  reason: EndReason;
  score: number;
  /** На какой волне остановились — полезно при бесконечных волнах. */
  wave: number;
  kills: number;
  bestCombo: number;
  trapsTriggered: number;
  bossKills: number;
  bestScore: number;
  timeMs: number;
  nextGoal: string;
  dailyGoal: string;
  dailyCompleted: boolean;
  onRestart: () => void;
  onHome: () => void;
  /** Доступно после победы: продолжить бесконечный забег. */
  onContinue?: () => void;
}

const RESTART_LABEL = 'Ещё';
const CONTINUE_LABEL = '∞ Дальше';
const HOME_LABEL = '🏠 Домой';
const BUTTON_WIDTH = 200;
const BUTTON_HEIGHT = 56;
const BUTTON_GAP = 16;
const BUTTONS_Y = 190;
const OVERLAY_ALPHA = 0.88;

const COPY: Record<EndReason, { title: string; subtitle: string }> = {
  win: { title: 'База выстояла!', subtitle: 'Все 15 волн пройдены.' },
  lose: { title: 'Игра окончена', subtitle: 'Монстры добрались до базы.' },
};

export class EndScreen {
  private container: Phaser.GameObjects.Container;

  constructor(scene: Phaser.Scene, data: EndScreenData) {
    const { width, height } = scene.scale;
    const centerY = height / 2;
    const copy = COPY[data.reason];

    // Весь экран держим в одном контейнере, чтобы одним вызовом
    // удалить его при рестарте.
    this.container = scene.add.container(0, 0).setDepth(50);

    const overlay = scene.add
      .rectangle(width / 2, centerY, width, height, SHAPE_COLORS.overlay, OVERLAY_ALPHA)
      .setInteractive();

    const titleText = scene.add
      .text(width / 2, centerY - 100, copy.title, uiText('44px', TEXT_COLORS.accent, true))
      .setOrigin(0.5);

    const subtitleText = scene.add
      .text(width / 2, centerY - 40, copy.subtitle, uiText('20px', TEXT_COLORS.subtitle))
      .setOrigin(0.5);

    const scoreText = scene.add
      .text(
        width / 2,
        centerY + 10,
        `Счёт: ${data.score}  ·  Волна: ${data.wave}`,
        uiText('28px', TEXT_COLORS.bright, true),
      )
      .setOrigin(0.5);

    const bestText = scene.add
      .text(width / 2, centerY + 52, `Лучший: ${data.bestScore}`, uiText('20px', TEXT_COLORS.muted))
      .setOrigin(0.5);

    const statsText = scene.add
      .text(
        width / 2,
        centerY + 88,
        `Убито: ${data.kills}  ·  Боссов: ${data.bossKills}  ·  Серия: ${data.bestCombo}  ·  Обманок: ${data.trapsTriggered}  ·  Время: ${formatDefenseTime(data.timeMs)}`,
        uiText('17px', TEXT_COLORS.subtitle),
      )
      .setOrigin(0.5);

    const goalText = scene.add
      .text(
        width / 2,
        centerY + 120,
        `Следующая цель: ${data.nextGoal}`,
        uiText('16px', TEXT_COLORS.muted),
      )
      .setOrigin(0.5);

    const dailyText = scene.add
      .text(
        width / 2,
        centerY + 146,
        `Цель дня: ${data.dailyGoal}${data.dailyCompleted ? ' ✅' : ''}`,
        uiText('16px', data.dailyCompleted ? TEXT_COLORS.success : TEXT_COLORS.hint),
      )
      .setOrigin(0.5);

    // Кнопки в ряд: «Ещё», при победе — «Дальше», и «Домой».
    const hasContinue = typeof data.onContinue === 'function';
    const buttonCount = hasContinue ? 3 : 2;
    const rowWidth = buttonCount * BUTTON_WIDTH + (buttonCount - 1) * BUTTON_GAP;
    const startX = width / 2 - rowWidth / 2 + BUTTON_WIDTH / 2;

    const buttons: Phaser.GameObjects.Container[] = [
      createButton(scene, startX, centerY + BUTTONS_Y, {
        label: RESTART_LABEL,
        width: BUTTON_WIDTH,
        height: BUTTON_HEIGHT,
        onPress: data.onRestart,
      }),
    ];

    if (hasContinue && data.onContinue) {
      buttons.push(
        createButton(scene, startX + BUTTON_WIDTH + BUTTON_GAP, centerY + BUTTONS_Y, {
          label: CONTINUE_LABEL,
          width: BUTTON_WIDTH,
          height: BUTTON_HEIGHT,
          onPress: data.onContinue,
        }),
      );
    }

    buttons.push(
      createButton(
        scene,
        startX + (buttonCount - 1) * (BUTTON_WIDTH + BUTTON_GAP),
        centerY + BUTTONS_Y,
        {
          label: HOME_LABEL,
          width: BUTTON_WIDTH,
          height: BUTTON_HEIGHT,
          onPress: data.onHome,
        },
      ),
    );

    // Порядок имеет значение: overlay рисуется первым (под остальным),
    // а кнопки — последними (поверх него), поэтому получат клик.
    this.container.add([
      overlay,
      titleText,
      subtitleText,
      scoreText,
      bestText,
      statsText,
      goalText,
      dailyText,
      ...buttons,
    ]);
  }

  destroy(): void {
    this.container.destroy();
  }
}
