// ============================================================
// TrainRight Health — training engine
// Storage, program-week calculation, readiness adjustment,
// day-type nutrition targets, legacy TrainRight migration.
// ============================================================

import { format } from 'date-fns';
import { saveBodyStatEntry, getBodyStats } from './storage';
import type { BodyStatEntry } from '../types';
import type {
  TrainingData, SessionLog, DayKey, LegacyDayKey, SessionKey, Readiness, DayType, ProgramDay,
  ProgramExercise, MacroTargets, DayTypeTargets, BodyMetric, LoggedSet,
  RedFlagState, SessionLetter,
} from '../types/training';
import { PHASES, getPhaseForWeek, DEFAULT_DAY_TYPE_TARGETS, PROGRAM_WEEKS, isDeloadWeek, LEAN_GAIN_TARGETS, LEAN_GAIN_TARGETS_V1, SESSION_KEYS, EXERCISE_ID_ALIASES } from '../data/program';
import { LEGACY_EXERCISE_NAMES } from '../data/legacyExercises';
import { getUserSettings, saveUserSettings } from './storage';
import { markExported } from './migrations';
import { writeStore } from '../sync/writeStore';

export const TRAINING_KEY = 'health_training_v1';

/**
 * Natural weekday → session. Saturday is the rest day. Sunday is Upper C.
 * Push A, Pull A, Legs, Push B, Pull B, rest, Upper C.
 */
const DAY_INDEX: Record<number, DayKey | null> = {
  0: 'upperC', // Sun — training
  1: 'pushA',
  2: 'pullA',
  3: 'legsA',
  4: 'pushB',
  5: 'pullB',
  6: null,     // Sat — rest
};

/**
 * Older day keys still have to open a workout when a synced log or an
 * override carries them. They map onto the nearest current session.
 * Stored logs are NOT rewritten — this is a read-time alias only.
 */
const PREVIOUS_SESSION_ALIAS: Record<string, SessionKey> = {
  push: 'pushA',
  pull: 'pullA',
  legs: 'legsA',
  upper: 'pushB',
  lower: 'upperC',
  mon: 'legsA',
  tue: 'pullA',
  thu: 'pushA',
  sat: 'upperC',
  // First KB & DB block: Saturday was Legs B.
  legsB: 'upperC',
};

/** Current session key, or the nearest one when the stored key is from an older block. */
export const canonicalSessionKey = (key: DayKey): SessionKey => {
  if ((SESSION_KEYS as string[]).includes(key)) return key as SessionKey;
  return PREVIOUS_SESSION_ALIAS[key] ?? 'pushA';
};

// ── Storage ──
export const getTrainingData = (): TrainingData => {
  try {
    const raw = localStorage.getItem(TRAINING_KEY);
    if (raw) return JSON.parse(raw) as TrainingData;
  } catch { /* fall through */ }
  return { programStartDate: null, logs: {}, bodyMetrics: [] };
};

export const saveTrainingData = (d: TrainingData): void => {
  // Fire-and-forget so the ~9 synchronous callers in Train.tsx keep their
  // signatures. writeStore persists before its first await, so a read straight
  // after this call still sees the new value.
  void writeStore(TRAINING_KEY, d).catch((error) => {
    console.error('[sync] failed to queue training change', error);
  });
};

export const setProgramStartDate = (isoDate: string): void => {
  const d = getTrainingData();
  d.programStartDate = isoDate;
  saveTrainingData(d);
};

// ── Program week / day resolution ──
export const dateKey = (date: Date | string): string =>
  typeof date === 'string' ? date : format(date, 'yyyy-MM-dd');

/** Program week number (1-based) for a date; null if before start or no start set. */
export const getWeekNum = (date: Date | string, startDate?: string | null): number | null => {
  const start = startDate ?? getTrainingData().programStartDate;
  if (!start) return null;
  const d = new Date(dateKey(date) + 'T00:00:00');
  const s = new Date(start + 'T00:00:00');
  // Normalise start to the Monday of its week
  const dow = (s.getDay() + 6) % 7; // Mon=0
  s.setDate(s.getDate() - dow);
  const diffDays = Math.floor((d.getTime() - s.getTime()) / 86400000);
  if (diffDays < 0) return null;
  return Math.floor(diffDays / 7) + 1;
};

export const getDayKeyForDate = (date: Date | string): DayKey | null => {
  const d = new Date(dateKey(date) + 'T00:00:00');
  return DAY_INDEX[d.getDay()];
};

