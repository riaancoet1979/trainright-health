// ============================================================
// TrainRight Health — KB & DB 12
// 12-week, 6-day kettlebell and dumbbell block.
//
// CALENDAR-ANCHORED. Start Monday 14 December 2026 and week 12 is the
// week of Monday 1 March 2027, closing Sunday 7 March 2027.
//
//   Mon Push A · Tue Pull A · Wed Legs (the only leg day)
//   Thu Push B · Fri Pull B · Sat Upper C · Sun rest
//
// Sessions are superset pairs (A, B, C) plus a finisher, about 40 minutes.
// Most exercises change every two weeks. Anchors: incline DB press, pull-up
// clusters, seated DB press, one-arm row, and on Wednesday the Bulgarian
// split squat, DB Romanian deadlift and goblet squat. Chin-ups on Sunday
// are fixed clusters, the same way pull-ups are. Saturday is the rest day.
//
// Equipment: dumbbells 4–25 kg per hand, two 10 kg kettlebells, an adjustable
// bench at 30–45°, a pull-up bar. No dips. Pull-ups are bodyweight clusters,
// never to failure. Unilateral work leads with the left side.
//
// Garage Block 12 (barbell Push/Pull/Legs/Upper/Lower, Sep–Dec 2026) is no
// longer the active programme. Its logs stay in storage; see legacyExercises.ts
// and the v2→v3 migration.
// ============================================================

import type {
  ProgramPhase, ProgramDay, ProgramExercise, DayTypeTargets, SessionKey, ExerciseCategory,
} from '../types/training';
import {
  WEEK1_SESSIONS, RESET_SESSIONS, TEMPO_SESSIONS, UNILATERAL_SESSIONS,
  INTENSIFY_SESSIONS, PEAK_SESSIONS,
  type ExRow, type RawSession,
} from './kbDbSessions';

export const PROGRAM_NAME = 'KB & DB 12';

/** Length of the block in weeks. The engine and the Settings summary read this. */
export const PROGRAM_WEEKS = 12;

/**
 * Monday the block is written to start on, so week 12 closes on Sunday
 * 7 March 2027. A different start date still runs the same twelve weeks;
 * it just moves the finish.
 */
export const RECOMMENDED_START = '2026-12-14';
export const PROGRAM_FINISH = '2027-03-07';

/** The six sessions. Saturday is rest; Sunday is Upper C. */
export const SESSION_KEYS: SessionKey[] = ['pushA', 'pullA', 'legsA', 'pushB', 'pullB', 'upperC'];

export const SESSION_LABELS: Record<SessionKey, string> = {
  pushA: 'Push A',
  pullA: 'Pull A',
  legsA: 'Legs',
  pushB: 'Push B',
  pullB: 'Pull B',
  upperC: 'Upper C',
};

/**
 * Labels for day keys that are no longer scheduled. Used when an old log is
 * shown back, not in the day picker.
 */
export const LEGACY_DAY_LABELS: Record<string, string> = {
  push: 'Push — Garage Block 12',
  pull: 'Pull — Garage Block 12',
  legs: 'Legs — Garage Block 12',
  upper: 'Upper — Garage Block 12',
  lower: 'Lower — Garage Block 12',
  mon: 'Monday — earlier block',
  tue: 'Tuesday — earlier block',
  thu: 'Thursday — earlier block',
  sat: 'Saturday — earlier block',
  legsB: 'Legs B — previous KB & DB block',
};

/** The six lifts that stay put so a repeated log means something. */
export const ANCHOR_IDS = [
  'incline_db_press',
  'pullup_cluster',
  'bulgarian_split_squat',
  'db_rdl',
  'goblet_squat',
  'seated_db_press',
  'sa_db_row',
] as const;

/**
 * Previous ids that should count as the current one for last-session lookup
 * and the coach. hollow_rock stays so the alias mechanism is not an empty map.
 */
export const EXERCISE_ID_ALIASES: Record<string, string[]> = {
  hollow_rock: ['hollow_hold'],
  // Chest-supported rows kept the same id. One-arm rows kept sa_db_row.
  // Pull-up clusters kept pullup_cluster. These aliases cover the renames.
  sa_db_row: ['single_arm_row'],
};

