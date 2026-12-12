import React, { act } from 'react';
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { createRoot, type Root } from 'react-dom/client';
import Calendar from '../components/Calendar';
import DailySummary from '../components/DailySummary';
import Train from '../components/Train';
import { setProgramStartDate } from '../utils/training';
import type { DailyEntry } from '../types';

/**
 * Today is pinned to Saturday 12 Dec 2026 so Monday 14 Dec — the baseline
 * test, two days out — stays in the future no matter when the suite runs.
 */
const TODAY = new Date('2026-12-12T12:00:00');
const MONDAY = new Date('2026-12-14T00:00:00');

const emptyDay = (date: string): DailyEntry => ({
  date,
  foodEntries: [],
  exercises: [],
  totalCalories: 0,
  totalProtein: 0,
  totalCarbs: 0,
  totalFats: 0,
  totalExerciseCalories: 0,
  netCalories: 0,
});

let container: HTMLDivElement;
let root: Root | undefined;

beforeEach(() => {
  root = undefined;
  localStorage.clear();
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(TODAY);
  container = document.createElement('div');
  document.body.appendChild(container);
});

afterEach(() => {
  act(() => { root?.unmount(); });
  container.remove();
  vi.useRealTimers();
});

const render = (node: React.ReactElement) => {
  act(() => {
    if (!root) root = createRoot(container);
    root.render(node);
  });
};

describe('future days on the calendar', () => {
  it('selects Monday 14 Dec and does not paint it met or missed', () => {
    const picked: Date[] = [];
    render(React.createElement(Calendar, {
      selectedDate: TODAY,
      onDateSelect: (date: Date) => picked.push(date),
    }));

    const monday = container.querySelector('button[aria-label="14 December 2026, upcoming"]') as HTMLButtonElement;
    expect(monday, 'Monday 14 Dec is on the December grid').toBeTruthy();
    expect(monday.disabled).toBe(false);
    expect(monday.className).toContain('cursor-pointer');
    expect(monday.className).toContain('bg-gray-200');
    expect(monday.className).not.toContain('bg-green-500');
    expect(monday.className).not.toContain('bg-red-500');
    expect(monday.className).not.toContain('bg-yellow-500');
    expect(monday.className).not.toContain('cursor-not-allowed');

    act(() => { monday.click(); });
    expect(picked).toHaveLength(1);
    expect(picked[0].getFullYear()).toBe(2026);
    expect(picked[0].getMonth()).toBe(11);
    expect(picked[0].getDate()).toBe(14);

    render(React.createElement(Calendar, {
      selectedDate: picked[0],
      onDateSelect: () => {},
    }));
    const selected = container.querySelector('button[aria-label="14 December 2026, upcoming"]') as HTMLButtonElement;
    expect(selected.className).toContain('ring-primary-600');
    expect(selected.className).toContain('bg-gray-200');
  });
});

describe('a future date on Train and nutrition', () => {
  it('previews the baseline session without treating the empty day as missed', () => {
    setProgramStartDate('2026-12-14');
    render(React.createElement(Train, { selectedDate: MONDAY, onUpdate: () => {} }));
    const text = container.textContent ?? '';
    expect(text).toContain('Preview — upcoming session');
    expect(text).toContain('Baseline');
    expect(text).toContain('Incline DB press');
    expect(text).toContain('Pull-up');
    // The start date is stored, but opening the preview does not log the session.
    const stored = JSON.parse(localStorage.getItem('health_training_v1')!) as { logs: Record<string, unknown> };
    expect(stored.logs['2026-12-14']).toBeUndefined();

    render(React.createElement(DailySummary, {
      selectedDate: MONDAY,
      dailyEntry: emptyDay('2026-12-14'),
      onUpdate: () => {},
    }));
    expect(container.textContent).toContain('Upcoming day');
    expect(container.textContent).toContain('Monday, December 14, 2026');
    const bar = container.querySelector('[data-testid="calorie-bar"]') as HTMLElement;
    expect(bar.className).not.toContain('bg-red-500');
    expect(bar.className).toContain('bg-gray-300');
  });
});
