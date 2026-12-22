/**
 * Сценарий обучения «Обороны базы»: монстры появляются прямо на поле,
 * идут медленно, а игрок тренируется их печатать.
 */
import type { MonsterKind } from './monsters';

/** Скорость учебных монстров, px/с: успевает прочитать и набрать. */
export const TRAINING_MONSTER_SPEED = 14;
/** Обманку не нужно печатать, поэтому она проходит быстрее остальных. */
export const TRAINING_TRAP_SPEED = 34;

export interface TrainingStep {
  kind: MonsterKind;
  title: string;
  instruction: string;
  /** Сколько монстров появляется на шаге (например, пара на «Осаде»). */
  count?: number;
  /** Необязательная скорость шага, px/с. */
  speed?: number;
}

export const TRAINING_STEPS: TrainingStep[] = [
  {
    kind: 'normal',
    title: 'Обычный монстр',
    instruction: 'Напечатай слово над монстром. Ошибся — просто попробуй ещё раз.',
  },
  {
    kind: 'trap',
    title: 'Обманка',
    instruction: 'Красные глаза — обманка. Не печатай её слово, дай ей пройти.',
  },
  {
    kind: 'anagram',
    title: 'Анаграмма',
    instruction: 'Слово на карточке нужно печатать задом наперёд.',
  },
  {
    kind: 'composite',
    title: 'Два слова',
    instruction: 'Напечатай оба слова через пробел.',
  },
  {
    kind: 'ghost',
    title: 'Призрак',
    instruction: 'Серый полупрозрачный зомби — призрак. Он почти исчезает, но его слово всё равно нужно напечатать.',
  },
  {
    kind: 'jumper',
    title: 'Прыгун',
    instruction: 'Прыгун периодически смещается по полю. Напечатай его слово.',
  },
  {
    kind: 'bomb',
    title: 'Бомба',
    instruction: 'Бомба взрывает соседей. Напечатай слово, чтобы взорвать её.',
  },
  {
    kind: 'healer',
    title: 'Лекарь',
    instruction: 'Лекарь возвращает жизнь. Напечатай слово, чтобы одолеть его.',
  },
  {
    kind: 'shield',
    title: 'Щит',
    instruction: 'Монстр со щитом прикрывает соседа. Сначала напечатай щит, потом второго.',
    count: 2,
  },
  {
    kind: 'boss',
    title: 'Босс',
    instruction: 'У босса три слова подряд — печатай каждое. Взрыв бомбы босса не ранит.',
  },
  {
    kind: 'normal',
    title: 'Событие «Осада»',
    instruction: 'Монстры приходят парами. Напечатай обоих.',
    count: 2,
  },
  {
    kind: 'normal',
    title: 'Событие «Рывок»',
    instruction: 'Монстры падают быстрее. Успей напечатать слово.',
    speed: 30,
  },
  {
    kind: 'ghost',
    title: 'Событие «Туман»',
    instruction: 'Чаще появляются призраки. Напечатай призрака.',
  },
  {
    kind: 'normal',
    title: 'Событие «Тишина»',
    instruction: 'Обманок нет, но поле плотнее. Напечатай обоих.',
    count: 2,
  },
];