export interface ResolvedSession {
  weekNum: number;
  phase: number;
  phaseLabel: string;
  phaseFocus: string;
  day: ProgramDay;
  isPastProgram: boolean; // beyond the final week of the block
}

export interface SessionResolveOpts {
  /**
   * When set, resolve the session using this day key instead of the date's
   * natural day-of-week. Lets the user run e.g. Monday's workout on a Sunday.
   */
  dayKeyOverride?: DayKey | null;
}

/** The scheduled session for a date, or null (rest day / before start / no start). */
export const getSessionForDate = (
  date: Date | string,
  opts?: SessionResolveOpts,
): ResolvedSession | null => {
  const weekNum = getWeekNum(date);
  if (weekNum === null) return null;
  const rawKey = opts?.dayKeyOverride ?? getDayKeyForDate(date);
  if (!rawKey) return null;
  const dayKey = canonicalSessionKey(rawKey);
  // No clamp here. getPhaseForWeek already rolls a week past the end back onto
  // the PEAK block; clamping to the final week instead pinned anyone who ran
  // past the finish to the deload forever — two sets at 60% every session, with
  // nothing on screen explaining why.
  const phase = getPhaseForWeek(weekNum);
  const day = phase.days.find((d) => d.key === dayKey);
  if (!day) return null;
  return {
    weekNum,
    phase: phase.phase,
    phaseLabel: phase.label,
    phaseFocus: phase.focus,
    day,
    isPastProgram: weekNum > PROGRAM_WEEKS,
  };
};

export const isTrainingDay = (date: Date | string): boolean =>
  getSessionForDate(date) !== null;

// ── Rotation model (A→F regardless of weekday) ──────────────────────────────
//
// Six sessions, in order. Stored day keys stay tolerant of Garage Block 12
// and the older 4-day keys so a synced log never produces an undefined
// letter — that used to make indexOf() return -1 and pin the suggestion.
//   Garage: push→A, pull→B, legs→C, upper→D, lower→E
//   Older:  mon→C, tue→B, thu→A, sat→E

export const DAY_KEY_TO_LETTER: Record<DayKey, SessionLetter> = {
  pushA: 'A',
  pullA: 'B',
  legsA: 'C',
  pushB: 'D',
  pullB: 'E',
  upperC: 'F',
  // Previous Saturday. Same slot as Upper C so the rotation does not stall.
  legsB: 'F',
  // Garage Block 12, read-only
  push: 'A',
  pull: 'B',
  legs: 'C',
  upper: 'D',
  lower: 'E',
  // Calisthenics weekday keys, read-only
  mon: 'C',
  tue: 'B',
  thu: 'A',
  sat: 'E',
};

export const LETTER_TO_DAY_KEY: Record<SessionLetter, DayKey> = {
  A: 'pushA',
  B: 'pullA',
  C: 'legsA',
  D: 'pushB',
  E: 'pullB',
  F: 'upperC',
};

/**
 * Calisthenics weekday keys → the current session a fresh import should land
 * on. The v1→v2 migration still writes the Garage Block 12 keys; this map is
 * for imports, not for rewriting logs that are already stored.
 */
export const LEGACY_DAY_KEY_MAP: Record<LegacyDayKey, SessionKey> = {
  mon: 'legsA',
  tue: 'pullA',
  thu: 'pushA',
  sat: 'upperC',
};

const ROTATION_ORDER: SessionLetter[] = ['A', 'B', 'C', 'D', 'E', 'F'];

/** The session letter actually trained on a log, honouring dayKeyOverride. */
const loggedLetter = (log: SessionLog): SessionLetter =>
  DAY_KEY_TO_LETTER[log.dayKeyOverride ?? log.dayKey];

/**
 * Suggest the next session in Push A → Pull A → Legs → Push B → Pull B →
 * Upper C rotation, from the most recent COMPLETED log strictly before
 * `beforeDate`. With no history, start at Push A. After Upper C, cycle back.
 */
export const getNextRotationDayKey = (beforeDate: Date | string): DayKey => {
  const td = getTrainingData();
  const before = dateKey(beforeDate);
  const completed = Object.entries(td.logs)
    .filter(([d, l]) => d < before && l.completed)
    .sort((a, b) => b[0].localeCompare(a[0])); // newest first
  if (completed.length === 0) return LETTER_TO_DAY_KEY.A;
  const lastLetter = loggedLetter(completed[0][1]);
  const idx = ROTATION_ORDER.indexOf(lastLetter);
  const nextLetter = ROTATION_ORDER[(idx + 1) % ROTATION_ORDER.length];
  return LETTER_TO_DAY_KEY[nextLetter];
};