export const SESSION_NOTE =
  'Five minutes to warm up, then one light set of the first exercise. ' +
  'In each pair do the first move, rest about 20 seconds, do the second, then take the longer rest. ' +
  'Running late: cut the finisher first, then pair C. Never cut pair A.';

const WARMUP_PUSH = [
  '10 scapular push-ups',
  '8 kettlebell halos each way',
  '10 light lateral raises',
  'One light set of the first exercise, 8 reps',
];
const WARMUP_PULL = [
  '20 s dead hang',
  '8 scapular pulls',
  '10 light reverse flys',
  '8 light kettlebell deadlifts, then one light set of the first exercise',
];
const WARMUP_LEGS = [
  '10 bodyweight squats',
  '8 glute bridges per side',
  '8 kettlebell deadlifts and 6 light swings',
  'One light set of the first exercise, 8 reps',
];

const WARMUP_UPPER = [
  '20 s dead hang',
  '10 arm circles each way',
  '10 light lateral raises, 5 light push-ups',
  'One light set of the first exercise, 8 reps',
];

export const WARMUP = [
  ...WARMUP_PUSH,
  ...WARMUP_PULL,
  ...WARMUP_LEGS,
  ...WARMUP_UPPER,
];

const WARMUP_FOR: Record<SessionKey, string[]> = {
  pushA: WARMUP_PUSH,
  pushB: WARMUP_PUSH,
  pullA: WARMUP_PULL,
  pullB: WARMUP_PULL,
  legsA: WARMUP_LEGS,
  upperC: WARMUP_UPPER,
};

const GOAL: Record<SessionKey, string> = {
  pushA: 'Chest, shoulders and triceps. Pairs, then a short finisher. About 40 minutes.',
  pullA: 'Back, biceps and rear delts. Pull-ups as clusters, never to failure.',
  legsA: 'The only leg day: quads, hamstrings, glutes and calves. Left side first.',
  pushB: 'Shoulders first, then chest and triceps. The second push dose of the week.',
  pullB: 'Back, biceps and rear delts. The second pull dose.',
  upperC: 'Chin-up clusters, arms, side and rear delts, and a push-up variation.',
};

// ── Nutrition targets — unchanged. Only which weekdays count as training moved. ──
//
//   Training  190×4 + 180×4 + 69×9 = 2,101 kcal
//   Rest      190×4 + 130×4 + 69×9 = 1,901 kcal
export const DEFAULT_DAY_TYPE_TARGETS: DayTypeTargets = {
  training: { dailyCalories: 2101, dailyProtein: 190, dailyCarbs: 180, dailyFats: 69 },
  rest: { dailyCalories: 1901, dailyProtein: 190, dailyCarbs: 130, dailyFats: 69 },
};

/** Lean-gain targets. Calories unchanged from the previous preset update. */
export const LEAN_GAIN_TARGETS: DayTypeTargets = {
  training: { dailyCalories: 2401, dailyProtein: 210, dailyCarbs: 244, dailyFats: 65 },
  rest: { dailyCalories: 2201, dailyProtein: 210, dailyCarbs: 194, dailyFats: 65 },
};

/** Original lean-gain preset. Readers still on exactly these numbers are moved forward. */
export const LEAN_GAIN_TARGETS_V1: DayTypeTargets = {
  training: { dailyCalories: 2401, dailyProtein: 190, dailyCarbs: 255, dailyFats: 69 },
  rest: { dailyCalories: 2201, dailyProtein: 190, dailyCarbs: 205, dailyFats: 69 },
};

// ════════════════════════════════════════════════════════════
// PROGRAMME NOTES
// ════════════════════════════════════════════════════════════

export interface ProgramNote {
  id: string;
  title: string;
  body: string;
}

export const CALENDAR_NOTE: ProgramNote = {
  id: 'calendar',
  title: 'Twelve weeks, Monday 14 December to Sunday 7 March',
  body:
    'Start on Monday 14 December 2026 and the block closes on Sunday 7 March 2027. ' +
    'Week 1 is foundations, with Monday as a baseline test. Then two-week blocks: ' +
    'Reset, Tempo, Single-limb, Intensify, Peak. Week 12 is an easy week and a retest of the anchors. ' +
    'A different start date still works — it shifts the finish, it does not change the weeks.',
};

