/**
 * 04 — Timer tests
 *
 * Test design techniques:
 *  - State Transition: timerRunning=false → running → paused → 0 → auto-advance
 *  - Boundary Value Analysis: timer at 1 (triggers expiry), timer at 20 (max/reset)
 *
 * Time is controlled with page.clock (the `frozenClock` fixture), so every
 * value is exact and no test waits for real seconds.
 */
import { test, expect, makePlayingState } from '../fixtures/index';

/** Input phase with the given timer value */
function timerState(timer: number, timerRunning: boolean): string {
  return makePlayingState({
    turn: {
      currentPlayerIndex: 0,
      timer,
      timerRunning,
      sector: { type: 'points', value: 200 },
      drumSpinning: false,
      phase: 'input',
      pendingLetter: '',
      extraTurn: false,
      bankAmount: 0,
      lastWrongLetter: '',
    },
  });
}

test.describe('Timer — display', () => {
  test('timer shows 20 in spin phase', async ({ playingGame }) => {
    await expect(playingGame.timerDisplay).toHaveText('20');
  });

  test('timer display shows the saved value in input phase', async ({ frozenClock: _, loadGame }) => {
    const game = await loadGame(timerState(12, true));
    await expect(game.timerDisplay).toHaveText('12');
  });

  test('BVA: timer at 1 second is displayed correctly', async ({ frozenClock: _, loadGame }) => {
    const game = await loadGame(timerState(1, true));
    await expect(game.timerDisplay).toHaveText('1');
  });
});

test.describe('Timer — admin controls (AdminControls panel)', () => {
  test('Pause button stops the timer', async ({ frozenClock, loadGame }) => {
    const game = await loadGame(timerState(14, true));
    await game.pauseTimerBtn.click();
    await frozenClock.runFor(3000);
    await expect(game.timerDisplay).toHaveText('14');
  });

  test('Resume button in admin panel re-starts timer from current value', async ({ frozenClock, loadGame }) => {
    const game = await loadGame(timerState(8, false));
    await game.resumeTimerBtn.click();
    await frozenClock.runFor(2000);
    await expect(game.timerDisplay).toHaveText('6');
  });

  test('Reset timer button (↺) resets to 20 and stays paused', async ({ frozenClock, loadGame }) => {
    const game = await loadGame(timerState(5, false));
    await game.resetTimerBtn.click();
    await expect(game.timerDisplay).toHaveText('20');
    await frozenClock.runFor(2000);
    await expect(game.timerDisplay).toHaveText('20');
  });

  test('+10 seconds button extends timer by 10', async ({ loadGame }) => {
    const game = await loadGame(timerState(5, false));
    await game.extendTimerBtn.click();
    await expect(game.timerDisplay).toHaveText('15');
  });

  test('Start timer button runs from 20', async ({ frozenClock, loadGame }) => {
    const game = await loadGame(timerState(7, false));
    await game.startTimerBtn.click();
    await expect(game.timerDisplay).toHaveText('20');
    await frozenClock.runFor(2000);
    await expect(game.timerDisplay).toHaveText('18');
  });
});

test.describe('Timer — inline controls (Timer component, input phase)', () => {
  test('Pause button in Timer component pauses countdown', async ({ frozenClock, loadGame }) => {
    const game = await loadGame(timerState(14, true));
    await game.inlinePauseBtn.click();
    await frozenClock.runFor(3000);
    await expect(game.timerDisplay).toHaveText('14');
  });

  test('Escape key pauses timer', async ({ frozenClock, loadGame, page }) => {
    const game = await loadGame(timerState(14, true));
    await expect(game.inlinePauseBtn).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(game.inlineResumeBtn).toBeVisible();
    await expect(game.inlinePauseBtn).toHaveCount(0);
    await frozenClock.runFor(3000);
    await expect(game.timerDisplay).toHaveText('14');
  });

  test('Escape resumes a timer paused at the full 20 seconds', async ({ frozenClock, loadGame, page }) => {
    const game = await loadGame(timerState(20, false));
    await expect(game.inlineResumeBtn).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(game.inlinePauseBtn).toBeVisible();
    await frozenClock.runFor(1000);
    await expect(game.timerDisplay).toHaveText('19');
  });
});

test.describe('Timer — expiry behavior', () => {
  test('BVA: timer expires at 0 → turn passes to the next player after 2 s', async ({ frozenClock, loadGame }) => {
    const game = await loadGame(timerState(1, true));
    await expect(game.timerDisplay).toHaveText('1');

    await frozenClock.runFor(1000);
    await expect(game.timerDisplay).toHaveText('0');
    await expect(game.spinDrumBtn).toBeDisabled();

    await frozenClock.runFor(2000);
    await expect(game.spinDrumBtn).toBeEnabled();
    await expect(game.currentPlayer).toContainText('Игрок 2');
    await expect(game.timerDisplay).toHaveText('20');
  });
});
