import { type Page, type Locator } from '@playwright/test';

/**
 * Page Object Model for the Setup (configuration) page.
 * The form inputs have no labels, so they are addressed by data-testid.
 */
export class SetupPage {
  readonly page: Page;

  readonly root: Locator;
  readonly heading: Locator;

  // Header
  readonly continueGameBtn: Locator;
  readonly themeToggle: Locator;
  readonly rulesBtn: Locator;
  readonly rulesHeading: Locator;

  // Groups
  readonly addGroupBtn: Locator;
  readonly groupNameInputs: Locator;

  // Rounds
  readonly addRoundBtn: Locator;
  readonly roundWordInputs: Locator;
  readonly finalToggle: Locator;
  readonly finalWordInput: Locator;

  // Footer
  readonly startGameBtn: Locator;

  constructor(page: Page) {
    this.page = page;

    this.root    = page.getByTestId('setup-page');
    this.heading = page.getByRole('heading', { level: 1 });

    this.continueGameBtn = page.getByTestId('continue-game-btn');
    this.themeToggle     = page.getByRole('button', { name: /^(Светлая|Тёмная) тема$/ });
    this.rulesBtn        = page.getByRole('button', { name: 'Открыть правила игры' });
    this.rulesHeading    = page.getByRole('heading', { name: 'Правила игры «Поле чудес»' });

    this.addGroupBtn     = page.getByTestId('add-group-btn');
    this.groupNameInputs = page.locator('[data-testid^="group-name-input-"]');

    this.addRoundBtn     = page.getByTestId('add-round-btn');
    this.roundWordInputs = page.locator('[data-testid^="round-word-input-"]');
    this.finalToggle     = page.getByTestId('final-toggle');
    this.finalWordInput  = page.getByTestId('final-word-input');

    this.startGameBtn = page.getByTestId('start-game-btn');
  }

  async goto() {
    await this.page.goto('./'); // relative: the app lives under a base path
    await this.root.waitFor();
  }

  groupNameInput(i: number): Locator {
    return this.page.getByTestId(`group-name-input-${i}`);
  }

  removeGroupBtn(i: number): Locator {
    return this.page.getByTestId(`remove-group-btn-${i}`);
  }

  roundWordInput(i: number): Locator {
    return this.page.getByTestId(`round-word-input-${i}`);
  }

  roundQuestionInput(i: number): Locator {
    return this.page.getByTestId(`round-question-input-${i}`);
  }

  removeRoundBtn(i: number): Locator {
    return this.page.getByTestId(`remove-round-btn-${i}`);
  }

  /** Validation message with the given text */
  validationError(text: string): Locator {
    return this.page.getByText(text, { exact: true }).first();
  }

  /** Fill the minimal form needed to start a single-round game. */
  async fillMinimalForm(word: string, question: string) {
    await this.roundWordInput(0).fill(word);
    await this.roundQuestionInput(0).fill(question);
  }

  async startGame() {
    await this.startGameBtn.click();
  }
}
