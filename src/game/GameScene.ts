import Phaser from 'phaser';
import {
  BOMB_RADIUS,
  BOMB_RADIUS_PER_LEVEL,
  BASE_DANGER_DISTANCE,
  BONUS_INTERVAL_WAVES,
  BOSS_BONUS_SCORE,
  BOSS_EVERY_WAVES,
  BOSS_WAVE_MINIONS,
  ENGINEER_SHIELD_MAX,
  MAX_LIVES,
  PHASE_2_SPAWN_PACE,
  PHASE_2_SPEED_MULT,
  START_LIVES,
  getPhase,
  getWaveConfig,
  type RunPhase,
} from './gameConfig';
import {
  attachShield,
  createMonster,
  demoteShield,
  destroyMonster,
  detachProtectedTarget,
  findByPrefix,
  isShielded,
  matchesTyped,
  refreshWord,
  releaseShield,
  shiftTypingStartedAt,
  stepMonster,
  type Monster,
} from './monsters';
import { getBestScore, rememberBestScore, ScoreKeeper, type WordAward } from './scoring';
import { createBase, type BaseStage } from './stage';
import {
  playCombo,
  playDamage,
  playDefeat,
  playExplosion,
  playEvent,
  playHeal,
  playKill,
  playPause,
  playResume,
  playShieldBlock,
  playTrapWarning,
  playTypo,
  playWaveStart,
} from './sound';
import { Hud, type HudSnapshot } from './hud';
import { TypingInput } from './typingInput';
import { Feedback } from './feedback';
import { EndScreen, type EndReason } from './endScreen';
import { BonusScreen } from './bonusScreen';
import {
  createDefenseBonusLevels,
  getAllDefenseBonuses,
  MAX_BONUS_LEVEL,
  pickDefenseBonuses,
  type DefenseBonus,
  type DefenseBonusLevels,
} from './defenseBonuses';
import { getWaveEvent, type WaveEvent } from './defenseEvents';
import { getDailyChallenge, recordDailyRun } from './dailyChallenge';
import { getNextAchievement, recordDefenseRun } from './defenseStats';
import { PauseScreen } from './pauseScreen';
import { focusMobileKeyboard } from './mobileInput';
import { hasSeenTutorial, markTutorialSeen } from './tutorialProgress';
import { TRAINING_MONSTER_SPEED, TRAINING_STEPS, TRAINING_TRAP_SPEED } from './training';
import { WaveRunner } from './waves';
import { TEXT_COLORS, SHAPE_COLORS, applyCanvasTheme, uiText } from './theme';
import { createButton } from './uiButton';
import { createRunId, track } from '../analytics';

/**
 * Сцена «Печатай и стреляй»: монстры ползут к базе, над каждым — слово.
 * Печатаешь слово — монстр умрёт. Обманки печатать нельзя. Esc — пауза.
 *
 * Логика разбита по модулям:
 *  gameConfig  — параметры баланса и волны
 *  scoring     — очки, комбо, лучший счёт
 *  monsters    — создание, движение, подсветка, удаление монстров
 *  waves       — прогресс волны и условия спавна
 *  hud         — тексты на экране (волна, счёт, жизни, осталось)
 *  typingInput — строка ввода и разбор клавиш
 *  feedback    — всплывающие очки, баннер волны, вспышки камеры
 *  stage       — декорации (линия базы)
 *  training    — сценарий обучения на поле
 *  pauseScreen — экран паузы
 *  endScreen   — экран победы / поражения
 *  sound       — синтезированные сигналы
 */
export class GameScene extends Phaser.Scene {
  private monsters: Monster[] = [];
  private lives = START_LIVES;
  private gameOver = false;

  /** Пауза замораживает спавн, движение и набор слова. */
  private paused = false;
  private pausedAt = 0;

  private scoreKeeper = new ScoreKeeper();
  private waveRunner = new WaveRunner();
  private kills = 0;
  private trapsTriggered = 0;
  private baseDangerActive = false;
  private bonusScreen: BonusScreen | null = null;
  private waitingForBonus = false;
  private baseShieldCharges = 0;
  private bonusLevels: DefenseBonusLevels = createDefenseBonusLevels();
  private bossSpawned = false;
  private bossKills = 0;
  private runStartedAt = 0;
  private runId = '';
  private startSource: 'menu' | 'restart' = 'menu';
  private tutorialSource: 'first' | 'menu' = 'first';
  private trainingStartedAt = 0;
  private offeredBonusIds: string[] = [];
  private runAbandonTracked = false;
  /** Текущая фаза забега: 1 — разогрев, 2 — повышенное давление. */
  private phase: RunPhase = 1;
  private waveEvent: WaveEvent | null = null;
  private baseStage: BaseStage | null = null;
  private baseY = 0;
  private hud!: Hud;
  private typing!: TypingInput;
  private feedback!: Feedback;
  private endScreen: EndScreen | null = null;
  private pauseScreen: PauseScreen | null = null;
  private waitingForStart = false;
  private skipIntro = false;

  /** Обучение на реальном поле: медленные монстры по сценарию. */
  private training = false;
  private trainingStepIndex = 0;
  private trainingRemaining = 0;
  private trainingFinished = false;
  private trainingHint: Phaser.GameObjects.Container | null = null;

