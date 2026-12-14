/**
 * Модель монстра: создание визуала, движение, подсветка слова, уничтожение.
 *
 * Типы (kind):
 *  normal    — обычная цель
 *  trap      — обманка, печатать нельзя
 *  anagram   — слово показывают как есть, печатать надо задом наперёд
 *  composite — «огонь лёд», два слова подряд через пробел
 *  jumper    — периодически смещается по горизонтали
 *  ghost     — на время становится полупрозрачным, слово видно плохо
 *  bomb      — при убийстве взрывается и снимает соседей по радиусу
 *  shield    — прикрывает соседа, пока жив
 *  healer    — при убийстве возвращает жизнь
 */
import Phaser from 'phaser';
import {
  MONSTER_SPAWN_Y,
  fallSpeedFor,
  type WaveConfig,
  commonSpecialChance,
  rareSpecialChance,
  BOSS_PHASE_COUNT,
  BOSS_SPEED_FACTOR,
  BOSS_WORD_MAX_LEN,
  BOSS_WORD_MIN_LEN,
} from './gameConfig';
import { randomComposite, randomWord, reverseWord } from './words';
import { SHAPE_COLORS, TEXT_COLORS, uiText } from './theme';

export type MonsterKind =
  | 'normal'
  | 'trap'
  | 'anagram'
  | 'composite'
  | 'jumper'
  | 'ghost'
  | 'bomb'
  | 'shield'
  | 'healer'
  | 'boss';

export interface MonsterAvatar {
  container: Phaser.GameObjects.Container;
  setKind: (kind: MonsterKind) => void;
}

const MONSTER_APPEARANCE: Record<MonsterKind, { body: number; border: number }> = {
  normal: { body: 0x6f9f3f, border: 0x35521e },
  trap: { body: 0xb83b2f, border: 0x6b1f16 },
  anagram: { body: 0x8c6bc4, border: 0x4b327a },
  composite: { body: 0xc49a3a, border: 0x6b4f17 },
  jumper: { body: 0x6fae3a, border: 0x35521e },
  ghost: { body: 0xaebbd0, border: 0x5b6b80 },
  bomb: { body: 0x3a3a3a, border: 0xc47a1e },
  shield: { body: 0x4b8fb8, border: 0x1f4d6b },
  healer: { body: 0xd77a9a, border: 0x7a2e4a },
  boss: { body: 0x7a2e2a, border: 0x3d1512 },
};

