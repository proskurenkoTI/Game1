/**
 * Пошаговое обучение «Обороны базы».
 * Вместо статичной таблицы монстров игрок проходит четыре шага:
 * цель и жизни, тренировка набора, обманки, события и способности.
 */
import Phaser from 'phaser';
import { createMonsterAvatar } from './monsters';
import { SHAPE_COLORS, TEXT_COLORS, uiText } from './theme';
import { createButton } from './uiButton';

const DEPTH = 45;
const OVERLAY_ALPHA = 0.92;
const STEPS = 5;
const DRILL_WORD = 'кот';
const BUTTON_WIDTH = 180;
const BUTTON_HEIGHT = 50;
const BUTTON_GAP = 20;

export class HowToPlayScreen {
  private scene: Phaser.Scene;
  private onPlay: () => void;
  private container: Phaser.GameObjects.Container;
  private step = 0;
  private typed = '';
  private drillDone = false;
  private drillError = false;
  private finished = false;
  private keyHandler: ((event: KeyboardEvent) => void) | null = null;

  constructor(scene: Phaser.Scene, onPlay: () => void) {
    this.scene = scene;
    this.onPlay = onPlay;
    this.container = scene.add.container(0, 0).setDepth(DEPTH);

    this.keyHandler = (event: KeyboardEvent) => this.onKey(event);
    scene.input.keyboard?.on('keydown', this.keyHandler);

    this.render();
  }

  destroy(): void {
    if (this.keyHandler) {
      this.scene.input.keyboard?.off('keydown', this.keyHandler);
      this.keyHandler = null;
    }
    this.container.destroy();
  }

  private finish(): void {
    if (this.finished) return;
    this.finished = true;
    this.onPlay();
  }

  private onKey(event: KeyboardEvent): void {
    if (this.step !== 1 || this.drillDone || this.finished) return;

    if (event.key === 'Backspace') {
      event.preventDefault();
      this.typed = this.typed.slice(0, -1);
      this.render();
      return;
    }

    const key = event.key.toLowerCase();
    if (/^[a-z]$/.test(key)) {
      this.drillError = true;
      this.render();
      return;
    }
    if (!/^[а-яё]$/.test(key)) return;

    event.preventDefault();
    const next = this.typed + key;
    if (!DRILL_WORD.startsWith(next)) {
      this.typed = '';
      this.drillError = true;
      this.render();
      return;
    }

    this.typed = next;
    this.drillError = false;
    if (this.typed === DRILL_WORD) {
      this.drillDone = true;
    }
    this.render();
  }

  private render(): void {
    const { width, height } = this.scene.scale;
    const centerX = width / 2;
    const portrait = height > width;

    this.container.removeAll(true);

    const overlay = this.scene.add
      .rectangle(centerX, height / 2, width, height, SHAPE_COLORS.overlay, OVERLAY_ALPHA)
      .setInteractive();
    this.container.add(overlay);

    const header = this.scene.add
      .text(centerX, portrait ? 54 : 38, 'Обучение', uiText(portrait ? '30px' : '36px', TEXT_COLORS.accent, true))
      .setOrigin(0.5);
    const progress = this.scene.add
      .text(width - 28, portrait ? 48 : 34, `${this.step + 1} / ${STEPS}`, uiText('16px', TEXT_COLORS.muted, true))
      .setOrigin(1, 0.5);
    const skip = this.scene.add
      .text(width - 28, portrait ? 76 : 60, 'Пропустить →', uiText('15px', TEXT_COLORS.hint, true))
      .setOrigin(1, 0.5)
      .setInteractive({ useHandCursor: true });
    skip.on('pointerdown', () => this.finish());
    this.container.add([header, progress, skip]);

    if (this.step === 0) this.renderGoal(centerX, portrait);
    if (this.step === 1) this.renderTypingDrill(centerX, portrait);
    if (this.step === 2) this.renderTrap(centerX, portrait);
    if (this.step === 3) this.renderOtherMonsters(centerX, portrait);
    if (this.step === 4) this.renderAbilities(centerX, portrait);

    this.renderFooter(centerX, width, height, portrait);
  }

