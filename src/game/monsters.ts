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

const MONSTER_APPEARANCE: Record<
  MonsterKind,
  { skin: number; skinLine: number; cloth: number }
> = {
  normal: { skin: 0x8fbf5a, skinLine: 0x3f5a20, cloth: 0x4a3b2a },
  trap: { skin: 0x8fbf5a, skinLine: 0x3f5a20, cloth: 0x4a3b2a },
  anagram: { skin: 0x8fbf5a, skinLine: 0x3f5a20, cloth: 0x6a4c82 },
  composite: { skin: 0x8fbf5a, skinLine: 0x3f5a20, cloth: 0x7a5a2a },
  jumper: { skin: 0x8fbf5a, skinLine: 0x3f5a20, cloth: 0x4f7a2a },
  ghost: { skin: 0xb8d9a0, skinLine: 0x5e7a5a, cloth: 0x5e7a6a },
  bomb: { skin: 0x3a3a3a, skinLine: 0xc47a1e, cloth: 0x3a3a3a },
  shield: { skin: 0x8fbf5a, skinLine: 0x3f5a20, cloth: 0x2f5a7a },
  healer: { skin: 0x8fbf5a, skinLine: 0x3f5a20, cloth: 0x8a4a5a },
  boss: { skin: 0x6f9f3f, skinLine: 0x3d1512, cloth: 0x3a1f1f },
};