export interface SpacingGuard {
  kind: 'consecutive_days' | 'muscle_overlap' | 'high_weekly_volume';
  message: string;
}

const addDays = (iso: string, n: number): string => {
  const d = new Date(iso + 'T00:00:00');
  d.setDate(d.getDate() + n);
  return format(d, 'yyyy-MM-dd');
};

/**
 * Same-muscle pairs. The week already separates them (Push A on Monday and
 * Push B on Thursday, and the same for pull and legs), so this only fires
 * when the two versions of one day are trained back to back. Sunday Upper C
 * into Monday Push A is the plan, so that pair is not flagged. Pull B into
 * Upper C is not: Saturday sits between them.
 */
const OVERLAP_PAIRS: Array<[SessionLetter, SessionLetter]> = [
  ['A', 'D'], // Push A ↔ Push B
  ['B', 'E'], // Pull A ↔ Pull B
  ['D', 'F'], // Push B ↔ Upper C
  ['E', 'F'], // Pull B ↔ Upper C
];

const overlaps = (a: SessionLetter, b: SessionLetter): boolean =>
  OVERLAP_PAIRS.some(([x, y]) => (a === x && b === y) || (a === y && b === x));

/**
 * Coaching warnings (not hard blocks) for the spacing of the planned session
 * relative to recent history. Surfaces three patterns:
 *  - consecutive_days: about to log a SIXTH consecutive training day. Five
 *    in a row (Monday to Friday) is the plan. Saturday is the rest day, and
 *    Sunday’s Upper C starts again after that rest.
 *  - muscle_overlap: today repeats muscles trained yesterday (see OVERLAP_PAIRS)
 *  - high_weekly_volume: would be the 7th completed session in the last 7 days.
 *    Six is the plan, so the threshold sits above it.
 */
export const getSpacingGuards = (
  date: Date | string,
  plannedDayKey: DayKey,
): SpacingGuard[] => {
  const td = getTrainingData();
  const today = dateKey(date);
  const out: SpacingGuard[] = [];

  const wasCompletedOn = (iso: string): SessionLog | undefined => {
    const l = td.logs[iso];
    return l && l.completed ? l : undefined;
  };

  // 1) Consecutive days. Five in a row is the plan (Mon–Fri). Six means
  // training on Saturday as well.
  const prior = [1, 2, 3, 4, 5].map((n) => wasCompletedOn(addDays(today, -n)));
  const d1 = prior[0];
  if (prior.every(Boolean)) {
    out.push({
      kind: 'consecutive_days',
      message: '6th consecutive training day — Saturday is the rest day.',
    });
  }

  // 2) Muscle overlap with yesterday's session
  const plannedLetter = DAY_KEY_TO_LETTER[plannedDayKey];
  if (d1 && plannedLetter) {
    const prevLetter = loggedLetter(d1);
    if (prevLetter && overlaps(plannedLetter, prevLetter)) {
      out.push({
        kind: 'muscle_overlap',
        message:
          'This session repeats muscles you trained yesterday — the second dose lands on tissue ' +
          'that has not recovered. Move it a day, or keep today lighter.',
      });
    }
  }

  // 3) High weekly volume: 6 completed sessions in the last 7 days already.
  // Six IS the programme, so only flag a seventh.
  let weekly = 0;
  for (let i = 1; i <= 7; i++) {
    if (wasCompletedOn(addDays(today, -i))) weekly++;
  }
  if (weekly >= 6) {
    out.push({
      kind: 'high_weekly_volume',
      message: `${weekly} sessions in the last 7 days — that is a full week already, keep extras light.`,
    });
  }

  return out;
};

// ── Red-flag enforcement (H-02) ──
/**
 * Return true when any acute red-flag symptom is set on the session log and the
 * user has not explicitly overridden with clinician guidance. The Train tab
 * uses this to force RED readiness regardless of the wearable suggestion.
 */
export const hasActiveRedFlag = (rf: RedFlagState | undefined): boolean => {
  if (!rf) return false;
  if (rf.clinicianOverride) return false;
  return Boolean(rf.chestPain || rf.dizziness || rf.breathlessness || rf.illness);
};

/** Apply red-flag override on top of the user's chosen readiness. */
export const effectiveReadiness = (
  picked: Readiness,
  redFlags: RedFlagState | undefined,
): Readiness => (hasActiveRedFlag(redFlags) ? 'red' : picked);

