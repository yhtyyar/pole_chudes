/**
 * 07 — Persistence (localStorage) tests
 *
 * Test design techniques:
 *  - Use Case Testing: save → reload → restore; save → reset → clean
 *  - Error Guessing: corrupt state in localStorage, missing keys
 */
import type { Page } from '@playwright/test';
import { test, expect, makePlayingState, makeInputPhaseState } from '../fixtures/index';

const STORAGE_KEY = 'pole_chudes_state';

const readState = (page: Page) =>
  page.evaluate((key) => JSON.parse(localStorage.getItem(key) ?? 'null'), STORAGE_KEY);

/** Put a raw string into storage and reload, as if the app had saved it earlier. */
async function reloadWithStorage(page: Page, raw: string) {
  await page.evaluate(([key, value]) => localStorage.setItem(key, value), [STORAGE_KEY, raw]);
  await page.reload();
}

test.describe('Auto-save to localStorage', () => {
  test('starting a game from the form saves it', async ({ freshSetup: setupPage, gamePage, page }) => {
    await setupPage.fillMinimalForm('СЛОВО', 'Тестовый вопрос достаточной длины');
    await setupPage.startGame();
    await expect(gamePage.board).toBeVisible();
    await expect.poll(() => readState(page)).toMatchObject({ gameStatus: 'playing', board: { word: 'СЛОВО' } });
  });

  test('state is saved after admin reveals a letter', async ({ playingGame, page }) => {
    await playingGame.revealLetter('С');
    await expect.poll(async () => (await readState(page)).board.revealed)
      .toEqual([true, false, false, false, false]);
  });

  test('state is saved after a guessed letter, including the score', async ({ inputPhase, page }) => {
    await inputPhase.submitLetter('С');
    await expect.poll(() => readState(page)).toMatchObject({
      board: { revealed: [true, false, false, false, false] },
      players: [{ score: 200 }, { score: 0 }, { score: 0 }, { score: 0 }],
    });
  });
});

test.describe('Restore from localStorage', () => {
  test('game resumes from saved state on page reload', async ({ inputPhase, page }) => {
    await inputPhase.submitLetter('С');
    await expect(inputPhase.revealedCells).toHaveCount(1);

    await page.reload();
    await expect(inputPhase.boardCell(0)).toHaveAttribute('data-revealed', 'true');
    await expect(inputPhase.revealedCells).toHaveCount(1);
  });

  test('player names and scores are preserved after reload', async ({ loadGame, page }) => {
    const state = JSON.parse(makePlayingState());
    state.players[0] = { ...state.players[0], name: 'Звезда', score: 750, roundScore: 750 };
    const game = await loadGame(JSON.stringify(state));

    await page.reload();
    await expect(game.playerCard(0)).toContainText('Звезда');
    await expect(game.playerScores).toHaveText(['750', '0']);
  });

  test('current round is preserved after reload', async ({ loadGame, page }) => {
    const state = JSON.parse(makeInputPhaseState('МИР'));
    state.currentRound = 1;
    state.config.rounds = [
      { id: 0, word: 'СЛОВО', question: 'Q1', completed: true, isFinal: false },
      { id: 1, word: 'МИР', question: 'Вопрос второго раунда', completed: false, isFinal: false },
    ];
    const game = await loadGame(JSON.stringify(state));

    await page.reload();
    await expect(page.getByText('Вопрос второго раунда')).toBeVisible();
    await expect(game.cells).toHaveCount(3);
  });
});

test.describe('Reset game clears localStorage', () => {
  test('reset clears localStorage game state', async ({ playingGame, setupPage, page }) => {
    await playingGame.resetGame();
    await expect(setupPage.root).toBeInViewport();
    await expect(playingGame.board).toHaveCount(0);
    await expect.poll(() => readState(page)).toBeNull();
  });
});

test.describe('Error Guessing — corrupt state', () => {
  const broken = [
    ['corrupt JSON', '{ corrupt json !!!'],
    ['valid JSON of wrong shape: empty object', '{}'],
    ['valid JSON of wrong shape: array', '[]'],
  ];

  for (const [name, raw] of broken) {
    test(`${name} → setup page, not a blank screen`, async ({ freshSetup: setupPage, page }) => {
      await reloadWithStorage(page, raw);
      await expect(setupPage.root).toBeVisible();
    });
  }

  test('missing optional fields in state load gracefully', async ({ freshSetup: setupPage, gamePage, page }) => {
    // Backward compatibility: fields added in later versions are absent
    const state = JSON.parse(makePlayingState());
    delete state.bgMusicEnabled;
    delete state.bgMusicVolume;
    delete state.config.playerNames;
    await reloadWithStorage(page, JSON.stringify(state));

    await expect(gamePage.cells).toHaveCount(5);
    await expect(setupPage.root).toHaveCount(0);
  });

  test('empty localStorage → clean setup page', async ({ freshSetup: setupPage }) => {
    await expect(setupPage.root).toBeVisible();
    await expect(setupPage.continueGameBtn).toHaveCount(0);
  });
});
