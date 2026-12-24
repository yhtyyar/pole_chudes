/**
 * 01 — Setup page tests
 *
 * Test design techniques:
 *  - Equivalence Partitioning (EP): valid/invalid word classes
 *  - Boundary Value Analysis (BVA): word length 2/3/15/16, group count 1/8
 *  - Use Case Testing: happy-path start, saved-state restore
 *  - Error Guessing: non-Cyrillic input, empty required fields
 */
import { test, expect, makePlayingState } from '../fixtures/index';

test.describe('Setup page — initial state', () => {
  test('shows the setup page on first visit', async ({ freshSetup: setupPage }) => {
    await expect(setupPage.root).toBeVisible();
  });

  test('title contains "Поле Чудес"', async ({ freshSetup: setupPage }) => {
    await expect(setupPage.heading).toContainText('Поле Чудес');
  });

  test('start button is visible', async ({ freshSetup: setupPage }) => {
    await expect(setupPage.startGameBtn).toBeVisible();
  });

  test('3 group name inputs visible in normal mode (after filling a round word)', async ({ freshSetup: setupPage }) => {
    // Default is "final-only" mode (all regular rounds empty + final toggle ON).
    // Fill one round word to enter normal mode and reveal group inputs.
    await setupPage.roundWordInput(0).fill('СЛОВО');
    await expect(setupPage.groupNameInputs).toHaveCount(3);
  });

  test('3 round word inputs exist by default', async ({ freshSetup: setupPage }) => {
    await expect(setupPage.roundWordInputs).toHaveCount(3);
  });

  test('"Continue game" button NOT visible when no saved state', async ({ freshSetup: setupPage }) => {
    await expect(setupPage.continueGameBtn).toHaveCount(0);
  });
});

test.describe('Setup — form validation (Equivalence Partitioning)', () => {
  test('EP: valid word (БАРАБАН) + valid question → game starts', async ({ freshSetup: setupPage, gamePage }) => {
    await setupPage.fillMinimalForm('БАРАБАН', 'Что крутится в этой игре?');
    await setupPage.startGame();
    await expect(gamePage.cells).toHaveCount(7);
  });

  test('EP: empty form → does not navigate to game (no board visible)', async ({ freshSetup: setupPage, gamePage }) => {
    await setupPage.startGame();
    await expect(setupPage.root).toBeVisible();
    await expect(gamePage.board).toHaveCount(0);
  });

  test('EP: question too short (<5 chars) → validation error shown', async ({ freshSetup: setupPage, gamePage }) => {
    await setupPage.fillMinimalForm('СЛОВО', 'Hi');
    await setupPage.startGame();
    await expect(setupPage.validationError('Вопрос слишком короткий')).toBeVisible();
    await expect(gamePage.board).toHaveCount(0);
  });
});

test.describe('Setup — word input Boundary Value Analysis', () => {
  test('BVA: word with exactly 3 letters (min valid) → game starts', async ({ freshSetup: setupPage, gamePage }) => {
    await setupPage.fillMinimalForm('МИР', 'Что означает покой и согласие?');
    await setupPage.startGame();
    await expect(gamePage.cells).toHaveCount(3);
  });

  test('BVA: word with 2 letters (below min) → validation error', async ({ freshSetup: setupPage, gamePage }) => {
    await setupPage.fillMinimalForm('МИ', 'Нотная шкала — третья нота');
    await setupPage.startGame();
    await expect(setupPage.validationError('Минимум 3 буквы')).toBeVisible();
    await expect(gamePage.board).toHaveCount(0);
  });

  test('BVA: word with exactly 15 letters (max valid) → game starts', async ({ freshSetup: setupPage, gamePage }) => {
    await setupPage.fillMinimalForm('ЭЛЕКТРИФИКАЦИЯ', 'Процесс снабжения электроэнергией');
    await setupPage.startGame();
    await expect(gamePage.cells).toHaveCount('ЭЛЕКТРИФИКАЦИЯ'.length);
  });

  test('BVA: maxLength attribute prevents >15 chars', async ({ freshSetup: setupPage }) => {
    const input = setupPage.roundWordInput(0);
    await expect(input).toHaveAttribute('maxlength', '15');
    await input.pressSequentially('АБВГДЕЁЖЗИЙКЛМНО'); // 16 letters
    await expect(input).toHaveValue('АБВГДЕЁЖЗИЙКЛМН');
  });

  test('BVA: non-Cyrillic word → rejected, game does not start', async ({ freshSetup: setupPage, gamePage }) => {
    await setupPage.fillMinimalForm('HELLO', 'Английское слово приветствия');
    await setupPage.startGame();
    await expect(setupPage.validationError('Только кириллица')).toBeVisible();
    await expect(gamePage.board).toHaveCount(0);
  });
});