// ── Prerequisite evaluation (H-03) ──
const topOfRange = (repsSpec: string): number | null => {
  const m = repsSpec.match(/(\d+)\s*[–-]\s*(\d+)/);
  if (m) return parseInt(m[2], 10);
  const single = repsSpec.match(/×\s*(\d+)/);
  if (single) return parseInt(single[1], 10);
  return null;
};

/**
 * Decide whether the user has met the prerequisite for an exercise. Looks at
 * the last 2 logged sessions of `sourceExerciseId` strictly before `beforeDate`
 * and returns true only if every set in both sessions is marked `done` AND
 * meets the top of the source exercise's rep range.
 *
 * Returns true when no prerequisite is defined (so existing exercises are
 * unaffected) and when the program does not contain the source exercise.
 */
export const meetsPrerequisite = (
  ex: ProgramExercise,
  beforeDate: Date | string,
): boolean => {
  if (!ex.prerequisite) return true;
  const td = getTrainingData();
  const before = dateKey(beforeDate);
  // Find the source exercise definition anywhere in the program — we need its
  // sets and repsSpec to know what "top of range" means.
  let sourceDef: ProgramExercise | undefined;
  for (const phase of PHASES) {
    for (const day of phase.days) {
      const found = day.exercises.find((e) => e.id === ex.prerequisite!.sourceExerciseId);
      if (found) { sourceDef = found; break; }
    }
    if (sourceDef) break;
  }
  if (!sourceDef) return true; // unknown source — fail open, don't block silently
  const requiredTop = topOfRange(sourceDef.repsSpec);
  if (requiredTop === null) return true;
  const requiredSets = sourceDef.sets;

  const candidates = Object.entries(td.logs)
    .filter(([d, l]) => d < before && l.exercises[ex.prerequisite!.sourceExerciseId])
    .sort((a, b) => b[0].localeCompare(a[0])) // newest first
    .slice(0, 2);
  if (candidates.length < 2) return false;
  return candidates.every(([, log]) => {
    const sets = log.exercises[ex.prerequisite!.sourceExerciseId].sets;
    const doneSets = sets.filter(isSetLogged);
    if (doneSets.length < requiredSets) return false;
    return doneSets.every((s) => {
      const reps = parseInt(s.reps, 10);
      return !Number.isNaN(reps) && reps >= requiredTop;
    });
  });
};

/** Find an exercise definition anywhere in the program by id. */
const findExerciseInProgram = (id: string): ProgramExercise | undefined => {
  for (const phase of PHASES) {
    for (const day of phase.days) {
      const ex = day.exercises.find((e) => e.id === id);
      if (ex) return ex;
    }
  }
  return undefined;
};

/**
 * Apply prerequisite gating: where unmet, swap the exercise for its fallback
 * regression and tag it with `prerequisiteUnmet` so the UI can explain why.
 */
export const applyPrerequisites = (
  exercises: ProgramExercise[],
  beforeDate: Date | string,
): Array<ProgramExercise & { prerequisiteUnmet?: string }> => exercises.map((ex) => {
  if (!ex.prerequisite || meetsPrerequisite(ex, beforeDate)) return ex;
  const fallback = findExerciseInProgram(ex.prerequisite.fallbackExerciseId);
  if (!fallback) return { ...ex, prerequisiteUnmet: ex.prerequisite.description };
  return { ...fallback, prerequisiteUnmet: ex.prerequisite.description };
});

// ── Readiness adjustment ──
export interface AdjustedExercise extends ProgramExercise {
  adjustedSets: number;
  skipped: boolean;
  skipReason?: string;
  prerequisiteUnmet?: string;
}

/**
 * Apply readiness + shoulder pain to the day's exercise list.
 * Green: as written. Yellow: drop accessories/skills marked yellowSkip, −1 set
 * on remaining (min 2). Red: everything skipped (rest / mobility only).
 * Shoulder pain > 2 also skips painFreeOnly exercises at any readiness.
 */
export const adjustForReadiness = (
  exercises: ProgramExercise[],
  readiness: Readiness,
  shoulderPain: number,
): AdjustedExercise[] => {
  return exercises.map((ex) => {
    let skipped = false;
    let skipReason: string | undefined;
    let adjustedSets = ex.sets;

    if (readiness === 'red') {
      skipped = true;
      skipReason = 'RED day — rest or gentle mobility only';
    } else {
      if (ex.painFreeOnly && shoulderPain > 2) {
        skipped = true;
        skipReason = `Shoulder ${shoulderPain}/10 — pain-free only (needs ≤ 2)`;
      }
      if (!skipped && readiness === 'yellow') {
        if (ex.yellowSkip) {
          skipped = true;
          skipReason = 'YELLOW day — accessory dropped';
        } else {
          adjustedSets = Math.max(2, ex.sets - 1);
        }
      }
    }
    return { ...ex, adjustedSets, skipped, skipReason };
  });
};