/** Рисует монстра из простых фигур — без эмодзи и внешних ассетов. */
function createMonsterAvatar(scene: Phaser.Scene, initialKind: MonsterKind): MonsterAvatar {
  const container = scene.add.container(0, 0);
  const shadow = scene.add.ellipse(0, 25, 42, 12, 0x1f2a12, 0.28);
  const graphics = scene.add.graphics();
  container.add([shadow, graphics]);

  const setKind = (kind: MonsterKind): void => {
    const appearance = MONSTER_APPEARANCE[kind];
    graphics.clear();
    graphics.fillStyle(appearance.body, 1);
    graphics.lineStyle(2, appearance.border, 1);

    switch (kind) {
      case 'trap': {
        graphics.beginPath();
        graphics.moveTo(0, -24);
        graphics.lineTo(24, 0);
        graphics.lineTo(0, 24);
        graphics.lineTo(-24, 0);
        graphics.closePath();
        graphics.fillPath();
        graphics.strokePath();
        break;
      }
      case 'composite': {
        graphics.fillCircle(-9, 0, 16);
        graphics.strokeCircle(-9, 0, 16);
        graphics.fillCircle(9, 0, 16);
        graphics.strokeCircle(9, 0, 16);
        break;
      }
      case 'jumper': {
        graphics.fillCircle(0, 2, 18);
        graphics.strokeCircle(0, 2, 18);
        graphics.beginPath();
        graphics.moveTo(-16, -9);
        graphics.lineTo(-8, -28);
        graphics.lineTo(-2, -10);
        graphics.closePath();
        graphics.fillPath();
        graphics.strokePath();
        graphics.beginPath();
        graphics.moveTo(16, -9);
        graphics.lineTo(8, -28);
        graphics.lineTo(2, -10);
        graphics.closePath();
        graphics.fillPath();
        graphics.strokePath();
        break;
      }
      case 'ghost': {
        graphics.fillCircle(0, -4, 19);
        graphics.strokeCircle(0, -4, 19);
        graphics.fillRect(-19, 4, 38, 12);
        graphics.lineBetween(-19, 16, -10, 8);
        graphics.lineBetween(-10, 16, 0, 8);
        graphics.lineBetween(0, 16, 10, 8);
        graphics.lineBetween(10, 16, 19, 8);
        break;
      }
      case 'bomb': {
        graphics.fillCircle(0, 3, 19);
        graphics.strokeCircle(0, 3, 19);
        graphics.lineBetween(10, -14, 20, -27);
        graphics.fillCircle(22, -29, 5);
        break;
      }
      case 'shield': {
        graphics.beginPath();
        graphics.moveTo(0, -25);
        graphics.lineTo(23, -13);
        graphics.lineTo(19, 12);
        graphics.lineTo(0, 26);
        graphics.lineTo(-19, 12);
        graphics.lineTo(-23, -13);
        graphics.closePath();
        graphics.fillPath();
        graphics.strokePath();
        break;
      }
      case 'healer': {
        graphics.fillCircle(-8, -6, 12);
        graphics.fillCircle(8, -6, 12);
        graphics.beginPath();
        graphics.moveTo(-19, -2);
        graphics.lineTo(0, 22);
        graphics.lineTo(19, -2);
        graphics.closePath();
        graphics.fillPath();
        graphics.strokePath();
        graphics.lineBetween(-8, -16, 8, -16);
        graphics.lineBetween(0, -24, 0, -8);
        break;
      }
      case 'boss': {
        graphics.fillCircle(0, 0, 23);
        graphics.strokeCircle(0, 0, 23);
        graphics.beginPath();
        graphics.moveTo(-20, -14);
        graphics.lineTo(-27, -30);
        graphics.lineTo(-10, -22);
        graphics.closePath();
        graphics.fillPath();
        graphics.strokePath();
        graphics.beginPath();
        graphics.moveTo(20, -14);
        graphics.lineTo(27, -30);
        graphics.lineTo(10, -22);
        graphics.closePath();
        graphics.fillPath();
        graphics.strokePath();
        break;
      }
      case 'anagram': {
        graphics.fillCircle(0, 0, 20);
        graphics.strokeCircle(0, 0, 20);
        graphics.lineBetween(-15, -12, 15, 12);
        graphics.lineBetween(15, 12, 9, 8);
        graphics.lineBetween(15, 12, 11, 18);
        break;
      }
      default: {
        graphics.fillCircle(0, 0, 21);
        graphics.strokeCircle(0, 0, 21);
        break;
      }
    }

    graphics.fillStyle(0xf1f5f9, 1);
    graphics.fillCircle(-7, -4, 4);
    graphics.fillCircle(7, -4, 4);
    graphics.fillStyle(0x05080f, 1);
    graphics.fillCircle(-7, -4, 2);
    graphics.fillCircle(7, -4, 2);
    graphics.fillStyle(0x05080f, 0.75);
    graphics.fillRect(-5, 9, 10, 2);

    if (kind === 'boss') {
      graphics.lineStyle(2, appearance.border, 1);
      graphics.lineBetween(-12, -13, -4, -9);
      graphics.lineBetween(12, -13, 4, -9);
    }

    container.setScale(kind === 'boss' ? 1.3 : 1);
  };

  setKind(initialKind);
  return { container, setKind };
}

export interface Monster {
  kind: MonsterKind;
  /** Что нужно напечатать. Для анаграммы — слово задом наперёд. */
  word: string;
  /** Что показано над монстром. */
  label: string;
  isTrap: boolean;
  x: number;
  y: number;
  speed: number;
  container: Phaser.GameObjects.Container;
  avatar: MonsterAvatar;
  wordText: Phaser.GameObjects.Text;
  /** Значок «меня прикрывает щит», скрыт, пока щит жив. */
  shieldBadge: Phaser.GameObjects.Text;
  firstTypedAt: number | null;

  // ── Поведение особых типов ────────────────────────────────────────
  /** Прыгун: куда и когда смещаться. */
  targetX: number;
  jumpTimer: number;
  /** Призрак: фаза невидимости. */
  phaseTimer: number;
  phaseHidden: boolean;
  /** Щит: кого прикрывает; прикрытый монстр: кто его прикрывает. */
  protectedMonster: Monster | null;
  shieldedBy: Monster | null;
  /** Босс: здоровье, фазы и полоса HP. */
  bossHp: number;
  bossMaxHp: number;
  bossPhase: number;
  bossWords: string[];
  bossHpBar: Phaser.GameObjects.Rectangle | null;
}