export const SPLIT_NOTE: ProgramNote = {
  id: 'split',
  title: 'Legs once a week, Sunday is upper, Saturday is rest',
  body:
    'Monday Push A, Tuesday Pull A, Wednesday Legs, Thursday Push B, Friday Pull B, Saturday rest, Sunday Upper C. ' +
    'You already walk 20 minutes with a weighted backpack morning and afternoon, so legs are lifted once. ' +
    'That daily walking is the cardio. Keep it easy enough to talk, and do not add more on Saturday. ' +
    'Monday to Friday is the run of lifting days. Sunday’s upper work comes after the Saturday rest, then Monday starts again. ' +
    'The sessions rotate in this order if you train on a different date.',
};

export const PAIRS_NOTE: ProgramNote = {
  id: 'pairs',
  title: 'How 40 minutes is put together',
  body:
    'Warm up for 5 minutes. Then three pairs — A, B and C — and a finisher of about 6 minutes. ' +
    'Do the first exercise, rest about 20 seconds, do the second, then take the longer rest printed on the second exercise. ' +
    'The two moves use different muscles, so each muscle gets about two minutes before it is asked again. ' +
    'If you are short of time, drop the finisher, then pair C. Do not drop pair A.',
};

export const REST_RULE: ProgramNote = {
  id: 'rest',
  title: 'Rest is printed on the exercise',
  body:
    'The short rest (about 20 seconds) sits between the two moves in a pair. The longer rest is after the pair, ' +
    'and it changes by block: 60–90 seconds while you learn the movements, 75–90 on the main pairs in the reset, ' +
    '60 seconds straight through the single-limb block, 90 seconds after the first pair when the weights get heavy. ' +
    'Pull-up clusters rest 20–30 seconds between clusters. Ticking a set starts that exercise’s own timer.',
};

export const RIR_GUIDE: ProgramNote = {
  id: 'rir',
  title: 'RIR — reps in reserve',
  body:
    'How many more reps you could have done. Week 1 leaves 3. Week 2 leaves 2–3, week 3 leaves 2, and the tempo and single-limb blocks leave 2. ' +
    'Intensify and peak leave 1–2, but presses stay at 2 because you train alone — never grind a press to failure. ' +
    'Isolation in the peak block may touch 0–1. Week 12 leaves about 4, and the last set of each anchor is a retest at your week-2 weight, stopping at 1. ' +
    'Weeks 1 and 2 are written easy on purpose. Do not add sets.',
};

export const PROGRESSION_RULE: ProgramNote = {
  id: 'progression',
  title: 'Double progression, in dumbbell steps',
  body:
    'Pick the heaviest dumbbell where every set reaches the bottom of the rep range at the reps in reserve for the block. ' +
    'Stay there until every set hits the top of the range, then step up about 2–2.5 kg and start at the bottom again. ' +
    'When the next dumbbell is too big, or you are already at 25 kg: add a rep, then a slower 3-second lowering, then a pause, ' +
    'then 15 seconds less rest, then a single-arm or single-leg version. ' +
    'The 10 kg kettlebells progress by reps, speed, shorter rests, one-arm versions, or longer carries — not by a heavier bell. ' +
    'Left side first. The right side repeats the left’s reps and does not do more.',
};

export const PULLUP_NOTE: ProgramNote = {
  id: 'pullups',
  title: 'Pull-ups stay clusters, and they never go to failure',
  body:
    'Your max is about 4 reps, so sets to failure buy shoulder fatigue for very few clean reps. ' +
    'Week 1 is 4 clusters of 2. From the reset through the peak it is 5 clusters of 2–3. Week 12 is 3 easy clusters. ' +
    'Sunday’s chin-ups use the same cluster counts, underhand, and they never go to failure either. ' +
    'Add a rep per cluster only after two sessions where every cluster hit 3 cleanly. ' +
    'A 4-rep cluster is only for the peak, and only when every cluster of 3 is easy. ' +
    'The cluster count does not grow when the block gets harder. The Monday of week 1 is the one time you test a pull-up max, and you stop when a rep gets sloppy.',
};