// ── Session logs ──
export const getSessionLog = (date: Date | string): SessionLog | null => {
  const d = getTrainingData();
  return d.logs[dateKey(date)] ?? null;
};

export const updateSessionLog = (
  date: Date | string,
  mutate: (log: SessionLog) => void,
): SessionLog => {
  const d = getTrainingData();
  const key = dateKey(date);
  if (!d.logs[key]) {
    const sess = getSessionForDate(date);
    d.logs[key] = {
      dayKey: sess?.day.key ?? 'mon',
      weekNum: sess?.weekNum ?? 0,
      phase: sess?.phase ?? 0,
      completed: false,
      notes: '',
      exercises: {},
    };
  }
  mutate(d.logs[key]);
  saveTrainingData(d);
  return d.logs[key];
};

/**
 * A set counts as performed when it was ticked OR has reps typed in.
 *
 * Requiring the tick alone is why last week's numbers vanished: weight and
 * reps typed without tapping the circle were saved but never read back, so
 * only the exercise that happened to get ticked (usually the first, to start
 * the rest timer) carried into the next week.
 */
export const isSetLogged = (s: LoggedSet | undefined | null): boolean =>
  !!s && (s.done || String(s.reps ?? '').trim() !== '');

/** Ids that count as this exercise, including a previous programme's name for it. */
const idsForLookup = (exId: string): string[] => [exId, ...(EXERCISE_ID_ALIASES[exId] ?? [])];

const exerciseOnLog = (
  log: SessionLog,
  exId: string,
): { sets: LoggedSet[] } | undefined => {
  for (const id of idsForLookup(exId)) {
    const ex = log.exercises?.[id];
    if (ex && Array.isArray(ex.sets)) return ex;
  }
  return undefined;
};

/**
 * Last logged sets for an exercise before a date. Deload weeks are skipped
 * when a working week exists — their easy loads are not the numbers to beat —
 * but are still returned if they are the only history there is. A previous
 * id for the same movement counts, so a recurring lift still fills forward.
 */
export const getLastExerciseLog = (
  exId: string,
  beforeDate: Date | string,
): { date: string; sets: LoggedSet[]; deload: boolean } | null => {
  const d = getTrainingData();
  const before = dateKey(beforeDate);
  const dates = Object.keys(d.logs).filter((k) => k < before).sort().reverse();
  let deloadFallback: { date: string; sets: LoggedSet[]; deload: boolean } | null = null;
  for (const k of dates) {
    const ex = exerciseOnLog(d.logs[k], exId);
    if (!ex || !ex.sets.some(isSetLogged)) continue;
    const hit = { date: k, sets: ex.sets, deload: isDeloadWeek(d.logs[k].weekNum) };
    if (!hit.deload) return hit;
    deloadFallback ??= hit;
  }
  return deloadFallback;
};

/** Last per-exercise NOTE before a date — shown under the note box so the
 *  reason behind last week's numbers travels with them. */
export const getLastExerciseNote = (
  exId: string,
  beforeDate: Date | string,
): { date: string; note: string } | null => {
  const d = getTrainingData();
  const before = dateKey(beforeDate);
  const dates = Object.keys(d.logs).filter((k) => k < before).sort().reverse();
  for (const k of dates) {
    for (const id of idsForLookup(exId)) {
      const ex = d.logs[k].exercises[id];
      if (ex?.note && ex.note.trim()) return { date: k, note: ex.note };
    }
  }
  return null;
};

// ── Body metrics ──
export const addBodyMetric = (m: BodyMetric): void => {
  const d = getTrainingData();
  d.bodyMetrics = d.bodyMetrics.filter((x) => x.date !== m.date);
  d.bodyMetrics.push(m);
  d.bodyMetrics.sort((a, b) => a.date.localeCompare(b.date));
  saveTrainingData(d);
};

export const latestBodyweight = (): BodyMetric | null => {
  const d = getTrainingData();
  for (let i = d.bodyMetrics.length - 1; i >= 0; i--) {
    if (d.bodyMetrics[i].weight !== '') return d.bodyMetrics[i];
  }
  return null;
};

// ── Day-type nutrition targets ──
export const getDayTypeTargets = (): DayTypeTargets => {
  const s = getUserSettings() as ReturnType<typeof getUserSettings> & {
    dayTypeTargets?: DayTypeTargets;
  };
  const t = s.dayTypeTargets ?? DEFAULT_DAY_TYPE_TARGETS;
  // Still on the original lean-gain preset → serve the current one.
  if (sameTargets(t, LEAN_GAIN_TARGETS_V1)) return LEAN_GAIN_TARGETS;
  return t;
};