  constructor() {
    super('GameScene');
  }

  // ── Жизненный цикл сцены ──────────────────────────────────────────

  /**
   * Phaser вызывает init() перед каждым запуском сцены — и при первом
   * старте из меню, и при рестарте. Инициализаторы полей конструктора
   * повторно не отрабатывают, поэтому состояние партии сбрасываем здесь.
   */
  init(data?: {
    skipIntro?: boolean;
    training?: boolean;
    runId?: string;
    source?: 'menu' | 'restart';
  }): void {
    this.monsters = [];
    this.lives = START_LIVES;
    this.gameOver = false;
    this.paused = false;
    this.pausedAt = 0;
    this.skipIntro = data?.skipIntro === true;
    this.training = data?.training === true;
    this.runId = data?.runId ?? '';
    this.startSource = data?.source === 'restart' ? 'restart' : 'menu';
    this.tutorialSource = data?.training === true ? 'menu' : 'first';
    this.trainingStartedAt = 0;
    this.offeredBonusIds = [];
    this.runAbandonTracked = false;
    this.trainingStepIndex = 0;
    this.trainingRemaining = 0;
    this.trainingFinished = false;
    this.trainingHint = null;
    this.waitingForStart = false;
    this.scoreKeeper.reset();
    this.kills = 0;
    this.trapsTriggered = 0;
    this.baseDangerActive = false;
    this.bonusScreen = null;
    this.waitingForBonus = false;
    this.baseShieldCharges = 0;
    this.bonusLevels = createDefenseBonusLevels();
    this.bossSpawned = false;
    this.bossKills = 0;
    this.runStartedAt = 0;
    this.phase = 1;
    this.waveEvent = null;
    this.baseStage = null;
    this.baseY = 0;
    this.endScreen = null;
    this.pauseScreen = null;
  }