export const ANCHOR_NOTE: ProgramNote = {
  id: 'anchors',
  title: 'Six anchors, and a log on every set',
  body:
    'Most exercises change every two weeks. These stay: incline DB press, pull-up clusters, ' +
    'seated neutral-grip DB press, one-arm DB row, and on Wednesday the Bulgarian split squat, ' +
    'DB Romanian deadlift and goblet squat. ' +
    'Log weight, reps and reps in reserve on every set. That is the only progress check you need. ' +
    'Fill from last copies the previous time you did that exercise, including a repeat from an earlier block.',
};

export const EQUIPMENT_NOTE: ProgramNote = {
  id: 'equipment',
  title: 'What you train with',
  body:
    'Dumbbells from 4 to 25 kg per hand, treated as steps of about 2–2.5 kg. Two 10 kg kettlebells. ' +
    'The bench goes to 30–45°. A pull-up bar. No dips anywhere. ' +
    'Main lifts use dumbbells. The bells are for swings, cleans, carries, get-ups, side swings and finishers. ' +
    'In swings and carries keep the lower back flat, never rounded. Stop any move that gives a sharp pain.',
};

export const PROGRAM_NOTES: ProgramNote[] = [
  CALENDAR_NOTE, SPLIT_NOTE, PAIRS_NOTE, REST_RULE, RIR_GUIDE,
  PROGRESSION_RULE, PULLUP_NOTE, ANCHOR_NOTE, EQUIPMENT_NOTE,
];

/** Weekly direct sets, and the fractional total (indirect sets count half), for weeks 4–11. */
export interface VolumeRow {
  muscle: string;
  direct: number;
  fractional: number;
  targetLow: number;
  targetHigh: number;
}

/**
 * Weeks 4–11, when every role is trained for its full set count.
 * Week 1 is two sets (pull-ups four clusters). Weeks 2–3 cut pair C to two sets.
 * Fractional = direct + half of each indirect set, same counting as the plan.
 */
export const WEEKLY_VOLUME: VolumeRow[] = [
  { muscle: 'Chest', direct: 15, fractional: 15, targetLow: 10, targetHigh: 20 },
  { muscle: 'Back', direct: 21, fractional: 21, targetLow: 10, targetHigh: 20 },
  { muscle: 'Quads', direct: 6, fractional: 6, targetLow: 10, targetHigh: 20 },
  { muscle: 'Hamstrings and glutes', direct: 6, fractional: 9, targetLow: 10, targetHigh: 20 },
  { muscle: 'Shoulders (press)', direct: 6, fractional: 13.5, targetLow: 8, targetHigh: 16 },
  { muscle: 'Side delts', direct: 14, fractional: 14, targetLow: 8, targetHigh: 16 },
  { muscle: 'Rear delts', direct: 9, fractional: 19.5, targetLow: 6, targetHigh: 16 },
  { muscle: 'Biceps', direct: 9, fractional: 19.5, targetLow: 8, targetHigh: 16 },
  { muscle: 'Triceps', direct: 9, fractional: 19.5, targetLow: 8, targetHigh: 16 },
  { muscle: 'Calves', direct: 6, fractional: 6, targetLow: 6, targetHigh: 12 },
  { muscle: 'Core', direct: 4, fractional: 4, targetLow: 6, targetHigh: 10 },
];

export const VOLUME_NOTE =
  'Direct sets, with the fractional total beside them. Indirect sets count half. ' +
  'This table is weeks 4–11, counting the role sets (chin-up clusters are fixed on top of that back slot). ' +
  'Week 1 is two sets a move, with pull-ups and chin-ups at four clusters. ' +
  'Weeks 2–3 use three sets on pairs A and B and two on pair C. ' +
  'Quads and hamstrings are about half of a two-day leg split on purpose: legs are lifted once, and the backpack walks cover the rest. ' +
  'Arms and rear delts run high because Sunday is an upper day. Core in this table does not include the Wednesday carry finisher.';

export interface Swap { from: string; to: string }

export const SWAPS: Swap[] = [
  { from: 'Incline DB press', to: 'Floor press with dumbbells if the incline pinches the shoulder. Same reps, same reps in reserve.' },
  { from: 'Seated DB press', to: 'Half-kneeling kettlebell press, left arm first, if the seated press bothers the neck.' },
  { from: 'Bulgarian split squat', to: 'Split squat or reverse lunge. Left leg first, and the right matches those reps.' },
  { from: 'DB Romanian deadlift', to: 'Single-leg DB deadlift, or a hip thrust on the bench, if the hinge bothers the back. Keep the back flat.' },
  { from: 'One-arm DB row', to: 'Chest-supported incline row if the low back takes over. Do not turn it into a swing.' },
  { from: 'Pull-up clusters', to: 'Stop the clusters and add a set of chest-supported rows. Do not take pull-ups to failure to “make up” the reps.' },
];

