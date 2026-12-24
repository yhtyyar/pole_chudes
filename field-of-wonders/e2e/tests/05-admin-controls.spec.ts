/**
 * 05 — Admin controls tests
 *
 * Test design techniques:
 *  - Decision Table: each admin action → expected state change
 *  - Use Case Testing: host corrects mistake (force reveal, prev player)
 *  - Error Guessing: clicking admin buttons in wrong phase
 */
import { test, expect, makeInputPhaseState } from '../fixtures/index';

test.describe('Admin panel — visibility', () => {
  test('admin panel toggle button is visible', async ({ playingGame }) => {
    await expect(playingGame.adminPanelToggle).toBeVisible();
  });

  test('clicking panel header collapses admin panel', async ({ playingGame }) => {
    await playingGame.adminPanelToggle.click();
    await expect(playingGame.nextPlayerBtn).toBeHidden();
  });

  test('clicking panel header again expands it', async ({ playingGame }) => {
    await playingGame.adminPanelToggle.click(); // collapse
    await playingGame.adminPanelToggle.click(); // expand
    await expect(playingGame.nextPlayerBtn).toBeVisible();
  });
});

test.describe('Admin panel — next/prev player', () => {
  test('next player button is enabled during playing status', async ({ playingGame }) => {
    await expect(playingGame.nextPlayerBtn).toBeEnabled();
  });

  test('prev player button is enabled during playing status', async ({ playingGame }) => {
    await expect(playingGame.prevPlayerBtn).toBeEnabled();
  });

  test('clicking next player moves the turn to the next player', async ({ playingGame }) => {
    await expect(playingGame.currentPlayer).toContainText('Игрок 1');
    await playingGame.nextPlayerBtn.click();
    await expect(playingGame.currentPlayer).toContainText('Игрок 2');
    await expect(playingGame.playerCard(1)).toHaveAttribute('aria-current', 'true');
    await expect(playingGame.playerCard(0)).not.toHaveAttribute('aria-current');
  });

  test('clicking prev player on the first player wraps to the last one', async ({ playingGame }) => {
    await playingGame.prevPlayerBtn.click();
    await expect(playingGame.currentPlayer).toContainText('Игрок 2');
  });
});

test.describe('Admin panel — bankrupt', () => {
  test('force bankrupt button is enabled in input phase', async ({ inputPhase }) => {
    await expect(inputPhase.forceBankruptBtn).toBeEnabled();
  });

  test('force bankrupt burns the round score', async ({ frozenClock: _, loadGame }) => {
    const state = JSON.parse(makeInputPhaseState());
    state.players[0] = { ...state.players[0], score: 300, roundScore: 300 };
    const game = await loadGame(JSON.stringify(state));
    await expect(game.playerCard(0)).toContainText('+300');

    await game.forceBankruptBtn.click();
    await expect(game.playerCard(0)).not.toContainText('+300');
    await expect(game.playerCard(0).locator('svg.lucide-skull')).toBeVisible();
  });

  test('force bankrupt switches to next player (spin phase) after 1.5 s', async ({ frozenClock, loadGame }) => {
    const game = await loadGame(makeInputPhaseState());
    await game.forceBankruptBtn.click();
    await expect(game.letterInput).toHaveCount(0);
    await expect(game.currentPlayer).toContainText('Игрок 1');

    await frozenClock.runFor(1500);
    await expect(game.currentPlayer).toContainText('Игрок 2');
    await expect(game.spinDrumBtn).toBeEnabled();
  });
});

test.describe('Admin panel — mark winner', () => {
  test('mark winner button is enabled in input phase', async ({ inputPhase }) => {
    await expect(inputPhase.markWinnerBtn).toBeEnabled();
  });

  test('mark winner adds the 1500 bonus and completes the round', async ({ inputPhase }) => {
    await inputPhase.markWinnerBtn.click();
    await expect(inputPhase.roundCompleteOverlay).toBeVisible();
    await expect(inputPhase.playerScores).toHaveText(['1500', '0']);
  });

  test('round complete overlay shows current round word', async ({ inputPhase }) => {
    await inputPhase.markWinnerBtn.click();
    await expect(inputPhase.roundCompleteOverlay).toContainText('СЛОВО');
  });
});

test.describe('Admin panel — force reveal letter', () => {
  test('reveal letter input is visible', async ({ playingGame }) => {
    await expect(playingGame.revealLetterInput).toBeVisible();
  });

  test('reveal letter button is disabled when input is empty', async ({ playingGame }) => {
    await expect(playingGame.revealLetterBtn).toBeDisabled();
  });

  test('typing a letter enables the reveal button', async ({ playingGame }) => {
    await playingGame.revealLetterInput.fill('С');
    await expect(playingGame.revealLetterBtn).toBeEnabled();
  });

  test('reveal letter С opens the correct cell in СЛОВО', async ({ playingGame }) => {
    await playingGame.revealLetter('С');
    await expect(playingGame.boardCell(0)).toHaveAttribute('data-revealed', 'true');
    await expect(playingGame.revealedCells).toHaveCount(1);
  });

  test('reveal letter clears input after click', async ({ playingGame }) => {
    await playingGame.revealLetter('С');
    await expect(playingGame.revealLetterInput).toHaveValue('');
  });

  test('reveal letter does not change player scores (no points)', async ({ inputPhase }) => {
    await inputPhase.revealLetter('С');
    await expect(inputPhase.revealedCells).toHaveCount(1);
    await expect(inputPhase.playerScores).toHaveText(['0', '0']);
  });
});

test.describe('Admin panel — reveal all letters of word', () => {
  test('revealing all letters triggers round complete', async ({ playingGame }) => {
    for (const letter of ['С', 'Л', 'О', 'В']) await playingGame.revealLetter(letter);
    await expect(playingGame.revealedCells).toHaveCount(5);
    await expect(playingGame.roundCompleteOverlay).toBeVisible();
  });
});

test.describe('Admin panel — hotkeys', () => {
  test('Space bar triggers drum spin', async ({ playingGame, page }) => {
    await playingGame.board.click(); // make sure no input is focused
    await page.keyboard.press('Space');
    await expect(playingGame.spinDrumBtn).toBeDisabled();
    await expect(playingGame.drumResult).toHaveText('Крутится…');
  });

  test('N key advances to next player', async ({ playingGame, page }) => {
    await playingGame.board.click();
    await page.keyboard.press('n');
    await expect(playingGame.currentPlayer).toContainText('Игрок 2');
  });
});