test.describe('Setup — group management', () => {
  test.beforeEach(async ({ freshSetup: setupPage }) => {
    // Fill a round word to exit "final-only" mode and render group inputs
    await setupPage.roundWordInput(0).fill('СЛОВО');
  });

  test('add group button increases group count', async ({ freshSetup: setupPage }) => {
    await setupPage.addGroupBtn.click();
    await expect(setupPage.groupNameInputs).toHaveCount(4);
  });

  test('remove group button decreases group count', async ({ freshSetup: setupPage }) => {
    await setupPage.removeGroupBtn(0).click();
    await expect(setupPage.groupNameInputs).toHaveCount(2);
  });

  test('BVA: add groups up to max (8) — add button disappears', async ({ freshSetup: setupPage }) => {
    for (let i = 0; i < 5; i++) await setupPage.addGroupBtn.click(); // 3 + 5 = 8
    await expect(setupPage.groupNameInputs).toHaveCount(8);
    await expect(setupPage.addGroupBtn).toHaveCount(0);
  });

  test('BVA: remove groups down to 1 — remove button disappears', async ({ freshSetup: setupPage }) => {
    await setupPage.removeGroupBtn(0).click();
    await setupPage.removeGroupBtn(0).click();
    await expect(setupPage.groupNameInputs).toHaveCount(1);
    await expect(setupPage.removeGroupBtn(0)).toHaveCount(0);
  });

  test('group name is editable', async ({ freshSetup: setupPage }) => {
    await setupPage.groupNameInput(0).fill('Команда Альфа');
    await expect(setupPage.groupNameInput(0)).toHaveValue('Команда Альфа');
  });

  test('empty group name → validation error on start', async ({ freshSetup: setupPage, gamePage }) => {
    await setupPage.groupNameInput(0).fill('');
    await setupPage.roundQuestionInput(0).fill('Вопрос тестовый длинный');
    await setupPage.startGame();
    await expect(setupPage.validationError('Название группы обязательно')).toBeVisible();
    await expect(gamePage.board).toHaveCount(0);
  });
});

test.describe('Setup — round management', () => {
  test('add round button increases round count', async ({ freshSetup: setupPage }) => {
    await setupPage.addRoundBtn.click();
    await expect(setupPage.roundWordInputs).toHaveCount(4);
  });

  test('remove round button decreases round count', async ({ freshSetup: setupPage }) => {
    await setupPage.addRoundBtn.click();
    await expect(setupPage.roundWordInputs).toHaveCount(4);
    await setupPage.removeRoundBtn(0).click();
    await expect(setupPage.roundWordInputs).toHaveCount(3);
  });

  test('rounds with empty word are skipped (no error for blank rounds)', async ({ freshSetup: setupPage, gamePage }) => {
    await setupPage.fillMinimalForm('СЛОВО', 'Тестовый вопрос достаточной длины');
    await setupPage.startGame();
    await expect(gamePage.cells).toHaveCount(5);
  });
});

test.describe('Setup — final round toggle', () => {
  test('final round toggle is ON by default (aria-pressed=true)', async ({ freshSetup: setupPage }) => {
    await expect(setupPage.finalToggle).toHaveAttribute('aria-pressed', 'true');
  });

  test('clicking toggle hides the final word input', async ({ freshSetup: setupPage }) => {
    await setupPage.finalToggle.click();
    await expect(setupPage.finalWordInput).toHaveCount(0);
  });

  test('clicking toggle twice restores final word input', async ({ freshSetup: setupPage }) => {
    await setupPage.finalToggle.click(); // OFF
    await setupPage.finalToggle.click(); // ON
    await expect(setupPage.finalWordInput).toBeVisible();
  });
});

test.describe('Setup — saved state restore', () => {
  // App.tsx calls loadSavedState() on mount, so a playing state opens the game directly
  test('App auto-loads playing state from localStorage → shows game board directly', async ({ loadGame, setupPage }) => {
    const game = await loadGame(makePlayingState());
    await expect(game.board).toBeVisible();
    await expect(setupPage.root).toHaveCount(0);
  });

  test('After auto-load, board has correct cell count (СЛОВО = 5 cells)', async ({ playingGame }) => {
    await expect(playingGame.cells).toHaveCount(5);
  });
});