// ════════════════════════════════════════════════════════════
// SETS, REST, RIR
// ════════════════════════════════════════════════════════════

/** Role set-counts, session then exercise. Matches the plan's ROLES table. */
const ROLE_SETS: number[][] = [
  [3, 3, 3, 3, 3, 3], // Push A
  [5, 2, 3, 3, 2, 3], // Pull A — the 5 is pull-up clusters
  [3, 3, 3, 3, 3, 3], // Legs A
  [3, 3, 3, 3, 3, 2], // Push B
  [3, 2, 3, 3, 2, 3], // Pull B
  [3, 3, 3, 3, 3, 3], // Upper C — chin-ups override this first slot
];

const SESSION_INDEX: Record<SessionKey, number> = {
  pushA: 0, pullA: 1, legsA: 2, pushB: 3, pullB: 4, upperC: 5,
};

/**
 * Working sets for one exercise. Week 1 and week 12 shrink everything except
 * the pull-up clusters, which go to 4 and then 3. The reset cuts pair C
 * (the last two exercises) to 2 sets. Otherwise the role count stands.
 */
export const setsFor = (blockId: string, session: SessionKey, index: number): number => {
  const base = ROLE_SETS[SESSION_INDEX[session]][index];
  if (blockId === 'w1' || blockId === 'w12') {
    return base === 5 ? (blockId === 'w1' ? 4 : 3) : Math.min(2, base);
  }
  if (blockId === 'b1' && index >= 4) return Math.min(2, base);
  return base;
};

interface PairRest { seconds: number; label: string }

/** Longer rest after each pair (A, B, C). The first move in the pair rests ~20 s. */
const PAIR_REST: Record<string, [PairRest, PairRest, PairRest]> = {
  w1: [
    { seconds: 75, label: '60–90 s' },
    { seconds: 75, label: '60–90 s' },
    { seconds: 75, label: '60–90 s' },
  ],
  b1: [
    { seconds: 90, label: '75–90 s' },
    { seconds: 90, label: '75–90 s' },
    { seconds: 60, label: '60 s' },
  ],
  b2: [
    { seconds: 90, label: '75–90 s' },
    { seconds: 90, label: '75–90 s' },
    { seconds: 90, label: '75–90 s' },
  ],
  b3: [
    { seconds: 60, label: '60 s' },
    { seconds: 60, label: '60 s' },
    { seconds: 60, label: '60 s' },
  ],
  b4: [
    { seconds: 90, label: '90 s' },
    { seconds: 75, label: '60–75 s' },
    { seconds: 75, label: '60–75 s' },
  ],
  b5: [
    { seconds: 75, label: '75 s' },
    { seconds: 75, label: '75 s' },
    { seconds: 75, label: '75 s' },
  ],
  w12: [
    { seconds: 75, label: '60–90 s' },
    { seconds: 75, label: '60–90 s' },
    { seconds: 75, label: '60–90 s' },
  ],
};

type RirMode = 'easy3' | 'twoThree' | 'two' | 'hard' | 'peak' | 'deload';

const isPress = (category: ExerciseCategory, flags: string): boolean =>
  flags.includes('p') || category === 'press' || category === 'bench';

const rirFor = (mode: RirMode, category: ExerciseCategory, flags: string): string | undefined => {
  if (category === 'conditioning') return undefined;
  if (category === 'pullup') return 'never to failure';
  if (mode === 'deload') return '4';
  if (mode === 'easy3') return '3';
  if (mode === 'twoThree') return '2–3';
  if (mode === 'two') return '2';
  if (mode === 'hard') return isPress(category, flags) ? '2' : '1–2';
  // peak
  if (isPress(category, flags)) return '2';
  if (category === 'isolation' || category === 'calf') return '0–1';
  return '1–2';
};

const PAIR_LABELS = ['A1', 'A2', 'B1', 'B2', 'C1', 'C2'] as const;

const LEFT_CUE = 'Left side first. The right side repeats those reps and does not do more.';

