import { describe, it, expect, beforeEach } from 'vitest';
import { dailyInsights, weeklyReview, EXERCISE_ID_ALIASES } from '../utils/coach';
import { setProgramStartDate, getTrainingData, saveTrainingData, addBodyMetric } from '../utils/training';
import { mergeGarminData } from '../utils/health';
import { getDailyEntry, saveDailyEntry } from '../utils/storage';

// Program week: Mon 2026-06-08 — use week 2 (2026-06-15+) for phase 2
const MON = '2026-06-15';

beforeEach(() => {
  localStorage.clear();
  setProgramStartDate('2026-06-08');
});

const logFood = (date: string, calories: number, protein: number) => {
  const e = getDailyEntry(date);
  e.totalCalories = calories;
  e.totalProtein = protein;
  e.foodEntries = [{
    id: '1', foodId: 'x', foodName: 'x', portion: 100, calories, protein,
    carbs: 0, fats: 0, mealType: 'dinner', timestamp: date,
  }];
  saveDailyEntry(e);
};

describe('dailyInsights', () => {
  it('flags a big protein gap from yesterday', () => {
    logFood('2026-06-15', 1900, 100); // 60g under 160 target
    const ins = dailyInsights('2026-06-16');
    expect(ins.some((i) => i.level === 'action' && i.text.includes('protein'))).toBe(true);
  });

  it('praises protein on target and flags short sleep', () => {
    logFood('2026-06-15', 2101, 188); // within 15 g of the 190 g target
    mergeGarminData({ source: 'garmin_connect', days: { '2026-06-16': { sleepHours: 5.5 } } });
    const ins = dailyInsights('2026-06-16');
    expect(ins.some((i) => i.level === 'good' && i.text.includes('Protein on point'))).toBe(true);
    expect(ins.some((i) => i.level === 'action' && i.text.includes('Sleep 5.5h'))).toBe(true);
  });

  it('warns when nothing was logged', () => {
    const ins = dailyInsights('2026-06-16');
    expect(ins.some((i) => i.text.includes('No food logged'))).toBe(true);
  });
});

describe('weeklyReview', () => {
  it('counts sessions and flags poor consistency', () => {
    const td = getTrainingData();
    td.logs['2026-06-15'] = { dayKey: 'mon', weekNum: 2, phase: 2, completed: true, notes: '', exercises: {} };
    saveTrainingData(td);
    const r = weeklyReview(MON);
    expect(r.sessionsPlanned).toBe(6);
    expect(r.sessionsCompleted).toBe(1);
    expect(r.recommendations.some((x) => x.text.includes('consistency'))).toBe(true);
  });

  it('flags recovery problems with 2+ yellow/red days', () => {
    const td = getTrainingData();
    td.logs['2026-06-15'] = { dayKey: 'mon', weekNum: 2, phase: 2, readiness: 'yellow', completed: true, notes: '', exercises: {} };
    td.logs['2026-06-16'] = { dayKey: 'tue', weekNum: 2, phase: 2, readiness: 'red', completed: false, notes: '', exercises: {} };
    saveTrainingData(td);
    const r = weeklyReview(MON);
    expect(r.readinessCounts.yellow).toBe(1);
    expect(r.readinessCounts.red).toBe(1);
    expect(r.recommendations.some((x) => x.text.includes('recovery is lagging'))).toBe(true);
  });

  it('flags too-fast weight loss and computes the trend', () => {
    addBodyMetric({ date: '2026-06-09', weight: 81.5 });
    addBodyMetric({ date: '2026-06-12', weight: 81.3 });
    addBodyMetric({ date: '2026-06-16', weight: 80.2 });
    addBodyMetric({ date: '2026-06-19', weight: 80.0 });
    const r = weeklyReview(MON);
    expect(r.weightChangeKg).toBeLessThan(-0.8);
    expect(r.recommendations.some((x) => x.text.includes('too fast'))).toBe(true);
  });

  it('recommends progression when an exercise hits top reps twice', () => {
    const td = getTrainingData();
    // Bulgarian split squat in the reset: 3 sets × 8–12 → top of range is 12
    const sets = Array.from({ length: 3 }, () => ({ weight: '16', reps: '12', done: true }));
    td.logs['2026-06-17'] = { dayKey: 'legsA', weekNum: 2, phase: 2, completed: true, notes: '', exercises: { bulgarian_split_squat: { sets } } };
    td.logs['2026-06-10'] = { dayKey: 'legsA', weekNum: 1, phase: 1, completed: true, notes: '', exercises: { bulgarian_split_squat: { sets } } };
    saveTrainingData(td);
    const r = weeklyReview(MON);
    const rec = r.exerciseRecs.find((x) => x.exerciseName.includes('Bulgarian'));
    expect(rec).toBeDefined();
    expect(rec?.action).toBe('progress');
  });

  it('does not recommend progression on a single top-range session', () => {
    const td = getTrainingData();
    const sets = Array.from({ length: 3 }, () => ({ weight: '16', reps: '12', done: true }));
    td.logs['2026-06-17'] = { dayKey: 'legsA', weekNum: 2, phase: 2, completed: true, notes: '', exercises: { bulgarian_split_squat: { sets } } };
    saveTrainingData(td);
    const r = weeklyReview(MON);
    expect(r.exerciseRecs.find((x) => x.exerciseName.includes('Bulgarian'))).toBeUndefined();
  });

  it('flags low average protein across the week', () => {
    logFood('2026-06-15', 1800, 90);
    logFood('2026-06-16', 1850, 110);
    const r = weeklyReview(MON);
    expect(r.avgProtein).toBe(100);
    expect(r.recommendations.some((x) => x.text.includes('Average protein'))).toBe(true);
  });

  it('counts a completed Garage Block session that falls before this block', () => {
    setProgramStartDate('2026-12-14');
    const td = getTrainingData();
    td.logs['2026-09-14'] = {
      dayKey: 'push', weekNum: 1, phase: 1, completed: true, notes: '',
      exercises: { bb_bench: { sets: [{ weight: '80', reps: '6', done: true }] } },
    };
    saveTrainingData(td);
    const r = weeklyReview('2026-09-14');
    expect(r.sessionsCompleted).toBe(1);
    expect(r.sessionsPlanned).toBeGreaterThanOrEqual(1);
  });

  it('keeps the exercise-ID alias mechanism for renamed movements', () => {
    // The alias map is what lets a renamed movement keep its history, so it
    // what lets history survive an exercise being renamed or replaced, so it
    // is retained and pinned here rather than quietly deleted.
    expect(EXERCISE_ID_ALIASES).toBeDefined();
    expect(Object.keys(EXERCISE_ID_ALIASES).length).toBeGreaterThan(0);
    for (const [target, aliases] of Object.entries(EXERCISE_ID_ALIASES)) {
      expect(Array.isArray(aliases), target).toBe(true);
      expect(aliases.length, target).toBeGreaterThan(0);
    }
  });
});