  private renderGoal(centerX: number, portrait: boolean): void {
    const body = this.scene.add
      .text(
        centerX,
        portrait ? 150 : 120,
        'Монстры падают к базе.\nПечатай слово над монстром — он погибнет.',
        uiText(portrait ? '18px' : '21px', TEXT_COLORS.primary),
      )
      .setOrigin(0.5, 0)
      .setAlign('center')
      .setWordWrapWidth(portrait ? 440 : 680);

    const lives = this.scene.add
      .text(centerX, portrait ? 300 : 250, '♥ ♥ ♥', uiText('54px', TEXT_COLORS.danger, true))
      .setOrigin(0.5);

    const livesHint = this.scene.add
      .text(
        centerX,
        portrait ? 360 : 310,
        'У базы 3 жизни. Монстр, дошедший до базы,\nотнимает одну жизнь.',
        uiText(portrait ? '17px' : '19px', TEXT_COLORS.subtitle),
      )
      .setOrigin(0.5, 0)
      .setAlign('center');

    this.container.add([body, lives, livesHint]);
  }

  private renderTypingDrill(centerX: number, portrait: boolean): void {
    const title = this.scene.add
      .text(centerX, portrait ? 120 : 100, 'Попробуй напечатать', uiText(portrait ? '24px' : '28px', TEXT_COLORS.primary, true))
      .setOrigin(0.5);

    const avatar = createMonsterAvatar(this.scene, 'normal').container;
    avatar.setPosition(centerX, portrait ? 300 : 260);
    avatar.setScale(portrait ? 1.5 : 1.7);

    const word = this.scene.add
      .text(centerX, portrait ? 200 : 160, DRILL_WORD.toUpperCase(), uiText('34px', TEXT_COLORS.primary, true))
      .setOrigin(0.5);

    const inputY = portrait ? 460 : 390;
    const box = this.scene.add
      .rectangle(centerX, inputY, portrait ? 360 : 420, 54, SHAPE_COLORS.panelAlt, 1)
      .setStrokeStyle(3, this.drillDone ? SHAPE_COLORS.button : SHAPE_COLORS.line);
    const typedText = this.scene.add
      .text(centerX, inputY, this.typed ? `> ${this.typed}` : '> ', uiText('26px', TEXT_COLORS.primary, true))
      .setOrigin(0.5);
    const message = this.drillDone
      ? 'Отлично! Теперь ты знаешь, что печатать.'
      : this.drillError
        ? 'Не та буква или английская раскладка. Попробуй ещё.'
        : 'Напечатай КОТ на клавиатуре (русская раскладка).';
    const color = this.drillDone
      ? TEXT_COLORS.success
      : this.drillError
        ? TEXT_COLORS.danger
        : TEXT_COLORS.subtitle;
    const hint = this.scene.add
      .text(centerX, inputY + 52, message, uiText('17px', color, this.drillDone))
      .setOrigin(0.5);

    this.container.add([title, word, avatar, box, typedText, hint]);
  }

  private renderTrap(centerX: number, portrait: boolean): void {
    const title = this.scene.add
      .text(centerX, portrait ? 120 : 100, 'Обманки', uiText(portrait ? '24px' : '28px', TEXT_COLORS.danger, true))
      .setOrigin(0.5);

    const avatar = createMonsterAvatar(this.scene, 'trap').container;
    avatar.setPosition(centerX, portrait ? 300 : 260);
    avatar.setScale(portrait ? 1.5 : 1.7);

    const word = this.scene.add
      .text(centerX, portrait ? 200 : 160, 'ЛЕС', uiText('34px', TEXT_COLORS.primary, true))
      .setOrigin(0.5);
    const mark = this.scene.add
      .text(centerX + 62, portrait ? 176 : 136, '!', uiText('34px', TEXT_COLORS.danger, true))
      .setOrigin(0.5);

    const hint = this.scene.add
      .text(
        centerX,
        portrait ? 400 : 350,
        'Красные глаза и красный «!» — обманка.\nЕё слово печатать нельзя: потеряешь жизнь.\nПросто дай ей пройти мимо.',
        uiText(portrait ? '17px' : '19px', TEXT_COLORS.primary),
      )
      .setOrigin(0.5, 0)
      .setAlign('center')
      .setWordWrapWidth(portrait ? 440 : 620);

    this.container.add([title, word, mark, avatar, hint]);
  }