const PROGRESS =
  'Hold the weight until every set hits the top of the range, then add about 2–2.5 kg.';
const PULLUP_PROGRESS =
  'Add a rep per cluster only after two sessions where every cluster was 3 clean reps. Never to failure.';

const RETEST_LAST: Record<string, string> = {
  incline_db_press: 'Week 2 weight, stop at 1 rep in reserve.',
  pullup_cluster: 'Stop one rep short of failure on the last cluster.',
  bulgarian_split_squat: 'Week 2 weight, left leg first, stop at 1 rep in reserve.',
  db_rdl: 'Week 2 weight, stop at 1 rep in reserve.',
  goblet_squat: 'Week 2 weight, stop at 1 rep in reserve.',
  seated_db_press: 'Week 2 weight, stop at 1 rep in reserve.',
  sa_db_row: 'Week 2 weight, left arm first, stop at 1 rep in reserve.',
  chinup_cluster: 'Clean reps per cluster. Stop one rep short of failure.',
  db_lateral: 'Week 2 weight, stop at 1 rep in reserve. Then waist and weight on the scale.',
};

const buildRow = (
  row: ExRow,
  index: number,
  session: SessionKey,
  setsId: string,
  restId: string,
  mode: RirMode,
): ProgramExercise => {
  const [id, name, repsSpec, category, equipment, flags, note] = row;
  // Chin-ups are fixed clusters, same counts as pull-ups, even though the
  // role table gives that slot 3 ordinary sets.
  const sets = id === 'chinup_cluster'
    ? (setsId === 'w1' ? 4 : setsId === 'w12' ? 3 : 5)
    : setsFor(setsId, session, index);
  const pairIndex = Math.floor(index / 2) as 0 | 1 | 2;
  const second = index % 2 === 1;
  const pullup = category === 'pullup';
  const long = PAIR_REST[restId][pairIndex];
  const restSeconds = pullup ? 25 : second ? long.seconds : 20;
  const rest = pullup ? '20–30 s' : second ? long.label : '20 s';
  const anchor = flags.includes('a');
  const unilateral = flags.includes('u');
  const cues = [note, unilateral ? LEFT_CUE : '']
    .filter(Boolean)
    .join(' ');
  const retestId = anchor || (session === 'upperC' && (id === 'chinup_cluster' || id === 'db_lateral'));
  const retest = mode === 'deload' && retestId && RETEST_LAST[id] ? ` Last set: ${RETEST_LAST[id]}` : '';
  const deloadCues = mode === 'deload'
    ? `Deload — ${sets} easy ${sets === 1 ? 'set' : 'sets'}, about 4 reps in reserve.${retest}`
    : '';
  return {
    id,
    name,
    sets,
    repsSpec,
    equipment,
    category,
    rest,
    restSeconds,
    rir: rirFor(mode, category, flags),
    pair: PAIR_LABELS[index],
    anchor: anchor || undefined,
    perSide: unilateral || undefined,
    leftFocus: unilateral || undefined,
    timed: flags.includes('t') || undefined,
    fixedSets: pullup || undefined,
    cues: [cues, deloadCues].filter(Boolean).join(' ') || undefined,
    progression: mode === 'deload'
      ? undefined
      : pullup ? PULLUP_PROGRESS : anchor ? PROGRESS : undefined,
  };
};

const buildFinisher = (
  session: SessionKey,
  text: string,
  setsId: string,
  mode: RirMode,
): ProgramExercise => {
  const deload = mode === 'deload';
  const protocol = deload
    ? 'At most 4 minutes. Swings or a carry, and stop while it still feels easy.'
    : text;
  return {
    id: `fin_${setsId}_${session}`,
    name: 'Finisher',
    sets: 1,
    repsSpec: 'as written',
    equipment: 'Kettlebell',
    category: 'conditioning',
    rest: '60 s',
    restSeconds: 60,
    pair: 'Finisher',
    cues: deload
      ? `${protocol} Deload — 1 easy set, stop well before you are tired.`
      : protocol,
  };
};