/** Частые особые монстры: анаграмма, два слова, прыгун, призрак, щит. */
const COMMON_POOL: { kind: MonsterKind; fromWave: number }[] = [
  { kind: 'jumper', fromWave: 2 },
  { kind: 'anagram', fromWave: 2 },
  { kind: 'ghost', fromWave: 4 },
  { kind: 'composite', fromWave: 4 },
  { kind: 'shield', fromWave: 4 },
];

/** Редкие особые монстры: бомба и лечение. Появляются по своей норме. */
const RARE_POOL: { kind: MonsterKind; fromWave: number }[] = [
  { kind: 'bomb', fromWave: 3 },
  { kind: 'healer', fromWave: 7 },
];

const GHOST_VISIBLE_MS = 2200;
const GHOST_HIDDEN_MS = 1100;
const GHOST_HIDDEN_ALPHA = 0.35;
const JUMP_INTERVAL_MS = 1400;

function pickKind(config: WaveConfig): MonsterKind {
  if (Math.random() < config.trapChance) return 'trap';

  // Редкие монстры (бомба, лечение) идут по собственной норме. Каждый тип
  // бросает шанс отдельно, иначе они делили бы одну вероятность пополам.
  const rareChance = rareSpecialChance(config);
  let rarePicked: MonsterKind | null = null;
  for (const entry of RARE_POOL) {
    if (config.wave >= entry.fromWave && Math.random() < rareChance) {
      rarePicked = entry.kind;
    }
  }
  if (rarePicked) return rarePicked;

  // Частые особые монстры: после 4-й волны шанс заметно растёт.
  if (Math.random() < commonSpecialChance(config)) {
    const pool = COMMON_POOL.filter((e) => config.wave >= e.fromWave);
    if (pool.length > 0) return pool[Math.floor(Math.random() * pool.length)].kind;
  }

  return 'normal';
}

/**
 * Подбирает слово под тип монстра.
 * @param blocked уже набранные на поле слова — с ними нельзя конфликтовать
 * @returns null, если тип сейчас выпустить нечем (тогда монстр станет обычным)
 */
function makeWord(
  kind: MonsterKind,
  config: WaveConfig,
  blocked: string[],
): { word: string; label: string } | null {
  if (kind === 'composite') {
    // Составную цель собираем из коротких слов, иначе строка не влезет в поле.
    const composite = randomComposite(3, 5, blocked);
    return composite ? { word: composite, label: composite } : null;
  }

  const word = randomWord(
    kind === 'shield' || kind === 'healer' ? Math.min(3, config.minWordLen) : config.minWordLen,
    kind === 'shield' || kind === 'healer' ? 5 : config.maxWordLen,
    blocked,
  );

  if (kind === 'anagram') {
    const reversed = reverseWord(word);
    if (reversed === null) return null;
    // Показываем слово как есть, печатать надо его задом наперёд.
    return { word: reversed, label: word };
  }

  return { word, label: word };
}

/** Боссу нужен набор слов на несколько фаз без конфликтов с полем. */
function makeBossWords(blocked: string[], count: number): string[] {
  const used = [...blocked];
  const words: string[] = [];
  for (let i = 0; i < count; i += 1) {
    const word = randomWord(BOSS_WORD_MIN_LEN, BOSS_WORD_MAX_LEN, used);
    words.push(word);
    used.push(word);
  }
  return words;
}

/**
 * Заводит монстра у верхнего края поля.
 * Обманка отличается визуально: курсив, красный цвет и мигание.
 */