const sameTargets = (a: DayTypeTargets, b: DayTypeTargets): boolean =>
  (['training', 'rest'] as const).every((k) =>
    a[k].dailyCalories === b[k].dailyCalories && a[k].dailyProtein === b[k].dailyProtein &&
    a[k].dailyCarbs === b[k].dailyCarbs && a[k].dailyFats === b[k].dailyFats);

export const saveDayTypeTargets = (t: DayTypeTargets): void => {
  const s = getUserSettings() as ReturnType<typeof getUserSettings> & {
    dayTypeTargets?: DayTypeTargets;
  };
  s.dayTypeTargets = t;
  saveUserSettings(s);
};

/**
 * The day type actually in force for a date.
 *
 * The programme schedule decides by default, but a manual choice on the log
 * wins — training does not always happen on the day the plan says, and the
 * macros should follow what you actually did, not what was written down.
 */
export const getDayTypeForDate = (date: Date | string): DayType => {
  const log = getSessionLog(date);
  if (log?.dayTypeOverride) return log.dayTypeOverride;
  return isTrainingDay(date) ? 'training' : 'rest';
};

/** True when the day type came from a manual choice rather than the schedule. */
export const isDayTypeOverridden = (date: Date | string): boolean =>
  Boolean(getSessionLog(date)?.dayTypeOverride);

/**
 * Set (or clear) the manual day type for a date. Passing null clears the
 * override so the date follows the schedule again.
 */
export const setDayTypeOverride = (date: Date | string, type: DayType | null): void => {
  updateSessionLog(date, (l) => {
    if (type === null) delete l.dayTypeOverride;
    else l.dayTypeOverride = type;
  });
};

/** Effective macro targets for a date: training-day vs rest-day. */
export const getTargetsForDate = (date: Date | string): MacroTargets => {
  const t = getDayTypeTargets();
  return getDayTypeForDate(date) === 'training' ? t.training : t.rest;
};

/**
 * A stored log has real work in it (a ticked set or a set with reps), as
 * opposed to an empty shell created by opening the day.
 */
export const logHasWork = (log: SessionLog | undefined | null): boolean => {
  if (!log?.exercises) return false;
  return Object.values(log.exercises).some((ex) =>
    Array.isArray(ex?.sets) && ex.sets.some(isSetLogged));
};

export interface HistoricalExercise {
  id: string;
  name: string;
  sets: LoggedSet[];
}

/**
 * Sets logged on this date under exercise ids the current session does not
 * prescribe. That is how a Garage Block 12 bench press still renders after
 * the active programme stopped including it. Pass an empty set on a rest day
 * to show everything that was logged.
 */
export const historicalLoggedExercises = (
  log: SessionLog | null | undefined,
  activeIds: ReadonlySet<string>,
): HistoricalExercise[] => {
  if (!log?.exercises) return [];
  const out: HistoricalExercise[] = [];
  for (const [id, ex] of Object.entries(log.exercises)) {
    if (activeIds.has(id)) continue;
    const sets = (ex?.sets ?? []).filter(isSetLogged);
    if (!sets.length) continue;
    out.push({
      id,
      name: LEGACY_EXERCISE_NAMES[id] ?? id.replace(/_/g, ' '),
      sets,
    });
  }
  return out;
};

/**
 * Normalise a dayKey coming from an old TrainRight export. Accepts the
 * current six keys, the Garage Block 12 keys, and the older weekday keys,
 * mapping the latter two onto the nearest current session. Anything
 * unrecognised falls back to Push A.
 */
const normaliseImportedDayKey = (raw: string | undefined): DayKey => {
  const k = (raw ?? '').toLowerCase();
  if ((SESSION_KEYS as string[]).includes(k)) return k as SessionKey;
  if (k in PREVIOUS_SESSION_ALIAS) return PREVIOUS_SESSION_ALIAS[k];
  if (k in LEGACY_DAY_KEY_MAP) return LEGACY_DAY_KEY_MAP[k as LegacyDayKey];
  return 'pushA';
};

