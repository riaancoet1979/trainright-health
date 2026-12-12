// ============================================================
// TrainRight Health — training types
// ============================================================

/**
 * The six sessions of the kettlebell and dumbbell block, in training order:
 * Push A → Pull A → Legs → Push B → Pull B → Upper C.
 */
export type SessionKey = 'pushA' | 'pullA' | 'legsA' | 'pushB' | 'pullB' | 'upperC';

/**
 * Saturday of the first KB & DB block was Legs B. Kept so a stored log from
 * that week still type-checks. Lookups map it onto Upper C.
 */
export type PreviousKbDbDayKey = 'legsB';

/**
 * Garage Block 12 session keys (Push / Pull / Legs / Upper / Lower).
 * Retained READ-ONLY. The v2→v3 migration does not rewrite them: a stored log
 * keeps the session it was trained as, and lookups map these onto the nearest
 * current session when an old override still has to open a workout.
 */
export type GarageDayKey = 'push' | 'pull' | 'legs' | 'upper' | 'lower';

/**
 * Day keys from the calendar-driven 4-day era (Calisthenics Foundation 16).
 * Retained READ-ONLY so historical logs keep resolving and rendering. The
 * v1→v2 `health_training_v1` migration rewrites stored logs onto GarageDayKey,
 * but a log synced from a device still running the old build can carry one of
 * these, so every lookup table must keep covering them.
 */
export type LegacyDayKey = 'mon' | 'tue' | 'thu' | 'sat';

/**
 * Storage-tolerant union: the six current keys, Legs B from the first KB & DB
 * block, the five Garage Block 12 keys, and the four calisthenics weekday keys.
 */
export type DayKey = SessionKey | PreviousKbDbDayKey | GarageDayKey | LegacyDayKey;

export type Readiness = 'green' | 'yellow' | 'red';

/** Which macro targets a date uses. */
export type DayType = 'training' | 'rest';

/**
 * Rotation-model session labels.
 * A=Push A, B=Pull A, C=Legs, D=Push B, E=Pull B, F=Upper C.
 * legsB (the old Saturday) shares F so a stored Legs B log still rotates.
 * The schedule rotates A→F regardless of weekday. Older day keys map into
 * the same space so the rotation never sees an undefined letter.
 */
export type SessionLetter = 'A' | 'B' | 'C' | 'D' | 'E' | 'F';

export type ExerciseCategory =
  | 'squat' | 'hinge' | 'lunge' | 'core' | 'row' | 'pullup'
  | 'bench' | 'dip' | 'press' | 'rehab' | 'skill' | 'mobility' | 'conditioning'
  | 'isolation' | 'calf';

/**
 * A prerequisite that must be true before the exercise is prescribed.
 *
 * Currently supported:
 *  - `top_of_range_x2`: the user must have hit the top of the rep range on every
 *    set of `sourceExerciseId` in the last 2 logged sessions of that exercise.
 *    Used to gate the strict pull-up behind enough completed band pull-up sets
 *    so the user only attempts strict reps after demonstrating capacity.
 */
export interface ExercisePrerequisite {
  kind: 'top_of_range_x2';
  /** ID of the prior exercise whose log will be inspected. */
  sourceExerciseId: string;
  /** Human-readable description shown in the UI when the prereq is unmet. */
  description: string;
  /** ID of the fallback exercise (defined in the same program) to use instead. */
  fallbackExerciseId: string;
}

export interface ProgramExercise {
  id: string;
  name: string;
  sets: number;
  /** Display spec, e.g. "8–10", "20–30 s", "×8 / side" */
  repsSpec: string;
  timed?: boolean;
  perSide?: boolean;
  equipment: string;
  category: ExerciseCategory;
  rest: string; // display, e.g. "90 s" / "2–3 min"
  /**
   * Machine-readable rest for the timer. When present the rest timer starts
   * from THIS exercise's prescription instead of the single global default.
   */
  restSeconds?: number;
  rir?: string; // prescribed reps in reserve, e.g. "2–3"
  /** Technique only — true in EVERY week, deloads included. */
  cues?: string;
  /**
   * Intensity or context ("your heaviest press of the week", "load it
   * seriously"). Shown only in working weeks and DROPPED in deloads, where it
   * would contradict the 2-set, 4–5 RIR prescription sitting right above it.
   */
  emphasis?: string;
  regression?: string;
  progression?: string;
  /**
   * Exempt from a block's set increase. The set count is part of the
   * prescription itself, not a volume dial — pull-up clusters progress by
   * REPS (5×2 → 5×3 → 5×4), and adding a sixth cluster at a four-rep max
   * just buys shoulder load for no extra useful work. The block's extra set
   * moves to the next eligible exercise on the day instead of being lost.
   */
  fixedSets?: boolean;
  /** Only perform if shoulder pain ≤ 2/10 on the day. */
  painFreeOnly?: boolean;
  /** Dropped when readiness is Yellow. */
  yellowSkip?: boolean;
  /** Extra left-side emphasis. Unilateral work leads with the left side. */
  leftFocus?: boolean;
  /**
   * Superset slot inside the session: "A1"/"A2", "B1"/"B2", "C1"/"C2",
   * "Finisher", or "Test" on the Day 1 baseline.
   */
  pair?: string;
  /** One of the six lifts that stay in the programme so progress is visible. */
  anchor?: boolean;
  /**
   * Hard prerequisite — if unmet, the exercise is auto-swapped for its
   * fallback regression and a banner explains why. Keeps users from attempting
   * strict skill work before the supporting capacity is in place.
   */
  prerequisite?: ExercisePrerequisite;
}