  create(): void {
    applyCanvasTheme(this);
    this.hud = new Hud(this, {
      onPause: () => this.togglePause(),
      onHome: () => this.goToMenu(),
    });
    this.feedback = new Feedback(this);
    this.typing = new TypingInput(this, { allowSpace: true });
    this.typing.onChange = () => this.refreshAllWords();
    this.baseY =
      this.scale.height > this.scale.width
        ? this.scale.height - 200
        : this.scale.height - 120;
    this.baseStage = createBase(this, this.baseY);
    this.updateBaseVisual();
    this.setupInput();
    focusMobileKeyboard();
    const onPageHide = () => this.trackAbandonment('pagehide');
    window.addEventListener('pagehide', onPageHide);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      window.removeEventListener('pagehide', onPageHide);
    });
    if (this.skipIntro) {
      this.startGame();
    } else if (this.training || !hasSeenTutorial()) {
      this.startTraining();
    } else {
      this.startGame();
    }
  }

  private setupInput(): void {
    if (!this.input.keyboard) {
      throw new Error('Keyboard input is unavailable.');
    }
    this.input.keyboard.on('keydown', (event: KeyboardEvent) => this.onKeyDown(event));
  }

  update(_time: number, delta: number): void {
    if (this.gameOver || this.paused || this.waitingForStart || this.waitingForBonus) return;
    if (this.training) {
      this.stepMonsters(delta);
      return;
    }
    if (this.waveRunner.tick(delta, this.monsters.length, this.spawnPace())) {
      this.spawnMonster();
      if (this.canSpawnExtra() && this.waveEvent?.kind === 'siege' && Math.random() < 0.25) {
        this.spawnMonster();
      } else if (this.canSpawnExtra() && this.waveRunner.wave >= 3 && Math.random() < 0.05) {
        this.spawnMonster();
      }
    }
    this.stepMonsters(delta);
  }

  /** Подсвечивает базу, когда жизней осталось мало. */
  private updateBaseVisual(): void {
    if (!this.baseStage) return;
    const danger = this.lives <= 1;
    this.baseStage.line.setFillStyle(
      danger ? SHAPE_COLORS.trapTint : SHAPE_COLORS.line,
      1,
    );
    this.baseStage.label.setColor(danger ? TEXT_COLORS.danger : TEXT_COLORS.onField);
  }

  /** Адаптивный темп: при потере жизней поле не давит так сильно. */
  private spawnPace(): number {
    const base = this.lives <= 1
      ? 0.65
      : this.lives <= 2
        ? 0.85
        : this.lives >= MAX_LIVES && this.scoreKeeper.combo >= 5
          ? 1.1
          : 1;
    return this.phase === 2 ? base * PHASE_2_SPAWN_PACE : base;
  }

  private canSpawnExtra(): boolean {
    return (
      this.monsters.length < this.waveRunner.config.maxConcurrent &&
      this.waveRunner.spawned < this.waveRunner.config.totalMonsters
    );
  }

  // ── Обучение на поле ──────────────────────────────────────────────

  private startTraining(): void {
    this.training = true;
    this.waitingForStart = false;
    this.trainingStepIndex = 0;
    this.trainingFinished = false;
    this.runStartedAt = 0;
    this.runId = createRunId();
    this.trainingStartedAt = this.time.now;
    track('tutorial_started', { run_id: this.runId, source: this.tutorialSource });
    this.spawnTrainingStep();
  }

  private spawnTrainingStep(): void {
    if (!this.training || this.trainingFinished) return;
    if (this.trainingStepIndex >= TRAINING_STEPS.length) {
      this.showTrainingAbilityChoice();
      return;
    }

    const step = TRAINING_STEPS[this.trainingStepIndex];
    const count = step.count ?? 1;
    this.trainingRemaining = count;
    this.typing.clear();
    this.showTrainingHint(step.title, step.instruction);

    const config = {
      ...getWaveConfig(1),
      totalMonsters: count,
      maxConcurrent: count,
      minWordLen: 3,
      maxWordLen: 4,
      trapChance: 0,
      specialChance: 0,
      speed: TRAINING_MONSTER_SPEED,
    };
    const spawnY = this.trainingSpawnY();
    const speed = step.kind === 'trap'
      ? TRAINING_TRAP_SPEED
      : step.speed ?? TRAINING_MONSTER_SPEED;
    const { width } = this.scale;
    const placeMonster = (monster: Monster, index: number, total: number): void => {
      monster.speed = speed;
      monster.y = spawnY;
      monster.container.y = spawnY;
      if (total > 1) {
        const x = width * (0.32 + (0.36 * index) / (total - 1));
        monster.x = x;
        monster.targetX = x;
        monster.container.x = x;
      }
    };

    if (step.kind === 'shield') {
      const target = createMonster(this, config, this.monsters, 'normal');
      const shield = createMonster(this, config, [...this.monsters, target], 'shield');
      placeMonster(target, 0, 2);
      placeMonster(shield, 1, 2);
      attachShield(shield, [target]);
      this.monsters.push(target, shield);
    } else {
      for (let i = 0; i < count; i += 1) {
        const monster = createMonster(this, config, this.monsters, step.kind);
        placeMonster(monster, i, count);
        if (monster.kind === 'bomb') {
          this.feedback.bombWarning(monster.x, monster.y, BOMB_RADIUS);
        }
        this.monsters.push(monster);
      }
    }
    this.hud.update(this.takeSnapshot());
  }

  private trainingSpawnY(): number {
    return this.scale.height > this.scale.width ? 300 : 230;
  }

  private showTrainingHint(title: string, instruction: string): void {
    this.trainingHint?.destroy();
    const { width, height } = this.scale;
    const portrait = height > width;
    const centerX = width / 2;
    const panelWidth = Math.min(width - 40, 680);
    const y = portrait ? 190 : 140;

    const container = this.add.container(0, 0).setDepth(24);
    // Тёмная деревянная панель и светлый текст читаются в обеих темах.
    const background = this.add
      .rectangle(centerX, y, panelWidth, portrait ? 92 : 78, 0x4a2f18, 0.96)
      .setStrokeStyle(2, 0xc9a15c);
    const header = this.add
      .text(
        centerX - panelWidth / 2 + 18,
        y - (portrait ? 30 : 24),
        `ОБУЧЕНИЕ ${this.trainingStepIndex + 1}/${TRAINING_STEPS.length} · ${title}`,
        uiText(portrait ? '14px' : '15px', '#ffe9b8', true),
      )
      .setOrigin(0, 0.5);
    const text = this.add
      .text(
        centerX,
        y + (portrait ? 14 : 10),
        instruction,
        uiText(portrait ? '15px' : '16px', '#fff8dc'),
      )
      .setOrigin(0.5)
      .setAlign('center')
      .setWordWrapWidth(panelWidth - 36);
    const skip = this.add
      .text(
        centerX + panelWidth / 2 - 16,
        y - (portrait ? 30 : 24),
        'Пропустить →',
        uiText('13px', '#f5c542', true),
      )
      .setOrigin(1, 0.5)
      .setInteractive({ useHandCursor: true });
    skip.on('pointerdown', () => this.skipTraining());

    container.add([background, header, text, skip]);
    this.trainingHint = container;
  }

  private advanceTraining(): void {
    if (!this.training || this.trainingFinished) return;
    this.trainingRemaining = Math.max(0, this.trainingRemaining - 1);
    if (this.trainingRemaining > 0) return;

    this.trainingStepIndex += 1;
    if (this.trainingStepIndex >= TRAINING_STEPS.length) {
      this.showTrainingAbilityChoice();
      return;
    }
    this.time.delayedCall(450, () => {
      if (this.training && !this.trainingFinished) this.spawnTrainingStep();
    });
  }

  /** Интерактивный выбор способности: показывает все четыре с описанием эффекта. */
  private showTrainingAbilityChoice(): void {
    if (!this.training || this.trainingFinished) return;
    this.typing.clear();
    this.trainingHint?.destroy();
    this.trainingHint = null;
    this.waitingForBonus = true;

    const options = getAllDefenseBonuses(this.bonusLevels);
    this.bonusScreen = new BonusScreen(this, 2, options, (bonus) => {
      this.bonusLevels[bonus.kind] = 1;
      this.closeBonus();
      this.showTrainingFinale(bonus.title);
    });
  }

  private showTrainingFinale(chosenTitle: string): void {
    if (!this.training || this.trainingFinished) return;
    this.trainingFinished = true;
    this.waitingForStart = true;
    this.typing.clear();
    this.trainingHint?.destroy();
    this.trainingHint = null;

    const { width, height } = this.scale;
    const portrait = height > width;
    const centerX = width / 2;
    const centerY = height / 2;

    this.add
      .rectangle(centerX, centerY, width, height, SHAPE_COLORS.overlay, 0.92)
      .setDepth(45)
      .setInteractive();
    this.add
      .text(
        centerX,
        centerY - (portrait ? 140 : 100),
        'Обучение пройдено',
        uiText(portrait ? '30px' : '38px', TEXT_COLORS.accent, true),
      )
      .setOrigin(0.5)
      .setDepth(46);
    this.add
      .text(
        centerX,
        centerY - (portrait ? 50 : 20),
        `Ты выбрал способность «${chosenTitle}».\n` +
          'В забеге способности предлагаются после каждой 2-й волны,\n' +
          'а повторный выбор усиливает их до 5 уровня.',
        uiText(portrait ? '16px' : '18px', TEXT_COLORS.primary),
      )
      .setOrigin(0.5)
      .setAlign('center')
      .setDepth(46);

    const button = createButton(this, centerX, centerY + (portrait ? 130 : 90), {
      label: '▶ В бой',
      width: 240,
      height: 56,
      onPress: () => this.finishTraining(false),
    });
    button.setDepth(47);
  }

  private skipTraining(): void {
    this.finishTraining(true);
  }

  private finishTraining(skipped: boolean): void {
    const elapsedSec = this.trainingStartedAt > 0
      ? Math.max(0, Math.round((this.time.now - this.trainingStartedAt) / 1000))
      : 0;
    track('tutorial_finished', { run_id: this.runId, skipped, elapsed_sec: elapsedSec });
    markTutorialSeen();
    this.training = false;
    this.trainingFinished = false;
    this.waitingForStart = false;
    this.scene.restart({ skipIntro: true, runId: this.runId });
  }

  /** Запускает первую волну обычного забега. */
  private startGame(): void {
    this.waitingForStart = false;
    this.runStartedAt = this.time.now;
    const source = this.startSource === 'restart' ? 'restart' : this.runId ? 'tutorial' : 'menu';
    if (!this.runId) this.runId = createRunId();
    track('game_start', { run_id: this.runId, source });
    this.startWave(1);
  }

  /** Событие брошенного забега: выход в меню или закрытие вкладки. */
  private trackAbandonment(reason: 'home' | 'pagehide'): void {
    if (this.training || this.gameOver || this.runStartedAt <= 0) return;
    if (this.runAbandonTracked) return;
    this.runAbandonTracked = true;
    track('run_abandoned', {
      run_id: this.runId,
      score: this.scoreKeeper.score,
      wave: this.waveRunner.wave,
      phase: this.phase,
      duration_sec: this.elapsedSeconds(),
      reason,
    });
  }

  private elapsedSeconds(): number {
    if (this.runStartedAt <= 0) return 0;
    return Math.max(0, Math.round((this.time.now - this.runStartedAt) / 1000));
  }

  // ── Пауза ─────────────────────────────────────────────────────────

  private shieldCapacity(): number {
    const level = this.bonusLevels.engineer;
    if (level >= 5) return ENGINEER_SHIELD_MAX;
    if (level >= 3) return 2;
    if (level >= 1) return 1;
    return 0;
  }

  private refillShields(animate: boolean): void {
    const capacity = this.shieldCapacity();
    if (capacity <= 0) return;
    const gained = capacity - this.baseShieldCharges;
    this.baseShieldCharges = capacity;
    if (animate && gained > 0) {
      this.feedback.shieldRefresh();
      this.hud.update(this.takeSnapshot());
    }
  }

  private bombRadius(): number {
    return BOMB_RADIUS * (1 + BOMB_RADIUS_PER_LEVEL * this.bonusLevels.bombardier);
  }

  private togglePause(): void {
    if (this.gameOver || this.waitingForStart || this.waitingForBonus) return;
    if (this.paused) {
      this.resume();
    } else {
      this.pause();
    }
  }

  private pause(): void {
    this.paused = true;
    this.pausedAt = this.time.now;
    this.pauseScreen = new PauseScreen(this, () => this.resume());
    playPause();
  }

  private resume(): void {
    if (!this.paused) return;

    // Игровое время шло и во время паузы, поэтому сдвигаем момент начала
    // набора и старт забега, чтобы отдых не съедал бонус за скорость слова
    // и не попадал в итоговое время партии.
    const pausedDuration = this.time.now - this.pausedAt;
    shiftTypingStartedAt(this.monsters, pausedDuration);
    if (this.runStartedAt > 0) {
      this.runStartedAt += pausedDuration;
    }
    this.closePause();
    playResume();
  }

  /** Снимает флаг и экран паузы, время набора не трогает. */
  private closePause(): void {
    this.paused = false;
    this.pauseScreen?.destroy();
    this.pauseScreen = null;
  }

  // ── Ввод ──────────────────────────────────────────────────────────

  private onKeyDown(event: KeyboardEvent): void {
    if (this.gameOver || this.waitingForStart || this.waitingForBonus) return;

    const action = this.typing.readAction(event);
    if (!action) return;

    if (action.kind === 'pause') {
      this.togglePause();
      return;
    }

    // На паузе набор слова недоступен; Esc на экране паузы её снимает.
    if (this.paused) return;

    if (action.kind === 'backspace') {
      this.typing.setValue(this.typing.value.slice(0, -1));
      return;
    }
    if (action.kind === 'clear') {
      this.typing.clear();
      return;
    }

    const attempt = this.typing.value + action.char;
    const trap = findByPrefix(this.monsters, attempt, true);
    const normal = findByPrefix(this.monsters, attempt, false);

    if (trap && !normal) {
      if (attempt === trap.word) {
        this.triggerTrap(trap);
        return;
      }
      // Обманка набрана не целиком — даём допечатать, жизнь минусуется только за полное слово.
      this.typing.setValue(attempt);
      return;
    }

    if (normal) {
      this.typing.setValue(attempt);
      if (normal.firstTypedAt === null) normal.firstTypedAt = this.time.now;

      if (attempt === normal.word) {
        // Щит не даёт убить прикрываемого: набираем, но не засчитываем.
        if (isShielded(normal)) {
          this.blockedByShield(normal);
        } else if (normal.kind === 'boss') {
          this.damageBoss(normal);
        } else {
          this.killMonster(normal, false);
        }
      }
      return;
    }

    this.wrongLetter();
  }

  // ── Монстры ───────────────────────────────────────────────────────

  private spawnMonster(): void {
    const bossWave =
      this.waveRunner.wave % BOSS_EVERY_WAVES === 0 && !this.bossSpawned;
    const event = this.waveEvent;
    const spawnConfig = {
      ...this.waveRunner.config,
      trapChance: event?.kind === 'silence' ? 0 : this.waveRunner.config.trapChance,
    };
    const forcedKind = bossWave
      ? 'boss'
      : event?.kind === 'fog' && Math.random() < 0.35
        ? 'ghost'
        : undefined;
    const monster = createMonster(
      this,
      spawnConfig,
      this.monsters,
      forcedKind,
    );

    if (monster.kind === 'boss') {
      this.bossSpawned = true;
      this.cameras.main.flash(180, 120, 30, 30);
      playTrapWarning();
    } else if (monster.kind === 'shield') {
      if (!attachShield(monster, this.monsters)) {
        demoteShield(monster);
      }
    } else if (monster.kind === 'bomb') {
      this.feedback.bombWarning(monster.x, monster.y, this.bombRadius());
    }

    const phaseSpeed = this.phase === 2 ? PHASE_2_SPEED_MULT : 1;
    monster.speed *= phaseSpeed * (this.waveEvent?.kind === 'rush' ? 1.1 : 1);
    this.monsters.push(monster);
    this.waveRunner.onSpawned();
  }

  private stepMonsters(delta: number): void {
    const reached: Monster[] = [];
    for (const m of this.monsters) {
      stepMonster(m, delta, this.baseY, this.monsters);
      if (m.y >= this.baseY) reached.push(m);
    }
    for (const m of reached) this.monsterReachedBase(m);
    if (!this.training) this.updateBaseDanger();
  }

  private updateBaseDanger(): void {
    const danger = this.monsters.some(
      (monster) => !monster.isTrap && monster.y >= this.baseY - BASE_DANGER_DISTANCE,
    );
    if (danger === this.baseDangerActive) return;

    this.baseDangerActive = danger;
    this.feedback.setBaseDanger(danger);
    if (danger) playTrapWarning();
  }

  /**
   * Уничтожает монстра.
   * @param chained true — монстра снял чужой взрыв (цепь не запускаем).
   */
  private killMonster(monster: Monster, chained: boolean): void {
    const award = chained
      ? this.scoreKeeper.awardChainKill(
          1 + BOMB_RADIUS_PER_LEVEL * this.bonusLevels.bombardier,
        )
      : this.scoreKeeper.awardWord(
          this.time.now,
          monster.firstTypedAt,
          monster.kind === 'boss' ? BOSS_BONUS_SCORE : 0,
        );

    if (monster.kind === 'boss') {
      this.bossKills += 1;
      if (!award.lifeBonus && this.lives < MAX_LIVES) {
        this.gainLife();
        playHeal();
      }
    }
    if (monster.kind === 'boss' || award.comboBonus > 0) {
      this.cameras.main.shake(90, 0.0025);
    }
    this.showAward(monster, award, chained);
    this.applyKillEffect(monster, award);
    this.kills += 1;
    if (!chained) {
      this.typing.clear();
      this.applyChainReaction(monster);
    }
    this.removeMonster(monster);

    if (monster.kind === 'bomb' && !chained) {
      this.detonate(monster);
    }
    if (this.training) {
      this.advanceTraining();
    }
  }

  /** Пассивная цепная реакция: срезает буквы у ближайшей цели. */
  private applyChainReaction(source: Monster): void {
    const level = this.bonusLevels.chain;
    if (level <= 0) return;

    const target = this.monsters
      .filter(
        (monster) =>
          monster !== source &&
          !monster.isTrap &&
          monster.kind !== 'boss' &&
          !isShielded(monster),
      )
      .sort(
        (a, b) =>
          Phaser.Math.Distance.Between(source.x, source.y, a.x, a.y) -
          Phaser.Math.Distance.Between(source.x, source.y, b.x, b.y),
      )[0];

    if (!target) return;

    const removeCount = Math.min(level, target.word.length);
    if (removeCount <= 0) return;

    target.word = target.word.slice(removeCount);
    target.label =
      target.kind === 'anagram'
        ? target.label.slice(0, Math.max(0, target.label.length - removeCount))
        : target.label.slice(removeCount);

    this.feedback.floatingText(
      target.x,
      target.y,
      `Цепь: −${removeCount}`,
      TEXT_COLORS.accent,
    );

    if (target.word.length === 0) {
      this.killMonster(target, true);
      return;
    }

    refreshWord(target, this.typing.value);
  }

  /**
   * Босс умирает не с первого слова: каждая фаза — отдельное слово.
   * Первые фазы дают очки, финальная — обычную награду и бонус босса.
   */
  private damageBoss(monster: Monster): void {
    monster.bossHp -= 1;
    this.typing.clear();
    this.cameras.main.shake(50, 0.0018);

    if (monster.bossHp <= 0) {
      this.killMonster(monster, false);
      return;
    }

    const award = this.scoreKeeper.awardWord(this.time.now, monster.firstTypedAt);
    this.showAward(monster, award, false);

    monster.bossPhase += 1;
    monster.word = monster.bossWords[monster.bossPhase] ?? monster.word;
    monster.label = monster.word;
    monster.firstTypedAt = null;
    refreshWord(monster, '');
    monster.bossHpBar?.setScale(monster.bossHp / monster.bossMaxHp, 1);

    this.feedback.floatingText(
      monster.x,
      monster.y - 20,
      `Босс: ${monster.bossHp}/${monster.bossMaxHp}`,
      TEXT_COLORS.accent,
    );
  }

  /** Начисленные очки + отдельная строка за комбо/лечение. */
  private showAward(monster: Monster, award: WordAward, chained: boolean): void {
    const parts = [`+${award.points}`];
    if (award.comboBonus > 0) parts.push(`комбо +${award.comboBonus}`);
    if (award.lifeBonus) parts.push('серия: +1 жизнь');

    this.feedback.floatingText(
      monster.x,
      monster.y,
      parts.join('  '),
      chained ? TEXT_COLORS.muted : TEXT_COLORS.success,
    );
    this.typing.pulseSuccess();
    playKill();
    if (award.comboBonus > 0) playCombo();
  }

  /** Эффект от смерти конкретного типа. */
  private applyKillEffect(monster: Monster, award: WordAward): void {
    if (monster.kind === 'healer') {
      this.gainLife();
      playHeal();
    } else if (award.lifeBonus) {
      this.gainLife();
      playHeal();
    }
  }

  /** Взрыв бомбы: снимает всех живых целей в радиусе, кроме обманок. */
  private detonate(bomb: Monster): void {
    const radius = this.bombRadius();
    const caught = this.monsters.filter(
      (m) =>
        !m.isTrap &&
        m.kind !== 'bomb' &&
        m.kind !== 'boss' &&
        Phaser.Math.Distance.Between(bomb.x, bomb.y, m.x, m.y) <= radius,
    );

    this.feedback.explosion(bomb.x, bomb.y, radius);
    playExplosion();

    for (const target of caught) {
      // Взрыв не пробивает щит — прикрываемый уходит под защиту.
      if (isShielded(target)) continue;
      this.killMonster(target, true);
    }
  }

  /** Возврат жизни: лечебный монстр или серия из 5 точных убийств. */
  private gainLife(): void {
    if (this.lives >= MAX_LIVES) {
      this.feedback.floatingText(
        this.scale.width / 2,
        this.baseY - 60,
        'Жизней уже максимум',
        TEXT_COLORS.muted,
      );
      return;
    }
    this.lives += 1;
    this.updateBaseVisual();
    this.feedback.healFlash();
    this.hud.update(this.takeSnapshot());
  }

  /** Слово набрано, но монстра прикрывает щит — набор сгорает, серия целая. */
  private blockedByShield(monster: Monster): void {
    this.typing.clear();
    this.feedback.shieldFlash();
    playShieldBlock();
    this.feedback.floatingText(monster.x, monster.y, 'Щит держит!', TEXT_COLORS.accent);
  }

  private triggerTrap(monster: Monster): void {
    if (this.training) {
      this.typing.clear();
      this.feedback.dangerFlash();
      playTypo();
      this.feedback.floatingText(monster.x, monster.y, 'Это обманка! Не печатай.', TEXT_COLORS.danger);
      return;
    }

    this.trapsTriggered += 1;
    this.scoreKeeper.breakCombo();
    this.typing.clear();
    this.feedback.dangerFlash();
    playDamage();
    this.feedback.floatingText(monster.x, monster.y, 'Обманка! −1 жизнь', TEXT_COLORS.danger);
    this.lives -= 1;
    this.updateBaseVisual();
    this.removeMonster(monster);
    if (this.lives <= 0) {
      this.endGame('lose');
    }
  }

  private wrongLetter(): void {
    this.scoreKeeper.breakCombo();
    this.typing.clear();
    this.feedback.errorFlash();
    playTypo();
  }

  private monsterReachedBase(monster: Monster): void {
    if (matchesTyped(monster, this.typing.value)) {
      this.typing.clear();
    }

    if (this.training) {
      if (monster.isTrap) {
        this.feedback.floatingText(monster.x, this.baseY - 20, 'Обманка прошла — так и надо', TEXT_COLORS.success);
        this.removeMonster(monster);
        this.advanceTraining();
        return;
      }
      // В обучении монстр не отнимает жизнь, а возвращается наверх:
      // игрок повторяет попытку, пока не наберёт слово правильно.
      monster.y = this.trainingSpawnY();
      monster.container.y = monster.y;
      this.typing.clear();
      this.feedback.floatingText(monster.x, this.baseY - 30, 'Не успел — попробуй ещё раз', TEXT_COLORS.danger);
      return;
    }

    if (monster.isTrap) {
      this.feedback.floatingText(monster.x, this.baseY - 20, 'Обманка прошла', TEXT_COLORS.muted);
      this.removeMonster(monster);
      return;
    }

    // Заряд щита базы поглощает один прорыв и не отнимает жизнь.
    if (this.baseShieldCharges > 0) {
      this.baseShieldCharges -= 1;
      this.scoreKeeper.breakCombo();
      this.feedback.shieldFlash();
      playShieldBlock();
      this.feedback.floatingText(monster.x, this.baseY - 20, 'Щит базы выдержал', TEXT_COLORS.accent);
      this.removeMonster(monster);
      return;
    }

    this.scoreKeeper.breakCombo();
    this.lives -= 1;
    this.updateBaseVisual();
    this.feedback.dangerFlash();
    playDamage();
    this.feedback.floatingText(monster.x, this.baseY - 20, '−1 жизнь', TEXT_COLORS.danger);
    this.removeMonster(monster);

    if (this.lives <= 0) {
      this.endGame('lose');
    }
  }

  private removeMonster(monster: Monster): void {
    // Погиб щит — сосед снова уязвим. Погиб прикрываемый — щит теряет цель.
    if (monster.protectedMonster) releaseShield(monster);
    else detachProtectedTarget(monster);

    this.monsters = this.monsters.filter(m => m !== monster);
    destroyMonster(monster);
    this.waveRunner.onResolved();
    this.hud.update(this.takeSnapshot());
    this.checkWaveEnd();
  }

  // ── Волны ─────────────────────────────────────────────────────────

  private startWave(wave: number): void {
    this.waveRunner.start(wave);
    this.waveEvent = getWaveEvent(wave);
    const phase = getPhase(wave);
    const phaseChanged = phase !== this.phase;
    this.phase = phase;
    if (wave % BOSS_EVERY_WAVES === 0) {
      // Босс-волна: только босс и несколько миньонов, без длинного потока.
      this.waveRunner.config.totalMonsters = BOSS_WAVE_MINIONS + 1;
      this.waveRunner.config.maxConcurrent = Math.max(
        this.waveRunner.config.maxConcurrent,
        BOSS_WAVE_MINIONS + 1,
      );
    }
    if (this.bonusLevels.engineer > 0 && wave % 3 === 0) {
      this.refillShields(true);
    }
    this.typing.clear();
    this.baseDangerActive = false;
    this.bossSpawned = false;
    this.feedback.setBaseDanger(false);
    this.hud.update(this.takeSnapshot());
    const bossLabel = wave % BOSS_EVERY_WAVES === 0 ? ' · БОСС' : '';
    if (phaseChanged) {
      // На волне перехода показываем только баннер фазы, иначе он
      // накладывается на баннер волны и босса.
      this.feedback.phaseBanner(`ФАЗА 2 · ВОЛНА ${wave}${bossLabel}`);
      playEvent();
      if (phase === 2) {
        track('phase_2_reached', {
          run_id: this.runId,
          wave,
          score: this.scoreKeeper.score,
          elapsed_sec: this.elapsedSeconds(),
        });
      }
    } else if (this.waveEvent) {
      this.feedback.eventBanner(this.waveEvent.title, this.waveEvent.description);
      playEvent();
    } else {
      this.feedback.waveBanner(`Волна ${wave}${bossLabel}`);
      playWaveStart();
    }
  }

  /** Полный сброс партии: вызывается кнопкой «Ещё» на экране итогов. */
  private resetAndRestart(): void {
    track('restart', {
      run_id: this.runId,
      score: this.scoreKeeper.score,
      wave: this.waveRunner.wave,
      phase: this.phase,
    });
    this.scene.restart({ skipIntro: true, source: 'restart' });
  }

  /** Возврат в главное меню кнопкой «Домой» на HUD. */
  private goToMenu(): void {
    this.trackAbandonment('home');
    this.scene.start('MenuScene');
  }

  /**
   * Волны бесконечны: игра заканчивается только когда кончатся жизни.
   * Каждая следующая волна чуть плотнее предыдущей.
   */
  private checkWaveEnd(): void {
    if (this.training) return;
    if (this.gameOver || this.waitingForBonus) return;
    if (this.lives <= 0) return;
    if (!this.waveRunner.isFinished(this.monsters.length)) return;

    const finishedWave = this.waveRunner.wave;
    if (finishedWave % BONUS_INTERVAL_WAVES === 0) {
      this.showBonusChoice(finishedWave);
      return;
    }

    this.startWave(finishedWave + 1);
  }

  // ── Бонусы за волны ───────────────────────────────────────────────

  private showBonusChoice(wave: number): void {
    const options = pickDefenseBonuses(this.bonusLevels);
    if (options.length === 0) {
      this.startWave(wave + 1);
      return;
    }

    this.waitingForBonus = true;
    this.offeredBonusIds = options.map((bonus) => bonus.kind);
    this.typing.clear();
    this.baseDangerActive = false;
    this.feedback.setBaseDanger(false);
    this.bonusScreen = new BonusScreen(this, wave, options, (bonus) => this.chooseBonus(bonus));
  }

  private chooseBonus(bonus: DefenseBonus): void {
    const nextLevel = Math.min(
      this.bonusLevels[bonus.kind] + 1,
      MAX_BONUS_LEVEL,
    );
    this.bonusLevels[bonus.kind] = nextLevel;
    track('upgrade_selected', {
      run_id: this.runId,
      upgrade_id: bonus.kind,
      level: nextLevel,
      offered_ids: this.offeredBonusIds.join(','),
      wave: this.waveRunner.wave,
      phase: this.phase,
      score: this.scoreKeeper.score,
    });
    this.closeBonus();
    this.applyDefenseBonus(bonus.kind, nextLevel);
    this.startWave(this.waveRunner.wave + 1);
  }

  private closeBonus(): void {
    this.bonusScreen?.destroy();
    this.bonusScreen = null;
    this.waitingForBonus = false;
  }

  private applyDefenseBonus(kind: DefenseBonus['kind'], level: number): void {
    const centerX = this.scale.width / 2;
    switch (kind) {
      case 'chain':
        this.feedback.floatingText(
          centerX,
          this.baseY - 100,
          `Цепная реакция: ур. ${level}`,
          TEXT_COLORS.accent,
        );
        break;
      case 'engineer':
        this.refillShields(true);
        this.feedback.floatingText(
          centerX,
          this.baseY - 100,
          `Инженер базы: ур. ${level}`,
          TEXT_COLORS.accent,
        );
        break;
      case 'bombardier':
        this.feedback.floatingText(
          centerX,
          this.baseY - 100,
          `Бомбардир: ур. ${level}`,
          TEXT_COLORS.accent,
        );
        break;
      case 'comboMaster':
        this.scoreKeeper.setComboMasterLevel(level);
        this.feedback.floatingText(
          centerX,
          this.baseY - 100,
          `Комбо-мастер: ур. ${level}`,
          TEXT_COLORS.accent,
        );
        break;
    }

    this.hud.update(this.takeSnapshot());
  }

  // ── Конец игры ────────────────────────────────────────────────────

  private endGame(reason: EndReason): void {
    if (this.gameOver) return;
    this.gameOver = true;
    this.closePause();
    this.closeBonus();
    const timeMs = Math.max(0, this.time.now - this.runStartedAt);
    track('game_over', {
      run_id: this.runId,
      score: this.scoreKeeper.score,
      wave: this.waveRunner.wave,
      phase: this.phase,
      kills: this.kills,
      duration_sec: Math.round(timeMs / 1000),
      outcome: 'defeat',
    });
    const runSummary = {
      kills: this.kills,
      wave: this.waveRunner.wave,
      bestCombo: this.scoreKeeper.bestCombo,
      bossKills: this.bossKills,
      trapsTriggered: this.trapsTriggered,
      timeMs,
    };
    recordDefenseRun(runSummary);
    const dailyCompleted = recordDailyRun(runSummary);
    const nextAchievement = getNextAchievement();
    const dailyGoal = getDailyChallenge();
    rememberBestScore(this.scoreKeeper.score);
    playDefeat();
    this.endScreen = new EndScreen(this, {
      reason,
      score: this.scoreKeeper.score,
      wave: this.waveRunner.wave,
      kills: this.kills,
      bestCombo: this.scoreKeeper.bestCombo,
      trapsTriggered: this.trapsTriggered,
      bossKills: this.bossKills,
      bestScore: getBestScore(),
      timeMs,
      nextGoal: nextAchievement
        ? `${nextAchievement.title} — ${nextAchievement.description}`
        : 'все достижения открыты',
      dailyGoal: dailyGoal.title,
      dailyCompleted,
      onRestart: () => this.resetAndRestart(),
      onHome: () => this.goToMenu(),
    });
  }

  // ── Вспомогательные ───────────────────────────────────────────────

  private refreshAllWords(): void {
    const typed = this.typing.value;
    for (const m of this.monsters) refreshWord(m, typed);
  }

  /** Дополнительные данные HUD. */
  private takeSnapshot(): HudSnapshot {
    return {
      wave: this.waveRunner.wave,
      remaining: this.waveRunner.remaining(),
      lives: this.lives,
      maxLives: MAX_LIVES,
      combo: this.scoreKeeper.combo,
      healStreak: this.scoreKeeper.healStreak,
      score: this.scoreKeeper.score,
      baseShield: this.baseShieldCharges,
      scoreMultiplier: this.scoreKeeper.scoreMultiplier,
      event: this.waveEvent
        ? `Событие: ${this.waveEvent.title}`
        : 'Событие: обычная волна',
      abilityLevels: { ...this.bonusLevels },
    };
  }
}
