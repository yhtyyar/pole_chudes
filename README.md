# 🎡 Поле Чудес — Интерактивная игра

> Браузерная игра «Поле Чудес» для корпоративов, вечеринок и мероприятий.  
> Работает без сервера — откройте в браузере и играйте!
>
> Неофициальный фан-проект: не связан с телешоу и его правообладателями.

[![E2E](https://github.com/yhtyyar/pole_chudes/actions/workflows/e2e.yml/badge.svg)](https://github.com/yhtyyar/pole_chudes/actions/workflows/e2e.yml)
[![Deploy to GitHub Pages](https://github.com/yhtyyar/pole_chudes/actions/workflows/deploy.yml/badge.svg)](https://github.com/yhtyyar/pole_chudes/actions/workflows/deploy.yml)

**🌐 [Играть онлайн](https://yhtyyar.github.io/pole_chudes/)**

![Игровой экран: табло, слово, барабан, таймер и панель ведущего](docs/img/game.png)

---

## Test automation

**Pole Chudes** is a browser word-guessing party game (React + TypeScript, no backend). This repository is also a portfolio piece: the focus is the test suite around the game.

> Unofficial fan project. Not affiliated with, endorsed by or connected to the TV show or its rights holders.

| Level | Tool | Size | Scope |
|---|---|---|---|
| Unit | Vitest | 395 tests | game logic, Zustand store, utilities, the hotkeys hook (no component render tests) |
| E2E | Playwright | 136 tests in 8 specs | user scenarios in a real browser |

E2E runs in two projects: `chromium` (all 136 tests) and `mobile-chrome` (Pixel 5; the setup and UI/UX specs, 49 tests), 185 runs in total.

### What is tested

Game setup and input validation, the spin → letter → score loop for each kind of drum sector, the turn timer, the host's admin panel and hotkeys, round and final transitions, persistence in `localStorage` (including corrupted and outdated saves), theme, sound toggle, question panel and basic accessibility.

Not covered: config import/export, the leaderboard, actual sound output and gameplay through the mobile floating drum button.

### Techniques

- **Test design:** equivalence partitioning and boundary values (word length, group count), decision table (drum sector → score), state transitions (turn and round flow), error guessing (broken saves).
- **Real randomness made deterministic:** the drum test pins `Math.random()` and then drives the real button, animation and store.
- **Controlled time:** timer and auto-advance tests use `page.clock`, so values are exact and there are no fixed sleeps (`waitForTimeout`) in the suite.
- **State injection:** tests that need a game in progress write it to `localStorage` instead of clicking through the setup form.
- **Page Object Model and custom fixtures:** `loadGame`, `playingGame`, `inputPhase`, `frozenClock`, `consoleErrors`.
- **Locators:** role and accessible name where the control has a stable one, `data-testid` otherwise.

```
field-of-wonders/e2e/
├── fixtures/   # test.extend(): page objects, preloaded game states, fake clock, console errors
├── pages/      # SetupPage, GamePage, FinalPage
├── helpers/    # game-state builders and localStorage injection
└── tests/      # 01-setup … 08-ui-ux
```

### Bugs covered by regression tests

- `Esc` paused the timer but could not resume it.
- A save with valid JSON but the wrong shape (`{}`) left a blank screen.
- Pressing "next player" during the automatic turn change skipped a player.
- After "reset game" the faded-out game page stayed on top, so the screen looked blank.

**Known issue:** on the dev server (`npm run dev`, React StrictMode) the drum animation never finishes. The production build is not affected, which is why E2E runs against `vite preview`.

### Run it

```bash
cd field-of-wonders
npm ci
npm test                          # unit tests
npm run lint
npx playwright install chromium   # once
npm run test:e2e                  # both projects; builds the app and serves it with vite preview
npm run test:e2e:report           # open the HTML report
BASE_URL=https://yhtyyar.github.io/pole_chudes/ npx playwright test   # against the deployed site
```

### CI

[`e2e.yml`](.github/workflows/e2e.yml) runs on every push and pull request to `main`: a lint job, then for each Playwright project `npm ci` → `npm run build` (unit tests, type check, bundle) → E2E. The HTML report is kept as an artifact for 14 days. [`deploy.yml`](.github/workflows/deploy.yml) publishes to GitHub Pages only after that workflow has passed for a push to `main`, and builds the tested commit.

---

## Об игре (на русском)

## 📖 Описание

«Поле Чудес» — это классическая телевизионная игра, адаптированная для проведения вживую на мероприятиях. Ведущий загадывает слова, участники по очереди крутят барабан и угадывают буквы. Приложение полностью берёт на себя механику: барабан, таймер, подсчёт очков, переходы между раундами и финал.

### Ключевые возможности

- **Гибкая настройка** — от 1 до 8 групп, произвольное число игроков в каждой, до 8 раундов + финал
- **Режим «только финал»** — быстрый формат без отборочных раундов
- **Интерактивный барабан** — анимация вращения с секторами очков, удвоения, банкрота и приза
- **Таймер** — 20 секунд на ход с паузой, продлением и сбросом
- **Панель ведущего** — полный контроль: смена игрока, банкрот, открытие букв, объявление победителя
- **Автосохранение** — состояние игры сохраняется в браузере, можно перезагрузить страницу
- **Тёмная и светлая темы** — переключение одной кнопкой
- **Горячие клавиши** — Space (барабан), Enter (буква), Esc (пауза), ? (правила)
- **Таблица лидеров** — очки сохраняются между играми
- **Без сервера** — 100% frontend, развёртывается как статический сайт
- **Адаптивный дизайн** — работает на Full HD проекторе и мобильных устройствах

---

## 🎮 Правила игры

### Цель
Угадать загаданное слово, называя буквы по одной после каждого вращения барабана. Побеждает игрок, набравший наибольшее количество очков.

### Структура
- **Группы** — от 1 до 8 команд. В каждом раунде участвует одна группа.
- **Раунды** — каждый раунд — новое слово и новая группа.
- **Финал** — необязательный финальный раунд для победителей каждой группы.

### Ход игры
1. Ведущий зачитывает вопрос-подсказку.
2. Игрок крутит барабан (кнопка или клавиша **Space**).
3. Барабан останавливается на секторе — игрок называет букву.
4. **Буква есть в слове** → она открывается, игрок получает очки и крутит снова.
5. **Буквы нет** → ход переходит к следующему игроку.
6. Игрок может угадать слово целиком — правильно = победа в раунде, неправильно = потеря хода.
7. Раунд завершается, когда слово открыто или ведущий объявляет победителя.

### Секторы барабана

| Сектор | Действие |
|--------|----------|
| **100–1000** | Очки за каждую найденную букву в слове |
| **×2 Удвоение** | Все очки текущего раунда удваиваются |
| **+1 Доп. буква** | Назовите букву — 100 очков за каждое вхождение |
| **ПРИЗ** | Специальный приз от ведущего + 100 очков за букву |
| **БАНКРОТ** | Все очки текущего раунда сгорают, ход переходит дальше |

### Очки
- **Очки раунда** — накапливаются в течение раунда (сгорают при банкроте).
- **Общий счёт** — суммируется за все раунды. Победитель раунда получает **+1500 бонусных** очков.

### Горячие клавиши

| Клавиша | Действие |
|---------|----------|
| **Space** | Крутить барабан |
| **Enter** | Подтвердить букву |
| **Esc** | Пауза / продолжить таймер |
| **?** | Открыть правила игры |

---

## 🚀 Быстрый старт

```bash
# Клонируйте репозиторий
git clone https://github.com/yhtyyar/pole_chudes.git
cd pole_chudes/field-of-wonders

# Установите зависимости
npm install

# Запустите в режиме разработки
npm run dev
```

Откройте **http://localhost:5173** в браузере.

---

## 🏗️ Сборка и деплой

```bash
# Запуск тестов + сборка
npm run build

# Просмотр собранной версии
npm run preview
```

Собранные файлы находятся в папке `dist/`. Их можно разместить на любом статическом хостинге (GitHub Pages, Netlify, Vercel и т.д.).

### GitHub Pages
Проект автоматически деплоится на GitHub Pages после того, как тесты E2E прошли для пуша в `main` (`.github/workflows/deploy.yml`).

---

## 🧪 Тестирование

395 unit-тестов (Vitest) и 136 E2E-тестов (Playwright). Подробности, запуск и CI — в разделе [Test automation](#test-automation).

---

## ⚙️ Технологии

| Технология | Назначение |
|------------|------------|
| **React 19** | UI-фреймворк |
| **TypeScript 5** | Типизация |
| **Zustand 5** | Управление состоянием |
| **Vite 8** | Сборщик |
| **Tailwind CSS 3** | Стили |
| **Framer Motion 11** | Анимации |
| **Vitest** | Unit-тесты (395 тестов) |
| **Playwright** | E2E-тесты (136, POM + фикстуры) |
| **Web Audio API** | Звуковые эффекты (без файлов) |
| **canvas-confetti** | Конфетти на финальном экране |

---

## 📁 Структура проекта

```
field-of-wonders/
├── public/              # Статические файлы (favicon)
├── src/
│   ├── components/      # UI-компоненты
│   │   ├── Board/       # Игровое поле с буквами
│   │   ├── Controls/    # Панель ведущего и ввод букв
│   │   ├── Drum/        # Барабан с анимацией
│   │   ├── Question/    # Отображение вопроса
│   │   ├── Rules/       # Модальное окно с правилами
│   │   ├── Score/       # Табло очков игроков
│   │   └── Timer/       # Таймер хода
│   ├── context/         # React Context (тема)
│   ├── hooks/           # Кастомные хуки (горячие клавиши, таймер)
│   ├── pages/           # Страницы (Setup, Game, Final)
│   ├── stores/          # Zustand store (игровая логика)
│   ├── test/            # Unit-тесты
│   ├── types/           # TypeScript типы
│   └── utils/           # Утилиты (звуки, хранилище, валидация)
├── e2e/                 # E2E-тесты (Playwright)
└── ...config files
```

---

## 🖥️ Рекомендации для проведения

- **Разрешение**: 1920×1080 (Full HD) — оптимально для проектора
- **Браузер**: Chrome или Edge последней версии
- **Полный экран**: нажмите **F11**
- **Звук**: включите колонки — в игре есть звуковые эффекты
- Тёмная тема лучше подходит для проектора, светлая — для дневного освещения

---

## 📄 Лицензия

[MIT](LICENSE) — свободное использование, модификация и распространение.
