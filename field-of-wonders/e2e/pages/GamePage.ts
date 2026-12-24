import { type Page, type Locator } from '@playwright/test';

/**
 * Page Object Model for the Game page.
 * Role locators where the control has a stable accessible name,
 * data-testid where it has none or the name changes with state.
 */
export class GamePage {
  readonly page: Page;

  // Board
  readonly board: Locator;
  readonly cells: Locator;
  readonly revealedCells: Locator;

  // Drum
  readonly spinDrumBtn: Locator;
  readonly drumResult: Locator;

  // Letter input
  readonly letterInput: Locator;
  readonly submitLetterBtn: Locator;
  readonly wordModeBtn: Locator;
  readonly wordInput: Locator;
  readonly submitWordBtn: Locator;

  // Players
  readonly currentPlayer: Locator;
  readonly playerScores: Locator;

  // Timer
  readonly timerDisplay: Locator;
  readonly inlinePauseBtn: Locator;
  readonly inlineResumeBtn: Locator;

  // Admin panel
  readonly adminPanelToggle: Locator;
  readonly nextPlayerBtn: Locator;
  readonly prevPlayerBtn: Locator;
  readonly forceBankruptBtn: Locator;
  readonly markWinnerBtn: Locator;
  readonly revealLetterInput: Locator;
  readonly revealLetterBtn: Locator;
  readonly startTimerBtn: Locator;
  readonly pauseTimerBtn: Locator;
  readonly resumeTimerBtn: Locator;
  readonly resetTimerBtn: Locator;
  readonly extendTimerBtn: Locator;

  // Header
  readonly muteBtn: Locator;
  readonly resetGameBtn: Locator;

  // Question
  readonly hideQuestionBtn: Locator;
  readonly showQuestionBtn: Locator;

  // Modals
  readonly confirmResetBtn: Locator;
  readonly roundCompleteOverlay: Locator;
  readonly nextRoundBtn: Locator;
  readonly startFinalBtn: Locator;

  constructor(page: Page) {
    this.page = page;
    const button = (name: string | RegExp) => page.getByRole('button', { name, exact: true });

    this.board         = page.getByTestId('board');
    this.cells         = this.board.locator('[data-testid^="board-cell-"]');
    this.revealedCells = this.board.locator('[data-testid^="board-cell-"][data-revealed="true"]');

    this.spinDrumBtn = page.getByTestId('spin-drum-btn'); // name changes while spinning
    this.drumResult  = page.getByTestId('drum-result');

    this.letterInput     = page.getByTestId('letter-input');
    this.submitLetterBtn = button('Назвать');
    this.wordModeBtn     = button('Всё слово');
    this.wordInput       = page.getByTestId('word-input');
    this.submitWordBtn   = page.getByTestId('submit-word-btn');

    this.currentPlayer = page.getByTestId('current-player');
    this.playerScores  = page.getByTestId('player-score');

    this.timerDisplay    = page.getByTestId('timer-display');
    this.inlinePauseBtn  = button('⏸ Пауза');
    this.inlineResumeBtn = button('▶ Продолжить');

    this.adminPanelToggle  = button('Панель ведущего');
    this.nextPlayerBtn     = button('Следующий');
    this.prevPlayerBtn     = button('Предыдущий');
    this.forceBankruptBtn  = button('Банкрот');
    this.markWinnerBtn     = button('Победитель');
    this.revealLetterInput = page.getByTestId('reveal-letter-input');
    this.revealLetterBtn   = button('Открыть букву');
    this.startTimerBtn     = button('Запустить');
    this.pauseTimerBtn     = button('Пауза');
    this.resumeTimerBtn    = button('Продолжить');
    this.resetTimerBtn     = button('Сбросить таймер до 20 секунд');
    this.extendTimerBtn    = page.getByTitle('Добавить 10 секунд к таймеру'); // the Timer widget has its own «+10с»

    this.muteBtn      = button(/^(Выключить|Включить) звук$/);
    this.resetGameBtn = button('Сбросить игру');

    this.hideQuestionBtn = button(/Скрыть$/);
    this.showQuestionBtn = button(/Показать$/);

    this.confirmResetBtn      = page.getByTestId('confirm-reset-btn');
    this.roundCompleteOverlay = page.getByTestId('round-complete-overlay');
    this.nextRoundBtn         = page.getByTestId('next-round-btn');
    this.startFinalBtn        = page.getByTestId('start-final-btn');
  }

  /** Board cell at position i (0-indexed) */
  boardCell(i: number): Locator {
    return this.page.getByTestId(`board-cell-${i}`);
  }

  /** Header score card of the i-th player in the current round */
  playerCard(i: number): Locator {
    return this.page.getByTestId(`player-card-${i}`);
  }

  async submitLetter(letter: string) {
    await this.letterInput.fill(letter);
    await this.submitLetterBtn.click();
  }

  async submitWord(word: string) {
    await this.wordModeBtn.click();
    await this.wordInput.fill(word);
    await this.submitWordBtn.click();
  }

  /** Reveal a letter via admin panel */
  async revealLetter(letter: string) {
    await this.revealLetterInput.fill(letter);
    await this.revealLetterBtn.click();
  }

  /**
   * Spin the real drum with a predetermined outcome: the app picks the sector
   * with Math.random(), so it is pinned to `random` before the click.
   */
  async spinTo(random: number) {
    await this.page.evaluate((value) => { Math.random = () => value; }, random);
    await this.spinDrumBtn.click();
  }

  async resetGame() {
    await this.resetGameBtn.click();
    await this.confirmResetBtn.click();
  }
}