  private renderOtherMonsters(centerX: number, portrait: boolean): void {
    const title = this.scene.add
      .text(centerX, portrait ? 118 : 96, 'Другие монстры', uiText(portrait ? '23px' : '28px', TEXT_COLORS.primary, true))
      .setOrigin(0.5);

    const list = this.scene.add
      .text(
        centerX,
        portrait ? 180 : 150,
        'Анаграмма — печатай задом наперёд\n' +
          'Два слова — оба слова через пробел\n' +
          'Прыгун — двигается по полю\n' +
          'Призрак — почти исчезает\n' +
          'Бомба — взрывает соседей\n' +
          'Щит — прикрывает соседа\n' +
          'Лекарь — возвращает жизнь\n' +
          'Босс — три слова подряд',
        uiText(portrait ? '15px' : '17px', TEXT_COLORS.primary),
      )
      .setOrigin(0.5, 0)
      .setAlign('center');

    const hint = this.scene.add
      .text(
        centerX,
        portrait ? 480 : 390,
        'Особые монстры появляются на поздних волнах.',
        uiText(portrait ? '15px' : '17px', TEXT_COLORS.subtitle),
      )
      .setOrigin(0.5);

    this.container.add([title, list, hint]);
  }

  private renderAbilities(centerX: number, portrait: boolean): void {
    const title = this.scene.add
      .text(centerX, portrait ? 118 : 96, 'События и способности', uiText(portrait ? '23px' : '28px', TEXT_COLORS.primary, true))
      .setOrigin(0.5);

    const columnGap = portrait ? 12 : 30;
    const columnWidth = portrait ? 226 : 360;
    const leftX = centerX - columnWidth / 2 - columnGap / 2;
    const rightX = centerX + columnWidth / 2 + columnGap / 2;
    const top = portrait ? 165 : 140;

    const eventsTitle = this.scene.add
      .text(leftX, top, 'СОБЫТИЯ ВОЛН', uiText('16px', TEXT_COLORS.accent, true))
      .setOrigin(0.5);
    const eventsText = this.scene.add
      .text(
        leftX,
        top + 30,
        'Туман — больше призраков\nОсада — монстры парами\nТишина — без обманок\nРывок — монстры быстрее',
        uiText(portrait ? '14px' : '16px', TEXT_COLORS.primary),
      )
      .setOrigin(0.5, 0)
      .setAlign('center')
      .setWordWrapWidth(columnWidth);

    const abilitiesTitle = this.scene.add
      .text(rightX, top, 'СПОСОБНОСТИ', uiText('16px', TEXT_COLORS.accent, true))
      .setOrigin(0.5);
    const abilitiesText = this.scene.add
      .text(
        rightX,
        top + 30,
        'Цепная реакция — срезает буквы\nИнженер — щиты базы\nБомбардир — сильнее взрыв\nКомбо-мастер — больше очков',
        uiText(portrait ? '14px' : '16px', TEXT_COLORS.primary),
      )
      .setOrigin(0.5, 0)
      .setAlign('center')
      .setWordWrapWidth(columnWidth);

    const hint = this.scene.add
      .text(
        centerX,
        portrait ? 520 : 400,
        'После каждой 2-й волны выбирай одну способность.\nПовторный выбор усиливает её.',
        uiText(portrait ? '16px' : '18px', TEXT_COLORS.subtitle),
      )
      .setOrigin(0.5, 0)
      .setAlign('center');

    this.container.add([title, eventsTitle, eventsText, abilitiesTitle, abilitiesText, hint]);
  }

  private renderFooter(centerX: number, width: number, height: number, portrait: boolean): void {
    const y = height - (portrait ? 70 : 54);
    const half = BUTTON_WIDTH / 2 + BUTTON_GAP / 2;

    if (this.step > 0) {
      const back = createButton(this.scene, centerX - half, y, {
        label: '← Назад',
        width: BUTTON_WIDTH,
        height: BUTTON_HEIGHT,
        variant: 'secondary',
        onPress: () => {
          this.step -= 1;
          this.typed = '';
          this.drillDone = false;
          this.drillError = false;
          this.render();
        },
      });
      this.container.add(back);
    }

    if (this.step === 1 && !this.drillDone) {
      const hint = this.scene.add
        .text(width / 2 + (this.step > 0 ? half : 0), y, 'Сначала напечатай слово', uiText('16px', TEXT_COLORS.hint, true))
        .setOrigin(0.5);
      this.container.add(hint);
      return;
    }

    const last = this.step === STEPS - 1;
    const next = createButton(this.scene, this.step > 0 ? centerX + half : centerX, y, {
      label: last ? '▶ В бой' : 'Далее →',
      width: last ? 220 : BUTTON_WIDTH,
      height: BUTTON_HEIGHT,
      onPress: () => {
        if (last) {
          this.finish();
          return;
        }
        this.step += 1;
        this.typed = '';
        this.drillDone = false;
        this.drillError = false;
        this.render();
      },
    });
    this.container.add(next);
  }
}
