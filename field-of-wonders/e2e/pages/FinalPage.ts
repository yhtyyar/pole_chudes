import { type Page, type Locator } from '@playwright/test';

/** Page Object Model for the Final (results) page. */
export class FinalPage {
  readonly finalPage: Locator;
  readonly heading: Locator;
  readonly winnerCard: Locator;
  readonly newGameBtn: Locator;
  readonly repeatGameBtn: Locator;

  constructor(page: Page) {
    this.finalPage     = page.getByTestId('final-page');
    this.heading       = page.getByRole('heading', { level: 1 });
    this.winnerCard    = page.getByTestId('final-winner-card');
    this.newGameBtn    = page.getByTestId('new-game-btn');
    this.repeatGameBtn = page.getByTestId('repeat-game-btn');
  }
}
