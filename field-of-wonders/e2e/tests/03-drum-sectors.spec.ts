/**
 * 03 — Drum sector behaviour: real spin → letter → score
 *
 * Test design techniques:
 *  - Decision Table Testing: each sector type → expected outcome
 *  - State Transition: spin → specific sector → input/result phase
 *
 * Strategy: the drum picks its sector with Math.random(), so the test pins that
 * value and drives the real button, animation and store — no state shortcuts.
 */
import { test, expect, makePlayingState, makeInputPhaseState } from '../fixtures/index';

/** Math.random() value that lands on the sector ending at `cumulativeWeight` of 72. */
const roll = (cumulativeWeight: number) => (cumulativeWeight - 0.5) / 72;

/** The real animation takes about 3.2 s; leave room for a slow runner. */
const SPIN_TIMEOUT = 10_000;

/** Game where player 1 already has points, so doubling and burning them is observable. */
function stateWithPoints(points: number, isBankrupt = false): string {
  const state = JSON.parse(makePlayingState());
  state.players[0] = { ...state.players[0], score: points, roundScore: points, isBankrupt };
  return JSON.stringify(state);
}

test.describe('Drum sectors — Decision Table', () => {
  /*
   * | Sector      | Letter in СЛОВО | Player 1 score        |
   * |-------------|-----------------|-----------------------|
   * | 200 points  | С (×1)          | 300 + 200 × 1 = 500   |
   * | 1000 points | О (×2)          | 300 + 1000 × 2 = 2300 |
   * | ×2 double   | С (×1)          | 300 × 2 = 600         |
   * | +1 extra    | О (×2)          | 300 + 100 × 2 = 500   |
   * | prize       | О (×2)          | 300 + 100 × 2 = 500   |
   * | bankrupt    | no input        | round points burn     |
   */
  const cases = [
    { name: '200 points',  random: roll(28), badge: '200 очков',     letter: 'С', score: '500' },
    { name: '1000 points', random: roll(57), badge: '1000 очков',    letter: 'О', score: '2300' },
    { name: '×2 double',   random: roll(61), badge: '×2 Удвоение',   letter: 'С', score: '600' },
    { name: '+1 extra',    random: roll(65), badge: '+1 Доп. буква', letter: 'О', score: '500' },
    { name: 'prize',       random: roll(72), badge: 'ПРИЗ',          letter: 'О', score: '500' },
  ];

  for (const { name, random, badge, letter, score } of cases) {
    test(`spin lands on ${name} → letter ${letter} → score ${score}`, async ({ loadGame }) => {
      const game = await loadGame(stateWithPoints(300));

      await game.spinTo(random);
      await expect(game.drumResult).toHaveText(badge, { timeout: SPIN_TIMEOUT });
      await game.submitLetter(letter);

      await expect(game.playerScores).toHaveText([score, '0']);
      await expect(game.currentPlayer).toContainText('Игрок 1');
    });
  }

  test('spin lands on bankrupt → no letter input, round points burn, turn passes', async ({ loadGame }) => {
    const game = await loadGame(stateWithPoints(300));
    await expect(game.playerCard(0)).toContainText('+300');

    await game.spinTo(roll(70));
    await expect(game.drumResult).toHaveText('БАНКРОТ', { timeout: SPIN_TIMEOUT });
    await expect(game.letterInput).toHaveCount(0);
    await expect(game.playerCard(0)).not.toContainText('+300');

    await expect(game.currentPlayer).toContainText('Игрок 2'); // auto-advance after 2 s
    await expect(game.spinDrumBtn).toBeEnabled();
  });

  test('Bankrupt state: player score card shows skull instead of the score', async ({ loadGame }) => {
    const game = await loadGame(stateWithPoints(500, true));

    await expect(game.playerCard(0).locator('svg.lucide-skull')).toBeVisible();
    await expect(game.playerScores.first()).not.toContainText('500');
    await expect(game.playerCard(1).locator('svg.lucide-skull')).toHaveCount(0);
  });
});

test.describe('Drum sectors — correct letter scoring', () => {
  test('Multiple occurrences: letter in word N times = value × N', async ({ loadGame }) => {
    const game = await loadGame(makeInputPhaseState('ОБОРОТ', 100));
    await game.submitLetter('О'); // positions 0, 2, 4
    await expect(game.revealedCells).toHaveCount(3);
    await expect(game.playerScores).toHaveText(['300', '0']);
  });
});