// ── Legacy TrainRight (trainright_v1) migration ──
interface LegacySet {
  weight?: string | number;
  reps?: string | number;
  done?: boolean;
  // Per-side fields used by older TrainRight builds for asymmetric exercises
  // (single-arm row, dead bug, etc.). When present, we collapse them into the
  // canonical weight/reps/done by preferring the right side (typically the
  // dominant side) and falling back to the left.
  leftWeight?: string | number;
  leftReps?: string | number;
  leftDone?: boolean;
  rightWeight?: string | number;
  rightReps?: string | number;
  rightDone?: boolean;
}
interface LegacyExLog { sets?: LegacySet[] }
interface LegacyLog {
  weekNum?: number; dayKey?: string; phase?: number;
  completed?: boolean; notes?: string;
  exercises?: Record<string, LegacyExLog>;
}
interface LegacyBodyMetric {
  date?: string;
  weight?: number | string;
  bfp?: number | string;
  waist?: number | string;
  chest?: number | string;
  hips?: number | string;
  neck?: number | string;
  // Per-side circumferences in older backups
  leftArmCirc?: number | string;
  rightArmCirc?: number | string;
  // Tape measurements only in older backups
  thighL?: number | string;
  thighR?: number | string;
  shoulderWidth?: number | string;
}
interface LegacyData {
  profile?: unknown;
  bodyMetrics?: LegacyBodyMetric[];
  logs?: Record<string, LegacyLog>;
}

/** Parse a legacy value (number or numeric string) into a number, or undefined
 *  when the value is missing / empty / unparseable. Treats 0 as a real value. */
const toNum = (v: unknown): number | undefined => {
  if (v === undefined || v === null || v === '') return undefined;
  const n = typeof v === 'number' ? v : parseFloat(String(v));
  return Number.isFinite(n) ? n : undefined;
};

export interface MigrationResult {
  sessionsImported: number;
  metricsImported: number;
}

/**
 * Import a JSON dump of the old TrainRight localStorage value (`trainright_v1`).
 * Sessions are stored under their original dates; body metrics merged.
 * The raw payload is also retained under legacyTrainRight.
 */