const buildSession = (
  raw: RawSession,
  setsId: string,
  restId: string,
  mode: RirMode,
  label?: string,
): ProgramDay => {
  if (raw.exercises.length !== 6) {
    throw new Error(`${raw.key} in ${setsId} has ${raw.exercises.length} exercises, expected 6`);
  }
  const ids = raw.exercises.map((r) => r[0]);
  if (new Set(ids).size !== ids.length) {
    throw new Error(`Duplicate exercise id in ${raw.key} / ${setsId}`);
  }
  return {
    key: raw.key,
    label: label ?? SESSION_LABELS[raw.key],
    goal: mode === 'deload'
      ? `${GOAL[raw.key]} Deload — easy sets, and retest the anchor on its last set.`
      : GOAL[raw.key],
    warmup: WARMUP_FOR[raw.key],
    exercises: [
      ...raw.exercises.map((row, i) => buildRow(row, i, raw.key, setsId, restId, mode)),
      buildFinisher(raw.key, raw.finisher, setsId, mode),
    ],
  };
};

const orderDays = (days: ProgramDay[]): ProgramDay[] =>
  SESSION_KEYS.map((key) => {
    const day = days.find((d) => d.key === key);
    if (!day) throw new Error(`Missing session ${key}`);
    return day;
  });

/** Day 1 baseline. Eleven single test sets. Replaces Push A in week 1 only. */
const baselineDay = (): ProgramDay => {
  const test = (
    id: string, name: string, repsSpec: string, category: ExerciseCategory,
    equipment: string, flags: string, note: string, rir: string,
  ): ProgramExercise => ({
    id,
    name,
    sets: 1,
    repsSpec,
    equipment,
    category,
    rest: '2 min',
    restSeconds: 120,
    rir,
    pair: 'Test',
    perSide: flags.includes('u') || undefined,
    leftFocus: flags.includes('u') || undefined,
    timed: flags.includes('t') || undefined,
    fixedSets: category === 'pullup' || undefined,
    cues: [note, flags.includes('u') ? LEFT_CUE : ''].filter(Boolean).join(' '),
  });
  return {
    key: 'pushA',
    label: 'Baseline test',
    goal: 'Replaces Push A this Monday. One test set per lift, 8–12 clean reps with 1–2 left, no grinding. About 45 minutes. Log weight, reps and RIR.',
    warmup: [
      'Easy bike or brisk walk, 2 minutes',
      '10 bodyweight squats, 8 glute bridges, 10 arm circles each way',
      '10 light lateral raises, 5 light push-ups, 6 light swings',
      'Then 2–3 ramp sets of 5–8 before each test set',
    ],
    exercises: [
      test('pullup_cluster', 'Pull-up', 'max clean reps', 'pullup', 'Pull-up bar', '', 'Bodyweight, one set. Stop when a rep gets sloppy. Your max is about 4.', 'stop when sloppy'),
      test('incline_db_press', 'Incline DB press', '8–12', 'bench', 'Dumbbells + bench', 'p', 'Bench at 30–45°. One pair. Stop with 1–2 reps in reserve.', '1–2'),
      test('db_floor_press', 'Floor press, DBs', '8–12', 'bench', 'Dumbbells', 'p', 'Safer alone than a flat bench press: you can drop the bells beside you.', '1–2'),
      test('seated_db_press', 'Seated neutral-grip DB press', '8–12', 'press', 'Dumbbells + bench', 'p', 'Back supported, no arching.', '1–2'),
      test('sa_db_row', 'One-arm DB row', '8–12 per arm', 'row', 'Dumbbell + bench', 'u', 'Left arm first. The right matches.', '1–2'),
      test('db_rdl', 'DB Romanian deadlift', '8–12', 'hinge', 'Dumbbells', '', 'A pair of dumbbells, flat back.', '1–2'),
      test('bulgarian_split_squat', 'Bulgarian split squat', '8–12 per leg', 'lunge', 'Dumbbells + bench', 'u', 'Rear foot on the bench, dumbbells in both hands.', '1–2'),
      test('goblet_squat', 'Goblet squat', '8–12', 'squat', 'Dumbbell', '', 'One dumbbell held at the chest.', '1–2'),
      test('db_curl', 'Standing DB curl', '8–12', 'isolation', 'Dumbbells', '', 'Both arms, no swinging.', '1–2'),
      test('db_lateral', 'Standing lateral raise', '8–12', 'isolation', 'Dumbbells', '', 'Light dumbbells. Stop at shoulder height.', '1–2'),
      test('kb_swing', 'KB swing, 10 kg', '20 or 60 s', 'hinge', 'Kettlebell', 't', 'Two hands. Max clean reps in 60 seconds, or one set of 20 to check form. Not a strength test.', 'form check'),
    ],
  };
};

