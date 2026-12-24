/**
 * 06 — Round transition tests
 *
 * Test design techniques:
 *  - State Transition: playing → roundComplete → nextRound / final / gameComplete
 *  - Use Case Testing: multi-round game progression, final round flow
 */
import { test, expect, makePlayingState, makeRoundCompleteState, makeGameCompleteState } from '../fixtures/index';

/** Last regular round just completed, a final round with `finalWord` is next. */
function lastRoundCompleteState(finalWord: string): string {
  const state = JSON.parse(makeRoundCompleteState());
  state.config.rounds = [
    { id: 0, word: 'СЛОВО', question: 'Q1', completed: true, isFinal: false },
    { id: 1, word: finalWord, question: 'QF', completed: false, isFinal: true },
  ];
  state.currentRound = 0;
  return JSON.stringify(state);
}

test.describe('Round complete overlay', () => {
  test('round complete overlay is visible', async ({ loadGame }) => {
    const game = await loadGame(makeRoundCompleteState());
    await expect(game.roundCompleteOverlay).toBeVisible();
  });

  test('next round button is visible (more rounds available)', async ({ loadGame }) => {
    const game = await loadGame(makeRoundCompleteState());
    await expect(game.nextRoundBtn).toBeVisible();
  });

  test('clicking next round dismisses overlay and shows new board', async ({ loadGame }) => {
    const game = await loadGame(makeRoundCompleteState());
    await game.nextRoundBtn.click();
    await expect(game.roundCompleteOverlay).toBeHidden();
    await expect(game.cells).toHaveCount(3); // МИР
  });

  test('next round resets board cells to unrevealed', async ({ loadGame }) => {
    const game = await loadGame(makeRoundCompleteState());
    await expect(game.revealedCells).toHaveCount(5);
    await game.nextRoundBtn.click();
    await expect(game.cells).toHaveCount(3);
    await expect(game.revealedCells).toHaveCount(0);
  });
});

test.describe('Final round transition', () => {
  test('start final button appears after last regular round completes', async ({ loadGame }) => {
    const game = await loadGame(lastRoundCompleteState('ФИНАЛ'));
    await expect(game.startFinalBtn).toBeVisible();
    await expect(game.nextRoundBtn).toHaveCount(0);
  });

  for (const finalWord of ['ФИНАЛ', 'ПОБЕДА']) {
    test(`clicking start final loads the configured final word (${finalWord}) on the board`, async ({ loadGame }) => {
      const game = await loadGame(lastRoundCompleteState(finalWord));
      await game.startFinalBtn.click();
      await expect(game.cells).toHaveCount(finalWord.length);
      await expect(game.revealedCells).toHaveCount(0);
    });
  }
});

test.describe('Game complete → Final page', () => {
  test.beforeEach(async ({ loadGame }) => {
    await loadGame(makeGameCompleteState());
  });

  test('final page shows the winner of the final', async ({ finalPage }) => {
    await expect(finalPage.finalPage).toBeVisible();
    await expect(finalPage.winnerCard).toContainText('Игрок 1');
    await expect(finalPage.winnerCard).toContainText('1500 очков');
  });

  test('final page shows congratulations heading', async ({ finalPage }) => {
    await expect(finalPage.heading).toHaveText('Поздравляем!');
  });

  test('"New game" button navigates back to setup', async ({ finalPage, page }) => {
    await finalPage.newGameBtn.click();
    await expect(page.getByTestId('setup-page')).toBeVisible();
    await expect(finalPage.finalPage).toHaveCount(0);
  });

  test('"Repeat game" button loads a new game with same config', async ({ finalPage, gamePage }) => {
    await finalPage.repeatGameBtn.click();
    await expect(gamePage.cells).toHaveCount(5);
    await expect(gamePage.revealedCells).toHaveCount(0);
    await expect(gamePage.playerScores).toHaveText(['0', '0']);
  });
});

test.describe('Multi-round progression (State Transition)', () => {
  test('complete a regular round via admin reveal and move to the next one', async ({ loadGame, page }) => {
    const state = JSON.parse(makePlayingState());
    state.config.rounds = [
      { id: 0, word: 'МИР', question: 'Слово, означающее покой', completed: false, isFinal: false },
      { id: 1, word: 'ДОМ', question: 'Место где живут люди', completed: false, isFinal: false },
      { id: 2, word: 'МЯЧ', question: 'Финальный вопрос', completed: false, isFinal: true },
    ];
    state.board = { word: 'МИР', revealed: [false, false, false] };
    const game = await loadGame(JSON.stringify(state));

    for (const letter of ['М', 'И', 'Р']) await game.revealLetter(letter);
    await expect(game.roundCompleteOverlay).toBeVisible();

    await game.nextRoundBtn.click();
    await expect(page.getByText('Место где живут люди')).toBeVisible();
    await expect(game.cells).toHaveCount(3);
    await expect(game.revealedCells).toHaveCount(0);
  });
});
