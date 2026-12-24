import { test as base, type Clock } from '@playwright/test';
import { SetupPage } from '../pages/SetupPage';
import { GamePage }  from '../pages/GamePage';
import { FinalPage } from '../pages/FinalPage';
import { injectGameState, makePlayingState, makeInputPhaseState } from '../helpers/gameHelpers';

type GameFixtures = {
  setupPage: SetupPage;
  /** Setup screen, already opened with empty storage (every test gets a fresh context). */
  freshSetup: SetupPage;
  gamePage: GamePage;
  finalPage: FinalPage;

  /** Open the app with the given saved state (default: running game, spin phase). */
  loadGame: (state?: string) => Promise<GamePage>;
  /** Running game, spin phase. */
  playingGame: GamePage;
  /** Running game, letter-guessing phase: word СЛОВО, sector 200. */
  inputPhase: GamePage;

  /** Paused fake clock: app timers move only on `frozenClock.runFor()`. */
  frozenClock: Clock;
  /** Console errors and uncaught exceptions collected since the test started. */
  consoleErrors: string[];
};

export const test = base.extend<GameFixtures>({
  setupPage: async ({ page }, use) => {
    await use(new SetupPage(page));
  },

  freshSetup: async ({ setupPage }, use) => {
    await setupPage.goto();
    await use(setupPage);
  },

  gamePage: async ({ page }, use) => {
    await use(new GamePage(page));
  },

  finalPage: async ({ page }, use) => {
    await use(new FinalPage(page));
  },

  loadGame: async ({ page, gamePage }, use) => {
    await use(async (state = makePlayingState()) => {
      await page.goto('./');
      await injectGameState(page, state);
      return gamePage;
    });
  },

  playingGame: async ({ loadGame }, use) => {
    await use(await loadGame());
  },

  inputPhase: async ({ loadGame }, use) => {
    await use(await loadGame(makeInputPhaseState()));
  },

  frozenClock: async ({ page }, use) => {
    await page.clock.install({ time: new Date('2030-01-01T00:00:00Z') });
    await page.clock.pauseAt(new Date('2030-01-01T00:01:00Z'));
    await use(page.clock);
  },

  consoleErrors: async ({ page }, use) => {
    const errors: string[] = [];
    page.on('console', (msg) => {
      if (msg.type() === 'error') errors.push(msg.text());
    });
    page.on('pageerror', (error) => errors.push(error.message));
    await use(errors);
  },
});

export { expect } from '@playwright/test';
export * from '../helpers/gameHelpers';
