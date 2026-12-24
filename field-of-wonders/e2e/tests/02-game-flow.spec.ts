/**
 * 02 — Basic game flow tests
 *
 * Test design techniques:
 *  - State Transition Testing: setup → playing → spin → input → result → next player
 *  - Use Case Testing: full happy-path round
 *  - Error Guessing: submit without letter, letter not in word
 */
import { test, expect, makeInputPhaseState, makeAlmostWonState } from '../fixtures/index';

test.describe('Game page — initial rendering', () => {
  test('board is visible with correct cell count (СЛОВО = 5 cells)', async ({ playingGame }) => {
    await expect(playingGame.board).toBeVisible();
    await expect(playingGame.cells).toHaveCount(5);
  });

  test('all cells start unrevealed', async ({ playingGame }) => {
    await expect(playingGame.cells).toHaveCount(5);
    await expect(playingGame.revealedCells).toHaveCount(0);
  });

  test('spin drum button is visible and enabled', async ({ playingGame }) => {
    await expect(playingGame.spinDrumBtn).toBeEnabled();
  });

  test('letter input is NOT visible in spin phase', async ({ playingGame }) => {
    await expect(playingGame.spinDrumBtn).toBeVisible();
    await expect(playingGame.letterInput).toHaveCount(0);
  });

  test('drum result badge invites to spin before the first spin', async ({ playingGame }) => {
    await expect(playingGame.drumResult).toContainText('Нажмите «Крутить»');
  });
});

test.describe('Game flow — input phase', () => {
  test('drum result badge shows the landed sector', async ({ inputPhase }) => {
    await expect(inputPhase.drumResult).toHaveText('200 очков');
  });

  test('letter input and submit button are visible', async ({ inputPhase }) => {
    await expect(inputPhase.letterInput).toBeVisible();
    await expect(inputPhase.submitLetterBtn).toBeVisible();
  });

  test('submit button is disabled when no letter entered', async ({ inputPhase }) => {
    await expect(inputPhase.submitLetterBtn).toBeDisabled();
  });

  test('typing a letter enables the submit button', async ({ inputPhase }) => {
    await inputPhase.letterInput.fill('С');
    await expect(inputPhase.submitLetterBtn).toBeEnabled();
  });

  test('correct letter (С) reveals only its cell', async ({ inputPhase }) => {
    await inputPhase.submitLetter('С');
    await expect(inputPhase.boardCell(0)).toHaveAttribute('data-revealed', 'true');
    await expect(inputPhase.revealedCells).toHaveCount(1);
  });

  test('correct letter — same player keeps the turn, scores and spins again', async ({ inputPhase }) => {
    await inputPhase.submitLetter('С');
    await expect(inputPhase.playerScores).toHaveText(['200', '0']);
    await expect(inputPhase.currentPlayer).toContainText('Игрок 1');
    await expect(inputPhase.spinDrumBtn).toBeEnabled();
  });

  test('wrong letter — turn passes to the next player after 1.5 s', async ({ frozenClock, loadGame }) => {
    const game = await loadGame(makeInputPhaseState());
    await game.submitLetter('Ж'); // not in СЛОВО
    await expect(game.currentPlayer).toContainText('Игрок 1');

    await frozenClock.runFor(1500);
    await expect(game.currentPlayer).toContainText('Игрок 2');
    await expect(game.playerCard(1)).toHaveAttribute('aria-current', 'true');
    await expect(game.revealedCells).toHaveCount(0);
  });

  test('wrong letter — error feedback shown ("нет в слове")', async ({ inputPhase, page }) => {
    await inputPhase.submitLetter('Ж');
    await expect(page.getByText('Буквы «Ж» нет в слове')).toBeVisible();
  });

  test('Enter key submits the letter', async ({ inputPhase }) => {
    await inputPhase.letterInput.fill('С');
    await inputPhase.letterInput.press('Enter');
    await expect(inputPhase.boardCell(0)).toHaveAttribute('data-revealed', 'true');
  });

  test('Ё is treated same as Е (normalization)', async ({ loadGame }) => {
    const game = await loadGame(makeInputPhaseState('ЗЕЛЕНЬ', 200));
    await game.submitLetter('Ё');
    // Е is at positions 1 and 3 in ЗЕЛЕНЬ
    await expect(game.boardCell(1)).toHaveAttribute('data-revealed', 'true');
    await expect(game.boardCell(3)).toHaveAttribute('data-revealed', 'true');
    await expect(game.revealedCells).toHaveCount(2);
  });
});

test.describe('Game flow — word submission mode', () => {
  test('clicking "Всё слово" tab shows word input', async ({ inputPhase }) => {
    await inputPhase.wordModeBtn.click();
    await expect(inputPhase.wordInput).toBeVisible();
    await expect(inputPhase.submitWordBtn).toBeVisible();
  });

  test('correct word → all cells revealed → round complete overlay', async ({ inputPhase }) => {
    await inputPhase.submitWord('СЛОВО');
    await expect(inputPhase.revealedCells).toHaveCount(5);
    await expect(inputPhase.roundCompleteOverlay).toBeVisible();
  });

  test('wrong word → no cells revealed, turn passes to the next player', async ({ frozenClock, loadGame }) => {
    const game = await loadGame(makeInputPhaseState());
    await game.submitWord('КОШКА');
    await expect(game.letterInput).toHaveCount(0);

    await frozenClock.runFor(1500);
    await expect(game.currentPlayer).toContainText('Игрок 2');
    await expect(game.revealedCells).toHaveCount(0);
    await expect(game.roundCompleteOverlay).toHaveCount(0);
  });
});

test.describe('Game flow — round complete', () => {
  test('guessing last letter triggers round-complete overlay', async ({ loadGame }) => {
    const game = await loadGame(makeAlmostWonState());
    await game.submitLetter('О');
    await expect(game.roundCompleteOverlay).toBeVisible();
  });

  test('round-complete overlay shows the word', async ({ loadGame }) => {
    const game = await loadGame(makeAlmostWonState());
    await game.submitLetter('О');
    await expect(game.roundCompleteOverlay).toContainText('СЛОВО');
  });
});

test.describe('Game flow — reset game', () => {
  test('clicking reset → confirm clears game state and shows setup', async ({ playingGame, setupPage, page }) => {
    await playingGame.resetGame();
    // Regression: the faded-out game page used to stay mounted above the setup form
    await expect(playingGame.board).toHaveCount(0);
    await expect(setupPage.root).toBeInViewport();
    await expect.poll(() => page.evaluate(() => localStorage.getItem('pole_chudes_state'))).toBeNull();
  });
});