export function createMonster(
  scene: Phaser.Scene,
  config: WaveConfig,
  alive: Monster[],
  forcedKind?: MonsterKind,
): Monster {
  const { width } = scene.scale;
  const blocked = collectBlocked(alive);
  let kind = forcedKind ?? pickKind(config);
  let bossWords: string[] = [];

  let picked: { word: string; label: string } | null;
  if (kind === 'boss') {
    bossWords = makeBossWords(blocked, BOSS_PHASE_COUNT);
    picked = { word: bossWords[0], label: bossWords[0] };
  } else {
    picked = makeWord(kind, config, blocked);
  }

  // Слово подошло не всякому типу — откатываемся к обычному монстру.
  if (picked === null) {
    kind = 'normal';
    bossWords = [];
    picked = makeWord('normal', config, blocked)!;
  }

  const { word, label } = picked;
  const x = Phaser.Math.Between(80, width - 80);
  const speed =
    fallSpeedFor(config.speed, word.length) *
    Phaser.Math.FloatBetween(0.9, 1.1) *
    (kind === 'boss' ? BOSS_SPEED_FACTOR : 1);

  const container = scene.add.container(x, MONSTER_SPAWN_Y);
  const avatar = createMonsterAvatar(scene, kind);
  const wordText = scene.add
    .text(0, -44, label, uiText('20px', TEXT_COLORS.onField, true))
    .setOrigin(0.5)
    .setStroke('#1f2a12', 4);
  // Значок «меня прикрывает щит», скрыт, пока щит жив.
  const shieldBadge = scene.add
    .text(0, 30, 'S', uiText('12px', TEXT_COLORS.accent, true))
    .setOrigin(0.5)
    .setVisible(false);
  container.add([avatar.container, wordText, shieldBadge]);

  let bossHpBar: Phaser.GameObjects.Rectangle | null = null;
  if (kind === 'boss') {
    wordText.setFontSize(24);

    const barBack = scene.add
      .rectangle(0, -70, 96, 8, SHAPE_COLORS.line)
      .setOrigin(0.5);
    bossHpBar = scene.add
      .rectangle(-48, -70, 96, 6, SHAPE_COLORS.trapTint)
      .setOrigin(0, 0.5);
    const bossTitle = scene.add
      .text(0, -88, 'БОСС', uiText('12px', TEXT_COLORS.trap, true))
      .setOrigin(0.5);

    container.add([barBack, bossHpBar, bossTitle]);
  }

  if (kind === 'trap') {
    wordText.setFontStyle('bold italic');
    wordText.setColor(TEXT_COLORS.trap);
    scene.tweens.add({
      targets: wordText,
      alpha: 0.3,
      duration: 300,
      yoyo: true,
      repeat: -1,
    });
  }

  if (kind === 'anagram') {
    wordText.setColor(TEXT_COLORS.accent);
  }

  if (kind === 'composite') {
    wordText.setFontSize(18);
  }

  return {
    kind,
    word,
    label,
    isTrap: kind === 'trap',
    x,
    y: MONSTER_SPAWN_Y,
    speed,
    container,
    avatar,
    wordText,
    shieldBadge,
    firstTypedAt: null,
    targetX: x,
    jumpTimer: JUMP_INTERVAL_MS,
    phaseTimer: GHOST_VISIBLE_MS,
    phaseHidden: false,
    protectedMonster: null,
    shieldedBy: null,
    bossHp: kind === 'boss' ? BOSS_PHASE_COUNT : 0,
    bossMaxHp: kind === 'boss' ? BOSS_PHASE_COUNT : 0,
    bossPhase: 0,
    bossWords,
    bossHpBar,
  };
}

/**
 * Слова, которые нельзя брать новым монстрам: полные слова поля плюс
 * части составной цели — иначе «огонь» и «огонь лёд» запутают ввод.
 */
function collectBlocked(alive: Monster[]): string[] {
  const blocked: string[] = [];
  for (const monster of alive) {
    blocked.push(monster.word);
    if (monster.kind === 'composite') blocked.push(...monster.word.split(' '));
    if (monster.kind === 'boss') blocked.push(...monster.bossWords);
  }
  return blocked;
}

/**
 * Щит прикрепляется к живому соседу: пока щит не убит, цель неприкосновенна.
 * Возвращает false, если прикрывать некого (щит тогда ведёт себя как обычный).
 */
export function attachShield(shield: Monster, monsters: Monster[]): boolean {
  const candidates = monsters.filter(
    (m) =>
      !m.isTrap &&
      m.kind !== 'shield' &&
      m.kind !== 'bomb' &&
      m.shieldedBy === null &&
      // Монстр, который уже начали печатать, прикрывать нельзя — это
      // отобрало бы у игрока начатое слово.
      m.firstTypedAt === null,
  );
  if (candidates.length === 0) return false;

  const target = candidates[Math.floor(Math.random() * candidates.length)];
  shield.protectedMonster = target;
  target.shieldedBy = shield;
  target.shieldBadge.setVisible(true);
  return true;
}

/** Снимает защиту с прикрываемого монстра (щит погиб). */
export function releaseShield(shield: Monster): void {
  const target = shield.protectedMonster;
  if (!target) return;
  target.shieldedBy = null;
  target.shieldBadge.setVisible(false);
  shield.protectedMonster = null;
}

