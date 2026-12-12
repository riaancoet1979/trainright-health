import { describe, it, expect, beforeEach } from 'vitest';
import {
  getWeekNum, getDayKeyForDate, getSessionForDate, adjustForReadiness,
  setProgramStartDate, importTrainRightBackup, getTrainingData,
  getTargetsForDate, TRAINING_KEY,
  getNextRotationDayKey, getSpacingGuards, updateSessionLog,
  DAY_KEY_TO_LETTER, LETTER_TO_DAY_KEY,
  getDayTypeForDate, isDayTypeOverridden, setDayTypeOverride,
  getLastExerciseLog, isSetLogged, getDayTypeTargets, saveDayTypeTargets,
  historicalLoggedExercises, canonicalSessionKey,
} from '../utils/training';
import {
  PHASES, getPhaseForWeek, DEFAULT_DAY_TYPE_TARGETS, PROGRAM_WEEKS,
  RECOMMENDED_START, PROGRAM_FINISH, WEEKLY_VOLUME, isDeloadWeek,
  LEAN_GAIN_TARGETS, LEAN_GAIN_TARGETS_V1,
} from '../data/program';
import type { ProgramExercise } from '../types/training';

beforeEach(() => {
  localStorage.clear();
});

describe('program data', () => {
  it('covers every week of the block exactly once, with no gaps', () => {
    const weeks = PHASES.flatMap((p) => p.weeks);
    expect(weeks.sort((a, b) => a - b))
      .toEqual(Array.from({ length: PROGRAM_WEEKS }, (_, i) => i + 1));
  });

  it('the recommended start puts week 12 on the week of Monday 1 March 2027', () => {
    const start = new Date(RECOMMENDED_START + 'T00:00:00');
    expect(start.getDay(), 'recommended start is a Monday').toBe(1);
    const finalMonday = new Date(start);
    finalMonday.setDate(finalMonday.getDate() + (PROGRAM_WEEKS - 1) * 7);
    expect(finalMonday.getFullYear()).toBe(2027);
    expect(finalMonday.getMonth()).toBe(2); // March
    expect(finalMonday.getDate()).toBe(1);
    const finalSunday = new Date(finalMonday);
    finalSunday.setDate(finalSunday.getDate() + 6);
    const iso = (d: Date) =>
      `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    expect(iso(finalSunday)).toBe(PROGRAM_FINISH);
    expect(iso(finalSunday)).toBe('2027-03-07');
  });

  it('finishes on one deload and retest', () => {
    const deloads = PHASES.filter((p) => p.deload);
    expect(deloads).toHaveLength(1);
    expect(deloads[0].weeks).toEqual([PROGRAM_WEEKS]);
    expect(deloads[0].label.toLowerCase()).toContain('retest');
  });

  it('every phase has all 6 sessions', () => {
    for (const p of PHASES) {
      expect(p.days.map((d) => d.key).sort())
        .toEqual(['legsA', 'pullA', 'pullB', 'pushA', 'pushB', 'upperC']);
    }
  });

  it('contains no dips and no barbell or EZ-bar work', () => {
    for (const p of PHASES) {
      for (const d of p.days) {
        for (const ex of d.exercises) {
          const name = ex.name.toLowerCase();
          expect(name, `${ex.id} in phase ${p.phase}`).not.toContain('dip');
          expect(name, `${ex.id} in phase ${p.phase}`).not.toContain('barbell');
          expect(name, `${ex.id} in phase ${p.phase}`).not.toContain('ez-bar');
          expect(name, `${ex.id} in phase ${p.phase}`).not.toContain('ez bar');
          expect(ex.category, `${ex.id} in phase ${p.phase}`).not.toBe('dip');
        }
      }
    }
  });

  it('programmes pull-up clusters and never prescribes the clusters to failure', () => {
    // Week 1: 4. Reset through peak: 5. Deload: 3.
    const expected: Record<number, number> = { 1: 4, 2: 5, 3: 5, 4: 5, 5: 5, 6: 5, 7: 5, 8: 3 };
    for (const p of PHASES) {
      const pull = p.days.find((d) => d.key === 'pullA')!;
      const pullup = pull.exercises.find((e) => e.id === 'pullup_cluster');
      expect(pullup, `phase ${p.phase} has pull-up clusters`).toBeTruthy();
      expect(pullup!.rir).toBe('never to failure');
      expect(pullup!.fixedSets).toBe(true);
      expect(pullup!.sets, p.label).toBe(expected[p.phase]);
    }
  });

  it('every exercise carries a machine-readable rest so the timer is per-exercise', () => {
    for (const p of PHASES) {
      for (const d of p.days) {
        for (const ex of d.exercises) {
          expect(typeof ex.restSeconds, `${ex.id} in phase ${p.phase}`).toBe('number');
          expect(ex.restSeconds!, `${ex.id} rest is positive`).toBeGreaterThan(0);
          // The second move of a pair, the finisher, and the baseline tests
          // take the long rest. The first move of a pair is the short 20 s.
          if (ex.pair === 'A2' || ex.pair === 'B2' || ex.pair === 'C2' || ex.pair === 'Finisher' || ex.pair === 'Test') {
            expect(ex.restSeconds!, `${ex.id} long rest`).toBeGreaterThanOrEqual(60);
          }
        }
      }
    }
  });

  it('no isolation exercise rests longer than 120 s — nothing past 90 s adds growth there', () => {
    for (const p of PHASES) {
      for (const d of p.days) {
        for (const ex of d.exercises) {
          if (ex.category === 'isolation' || ex.category === 'calf') {
            expect(ex.restSeconds!, `${ex.id} in phase ${p.phase}`).toBeLessThanOrEqual(120);
          }
        }
      }
    }
  });

  it('the deload caps exercises at 2 sets, pull-ups at 3 clusters, the finisher at 1', () => {
    for (const p of PHASES.filter((x) => x.deload)) {
      for (const d of p.days) {
        for (const ex of d.exercises) {
          const cap = ex.category === 'pullup' ? 3 : ex.category === 'conditioning' ? 1 : 2;
          expect(ex.sets, `${ex.id} in ${p.label}`).toBe(cap);
        }
      }
    }
  });

  it('week 1 Monday is the 11-lift baseline, and Tuesday is 2 sets plus 4 pull-up clusters', () => {
    const w1 = PHASES[0];
    const mon = w1.days.find((d) => d.key === 'pushA')!;
    expect(mon.label).toContain('Baseline');
    expect(mon.exercises).toHaveLength(11);
    expect(mon.exercises.every((e) => e.sets === 1 && e.pair === 'Test')).toBe(true);
    expect(mon.exercises.map((e) => e.id)).toContain('kb_swing');
    const tue = w1.days.find((d) => d.key === 'pullA')!;
    expect(tue.exercises.find((e) => e.id === 'pullup_cluster')!.sets).toBe(4);
    for (const ex of tue.exercises) {
      if (ex.id === 'pullup_cluster' || ex.category === 'conditioning') continue;
      expect(ex.sets, ex.id).toBe(2);
    }
  });

  it('the reset keeps full sets on pairs A and B and cuts pair C to 2', () => {
    const push = PHASES[1].days.find((d) => d.key === 'pushA')!.exercises;
    expect(push.slice(0, 4).map((e) => e.sets)).toEqual([3, 3, 3, 3]);
    expect(push[4].sets).toBe(2);
    expect(push[5].sets).toBe(2);
    expect(push[6].pair).toBe('Finisher');
  });

  it('presses stay at 2 reps in reserve once the block gets hard', () => {
    for (const p of PHASES.filter((x) => x.label.includes('Intensify') || x.label.includes('Peak'))) {
      for (const d of p.days) {
        for (const ex of d.exercises) {
          if (ex.category === 'press' || ex.category === 'bench') {
            expect(ex.rir, `${ex.id} in ${p.label}`).toBe('2');
          }
        }
      }
    }
  });

  it('keeps the anchors from the reset through the deload', () => {
    const anchors: Record<string, string[]> = {
      pushA: ['incline_db_press'],
      pullA: ['pullup_cluster'],
      legsA: ['bulgarian_split_squat', 'db_rdl', 'goblet_squat'],
      pushB: ['seated_db_press'],
      pullB: ['sa_db_row'],
    };
    for (const p of PHASES.slice(1)) {
      for (const [key, ids] of Object.entries(anchors)) {
        for (const id of ids) {
          const ex = p.days.find((d) => d.key === key)!.exercises.find((e) => e.id === id);
          expect(ex, `${id} in ${p.label}`).toBeTruthy();
          expect(ex!.anchor, id).toBe(true);
        }
      }
      const chin = p.days.find((d) => d.key === 'upperC')!.exercises.find((e) => e.id === 'chinup_cluster')!;
      expect(chin.fixedSets, p.label).toBe(true);
      expect(chin.rir).toBe('never to failure');
      expect(chin.sets, p.label).toBe(p.deload ? 3 : 5);
    }
  });

  it('tags supersets on working days and a finisher after them', () => {
    for (const p of PHASES) {
      for (const d of p.days) {
        if (d.label.includes('Baseline')) continue;
        expect(d.exercises.slice(0, 6).map((e) => e.pair)).toEqual(['A1', 'A2', 'B1', 'B2', 'C1', 'C2']);
        expect(d.exercises.at(-1)!.pair).toBe('Finisher');
        expect(d.exercises.at(-1)!.category).toBe('conditioning');
      }
    }
  });

  it('exercise ids are unique within a day', () => {
    for (const p of PHASES) {
      for (const d of p.days) {
        const ids = d.exercises.map((e) => e.id);
        expect(new Set(ids).size, `${p.label} ${d.label}`).toBe(ids.length);
      }
    }
  });
});

describe('week calculation', () => {
  it('computes week number from a Monday start', () => {
    expect(getWeekNum('2026-06-08', '2026-06-08')).toBe(1);
    expect(getWeekNum('2026-06-14', '2026-06-08')).toBe(1); // Sunday same week
    expect(getWeekNum('2026-06-15', '2026-06-08')).toBe(2);
    expect(getWeekNum('2026-09-26', '2026-06-08')).toBe(16);
    // The live block: Monday 14 Dec 2026 → week 12 closes Sunday 7 Mar 2027.
    expect(getWeekNum('2027-03-01', RECOMMENDED_START)).toBe(PROGRAM_WEEKS);
    expect(getWeekNum(PROGRAM_FINISH, RECOMMENDED_START)).toBe(PROGRAM_WEEKS);
  });

  it('snaps a mid-week start date to that Monday', () => {
    // Start Wednesday 10 June → week 1 begins Monday 8 June
    expect(getWeekNum('2026-06-08', '2026-06-10')).toBe(1);
    expect(getWeekNum('2026-06-15', '2026-06-10')).toBe(2);
  });

  it('returns null before the program starts', () => {
    expect(getWeekNum('2026-06-01', '2026-06-08')).toBeNull();
  });

  it('maps weekdays with Saturday rest and Sunday Upper C', () => {
    expect(getDayKeyForDate('2026-12-14')).toBe('pushA'); // Mon
    expect(getDayKeyForDate('2026-12-15')).toBe('pullA'); // Tue
    expect(getDayKeyForDate('2026-12-16')).toBe('legsA'); // Wed
    expect(getDayKeyForDate('2026-12-17')).toBe('pushB'); // Thu
    expect(getDayKeyForDate('2026-12-18')).toBe('pullB'); // Fri
    expect(getDayKeyForDate('2026-12-19')).toBeNull();    // Sat — rest
    expect(getDayKeyForDate('2026-12-20')).toBe('upperC'); // Sun
  });

  it('resolves sessions to the correct phase across the live block', () => {
    setProgramStartDate(RECOMMENDED_START);
    expect(getSessionForDate('2026-12-14')?.phaseLabel).toContain('Foundations');
    expect(getSessionForDate('2026-12-14')?.day.label).toContain('Baseline');
    expect(getSessionForDate('2026-12-15')?.day.label).toBe('Pull A');
    expect(getSessionForDate('2026-12-19')).toBeNull(); // Saturday rest
    expect(getSessionForDate('2026-12-20')?.day.label).toBe('Upper C'); // week 1 Sunday
    expect(getSessionForDate('2026-12-21')?.phaseLabel).toContain('Week 2');
    expect(getSessionForDate('2026-12-28')?.phaseLabel).toContain('Week 3');
    expect(getSessionForDate('2027-01-04')?.phaseLabel).toContain('Tempo');
    expect(getSessionForDate('2027-01-18')?.phaseLabel).toContain('Single-limb');
    expect(getSessionForDate('2027-02-01')?.phaseLabel).toContain('Intensify');
    expect(getSessionForDate('2027-02-15')?.phaseLabel).toContain('Peak');
    expect(getSessionForDate('2027-03-01')?.phaseLabel).toContain('Deload');
    expect(getSessionForDate('2027-03-01')?.isPastProgram).toBe(false);
    expect(getSessionForDate(PROGRAM_FINISH)?.day.key).toBe('upperC');
    expect(getSessionForDate(PROGRAM_FINISH)?.isPastProgram).toBe(false);
    expect(getPhaseForWeek(11).label).toContain('Peak');
  });

  it('past the final week repeats the peak block, not the deload', () => {
    expect(getPhaseForWeek(99).label).toContain('Peak');
    setProgramStartDate(RECOMMENDED_START);
    expect(getSessionForDate('2027-03-08')?.isPastProgram).toBe(true);
    expect(getSessionForDate('2027-03-08')?.phaseLabel).toContain('Peak');
  });

  it('still opens a workout when an old day key is used as the override', () => {
    setProgramStartDate(RECOMMENDED_START);
    const sess = getSessionForDate('2026-12-20', { dayKeyOverride: 'push' });
    expect(sess?.day.key).toBe('pushA');
    expect(getSessionForDate('2026-12-14', { dayKeyOverride: 'lower' })?.day.key).toBe('upperC');
    expect(getSessionForDate('2026-12-19', { dayKeyOverride: 'legsB' })?.day.key).toBe('upperC');
    expect(canonicalSessionKey('legsB')).toBe('upperC');
    const oldSaturday = historicalLoggedExercises({
      dayKey: 'legsB', weekNum: 1, phase: 1, completed: true, notes: '',
      exercises: { goblet_squat_bench: { sets: [{ weight: '25', reps: '10', done: true }] } },
    }, new Set(['chinup_cluster']));
    expect(oldSaturday).toHaveLength(1);
    expect(oldSaturday[0].name).toContain('Goblet');
    expect(oldSaturday[0].sets[0].reps).toBe('10');
  });
});

describe('readiness adjustment', () => {
  // Exercised with synthetic exercises rather than programme data: the
  // adjustment engine still supports painFreeOnly / yellowSkip for future
  // programmes, but Garage Block 12 sets neither, so asserting against real
  // days would pass vacuously and prove nothing.
  const ex = (over: Partial<ProgramExercise> & { id: string }): ProgramExercise => ({
    name: over.id, sets: 4, repsSpec: '8–12', equipment: 'Barbell',
    category: 'bench', rest: '2 min', restSeconds: 120, ...over,
  });
  const sample: ProgramExercise[] = [
    ex({ id: 'main' }),
    ex({ id: 'accessory', sets: 3, yellowSkip: true }),
    ex({ id: 'shoulder_sensitive', sets: 3, painFreeOnly: true }),
    ex({ id: 'small', sets: 2 }),
  ];

  it('green keeps everything when pain ≤ 2', () => {
    const adj = adjustForReadiness(sample, 'green', 0);
    expect(adj.every((e) => !e.skipped)).toBe(true);
    expect(adj[0].adjustedSets).toBe(adj[0].sets);
  });

  it('shoulder pain > 2 removes painFreeOnly exercises even on green', () => {
    const adj = adjustForReadiness(sample, 'green', 7);
    expect(adj.find((e) => e.id === 'shoulder_sensitive')!.skipped).toBe(true);
    expect(adj.find((e) => e.id === 'main')!.skipped).toBe(false);
  });

  it('yellow drops marked accessories and reduces sets (min 2)', () => {
    const adj = adjustForReadiness(sample, 'yellow', 0);
    expect(adj.find((e) => e.id === 'accessory')!.skipped).toBe(true);
    const main = adj.find((e) => e.id === 'main')!;
    expect(main.adjustedSets).toBe(main.sets - 1);
    for (const e of adj.filter((x) => !x.skipped)) {
      expect(e.adjustedSets).toBeGreaterThanOrEqual(2);
    }
  });

  it('red skips everything', () => {
    const adj = adjustForReadiness(sample, 'red', 0);
    expect(adj.every((e) => e.skipped)).toBe(true);
  });

  it('a real session survives a yellow day with at least 2 sets on a multi-set day', () => {
    const pull = PHASES[1].days.find((d) => d.key === 'pullA')!;
    const adj = adjustForReadiness(pull.exercises, 'yellow', 0);
    for (const e of adj.filter((x) => !x.skipped)) {
      expect(e.adjustedSets, e.id).toBeGreaterThanOrEqual(2);
    }
  });
});

describe('day-type nutrition targets', () => {
  it('returns training targets on training days, rest otherwise', () => {
    setProgramStartDate('2026-06-08');
    expect(getTargetsForDate('2026-06-08')).toEqual(DEFAULT_DAY_TYPE_TARGETS.training); // Mon
    expect(getTargetsForDate('2026-06-10')).toEqual(DEFAULT_DAY_TYPE_TARGETS.training); // Wed
    expect(getTargetsForDate('2026-06-11')).toEqual(DEFAULT_DAY_TYPE_TARGETS.training); // Thu
    expect(getTargetsForDate('2026-06-13')).toEqual(DEFAULT_DAY_TYPE_TARGETS.rest);     // Sat
    expect(getTargetsForDate('2026-06-14')).toEqual(DEFAULT_DAY_TYPE_TARGETS.training); // Sun — Upper C
  });
});

describe('rotation model A through F', () => {
  it('DAY_KEY_TO_LETTER and LETTER_TO_DAY_KEY round-trip for the six sessions', () => {
    for (const k of ['pushA', 'pullA', 'legsA', 'pushB', 'pullB', 'upperC'] as const) {
      expect(LETTER_TO_DAY_KEY[DAY_KEY_TO_LETTER[k]]).toBe(k);
    }
  });

  it('maps every older day key to a letter so old logs never break the rotation', () => {
    for (const k of ['mon', 'tue', 'thu', 'sat', 'push', 'pull', 'legs', 'upper', 'lower'] as const) {
      expect(DAY_KEY_TO_LETTER[k], k).toBeTruthy();
    }
  });

  it('defaults to Push A when no history exists', () => {
    expect(getNextRotationDayKey('2026-06-15')).toBe('pushA');
  });

  it('rotates Push A → Pull A → Legs → Push B → Pull B → Upper C → Push A', () => {
    setProgramStartDate('2026-06-08');
    const complete = (iso: string, dayKey: 'pushA' | 'pullA' | 'legsA' | 'pushB' | 'pullB' | 'upperC') =>
      updateSessionLog(iso, (l) => { l.dayKey = dayKey; l.completed = true; });

    complete('2026-06-15', 'pushA');
    expect(getNextRotationDayKey('2026-06-16')).toBe('pullA');
    complete('2026-06-16', 'pullA');
    expect(getNextRotationDayKey('2026-06-17')).toBe('legsA');
    complete('2026-06-17', 'legsA');
    expect(getNextRotationDayKey('2026-06-18')).toBe('pushB');
    complete('2026-06-18', 'pushB');
    expect(getNextRotationDayKey('2026-06-19')).toBe('pullB');
    complete('2026-06-19', 'pullB');
    expect(getNextRotationDayKey('2026-06-20')).toBe('upperC');
    complete('2026-06-20', 'upperC');
    expect(getNextRotationDayKey('2026-06-22')).toBe('pushA');
  });

  it('advances from a legacy log (thu = old Push day → Pull A next)', () => {
    setProgramStartDate('2026-06-08');
    updateSessionLog('2026-06-15', (l) => { l.dayKey = 'thu'; l.completed = true; });
    expect(getNextRotationDayKey('2026-06-16')).toBe('pullA');
  });

  it('honours dayKeyOverride when deciding what was last trained', () => {
    setProgramStartDate('2026-06-08');
    updateSessionLog('2026-06-14', (l) => {
      l.dayKey = 'pushA';
      l.dayKeyOverride = 'pushA';
      l.completed = true;
    });
    expect(getNextRotationDayKey('2026-06-15')).toBe('pullA');
  });

  it('ignores incomplete logs when picking the next session', () => {
    updateSessionLog('2026-06-15', (l) => { l.dayKey = 'pullA'; l.completed = false; });
    expect(getNextRotationDayKey('2026-06-16')).toBe('pushA');
  });
});

describe('spacing guards', () => {
  it('returns no guards when there is no recent history', () => {
    expect(getSpacingGuards('2026-06-15', 'push')).toEqual([]);
  });

  it('does NOT warn on three consecutive days — that is the plan', () => {
    updateSessionLog('2026-06-13', (l) => { l.dayKey = 'push'; l.completed = true; });
    updateSessionLog('2026-06-14', (l) => { l.dayKey = 'pull'; l.completed = true; });
    const guards = getSpacingGuards('2026-06-15', 'legs');
    expect(guards.some((g) => g.kind === 'consecutive_days')).toBe(false);
  });

  it('warns on the sixth consecutive training day, not the fifth', () => {
    for (let i = 1; i <= 4; i++) {
      const d = new Date('2026-06-15T00:00:00');
      d.setDate(d.getDate() - i);
      updateSessionLog(d.toISOString().slice(0, 10), (l) => { l.dayKey = 'pushA'; l.completed = true; });
    }
    expect(getSpacingGuards('2026-06-15', 'pullA').some((g) => g.kind === 'consecutive_days')).toBe(false);
    updateSessionLog('2026-06-10', (l) => { l.dayKey = 'upperC'; l.completed = true; });
    const guards = getSpacingGuards('2026-06-15', 'pushA');
    expect(guards.some((g) => g.kind === 'consecutive_days')).toBe(true);
  });

  it('warns when Push B follows Push A (the same muscles, back to back)', () => {
    updateSessionLog('2026-06-14', (l) => { l.dayKey = 'pushA'; l.completed = true; });
    const guards = getSpacingGuards('2026-06-15', 'pushB');
    expect(guards.some((g) => g.kind === 'muscle_overlap')).toBe(true);
  });

  it('warns when Upper C follows Pull B, and not when Push A follows Upper C', () => {
    updateSessionLog('2026-06-14', (l) => { l.dayKey = 'pullB'; l.completed = true; });
    expect(getSpacingGuards('2026-06-15', 'upperC').some((g) => g.kind === 'muscle_overlap')).toBe(true);
    localStorage.clear();
    updateSessionLog('2026-06-14', (l) => { l.dayKey = 'upperC'; l.completed = true; });
    expect(getSpacingGuards('2026-06-15', 'pushA').some((g) => g.kind === 'muscle_overlap')).toBe(false);
  });

  it('does NOT warn on Pull after Push — that pair is fine back-to-back', () => {
    updateSessionLog('2026-06-14', (l) => { l.dayKey = 'push'; l.completed = true; });
    const guards = getSpacingGuards('2026-06-15', 'pull');
    expect(guards.some((g) => g.kind === 'muscle_overlap')).toBe(false);
  });

  it('does not warn about weekly volume at five sessions — six is the programme', () => {
    for (let i = 1; i <= 5; i++) {
      const d = new Date('2026-06-15T00:00:00');
      d.setDate(d.getDate() - i);
      updateSessionLog(d.toISOString().slice(0, 10), (l) => { l.dayKey = 'push'; l.completed = true; });
    }
    const guards = getSpacingGuards('2026-06-15', 'pull');
    expect(guards.some((g) => g.kind === 'high_weekly_volume')).toBe(false);
  });

  it('warns when 6 sessions were already completed in the previous 7 days', () => {
    for (let i = 1; i <= 6; i++) {
      const d = new Date('2026-06-15T00:00:00');
      d.setDate(d.getDate() - i);
      updateSessionLog(d.toISOString().slice(0, 10), (l) => { l.dayKey = 'push'; l.completed = true; });
    }
    const guards = getSpacingGuards('2026-06-15', 'pull');
    expect(guards.some((g) => g.kind === 'high_weekly_volume')).toBe(true);
  });

  it('legacy logs still resolve in guards (back-compat)', () => {
    // 'thu' was the old Push day → overlaps with Upper.
    updateSessionLog('2026-06-14', (l) => { l.dayKey = 'thu'; l.completed = true; });
    const guards = getSpacingGuards('2026-06-15', 'upper');
    expect(guards.some((g) => g.kind === 'muscle_overlap')).toBe(true);
  });
});

describe('TrainRight legacy migration', () => {
  it('imports sessions with real data and skips empty phantom entries', () => {
    const legacy = {
      profile: { name: 'Riaan', age: 46, heightCm: 178 },
      bodyMetrics: [
        { date: '2026-05-01', weight: 83.5 },
        { date: '2026-05-08', weight: '82.9' },
        { date: '2026-05-15', weight: 0 }, // invalid → skipped
      ],
      logs: {
        '2026-05-04': {
          weekNum: 1, dayKey: 'mon', phase: 1, completed: true, notes: 'felt good',
          exercises: { goblet_squat: { sets: [{ weight: '16', reps: '10', done: true }] } },
        },
        '2026-05-06': { weekNum: 1, dayKey: 'wed', phase: 1, completed: false, notes: '', exercises: {} }, // phantom
      },
    };
    const r = importTrainRightBackup(JSON.stringify(legacy));
    expect(r.sessionsImported).toBe(1);
    expect(r.metricsImported).toBe(2);
    const d = getTrainingData();
    expect(d.logs['2026-05-04'].exercises['goblet_squat'].sets[0].weight).toBe('16');
    expect(d.logs['2026-05-06']).toBeUndefined();
    expect(d.bodyMetrics.map((m) => m.weight)).toEqual([83.5, 82.9]);
    expect(localStorage.getItem(TRAINING_KEY)).toBeTruthy();
  });
});

// ─────────────────────────────────────────────────────────────────
// Manual training / rest day choice
// ─────────────────────────────────────────────────────────────────

describe('day type and macro targets', () => {
  beforeEach(() => setProgramStartDate('2026-06-08'));

  it('training and rest differ by carbohydrate only', () => {
    const { training, rest } = DEFAULT_DAY_TYPE_TARGETS;
    expect(training.dailyProtein).toBe(rest.dailyProtein);
    expect(training.dailyFats).toBe(rest.dailyFats);
    expect(training.dailyCarbs - rest.dailyCarbs).toBe(50);
  });

  it('the stated calorie totals actually add up from the macros', () => {
    const kcal = (t: { dailyProtein: number; dailyCarbs: number; dailyFats: number }) =>
      t.dailyProtein * 4 + t.dailyCarbs * 4 + t.dailyFats * 9;
    expect(kcal(DEFAULT_DAY_TYPE_TARGETS.training))
      .toBe(DEFAULT_DAY_TYPE_TARGETS.training.dailyCalories);
    expect(kcal(DEFAULT_DAY_TYPE_TARGETS.rest))
      .toBe(DEFAULT_DAY_TYPE_TARGETS.rest.dailyCalories);
  });

  it('follows the schedule when nothing is overridden', () => {
    expect(getDayTypeForDate('2026-06-08')).toBe('training'); // Mon — Push A
    expect(getDayTypeForDate('2026-06-11')).toBe('training'); // Thu — Push B
    expect(getDayTypeForDate('2026-06-13')).toBe('rest');     // Sat
    expect(getDayTypeForDate('2026-06-14')).toBe('training'); // Sun — Upper C
    expect(isDayTypeOverridden('2026-06-08')).toBe(false);
  });

  it('a manual rest day on a scheduled training day switches the targets', () => {
    setDayTypeOverride('2026-06-08', 'rest');
    expect(getDayTypeForDate('2026-06-08')).toBe('rest');
    expect(isDayTypeOverridden('2026-06-08')).toBe(true);
    expect(getTargetsForDate('2026-06-08')).toEqual(DEFAULT_DAY_TYPE_TARGETS.rest);
  });

  it('a manual training day on a scheduled rest day switches the targets', () => {
    setDayTypeOverride('2026-06-13', 'training'); // Saturday
    expect(getDayTypeForDate('2026-06-13')).toBe('training');
    expect(getTargetsForDate('2026-06-13')).toEqual(DEFAULT_DAY_TYPE_TARGETS.training);
  });

  it('clearing the override returns the date to the schedule', () => {
    setDayTypeOverride('2026-06-08', 'rest');
    setDayTypeOverride('2026-06-08', null);
    expect(getDayTypeForDate('2026-06-08')).toBe('training');
    expect(isDayTypeOverridden('2026-06-08')).toBe(false);
  });

  it('the override is per date and does not leak to other days', () => {
    setDayTypeOverride('2026-06-08', 'rest');
    expect(getDayTypeForDate('2026-06-09')).toBe('training'); // Tue — Pull
    expect(isDayTypeOverridden('2026-06-09')).toBe(false);
  });

  it('the override survives alongside a logged session', () => {
    updateSessionLog('2026-06-08', (l) => { l.completed = true; l.notes = 'trained anyway'; });
    setDayTypeOverride('2026-06-08', 'rest');
    const log = getTrainingData().logs['2026-06-08'];
    expect(log.completed).toBe(true);
    expect(log.notes).toBe('trained anyway');
    expect(log.dayTypeOverride).toBe('rest');
  });
});

// ─────────────────────────────────────────────────────────────────
// Deload wording. The card used to append "leave 4–5 reps in the tank; this
// is recovery, not training" onto a cue that already said "load it
// seriously" — telling the user to go hard and recover in the same sentence.
// ─────────────────────────────────────────────────────────────────

describe('deload cues do not contradict the prescription', () => {
  const deloadPhases = PHASES.filter((p) => p.label.toLowerCase().includes('deload'));
  const workingPhases = PHASES.filter((p) => !p.label.toLowerCase().includes('deload'));

  // Phrases that tell the user to push. None may survive into a deload week.
  const INTENSITY = [
    'load it seriously', 'heaviest', 'take it close', 'push these hard',
    'brutal', 'five short sets',
  ];

  it('no deload cue contains push-hard language', () => {
    for (const p of deloadPhases) {
      for (const d of p.days) {
        for (const ex of d.exercises) {
          const cue = (ex.cues ?? '').toLowerCase();
          for (const phrase of INTENSITY) {
            expect(cue, `${ex.id} in ${p.label}`).not.toContain(phrase);
          }
        }
      }
    }
  });

  it('every deload cue states the deload prescription once', () => {
    for (const p of deloadPhases) {
      for (const d of p.days) {
        for (const ex of d.exercises) {
          expect(ex.cues, `${ex.id} in ${p.label}`).toContain('Deload');
          expect(ex.cues!.match(/Deload/g)!.length, `${ex.id} repeats it`).toBe(1);
        }
      }
    }
  });

  it('a deload cue never claims a set count that differs from the prescription', () => {
    for (const p of deloadPhases) {
      for (const d of p.days) {
        for (const ex of d.exercises) {
          const claimed = ex.cues?.match(/(\d+) easy/);
          if (claimed) expect(Number(claimed[1]), ex.id).toBe(ex.sets);
          expect(ex.cues, `${ex.id} in ${p.label}`).not.toMatch(/\bfive\b|\bfour sets\b/i);
        }
      }
    }
  });

  it('a working session does not wear the deload wording', () => {
    const tempo = workingPhases.find((p) => p.label.includes('Tempo'))!;
    const row = tempo.days.find((d) => d.key === 'pullA')!
      .exercises.find((e) => e.id === 'pullup_cluster')!;
    expect(row.cues).toContain('Never to failure');
    expect(row.cues).not.toContain('Deload');
  });

  it('emphasis is folded in, never left as a separate field to render twice', () => {
    for (const p of PHASES) {
      for (const d of p.days) {
        for (const ex of d.exercises) {
          expect(ex.emphasis, `${ex.id} in ${p.label}`).toBeUndefined();
        }
      }
    }
  });
});

describe('last-session carry-over', () => {
  it('counts a set with reps typed in as logged, even if the circle was never ticked', () => {
    expect(isSetLogged({ weight: '60', reps: '8', done: false })).toBe(true);
    expect(isSetLogged({ weight: '', reps: '', done: true })).toBe(true);
    expect(isSetLogged({ weight: '60', reps: '', done: false })).toBe(false);
    expect(isSetLogged({ weight: '', reps: '  ', done: false })).toBe(false);
  });

  it('carries EVERY exercise into the next week, not only the ticked one', () => {
    setProgramStartDate('2026-06-08');
    updateSessionLog('2026-06-08', (l) => {
      l.exercises['bb_bench'] = { sets: [{ weight: '80', reps: '6', done: true }] };
      l.exercises['bb_ohp'] = { sets: [{ weight: '40', reps: '8', rir: '2', done: false }] };
      l.exercises['db_lateral'] = { sets: [{ weight: '10', reps: '15', done: false }] };
    });
    for (const id of ['bb_bench', 'bb_ohp', 'db_lateral']) {
      const last = getLastExerciseLog(id, '2026-06-15');
      expect(last?.date).toBe('2026-06-08');
    }
    expect(getLastExerciseLog('bb_ohp', '2026-06-15')?.sets[0].weight).toBe('40');
  });

  it('skips a deload week when a working week exists, but falls back to it when alone', () => {
    setProgramStartDate('2026-06-08');
    // Week 11 Monday, then the week-12 deload Monday.
    updateSessionLog('2026-08-17', (l) => {
      l.exercises['incline_db_press'] = { sets: [{ weight: '22', reps: '10', done: true }] };
    });
    updateSessionLog('2026-08-24', (l) => {
      l.exercises['incline_db_press'] = { sets: [{ weight: '14', reps: '8', done: true }] };
      l.exercises['db_lateral'] = { sets: [{ weight: '6', reps: '15', done: true }] };
    });
    expect(isDeloadWeek(12)).toBe(true);
    expect(isDeloadWeek(11)).toBe(false);
    const press = getLastExerciseLog('incline_db_press', '2026-08-31');
    expect(press?.date).toBe('2026-08-17');
    expect(press?.deload).toBe(false);
    const lateral = getLastExerciseLog('db_lateral', '2026-08-31');
    expect(lateral?.date).toBe('2026-08-24');
    expect(lateral?.deload).toBe(true);
  });
});

describe('weekly volume', () => {
  it('lists every muscle, with legs about half because they are lifted once', () => {
    expect(WEEKLY_VOLUME.map((v) => v.muscle)).toEqual([
      'Chest', 'Back', 'Quads', 'Hamstrings and glutes', 'Shoulders (press)',
      'Side delts', 'Rear delts', 'Biceps', 'Triceps', 'Calves', 'Core',
    ]);
    const quads = WEEKLY_VOLUME.find((v) => v.muscle === 'Quads')!;
    const hams = WEEKLY_VOLUME.find((v) => v.muscle === 'Hamstrings and glutes')!;
    expect(quads.direct).toBe(6);
    expect(hams.direct).toBe(6);
    for (const row of WEEKLY_VOLUME) {
      expect(row.direct, row.muscle).toBeLessThanOrEqual(row.fractional);
    }
  });
});

describe('lean-gain targets', () => {
  it('keep calories at 2,401 / 2,201 with 210 g protein', () => {
    const { training, rest } = LEAN_GAIN_TARGETS;
    const kcal = (m: typeof training) => m.dailyProtein * 4 + m.dailyCarbs * 4 + m.dailyFats * 9;
    expect(kcal(training)).toBe(2401);
    expect(kcal(rest)).toBe(2201);
    expect(training.dailyProtein).toBe(210);
    expect(rest.dailyProtein).toBe(210);
  });

  it('moves someone on the original lean-gain preset to the current one', () => {
    saveDayTypeTargets(LEAN_GAIN_TARGETS_V1);
    expect(getDayTypeTargets()).toEqual(LEAN_GAIN_TARGETS);
  });

  it('leaves customised targets alone', () => {
    const custom = {
      training: { ...LEAN_GAIN_TARGETS_V1.training, dailyCarbs: 260 },
      rest: LEAN_GAIN_TARGETS_V1.rest,
    };
    saveDayTypeTargets(custom);
    expect(getDayTypeTargets()).toEqual(custom);
  });
});