/** Acute red-flag symptoms collected on the Train tab. Any 'true' forces RED. */
export interface RedFlagState {
  chestPain?: boolean;
  dizziness?: boolean;
  breathlessness?: boolean;
  illness?: boolean;
  /** User has consulted a clinician and chosen to override the RED gate. */
  clinicianOverride?: boolean;
}

export interface ProgramDay {
  key: DayKey;
  label: string;
  goal: string;
  exercises: ProgramExercise[];
  /** Session-specific warm-up. Falls back to the programme-wide list. */
  warmup?: string[];
}

export interface ProgramPhase {
  phase: number;
  weeks: number[];
  label: string;
  focus: string;
  /** Deload week — 2 sets at ~60%, so excluded from "last session" lookups. */
  deload?: boolean;
  days: ProgramDay[];
}

export interface LoggedSet {
  weight: string; // free text — kg, band colour, "BW", box height
  reps: string;
  /**
   * Reps in reserve ACTUALLY felt on this set, as free text ("2", "0-1",
   * "failed"). Distinct from ProgramExercise.rir, which is the prescription.
   * Optional and additive — older sets simply have no value.
   */
  rir?: string;
  done: boolean;
  // ── Optional per-side fields (preserved from legacy TrainRight imports) ──
  // For per-side exercises (single-arm row, dead bug, etc.) the legacy format
  // recorded left/right separately. We keep those values around so future UI
  // work can render them; the canonical `weight` / `reps` / `done` above are
  // set from the right side (falling back to left) so existing consumers
  // (Coach progression detector, last-session display) keep working.
  leftWeight?: string;
  leftReps?: string;
  leftDone?: boolean;
  rightWeight?: string;
  rightReps?: string;
  rightDone?: boolean;
}

export interface ExerciseLog {
  sets: LoggedSet[];
  note?: string;
}

export interface SessionLog {
  dayKey: DayKey;
  /**
   * When the user manually picks a different day's workout for this date
   * (e.g. trains Monday's session on Sunday), this carries the chosen day key.
   * Engines and the UI treat it as the source of truth for "what was trained".
   * Optional + additive — undefined means "follow the natural day-of-week
   * schedule".
   */
  dayKeyOverride?: DayKey;
  /**
   * Manual training-day / rest-day choice for this DATE, overriding what the
   * programme schedule implies. Drives which macro targets apply. Undefined
   * means "follow the schedule" — the normal case.
   */
  dayTypeOverride?: DayType;
  weekNum: number;
  phase: number;
  readiness?: Readiness;
  shoulderPain?: number; // 0–10 on the day
  /**
   * Acute symptom screen collected at the top of the Train tab. Optional for
   * backward compatibility — undefined means "not asked", not "no symptoms".
   * When any flag is true (and clinicianOverride is false) the engine forces
   * readiness to RED regardless of the wearable suggestion or user picker.
   */
  redFlags?: RedFlagState;
  completed: boolean;
  notes: string;
  exercises: Record<string, ExerciseLog>;
}

export interface BodyMetric {
  date: string; // YYYY-MM-DD
  weight: number | '';
  bfp?: number | '';
  waist?: number | '';
  chest?: number | '';
}

export interface TrainingData {
  programStartDate: string | null; // YYYY-MM-DD (a Monday)
  logs: Record<string, SessionLog>; // keyed YYYY-MM-DD
  bodyMetrics: BodyMetric[];
  /** Raw legacy logs imported from the old TrainRight app, kept for history. */
  legacyTrainRight?: unknown;
}

export interface MacroTargets {
  dailyCalories: number;
  dailyProtein: number;
  dailyCarbs: number;
  dailyFats: number;
}

export interface DayTypeTargets {
  training: MacroTargets;
  rest: MacroTargets;
}
