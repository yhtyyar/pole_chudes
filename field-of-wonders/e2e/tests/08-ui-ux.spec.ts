/**
 * 08 — UI/UX tests: theme, mute, question visibility, responsive layout
 *
 * Test design techniques:
 *  - Use Case Testing: theme toggle, mute toggle, question panel
 *  - Accessibility smoke: accessible names, ARIA state
 */
import { test, expect, makeInputPhaseState } from '../fixtures/index';

const QUESTION = 'Тестовый вопрос номер один';

test.describe('Theme toggle', () => {
  test('theme toggle button is visible on setup page', async ({ freshSetup: setupPage }) => {
    await expect(setupPage.themeToggle).toBeVisible();
  });

  test('clicking theme toggle switches the theme from dark to light', async ({ freshSetup: setupPage, page }) => {
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
    await setupPage.themeToggle.click();
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
  });

  test('theme persists across page reload via localStorage', async ({ freshSetup: setupPage, page }) => {
    await setupPage.themeToggle.click();
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
    await page.reload();
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
  });
});

test.describe('Mute toggle', () => {
  test('mute button is visible in game header', async ({ playingGame }) => {
    await expect(playingGame.muteBtn).toBeVisible();
  });

  test('clicking mute button toggles mute state and saves it', async ({ playingGame, page }) => {
    // The injected state starts muted
    await expect(playingGame.muteBtn).toHaveAccessibleName('Включить звук');
    await playingGame.muteBtn.click();
    await expect(playingGame.muteBtn).toHaveAccessibleName('Выключить звук');
    await expect.poll(() => page.evaluate(() => JSON.parse(localStorage.getItem('pole_chudes_state')!).muted))
      .toBe(false);
  });
});

test.describe('Question panel visibility', () => {
  test('question text is visible when questionVisible=true', async ({ playingGame, page }) => {
    await expect(playingGame.board).toBeVisible();
    await expect(page.getByText(QUESTION)).toBeVisible();
  });

  test('host can hide and show the question', async ({ playingGame, page }) => {
    await playingGame.hideQuestionBtn.click();
    await expect(page.getByText('Вопрос скрыт ведущим')).toBeVisible();
    await expect(page.getByText(QUESTION)).toHaveCount(0);

    await playingGame.showQuestionBtn.click();
    await expect(page.getByText(QUESTION)).toBeVisible();
  });
});

test.describe('Page title and metadata', () => {
  test('page title contains "Поле Чудес"', async ({ freshSetup: _, page }) => {
    await expect(page).toHaveTitle(/Поле Чудес/i);
  });
});

test.describe('Accessibility smoke tests', () => {
  test('Start game button has accessible name', async ({ freshSetup: setupPage }) => {
    await expect(setupPage.startGameBtn).toHaveAccessibleName(/Начать/);
  });

  test('Spin drum button has accessible name', async ({ playingGame, isMobile }) => {
    test.skip(isMobile, 'the drum sidebar is hidden on phones, a floating button replaces it');
    await expect(playingGame.spinDrumBtn).toHaveAccessibleName('Крутить барабан');
  });

  test('Final toggle exposes its pressed state', async ({ freshSetup: setupPage }) => {
    await expect(setupPage.finalToggle).toHaveAttribute('aria-pressed', 'true');
    await setupPage.finalToggle.click();
    await expect(setupPage.finalToggle).toHaveAttribute('aria-pressed', 'false');
  });

  test('Letter input has placeholder text', async ({ loadGame }) => {
    const game = await loadGame(makeInputPhaseState());
    await expect(game.letterInput).toHaveAttribute('placeholder', 'А');
  });

  test('no console errors on setup page load', async ({ consoleErrors, freshSetup: setupPage }) => {
    await expect(setupPage.startGameBtn).toBeVisible();
    expect(consoleErrors).toEqual([]);
  });

  test('no console errors on game page load', async ({ consoleErrors, playingGame }) => {
    await expect(playingGame.board).toBeVisible();
    expect(consoleErrors).toEqual([]);
  });
});

test.describe('Mobile viewport (Pixel 5)', () => {
  test.use({ viewport: { width: 393, height: 851 } });

  test('setup page renders on mobile', async ({ freshSetup: setupPage }) => {
    await expect(setupPage.root).toBeVisible();
  });

  test('start game button is tappable on mobile', async ({ freshSetup: setupPage }) => {
    const box = await setupPage.startGameBtn.boundingBox();
    expect(box).not.toBeNull();
    expect(box!.height).toBeGreaterThan(30); // min touch target
    expect(box!.width).toBeGreaterThan(30);
  });

  test('board is visible on mobile during game', async ({ playingGame }) => {
    await expect(playingGame.board).toBeVisible();
  });
});

test.describe('Rules modal', () => {
  test('rules button is visible on setup page', async ({ freshSetup: setupPage }) => {
    await expect(setupPage.rulesBtn).toBeVisible();
  });

  test('clicking rules button opens rules modal', async ({ freshSetup: setupPage }) => {
    await setupPage.rulesBtn.click();
    await expect(setupPage.rulesHeading).toBeVisible();
  });

  test('rules button is visible during game', async ({ playingGame, setupPage }) => {
    await expect(playingGame.board).toBeVisible();
    await expect(setupPage.rulesBtn).toBeVisible();
  });

  test('Escape key closes rules modal', async ({ freshSetup: setupPage, page }) => {
    await setupPage.rulesBtn.click();
    await expect(setupPage.rulesHeading).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(setupPage.rulesHeading).toHaveCount(0);
  });
});
