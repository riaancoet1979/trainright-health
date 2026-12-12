import React, { act } from 'react';
import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { createRoot, type Root } from 'react-dom/client';
import Train from '../components/Train';
import { setProgramStartDate, getSessionLog, updateSessionLog } from '../utils/training';

/**
 * Renders the Train tab against the real programme. Covers per-set RIR,
 * a note that persists, the per-exercise rest timer, and a Garage Block 12
 * log that still renders after that programme left the active plan.
 */

let container: HTMLDivElement;
let root: Root;

const mount = (date: Date) => {
  act(() => {
    root = createRoot(container);
    root.render(React.createElement(Train, { selectedDate: date, onUpdate: () => {} }));
  });
};

beforeEach(() => {
  localStorage.clear();
  container = document.createElement('div');
  document.body.appendChild(container);
});

afterEach(() => {
  act(() => { root?.unmount(); });
  container.remove();
});

// 2026-06-08 is a Monday → week 1 baseline.
const MONDAY = new Date('2026-06-08T09:00:00');

describe('Train tab — KB & DB 12', () => {
  it('renders the week-1 baseline instead of the old barbell push session', () => {
    setProgramStartDate('2026-06-08');
    mount(MONDAY);
    const text = container.textContent ?? '';
    expect(text).toContain('Baseline');
    expect(text).toContain('Incline DB press');
    expect(text).toContain('KB swing, 10 kg');
    expect(text).not.toContain('Barbell');
    expect(text).not.toContain('Dip');
  });

  it('shows the prescribed rest and RIR for a test lift', () => {
    setProgramStartDate('2026-06-08');
    mount(MONDAY);
    const text = container.textContent ?? '';
    expect(text).toContain('rest 2 min');
    expect(text).toContain('RIR 1–2');
  });

  it('gives every prescribed set a weight, reps AND RIR field', () => {
    setProgramStartDate('2026-06-08');
    mount(MONDAY);
    expect(container.querySelector('[aria-label="Set 1 weight"]')).toBeTruthy();
    expect(container.querySelector('[aria-label="Set 1 reps"]')).toBeTruthy();
    expect(container.querySelector('[aria-label="Set 1 reps in reserve"]')).toBeTruthy();
  });

  it('gives every exercise a note field', () => {
    setProgramStartDate('2026-06-08');
    mount(MONDAY);
    const notes = container.querySelectorAll('[aria-label="Exercise notes"]');
    expect(notes.length).toBe(11);
  });

  it('persists a per-exercise note — the field the old build never wrote', async () => {
    setProgramStartDate('2026-06-08');
    mount(MONDAY);
    const note = container.querySelector('[aria-label="Exercise notes"]') as HTMLTextAreaElement;
    const setter = Object.getOwnPropertyDescriptor(
      window.HTMLTextAreaElement.prototype, 'value',
    )!.set!;
    act(() => {
      setter.call(note, 'Left side lagging on the last set');
      note.dispatchEvent(new Event('input', { bubbles: true }));
    });
    // The note autosaves on a short debounce rather than on blur, so that
    // swipe-closing the app mid-sentence cannot lose it. Wait for that.
    await new Promise((r) => setTimeout(r, 900));
    const log = getSessionLog('2026-06-08');
    expect(log?.exercises['pullup_cluster']?.note).toBe('Left side lagging on the last set');
  });

  it('flushes an unsaved note when the app is backgrounded (pagehide)', async () => {
    setProgramStartDate('2026-06-08');
    mount(MONDAY);
    const note = container.querySelector('[aria-label="Exercise notes"]') as HTMLTextAreaElement;
    const setter = Object.getOwnPropertyDescriptor(
      window.HTMLTextAreaElement.prototype, 'value',
    )!.set!;
    act(() => {
      setter.call(note, 'swipe-closed mid-sentence');
      note.dispatchEvent(new Event('input', { bubbles: true }));
    });
    // Background the app BEFORE the debounce would have fired.
    act(() => { window.dispatchEvent(new Event('pagehide')); });
    expect(getSessionLog('2026-06-08')?.exercises['pullup_cluster']?.note)
      .toBe('swipe-closed mid-sentence');
  });

  it('persists a per-set RIR value', () => {
    setProgramStartDate('2026-06-08');
    mount(MONDAY);
    const rir = container.querySelector('[aria-label="Set 1 reps in reserve"]') as HTMLInputElement;
    const setter = Object.getOwnPropertyDescriptor(
      window.HTMLInputElement.prototype, 'value',
    )!.set!;
    act(() => {
      setter.call(rir, '2');
      rir.dispatchEvent(new Event('input', { bubbles: true }));
    });
    expect(getSessionLog('2026-06-08')?.exercises['pullup_cluster']?.sets[0].rir).toBe('2');
  });

  it('renders the programme notes card', () => {
    setProgramStartDate('2026-06-08');
    mount(MONDAY);
    expect(container.textContent).toContain('Programme notes');
  });

  it('shows a rest day on Saturday, and Upper C on Sunday', () => {
    setProgramStartDate('2026-06-08');
    mount(new Date('2026-06-13T09:00:00')); // Sat
    expect(container.textContent).toContain('Rest day');
    act(() => { root.unmount(); });
    mount(new Date('2026-06-14T09:00:00')); // Sun
    expect(container.textContent).toContain('Upper C');
    expect(container.textContent).not.toContain('Rest day');
  });

  it('keeps a Garage Block 12 log visible, sets and all', () => {
    setProgramStartDate('2026-06-08');
    updateSessionLog('2026-06-08', (l) => {
      l.dayKey = 'push';
      l.completed = true;
      l.exercises['bb_bench'] = { sets: [{ weight: '60', reps: '8', done: true }] };
    });
    mount(MONDAY);
    expect(container.textContent).toContain('Completed');
    expect(container.textContent).toContain('Barbell Bench Press');
    expect(container.textContent).toContain('60×8');
    expect(container.querySelector('[data-testid="historical-log"]')).toBeTruthy();
  });

  it('shows last session’s numbers for a recurring lift and fills them on request', () => {
    setProgramStartDate('2026-06-08');
    updateSessionLog('2026-06-08', (l) => {
      l.exercises['incline_db_press'] = { sets: [{ weight: '22', reps: '10', rir: '2', done: true }] };
      l.exercises['db_floor_press'] = { sets: [
        { weight: '20', reps: '12', rir: '1', done: false },
      ] };
    });
    mount(new Date('2026-06-15T09:00:00')); // week 2 Push A
    const lasts = Array.from(container.querySelectorAll('[data-testid="last-sets"]')).map((n) => n.textContent);
    expect(lasts).toContain('22×10 @2');
    // Floor press is on Push A in the reset, so last week’s test set shows up.
    expect(lasts.some((t) => t?.includes('20×12'))).toBe(true);

    const fill = container.querySelector('[aria-label="Fill Incline DB press from last session"]') as HTMLButtonElement;
    act(() => { fill.click(); });
    const press = getSessionLog('2026-06-15')?.exercises['incline_db_press']?.sets ?? [];
    // Three working sets, and the single test set is reused for the extras.
    expect(press.map((s) => `${s.weight}x${s.reps}`)).toEqual(['22x10', '22x10', '22x10']);
    expect(press.every((s) => !s.done && !s.rir)).toBe(true);
  });
});
