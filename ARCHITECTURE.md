# Архитектура игры

Основная схема для сдачи — в формате draw.io:
[`architecture.drawio`](./architecture.drawio). Её можно открыть в draw.io Desktop
или на [app.diagrams.net](https://app.diagrams.net/).

Ниже — та же схема в Mermaid для быстрого просмотра на GitHub и текстовое
описание связей.

```mermaid
flowchart TD
    Main[main.ts] --> Config[config.ts]
    Config --> Scenes

    subgraph Scenes[Сцены Phaser]
        Menu[MenuScene]
        Settings[SettingsScene<br/>настройки]
        Records[RecordsScene]
        Game[GameScene]
        AlphaLevels[AlphabetLevelsScene]
        Alpha[AlphabetScene]
    end

    Menu --> Game
    Menu --> AlphaLevels
    Menu --> Records
    Menu --> Settings
    AlphaLevels --> Alpha

    subgraph Core[Игровое ядро]
        Waves[waves.ts<br/>WaveRunner]
        Monsters[monsters.ts<br/>враги]
        Typing[typingInput.ts]
        Scoring[scoring.ts<br/>счёт и серия]
        Phase[Система фаз<br/>порог по волнам]
        GameConfig[gameConfig.ts<br/>баланс, волны, фазы]
        Training[training.ts<br/>обучение на поле]
    end

    Game --> Waves
    Game --> Monsters
    Game --> Typing
    Game --> Scoring
    Game --> Phase
    Game --> GameConfig
    Game --> Training
    Phase --> GameConfig

    subgraph UI[Интерфейс]
        Hud[hud.ts]
        Feedback[feedback.ts]
        Pause[pauseScreen.ts]
        Bonus[bonusScreen.ts]
        End[endScreen.ts]
        Theme[theme.ts / uiButton.ts / uiIcons.ts]
    end

    Game --> Hud
    Game --> Feedback
    Game --> Pause
    Game --> Bonus
    Game --> End

    subgraph State[Состояние и сохранения]
        RunState[Состояние забега<br/>жизни, счёт, волна, фаза]
        Storage[localStorage]
        Stats[defenseStats.ts]
        Daily[dailyChallenge.ts]
        AlphabetProgress[alphabetProgress.ts]
        TutorialProgress[tutorialProgress.ts]
    end

    Game --> RunState
    Game --> Stats
    Game --> Daily
    Game --> TutorialProgress
    RunState --> Hud
    Menu --> Storage
    Settings --> Storage
    Records --> Stats
    AlphaLevels --> AlphabetProgress

    subgraph Input[Ввод]
        Player[Игрок]
        Keyboard[Клавиатура]
        Mobile[mobileInput.ts]
    end

    Player --> Keyboard
    Player --> Mobile
    Keyboard --> Typing
    Mobile --> Typing
```

## Как связаны части

- `main.ts` создаёт `Phaser.Game` через `config.ts`, а `config.ts` регистрирует все сцены.
- `GameScene` — оркестратор режима «Оборона базы»: запускает волны, двигает монстров,
  принимает ввод, обновляет HUD, показывает бонусы, паузу и конец партии.
- `waves.ts` (`WaveRunner`) хранит состояние волны: номер, сколько монстров создано
  и разобрано, готовность к следующему спавну. Он не рисует и не двигает монстров.
- `monsters.ts` создаёт монстров, хранит их скорость, слово и поведение особых типов.
- `typingInput.ts` не знает про монстров: он собирает набранную строку и сообщает
  её через `onChange`, а `GameScene` решает, кого убить или наказать.
- `hud.ts` только показывает снимок состояния (`HudSnapshot`) и не меняет игру.
- `feedback.ts` отвечает за визуальные реакции: всплывающие очки, баннеры волн,
  события, переход во вторую фазу, вспышки и тряску камеры.
- `training.ts` хранит сценарий обучения на поле; `tutorialProgress.ts` —
  флаг прохождения, чтобы опытный игрок сразу попадал в бой.
- `gameConfig.ts` — единое место для баланса: жизни, очки, волны, боссы, бонусы
  и параметры фаз.
- `localStorage` читают и пишут `defenseStats.ts`, `dailyChallenge.ts`,
  `alphabetProgress.ts`, `theme.ts` и `sound.ts`.

## Фазы забега

Номер волны — это счётчик прогресса игрока, поэтому вторая фаза
запускается автоматически по прогрессу:

| Параметр | Где лежит | Значение |
|---|---|---|
| Начало второй фазы | `PHASE_2_WAVE` | волна 10 |
| Скорость монстров | `PHASE_2_SPEED_MULT` | ×1.08 |
| Темп спавна | `PHASE_2_SPAWN_PACE` | ×1.1 |

Изначально переход стоял на 6-й волне, но после проверки другим студентом
выяснилось, что сразу после первого босса темп становится слишком резким:
игрок проигрывал после 5-й волны вместо прежних 15–17. Переход отодвинули
на 10-ю волну и смягчили оба множителя.

`getPhase(wave)` — чистая функция, поэтому рестарт через `init()` автоматически
возвращает первую фазу, а пауза не может «перескочить» переход: волна меняется
только в `startWave()`, когда игра не на паузе.

## Ответы на три вопроса

### 1. Какое изменение было самым дорогим?

Самым дорогим местом изменения оказалась пауза, потому что недостаточно было
перестать двигать монстров: нужно было остановить спавн, ввод, не сломать
переход между волнами и бонусный экран, а также исключить время паузы из бонуса
за скорость слова и из итогового времени забега. Ошибка в любой из этих связей
ломала либо баланс, либо статистику партии.

### 2. Какой участок кода вы упростили?

Разбили большой `GameScene` на модули: `gameConfig`, `scoring`, `monsters`, `waves`,
`hud`, `typingInput`, `feedback`, `stage`, `pauseScreen`. После этого сцена стала
оркестратором, а не местом, где одновременно живут движение, ввод, отрисовка
и правила волн.

### 3. Какая часть системы сейчас самая хрупкая?

Связка `GameScene` ↔ `WaveRunner` ↔ массив монстров. В одном цикле `update()`
сходятся пауза, бонусный экран, конец волны, босс-волна, события и вторая фаза.
Любое изменение темпа спавна или условия завершения волны легко влияет сразу
на бонусы, переход фазы и подсчёт оставшихся монстров, поэтому эту связку
нужно проверять вручную после каждого изменения баланса. Это уже проявилось
на второй фазе: после проверки её пришлось отодвинуть с 6-й на 10-ю волну
и смягчить множители.