/** Рисует монстра из простых фигур — без эмодзи и внешних ассетов. */
export function createMonsterAvatar(scene: Phaser.Scene, initialKind: MonsterKind): MonsterAvatar {
  const container = scene.add.container(0, 0);
  const shadow = scene.add.ellipse(0, 28, 44, 12, 0x1f2a12, 0.28);
  const graphics = scene.add.graphics();
  container.add([shadow, graphics]);

  const setKind = (kind: MonsterKind): void => {
    const { skin, skinLine, cloth } = MONSTER_APPEARANCE[kind];
    const pupilColor = kind === 'trap' ? 0xb83b2f : 0x1f2a12;
    const pupilRadius = kind === 'trap' ? 0.15 : 0.09;

    graphics.clear();

    const drawHead = (x: number, y: number, radius: number): void => {
      graphics.fillStyle(skin, 1);
      graphics.fillCircle(x, y, radius);
      graphics.lineStyle(2, skinLine, 1);
      graphics.strokeCircle(x, y, radius);
      graphics.fillStyle(0xfff8dc, 1);
      graphics.fillCircle(x - radius * 0.32, y - radius * 0.12, radius * 0.2);
      graphics.fillCircle(x + radius * 0.32, y - radius * 0.12, radius * 0.2);
      graphics.fillStyle(pupilColor, 1);
      graphics.fillCircle(x - radius * 0.32, y - radius * 0.12, radius * pupilRadius);
      graphics.fillCircle(x + radius * 0.32, y - radius * 0.12, radius * pupilRadius);
      graphics.fillStyle(0x1f2a12, 0.7);
      graphics.fillRect(x - radius * 0.24, y + radius * 0.36, radius * 0.48, 2);
    };

    const drawBody = (): void => {
      graphics.fillStyle(cloth, 1);
      graphics.fillRoundedRect(-17, 8, 34, 22, 8);
      graphics.lineStyle(2, skinLine, 1);
      graphics.strokeRoundedRect(-17, 8, 34, 22, 8);
    };

    switch (kind) {
      case 'trap':
      case 'normal': {
        drawBody();
        drawHead(0, -8, 18);
        break;
      }
      case 'anagram': {
        drawBody();
        drawHead(0, -8, 18);
        graphics.lineStyle(3, 0x8c6bc4, 1);
        graphics.lineBetween(-15, -21, 15, -21);
        graphics.strokeCircle(0, 17, 6);
        graphics.lineBetween(-2, 11, 2, 11);
        graphics.lineBetween(2, 11, -1, 8);
        break;
      }
      case 'composite': {
        graphics.fillStyle(cloth, 1);
        graphics.fillRoundedRect(-22, 8, 44, 22, 8);
        graphics.lineStyle(2, skinLine, 1);
        graphics.strokeRoundedRect(-22, 8, 44, 22, 8);
        drawHead(-10, -8, 15);
        drawHead(10, -8, 15);
        break;
      }
      case 'jumper': {
        drawBody();
        drawHead(0, -8, 18);
        graphics.lineStyle(3, 0x4b2f18, 1);
        graphics.lineBetween(-10, 29, -4, 36);
        graphics.lineBetween(-4, 36, -10, 42);
        graphics.lineBetween(10, 29, 4, 36);
        graphics.lineBetween(4, 36, 10, 42);
        break;
      }
      case 'ghost': {
        graphics.fillStyle(cloth, 0.7);
        graphics.fillRoundedRect(-18, 6, 36, 24, 10);
        graphics.lineStyle(2, skinLine, 0.8);
        graphics.strokeRoundedRect(-18, 6, 36, 24, 10);
        drawHead(0, -8, 18);
        graphics.fillStyle(skin, 0.8);
        graphics.fillRect(-18, 30, 10, 8);
        graphics.fillRect(-4, 30, 10, 8);
        graphics.fillRect(10, 30, 8, 8);
        break;
      }
      case 'bomb': {
        graphics.fillStyle(0x3a3a3a, 1);
        graphics.fillCircle(0, 3, 21);
        graphics.lineStyle(2, 0xc47a1e, 1);
        graphics.strokeCircle(0, 3, 21);
        graphics.lineBetween(11, -14, 22, -30);
        graphics.fillStyle(0xffd34d, 1);
        graphics.fillCircle(24, -32, 5);
        graphics.fillStyle(0xfff8dc, 1);
        graphics.fillCircle(-7, 1, 4);
        graphics.fillCircle(7, 1, 4);
        graphics.fillStyle(0x1f2a12, 1);
        graphics.fillCircle(-7, 1, 2);
        graphics.fillCircle(7, 1, 2);
        break;
      }
      case 'shield': {
        drawBody();
        drawHead(0, -8, 18);
        graphics.fillStyle(0x5ba9d6, 1);
        graphics.lineStyle(2, 0x1f4d6b, 1);
        graphics.beginPath();
        graphics.moveTo(0, 4);
        graphics.lineTo(18, 12);
        graphics.lineTo(14, 26);
        graphics.lineTo(0, 32);
        graphics.lineTo(-14, 26);
        graphics.lineTo(-18, 12);
        graphics.closePath();
        graphics.fillPath();
        graphics.strokePath();
        break;
      }
      case 'healer': {
        drawBody();
        drawHead(0, -8, 18);
        graphics.fillStyle(0xfff8dc, 1);
        graphics.fillRect(-3, 10, 6, 18);
        graphics.fillRect(-9, 16, 18, 6);
        break;
      }
      case 'boss': {
        drawBody();
        drawHead(0, -8, 20);
        graphics.fillStyle(0xf5c542, 1);
        graphics.lineStyle(2, 0x6b4f17, 1);
        graphics.beginPath();
        graphics.moveTo(-18, -24);
        graphics.lineTo(-10, -38);
        graphics.lineTo(-2, -26);
        graphics.lineTo(6, -39);
        graphics.lineTo(14, -25);
        graphics.lineTo(20, -36);
        graphics.lineTo(22, -20);
        graphics.closePath();
        graphics.fillPath();
        graphics.strokePath();
        break;
      }
    }

    if (kind === 'boss') {
      graphics.lineStyle(2, 0x6b1f16, 1);
      graphics.lineBetween(-13, -15, -4, -10);
      graphics.lineBetween(13, -15, 4, -10);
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
const MIN_SPAWN_X = 80;
const MIN_SPAWN_SPACING = 150;

/** Прыгун выбирает новую точку подальше от других монстров. */
function pickJumperTarget(width: number, self: Monster, others: Monster[]): number {
  const minX = Math.min(MIN_SPAWN_X, width / 4);
  const maxX = width - minX;
  const neighbours = others.filter((monster) => monster !== self);
  if (neighbours.length === 0) return Phaser.Math.Between(minX, maxX);

  let bestX = Phaser.Math.Between(minX, maxX);
  let bestDistance = -1;
  for (let attempt = 0; attempt < 16; attempt += 1) {
    const candidate = Phaser.Math.Between(minX, maxX);
    const nearest = neighbours.reduce(
      (min, monster) => Math.min(min, Math.abs(monster.x - candidate)),
      Number.POSITIVE_INFINITY,
    );
    if (nearest > bestDistance) {
      bestDistance = nearest;
      bestX = candidate;
    }
    if (nearest >= 160) break;
  }
  return bestX;
}

/** Выбирает место для нового монстра подальше от уже летящих. */
function pickSpawnX(width: number, alive: Monster[]): number {
  const minX = Math.min(MIN_SPAWN_X, width / 4);
  const maxX = width - minX;
  if (alive.length === 0) return Phaser.Math.Between(minX, maxX);

  let bestX = Phaser.Math.Between(minX, maxX);
  let bestNearest = -1;
  for (let attempt = 0; attempt < 20; attempt += 1) {
    const candidate = Phaser.Math.Between(minX, maxX);
    const nearest = alive.reduce(
      (min, monster) => Math.min(min, Math.abs(monster.x - candidate)),
      Number.POSITIVE_INFINITY,
    );
    if (nearest > bestNearest) {
      bestNearest = nearest;
      bestX = candidate;
    }
    if (nearest >= MIN_SPAWN_SPACING) break;
  }
  return bestX;
}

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
  const x = pickSpawnX(width, alive);
  const speed =
    fallSpeedFor(config.speed, word.length) *
    Phaser.Math.FloatBetween(0.9, 1.1) *
    (kind === 'boss' ? BOSS_SPEED_FACTOR : 1);

  const container = scene.add.container(x, MONSTER_SPAWN_Y);
  const avatar = createMonsterAvatar(scene, kind);
  const wordText = scene.add
    .text(0, -44, label, uiText('20px', TEXT_COLORS.onField, true))
    .setOrigin(0.5)
    .setStroke('#1f2a12', 5);
  // Значок «меня прикрывает щит», скрыт, пока щит жив.
  const shieldBadge = scene.add
    .text(0, 28, 'ЩИТ', uiText('11px', TEXT_COLORS.accent, true))
    .setOrigin(0.5)
    .setStroke('#1f2a12', 3)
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
export function stepMonster(
  monster: Monster,
  delta: number,
  baseY: number,
  others: Monster[] = [],
): boolean {
  monster.y += (monster.speed * delta) / 1000;
  monster.container.y = monster.y;

  if (monster.kind === 'jumper') {
    monster.jumpTimer -= delta;
    if (monster.jumpTimer <= 0) {
      const { width } = monster.container.scene.scale;
      monster.targetX = pickJumperTarget(width, monster, others);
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
  const idleColor = TEXT_COLORS.onField;

  if (monster.kind === 'anagram') {
    const rest = active ? monster.label.slice(0, monster.label.length - typed.length) : monster.label;
    monster.wordText.setText(rest);
    monster.wordText.setColor(active ? TEXT_COLORS.accent : idleColor);
    return;
  }

  if (active) {
    monster.wordText.setText(monster.word.slice(typed.length));
    monster.wordText.setColor(TEXT_COLORS.accent);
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
