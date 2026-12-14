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
    kind: 'boss',
    title: 'Босс',
    instruction: 'У босса три слова подряд. Напечатай каждое по очереди.',
  },
];
