import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { renderHook } from '@testing-library/react';
import { useGameStore } from '../stores/gameStore';
import { useHotkeys } from '../hooks/useHotkeys';
import { loadState } from '../utils/storage';
import type { SetupForm } from '../types';

const FORM: SetupForm = {
  groups: ['Группа 1'],
  playerNames: [],
  playersPerGroup: [5],
  rounds: [
    { word: 'СЛОВО', question: 'Вопрос' },
    { word: 'ФИНАЛ', question: 'Финальный вопрос' },
  ],
};

function startInInputPhase(timerRunning: boolean) {
  useGameStore.getState().resetGame();
  useGameStore.getState().startGame(FORM);
  useGameStore.setState((s) => ({
    turn: { ...s.turn, phase: 'input', sector: { type: 'points', value: 200 }, timerRunning },
  }));
}

function pressKey(code: string) {
  window.dispatchEvent(new KeyboardEvent('keydown', { code }));
}

describe('regression: Esc toggles the timer pause both ways', () => {
  beforeEach(() => localStorage.clear());

  it('pauses a running timer and resumes it with a second Esc', () => {
    startInInputPhase(true);
    const { rerender } = renderHook(() => useHotkeys());

    pressKey('Escape');
    expect(useGameStore.getState().turn.timerRunning).toBe(false);

    rerender();
    pressKey('Escape');
    expect(useGameStore.getState().turn.timerRunning).toBe(true);
  });

  it('works while the letter input has focus, but not from other inputs', () => {
    startInInputPhase(true);
    renderHook(() => useHotkeys());
    const letter = document.createElement('input');
    letter.setAttribute('data-game-input', '');
    const other = document.createElement('input');
    document.body.append(letter, other);

    other.dispatchEvent(new KeyboardEvent('keydown', { code: 'Escape', bubbles: true }));
    expect(useGameStore.getState().turn.timerRunning).toBe(true);

    letter.dispatchEvent(new KeyboardEvent('keydown', { code: 'Escape', bubbles: true }));
    expect(useGameStore.getState().turn.timerRunning).toBe(false);
    letter.remove();
    other.remove();
  });

  it('does not start the timer outside the letter-input phase', () => {
    startInInputPhase(false);
    useGameStore.setState((s) => ({ turn: { ...s.turn, phase: 'spin' } }));
    renderHook(() => useHotkeys());

    pressKey('Escape');
    expect(useGameStore.getState().turn.timerRunning).toBe(false);
  });
});

describe('regression: corrupted saved state does not crash the app', () => {
  beforeEach(() => localStorage.clear());

  it.each([
    ['empty object', '{}'],
    ['array', '[]'],
    ['null', 'null'],
    ['config without groups', '{"config":{},"players":[],"board":{},"turn":{},"gameStatus":"playing"}'],
  ])('%s is ignored', (_name, raw) => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => {});
    localStorage.setItem('pole_chudes_state', raw);

    expect(loadState()).toBeNull();
    expect(useGameStore.getState().loadSavedState()).toBe(false);
    error.mockRestore();
  });
});

describe('regression: a manual turn change cancels the pending automatic one', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.useFakeTimers();
    startInInputPhase(true);
  });

  afterEach(() => vi.useRealTimers());

  it('wrong letter + manual "next player" moves the turn exactly once', () => {
    useGameStore.getState().setPendingLetter('Ж');
    useGameStore.getState().submitLetter();
    expect(useGameStore.getState().turn.phase).toBe('result');

    useGameStore.getState().nextPlayer();
    vi.advanceTimersByTime(5000);

    expect(useGameStore.getState().turn.currentPlayerIndex).toBe(1);
  });

  it('the automatic turn change still happens when nobody intervenes', () => {
    useGameStore.getState().setPendingLetter('Ж');
    useGameStore.getState().submitLetter();
    vi.advanceTimersByTime(5000);

    expect(useGameStore.getState().turn.currentPlayerIndex).toBe(1);
  });

  it('resetting the game cancels the pending turn change', () => {
    useGameStore.getState().setPendingLetter('Ж');
    useGameStore.getState().submitLetter();
    useGameStore.getState().resetGame();
    useGameStore.getState().startGame(FORM);
    vi.advanceTimersByTime(5000);

    expect(useGameStore.getState().turn.currentPlayerIndex).toBe(0);
  });
});