export const importTrainRightBackup = (json: string): MigrationResult => {
  const legacy = JSON.parse(json) as LegacyData;
  const d = getTrainingData();
  let sessionsImported = 0;
  let metricsImported = 0;

  if (legacy.logs) {
    for (const [date, log] of Object.entries(legacy.logs)) {
      const exercises: Record<string, { sets: LoggedSet[] }> = {};
      let hasData = false;
      for (const [exId, exLog] of Object.entries(log.exercises ?? {})) {
        const sets: LoggedSet[] = (exLog.sets ?? []).map((s) => {
          // Collapse per-side data into canonical fields. Prefer right side
          // (typically dominant); fall back to left. The original per-side
          // values are preserved as optional fields so a future UI pass can
          // render them without re-importing.
          const rightW = s.rightWeight ?? s.weight;
          const rightR = s.rightReps ?? s.reps;
          const rightD = s.rightDone ?? s.done;
          const canonWeight = String(rightW ?? s.leftWeight ?? '');
          const canonReps   = String(rightR ?? s.leftReps   ?? '');
          const canonDone   = Boolean(rightD ?? s.leftDone  ?? false);
          const out: LoggedSet = {
            weight: canonWeight,
            reps:   canonReps,
            done:   canonDone,
          };
          if (s.leftWeight !== undefined)  out.leftWeight  = String(s.leftWeight);
          if (s.leftReps   !== undefined)  out.leftReps    = String(s.leftReps);
          if (s.leftDone   !== undefined)  out.leftDone    = Boolean(s.leftDone);
          if (s.rightWeight !== undefined) out.rightWeight = String(s.rightWeight);
          if (s.rightReps   !== undefined) out.rightReps   = String(s.rightReps);
          if (s.rightDone   !== undefined) out.rightDone   = Boolean(s.rightDone);
          return out;
        });
        // A set counts as "has data" when it has any canonical OR per-side info
        const hasSetData = (s: LoggedSet) =>
          s.done || s.weight !== '' || s.reps !== '' ||
          s.leftDone || s.rightDone ||
          s.leftWeight !== undefined || s.rightWeight !== undefined ||
          s.leftReps !== undefined   || s.rightReps !== undefined;
        if (sets.some(hasSetData)) {
          exercises[exId] = { sets };
          hasData = true;
        }
      }
      if (!hasData && !log.completed && !(log.notes ?? '').trim()) continue;
      if (!d.logs[date]) {
        d.logs[date] = {
          dayKey: normaliseImportedDayKey(log.dayKey),
          weekNum: log.weekNum ?? 0,
          phase: log.phase ?? 0,
          completed: Boolean(log.completed),
          notes: log.notes ?? '',
          exercises,
        };
        sessionsImported++;
      }
    }
  }

  if (legacy.bodyMetrics) {
    for (const m of legacy.bodyMetrics) {
      if (!m.date) continue;
      const w = toNum(m.weight);
      // Older builds sometimes wrote weight=0 as a "no weight recorded" sentinel.
      // Preserve that skip rule (matches existing migration test) but also drop
      // entries that have neither weight nor any tape measurement.
      if (w === 0) continue;
      const anyMeasure = [m.bfp, m.waist, m.chest, m.hips, m.neck,
        m.leftArmCirc, m.rightArmCirc, m.thighL, m.thighR, m.shoulderWidth]
        .some((v) => toNum(v) !== undefined);
      if (w === undefined && !anyMeasure) continue;
      const existing = getBodyStats();
      const alreadyOnSameDate = d.bodyMetrics.some((x) => x.date === m.date);
      const alreadyInBodyStore = existing.some((e) => e.date === m.date);

      if (!alreadyOnSameDate) {
        // Internal training-store metric (only stores the older 4-field shape;
        // keep backwards compatible — extra fields live in body-stats store).
        d.bodyMetrics.push({
          date: m.date,
          weight: w ?? '',
          bfp: toNum(m.bfp) ?? '',
          waist: toNum(m.waist) ?? '',
          chest: toNum(m.chest) ?? '',
        });
      }
      // Always upsert the richer body-stats entry — captures every field this
      // backup format carries (arm circumferences, thighs, shoulder width).
      if (!alreadyInBodyStore) {
        const entry: BodyStatEntry = {
          id: `body-legacy-${m.date}-${Math.random().toString(36).slice(2, 6)}`,
          date: m.date,
        };
        const set = <K extends keyof BodyStatEntry>(k: K, v: number | undefined) => {
          if (v !== undefined) (entry as unknown as Record<string, unknown>)[k] = v;
        };
        set('weight',        w);
        set('bodyFat',       toNum(m.bfp));
        set('waist',         toNum(m.waist));
        set('chest',         toNum(m.chest));
        set('hips',          toNum(m.hips));
        set('neck',          toNum(m.neck));
        set('leftArm',       toNum(m.leftArmCirc));
        set('rightArm',      toNum(m.rightArmCirc));
        set('thighL',        toNum(m.thighL));
        set('thighR',        toNum(m.thighR));
        set('shoulderWidth', toNum(m.shoulderWidth));
        saveBodyStatEntry(entry);
      }
      if (!alreadyOnSameDate || !alreadyInBodyStore) metricsImported++;
    }
    d.bodyMetrics.sort((a, b) => a.date.localeCompare(b.date));
  }

  d.legacyTrainRight = legacy;
  saveTrainingData(d);
  return { sessionsImported, metricsImported };
};

// ── Full backup (every key this app uses) ──
// Every store that a full export must carry. `health_metrics_v1` was missing
// here while the parallel APP_BACKUP_KEYS list in storage.ts included it, so
// "Export all data" silently shipped backups with no Garmin history in them.
const ALL_KEYS = [
  'nutrition_tracker_daily_entries',
  'nutrition_tracker_user_settings',
  'nutrition_tracker_custom_foods',
  'nutrition_tracker_achievements',
  'trainright_body_stats',
  'health_metrics_v1',
  TRAINING_KEY,
];

export const exportAllData = (): string => {
  const exportedAt = new Date().toISOString();
  const out: Record<string, unknown> = { exportedAt, app: 'trainright-health' };
  for (const k of ALL_KEYS) {
    const raw = localStorage.getItem(k);
    out[k] = raw ? JSON.parse(raw) : null;
  }
  // Stamp the last-export marker so the Settings backup-nudge banner clears.
  markExported(exportedAt);
  return JSON.stringify(out, null, 2);
};

/**
 * Import a full backup. Accepts either this app's exportAllData() format or a
 * raw dump of the old nutrition app's localStorage (same key names).
 */
export const importAllData = (json: string): string[] => {
  const data = JSON.parse(json) as Record<string, unknown>;
  const imported: string[] = [];
  for (const k of ALL_KEYS) {
    if (data[k] !== undefined && data[k] !== null) {
      void writeStore(k, data[k]).catch((error) => {
        console.error('[sync] failed to queue imported store', k, error);
      });
      imported.push(k);
    }
  }
  // Also accept a bare trainright_v1 dump nested in a full backup
  if (data['trainright_v1']) {
    importTrainRightBackup(JSON.stringify(data['trainright_v1']));
    imported.push('trainright_v1');
  }
  return imported;
};