const phase = (
  n: number,
  weeks: number[],
  label: string,
  focus: string,
  days: ProgramDay[],
  deload = false,
): ProgramPhase => ({ phase: n, weeks, label, focus, deload: deload || undefined, days: orderDays(days) });

const from = (sessions: RawSession[], setsId: string, restId: string, mode: RirMode): ProgramDay[] =>
  sessions.map((s) => buildSession(s, setsId, restId, mode));

export const PHASES: ProgramPhase[] = [
  phase(1, [1], 'Week 1 — Foundations',
    'Mon 14 – Sun 20 Dec. Two sets, 3 reps in reserve, and learn the bell. Monday is the baseline test, not Push A. Pull-ups are 4 clusters of 2.',
    [baselineDay(), ...from(WEEK1_SESSIONS, 'w1', 'w1', 'easy3')]),
  phase(2, [2], 'Week 2 — Reset',
    'Mon 21 – Sun 27 Dec. Three sets on pairs A and B, two on pair C. Pull-ups are 5 clusters. Leave 2–3 reps in reserve. Log the six anchors.',
    from(RESET_SESSIONS, 'b1', 'b1', 'twoThree')),
  phase(3, [3], 'Week 3 — Reset',
    'Mon 28 Dec – Sun 3 Jan. Same sessions as week 2, now at 2 reps in reserve. Still no extra sets.',
    from(RESET_SESSIONS, 'b1', 'b1', 'two')),
  phase(4, [4, 5], 'Weeks 4–5 — Tempo',
    'Mon 4 – Sun 17 Jan. Three sets, 2 reps in reserve. Slow 3-second lowerings and pauses. Keep the week-2 weights if the tempo makes them hard. Add reps first, load second.',
    from(TEMPO_SESSIONS, 'b2', 'b2', 'two')),
  phase(5, [6, 7], 'Weeks 6–7 — Single-limb',
    'Mon 18 – Sun 31 Jan. Three sets, 2 reps in reserve, 60 seconds after every pair. More single-arm and single-leg work. Left side first. If the same reps survive the shorter rest, add about 2–2.5 kg.',
    from(UNILATERAL_SESSIONS, 'b3', 'b3', 'two')),
  phase(6, [8, 9], 'Weeks 8–9 — Intensify',
    'Mon 1 – Sun 14 Feb. Heavier dumbbells, 6–10 on the big lifts. Leave 1–2 reps, but presses stay at 2. A mechanical drop set is for the last set of lateral raises, curls and triceps only — never for presses or pull-up clusters.',
    from(INTENSIFY_SESSIONS, 'b4', 'b4', 'hard')),
  phase(7, [10, 11], 'Weeks 10–11 — Peak',
    'Mon 15 – Sun 28 Feb. New angles and harder finishers. Leave 1–2 reps. Presses stay at 2. Isolation may touch 0–1. Try to beat your tempo-block reps at the same weights. If a lift stalls two sessions in a row, keep the weight and cut the rest by 15 seconds.',
    from(PEAK_SESSIONS, 'b5', 'b5', 'peak')),
  phase(8, [12], 'Week 12 — Deload & retest',
    'Mon 1 – Sun 7 Mar. The tempo sessions again, at two sets (pull-ups 3 clusters), about 4 reps in reserve, and no finisher beyond 4 easy minutes. On the last set of each anchor use your week-2 weight and stop at 1 rep in reserve.',
    from(TEMPO_SESSIONS, 'w12', 'w12', 'deload'),
    true),
];

/** Deload weeks are not “last week’s numbers” for Fill from last. */
export const isDeloadWeek = (weekNum: number): boolean =>
  PHASES.some((ph) => ph.deload && ph.weeks.includes(weekNum));

export const getPhaseForWeek = (weekNum: number): ProgramPhase => {
  const p = PHASES.find((ph) => ph.weeks.includes(weekNum));
  // Past the final week the block repeats from its peak phase, not the deload.
  return p ?? PHASES[PHASES.length - 2];
};