/**
 * Прикрываемый монстр покинул поле своим ходом — щит теряет цель,
 * иначе он останется указывать на уничтоженный объект.
 */
export function detachProtectedTarget(monster: Monster): void {
  const shield = monster.shieldedBy;
  if (!shield) return;
  shield.protectedMonster = null;
  monster.shieldedBy = null;
  monster.shieldBadge.setVisible(false);
}

/** true, если монстра сейчас прикрывает живой щит. */
export function isShielded(monster: Monster): boolean {
  return monster.shieldedBy !== null;
}

/**
 * Щит, которому не досталось цели, не должен выглядеть как щит:
 * иначе игрок ждёт защиты, которой нет.
 */
export function demoteShield(monster: Monster): void {
  monster.kind = 'normal';
  monster.avatar.setKind('normal');
  monster.shieldBadge.setVisible(false);
}

/** Шаг монстра вниз за delta миллисекунд. true — монстр дошёл до базы. */
export function stepMonster(monster: Monster, delta: number, baseY: number): boolean {
  monster.y += (monster.speed * delta) / 1000;
  monster.container.y = monster.y;

  if (monster.kind === 'jumper') {
    monster.jumpTimer -= delta;
    if (monster.jumpTimer <= 0) {
      const { width } = monster.container.scene.scale;
      monster.targetX = Phaser.Math.Between(80, width - 80);
      monster.jumpTimer = JUMP_INTERVAL_MS;
    }
    // Плавный уход в сторону: прыжок читается глазом, но не teleport-скачок.
    monster.x += (monster.targetX - monster.x) * Math.min(1, delta / 260);
    monster.container.x = monster.x;
  }

  if (monster.kind === 'ghost') {
    monster.phaseTimer -= delta;
    if (monster.phaseTimer <= 0) {
      monster.phaseHidden = !monster.phaseHidden;
      monster.phaseTimer = monster.phaseHidden ? GHOST_HIDDEN_MS : GHOST_VISIBLE_MS;
      monster.container.setAlpha(monster.phaseHidden ? 0.3 : 1);
      monster.wordText.setAlpha(monster.phaseHidden ? GHOST_HIDDEN_ALPHA : 1);
    }
  }

  return monster.y >= baseY;
}

/** true, если набранный префикс начинает слово монстра. */
export function matchesTyped(monster: Monster, typed: string): boolean {
  return typed !== '' && monster.word.startsWith(typed);
}

/** Первый монстр нужного типа, чьё слово начинается с префикса. */
export function findByPrefix(
  monsters: Monster[],
  prefix: string,
  isTrap: boolean,
): Monster | undefined {
  return monsters.find((monster) => monster.isTrap === isTrap && monster.word.startsWith(prefix));
}

/**
 * Показать в слове только неотпечатанную часть и подсветить её.
 * У анаграммы слово набирают с конца, поэтому гасим уже набранные буквы
 * справа: остаток читается как продолжение ввода в обратном порядке.
 */
export function refreshWord(monster: Monster, typed: string): void {
  const active = matchesTyped(monster, typed);
  const idleColor = monster.isTrap ? TEXT_COLORS.trap : TEXT_COLORS.onField;

  if (monster.kind === 'anagram') {
    const rest = active ? monster.label.slice(0, monster.label.length - typed.length) : monster.label;
    monster.wordText.setText(rest);
    monster.wordText.setColor(active ? TEXT_COLORS.accent : idleColor);
    return;
  }

  if (active) {
    monster.wordText.setText(monster.word.slice(typed.length));
    // Обманку не перекрашиваем в «обычную» цель даже при частичном наборе.
    monster.wordText.setColor(monster.isTrap ? TEXT_COLORS.trap : TEXT_COLORS.accent);
  } else {
    monster.wordText.setText(monster.label);
    monster.wordText.setColor(idleColor);
  }
}

export function destroyMonster(monster: Monster): void {
  monster.container.destroy();
}

/**
 * Сдвигает момент начала набора слова на pausedMs вперёд.
 * Нужен после паузы: иначе время, проведённое в паузе,
 * «съедает» бонус за быстрое слово.
 */
export function shiftTypingStartedAt(monsters: Monster[], pausedMs: number): void {
  if (pausedMs <= 0) return;
  for (const monster of monsters) {
    if (monster.firstTypedAt !== null) {
      monster.firstTypedAt += pausedMs;
    }
  }
}
