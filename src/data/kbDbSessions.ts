// ============================================================
// Session tables for the 6-day kettlebell and dumbbell block.
//
// One row is one exercise: id, name, reps, category, equipment, flags, note.
// Flags: a = anchor, u = unilateral (left side first), p = press,
// t = timed. Set counts and rest come from the block, not from the row —
// see setsFor() in program.ts, which follows the plan's setsFor().
// Week 1 Monday is the baseline test and is built separately.
// ============================================================

import type { ExerciseCategory, SessionKey } from '../types/training';

export type ExRow = [
  id: string,
  name: string,
  reps: string,
  category: ExerciseCategory,
  equipment: string,
  flags: string,
  note?: string,
];

export interface RawSession {
  key: SessionKey;
  exercises: ExRow[];
  finisher: string;
}

const D = 'Dumbbells';
const DB = 'Dumbbells + bench';
const DH = 'Dumbbell + bench';
const K = 'Kettlebell';
const BAR = 'Pull-up bar';
const BW = 'Bodyweight';

const row = (
  id: string, name: string, reps: string, category: ExerciseCategory,
  equipment: string, flags = '', note?: string,
): ExRow => (note ? [id, name, reps, category, equipment, flags, note] : [id, name, reps, category, equipment, flags]);

/** Tue–Sat of week 1. Monday is the baseline test. */
export const WEEK1_SESSIONS: RawSession[] = [
  {
    key: 'pullA',
    finisher: 'Hinge drill: 3 × 5 KB deadlifts, then a 6-min EMOM of 12 two-hand swings.',
    exercises: [
      row('pullup_cluster', 'Pull-up clusters', '2', 'pullup', BAR, '', 'Hang, 2 reps, step down, 20–30 s, repeat. Stop every cluster with reps left.'),
      row('dead_bug', 'Dead bug', '8 per side', 'core', BW, 'u'),
      row('sa_db_row', 'One-arm DB row, hand on the bench', '10–12 per arm', 'row', DH, 'u'),
      row('db_hammer_curl', 'Hammer curl', '12–15', 'isolation', D),
      row('chest_supported_row', 'Chest-supported incline DB row', '10–12', 'row', DB),
      row('reverse_fly', 'Bent-over reverse fly', '15–20', 'isolation', D),
    ],
  },
  {
    key: 'legsA',
    finisher: 'Core and carry: suitcase carry 20 m per side, 3 rounds, then 30 s plank.',
    exercises: [
      row('bulgarian_split_squat', 'Bulgarian split squat, DBs', '8–10 per leg', 'lunge', D, 'u', 'Left leg first.'),
      row('db_rdl', 'DB Romanian deadlift', '10–12', 'hinge', D),
      row('goblet_squat', 'Goblet squat, one 25 kg DB', '10–12', 'squat', D),
      row('glute_bridge', 'Glute bridge on the bench, DB on hips', '12–15', 'hinge', DB),
      row('standing_calf', 'Standing calf raise', '15–20', 'calf', D),
      row('seated_calf', 'Seated calf raise, DB on knees', '15–20', 'calf', D),
    ],
  },
  {
    key: 'pushB',
    finisher: 'Half get-up (to elbow, then hand): 3 per side, 3 rounds, 10 kg bell.',
    exercises: [
      row('seated_db_press', 'Seated neutral-grip DB press', '8–10', 'press', DB, 'p'),
      row('floor_fly', 'Floor DB fly, light', '12–15', 'isolation', D),
      row('db_floor_press', 'Floor press, DBs', '10–12', 'bench', D, 'p'),
      row('lean_lateral', 'Leaning one-arm lateral raise', '12–15', 'isolation', D, 'u'),
      row('kickback', 'DB triceps kickback', '12–15', 'isolation', D),
      row('y_raise', 'Incline-bench Y-raise', '12–15', 'isolation', DB),
    ],
  },
  {
    key: 'pullB',
    finisher: '6-min EMOM: odd minutes 10 swings, even minutes 4 cleans per arm (10 kg).',
    exercises: [
      row('sa_db_row', 'One-arm DB row', '10–12 per arm', 'row', DH, 'u'),
      row('plank', 'Plank', '30 s', 'core', BW, 't'),
      row('db_pullover', 'DB pullover across the bench', '12–15', 'row', DB),
      row('alt_curl', 'Alternating DB curl', '12–15', 'isolation', D, 'u'),
      row('bent_row', 'Bent-over two-arm DB row', '10–12', 'row', D),
      row('rear_delt_row', 'DB rear-delt row, elbows out', '15', 'isolation', D),
    ],
  },
  {
    key: 'upperC',
    finisher: '6-min EMOM: 8 KB halos each way, then 10 light lateral raises.',
    exercises: [
      row('chinup_cluster', 'Chin-up clusters, underhand', '2', 'pullup', BAR, '', 'Bodyweight, never to failure.'),
      row('incline_db_curl', 'Incline DB curl', '12–15', 'isolation', DB),
      row('close_grip_pushup', 'Close-grip push-up', '10–15', 'press', BW, 'p'),
      row('floor_tri_ext', 'Lying DB triceps extension on the floor', '12–15', 'isolation', D),
      row('prone_rear_delt', 'Prone incline-bench rear-delt raise', '15–20', 'isolation', DB),
      row('seated_lateral', 'Seated lateral raise, 2-s pause at the top', '15–20', 'isolation', D),
    ],
  },
];

/** Weeks 2–3 · Reset. Pair C is 2 sets; pull-ups stay at 5 clusters. */
export const RESET_SESSIONS: RawSession[] = [
  {
    key: 'pushA',
    finisher: '6-min EMOM: 12 two-hand swings on the minute.',
    exercises: [
      row('incline_db_press', 'Incline DB press', '8–12', 'bench', DB, 'ap'),
      row('lean_away_lateral', 'Lean-away lateral raise', '12–20', 'isolation', D),
      row('half_kneeling_press', 'Half-kneeling KB press', '6–10 per arm', 'press', K, 'up'),
      row('db_floor_press', 'Floor press, DBs', '8–12', 'bench', D, 'p'),
      row('oh_tri_ext', 'Seated overhead DB triceps extension', '12–15', 'isolation', D),
      row('seated_lateral', 'Seated lateral raise', '15–25', 'isolation', D),
    ],
  },
  {
    key: 'pullA',
    finisher: 'Farmer carry: 4 × 30 m with your heaviest pair, 45 s rest.',
    exercises: [
      row('pullup_cluster', 'Pull-up clusters', '2–3', 'pullup', BAR, 'a', 'Stop every cluster with reps left. Never to failure.'),
      row('dead_bug', 'Dead bug', '8–10 per side', 'core', BW, 'u'),
      row('chest_supported_row', 'Chest-supported incline DB row', '8–12', 'row', DB),
      row('incline_db_curl', 'Incline DB curl', '10–15', 'isolation', DB),
      row('db_pullover', 'DB pullover across the bench', '10–15', 'row', DB),
      row('reverse_fly', 'Bent-over reverse fly', '15–25', 'isolation', D),
    ],
  },
  {
    key: 'legsA',
    finisher: 'Core and carry: suitcase carry 20–30 m per side, 3 rounds, then side plank 25–40 s per side.',
    exercises: [
      row('bulgarian_split_squat', 'Bulgarian split squat, DBs', '8–12 per leg', 'lunge', D, 'au'),
      row('db_rdl', 'DB Romanian deadlift', '8–12', 'hinge', D, 'a'),
      row('goblet_squat', 'Goblet squat, one 25 kg DB, 3-s lowering', '10–15', 'squat', D, 'a'),
      row('db_hip_thrust', 'Hip thrust on the bench, DB on hips', '10–15', 'hinge', DB),
      row('standing_calf', 'Standing calf raise, DB', '12–20', 'calf', D),
      row('seated_calf', 'Seated calf raise', '15–25', 'calf', D),
    ],
  },
  {
    key: 'pushB',
    finisher: 'Turkish get-up: 2 per side, 3 rounds, 10 kg bell.',
    exercises: [
      row('seated_db_press', 'Seated neutral-grip DB press', '8–12', 'press', DB, 'ap'),
      row('incline_fly', 'Incline DB fly', '12–15', 'isolation', DB),
      row('feet_up_pushup', 'Push-up, feet on the bench', '10–20', 'press', BW, 'p'),
      row('lean_lateral', 'Leaning one-arm lateral raise', '12–20', 'isolation', D, 'u'),
      row('sa_oh_tri', 'Single-arm overhead DB triceps extension', '12–15', 'isolation', D, 'u'),
      row('y_raise_stand', 'Standing Y-raise', '12–20', 'isolation', D),
    ],
  },
  {
    key: 'pullB',
    finisher: '6-min EMOM: odd minutes 10 swings, even minutes 4 cleans per arm.',
    exercises: [
      row('sa_db_row', 'One-arm DB row', '8–12 per arm', 'row', DH, 'au'),
      row('side_plank', 'Side plank', '25–40 s per side', 'core', BW, 'ut'),
      row('kb_pullover', 'KB pullover', '10–15', 'row', K),
      row('zottman', 'Zottman curl', '10–15', 'isolation', D),
      row('bent_row', 'Bent-over two-arm DB row', '8–12', 'row', D),
      row('seated_rear_delt', 'Seated rear-delt raise', '15–25', 'isolation', D),
    ],
  },
  {
    key: 'upperC',
    finisher: '6-min EMOM: 10 two-hand swings on the minute.',
    exercises: [
      row('chinup_cluster', 'Chin-up clusters, underhand', '2–3', 'pullup', BAR, '', 'Bodyweight, never to failure.'),
      row('concentration_curl', 'Concentration curl', '10–15 per arm', 'isolation', D, 'u', 'Left arm first.'),
      row('close_grip_pushup', 'Close-grip push-up', '10–20', 'press', BW, 'p'),
      row('floor_tri_ext', 'Lying DB triceps extension on the floor', '10–15', 'isolation', D),
      row('prone_rear_delt', 'Prone incline-bench rear-delt raise', '15–25', 'isolation', DB),
      row('lean_lateral_hold', 'Leaning lateral raise, 2-s hold at the top', '12–20', 'isolation', D),
    ],
  },
];

/** Weeks 4–5 · Tempo. Week 12 repeats these sessions at deload volume. */
export const TEMPO_SESSIONS: RawSession[] = [
  {
    key: 'pushA',
    finisher: '6-min AMRAP: 8 push-ups, 12 two-hand swings.',
    exercises: [
      row('incline_db_press', 'Incline DB press, 3-s lowering', '8–12', 'bench', DB, 'ap'),
      row('db_lateral', 'Lateral raise, 3-s lowering', '12–20', 'isolation', D),
      row('sa_standing_press', 'Single-arm standing DB press', '8–10 per arm', 'press', D, 'up'),
      row('db_floor_press', 'Floor press, 2-s pause on the floor', '8–12', 'bench', D, 'p'),
      row('sa_oh_tri', 'Single-arm overhead DB triceps extension', '12–15', 'isolation', D, 'u'),
      row('y_raise', 'Incline-bench Y-raise', '12–20', 'isolation', DB),
    ],
  },
  {
    key: 'pullA',
    finisher: 'Farmer carry: 5 × 30 m, 45 s rest.',
    exercises: [
      row('pullup_cluster', 'Pull-up clusters', '2–3', 'pullup', BAR, 'a', 'Stop every cluster with reps left. Never to failure.'),
      row('hollow_hold', 'Hollow hold', '20–30 s', 'core', BW, 't'),
      row('gorilla_row', 'DB gorilla row (two DBs)', '10–12', 'row', D),
      row('db_hammer_curl', 'Hammer curl, 3-s lowering', '10–15', 'isolation', D),
      row('straight_pullover', 'Straight-arm DB pullover', '12–15', 'row', DB),
      row('cs_reverse_fly', 'Chest-supported reverse fly', '15–25', 'isolation', DB),
    ],
  },
  {
    key: 'legsA',
    finisher: 'Spartan rotation (after Vasil Shimboff): 6 rounds of 30 s on, 30 s off with two moderate DBs. Wide stance, hinge, lift one DB with the opposite hand, then the other, and put each back. Start light and keep the back flat.',
    exercises: [
      row('bulgarian_split_squat', 'Bulgarian split squat', '8–12 per leg', 'lunge', D, 'au'),
      row('db_rdl', 'DB Romanian deadlift, 3-s lowering', '8–12', 'hinge', D, 'a'),
      row('goblet_squat', 'Heel-elevated goblet squat, 3-s lowering', '10–15', 'squat', D, 'a'),
      row('sl_hip_thrust', 'Single-leg hip thrust', '10–15 per side', 'hinge', DB, 'u'),
      row('sl_calf', 'Single-leg calf raise, 2-s pause', '12–20', 'calf', D, 'u'),
      row('seated_calf', 'Seated calf raise', '15–25', 'calf', D),
    ],
  },
  {
    key: 'pushB',
    finisher: 'Turkish get-up: 3 per side, 2 rounds, then 2 min of easy swings.',
    exercises: [
      row('seated_db_press', 'Seated neutral-grip DB press', '8–12', 'press', DB, 'ap'),
      row('floor_fly', 'Floor DB fly', '12–15', 'isolation', D),
      row('feet_up_pushup', 'Push-up, feet on the bench, 2-s pause', '10–20', 'press', BW, 'p'),
      row('lean_lateral', 'Leaning one-arm lateral raise', '12–20', 'isolation', D, 'u'),
      row('kickback', 'DB triceps kickback', '12–20', 'isolation', D),
      row('seated_lateral', 'Seated lateral raise', '15–25', 'isolation', D),
    ],
  },
  {
    key: 'pullB',
    finisher: '6-min EMOM: odd minutes 12 swings, even minutes 5 cleans per arm.',
    exercises: [
      row('sa_db_row', 'One-arm DB row', '8–12 per arm', 'row', DH, 'au'),
      row('plank', 'Plank', '30–45 s', 'core', BW, 't'),
      row('chest_supported_row', 'Chest-supported incline row', '10–12', 'row', DB),
      row('db_hammer_curl', 'Hammer curl', '10–15', 'isolation', D),
      row('renegade_row', 'Renegade row (two DBs)', '6–10 per side', 'row', D, 'u'),
      row('rear_incline', 'Rear-delt raise on the incline bench', '15–25', 'isolation', DB),
    ],
  },
  {
    key: 'upperC',
    finisher: '6-min AMRAP: 8 push-ups, 12 two-hand swings.',
    exercises: [
      row('chinup_cluster', 'Chin-up clusters, underhand, 3-s lowering', '2–3', 'pullup', BAR, '', 'Bodyweight, never to failure.'),
      row('db_hammer_curl', 'Hammer curl, 3-s lowering', '10–15', 'isolation', D),
      row('deficit_pushup', 'Deficit push-up, hands on DBs, 3-s lowering', '10–20', 'press', D, 'p'),
      row('oh_tri_ext', 'Overhead DB triceps extension, 3-s lowering', '12–15', 'isolation', D),
      row('cs_reverse_fly', 'Chest-supported reverse fly, 2-s squeeze', '15–25', 'isolation', DB),
      row('db_lateral', 'Lateral raise, 3-s lowering', '12–20', 'isolation', D),
    ],
  },
];

/** Weeks 6–7 · Single-limb. Rests are 60 s after every pair. */
export const UNILATERAL_SESSIONS: RawSession[] = [
  {
    key: 'pushA',
    finisher: 'KB side swings (Power.Leo style): 5 rounds of 10 per side, 40 s rest, 10 kg bell. Hips drive, bell stays around hip height, no twisting through the lower back.',
    exercises: [
      row('incline_db_press', 'Incline DB press', '8–12', 'bench', DB, 'ap'),
      row('seated_lateral', 'Seated lateral raise, 2-s pause at the top', '12–20', 'isolation', D),
      row('bottoms_up_press', 'Bottoms-up KB press, half-kneeling, 10 kg', '5–8 per arm', 'press', K, 'up'),
      row('close_floor_press', 'Close-grip DB floor press', '10–12', 'bench', D, 'p'),
      row('two_hand_tri', 'Two-hand overhead DB triceps extension', '12–15', 'isolation', D),
      row('lean_away_lateral', 'Lean-away lateral raise', '15–25', 'isolation', D),
    ],
  },
  {
    key: 'pullA',
    finisher: 'Carries: 4 rounds of farmer 30 m then suitcase 30 m per side.',
    exercises: [
      row('pullup_cluster', 'Pull-up clusters', '2–3', 'pullup', BAR, 'a', 'Stop every cluster with reps left. Never to failure.'),
      row('dead_bug', 'Dead bug, DB held overhead', '8–10 per side', 'core', D, 'u'),
      row('chest_supported_row', 'Chest-supported incline row, neutral grip', '10–12', 'row', DB),
      row('alt_curl', 'Alternating curl, turn the palm up', '10–15', 'isolation', D, 'u'),
      row('kb_pullover', 'KB pullover, straight arms', '12–15', 'row', K),
      row('seated_rear_delt', 'Seated rear-delt raise', '15–25', 'isolation', D),
    ],
  },
  {
    key: 'legsA',
    finisher: 'Spartan rotation: 6 rounds of 30 s on, 30 s off, a little heavier than Block 2.',
    exercises: [
      row('bulgarian_split_squat', 'Bulgarian split squat', '8–12 per leg', 'lunge', D, 'au'),
      row('db_rdl', 'DB Romanian deadlift', '8–12', 'hinge', D, 'a'),
      row('goblet_squat', 'Goblet squat, 3-1-1 tempo', '10–15', 'squat', D, 'a'),
      row('step_up', 'Step-up on a high bench, DBs', '8–12 per leg', 'lunge', DB, 'u'),
      row('sl_calf', 'Single-leg calf raise', '12–20', 'calf', D, 'u'),
      row('seated_calf', 'Seated calf raise', '15–25', 'calf', D),
    ],
  },
  {
    key: 'pushB',
    finisher: 'Turkish get-up: 2 per side, 3 rounds, 10 kg bell.',
    exercises: [
      row('seated_db_press', 'Seated neutral-grip DB press', '8–12', 'press', DB, 'ap'),
      row('incline_fly', 'Incline DB fly', '12–15', 'isolation', DB),
      row('feet_up_pushup', 'Push-up, 2-s pause, feet on the bench', '10–20', 'press', BW, 'p'),
      row('lean_lateral', 'Leaning one-arm lateral raise', '12–20', 'isolation', D, 'u'),
      row('sa_oh_tri', 'Single-arm overhead DB triceps extension', '12–15', 'isolation', D, 'u'),
      row('half_circle', 'Half-circle raise, palms up (after Christian Beck)', '10', 'isolation', D, '', 'Raise up and out, thumbs up, light DBs. Ten, no swing.'),
    ],
  },
  {
    key: 'pullB',
    finisher: '6-min EMOM: 4 cleans per arm, left first, rest of the minute off.',
    exercises: [
      row('sa_db_row', 'One-arm DB row', '8–12 per arm', 'row', DH, 'au'),
      row('side_plank', 'Side plank', '30–40 s per side', 'core', BW, 'ut'),
      row('db_pullover', 'DB pullover across the bench', '12–15', 'row', DB),
      row('zottman', 'Zottman curl', '10–15', 'isolation', D),
      row('hinged_row', 'Hinged two-arm DB row, 2-s squeeze', '10–12', 'row', D),
      row('reverse_fly', 'Bent-over reverse fly', '15–25', 'isolation', D),
    ],
  },
  {
    key: 'upperC',
    finisher: 'KB side swings (Power.Leo style): 5 rounds of 10 per side, 40 s rest, 10 kg bell.',
    exercises: [
      row('chinup_cluster', 'Chin-up clusters, underhand', '2–3', 'pullup', BAR, '', 'Bodyweight, never to failure.'),
      row('cross_body_hammer', 'Cross-body hammer curl', '10–15 per arm', 'isolation', D, 'u', 'Left arm first.'),
      row('feet_up_pushup', 'Push-up, feet on the bench, 2-s pause', '10–20', 'press', BW, 'p'),
      row('sa_oh_tri', 'Single-arm overhead DB triceps extension', '12–15', 'isolation', D, 'u'),
      row('rear_delt_row', 'Bent-over rear-delt row, elbows out', '15–20', 'isolation', D),
      row('half_circle', 'Half-circle raise, palms up (after Christian Beck)', '10', 'isolation', D, '', 'Raise up and out, thumbs up, light DBs.'),
    ],
  },
];

/** Weeks 8–9 · Intensify. Presses stay at 2 RIR; isolation can go to 1–2. */
export const INTENSIFY_SESSIONS: RawSession[] = [
  {
    key: 'pushA',
    finisher: '6-min AMRAP: 10 swings, 8 push-ups, 6 goblet squats.',
    exercises: [
      row('incline_db_press', 'Incline DB press', '6–10', 'bench', DB, 'ap'),
      row('lateral_drop', 'Lateral raise with a mechanical drop set', '12–20 then 6–10', 'isolation', D, '', 'Last set: lean-away to upright, no rest.'),
      row('arnold_press', 'Seated Arnold press', '8–10', 'press', DB, 'p'),
      row('neutral_floor', 'Neutral-grip floor press', '8–10', 'bench', D, 'p'),
      row('oh_tri_drop', 'Overhead DB triceps extension with a drop', '10–15', 'isolation', D),
      row('lean_away_lateral', 'Lean-away lateral raise', '15–25', 'isolation', D),
    ],
  },
  {
    key: 'pullA',
    finisher: 'Heavy farmer carry: 5 × 30 m.',
    exercises: [
      row('pullup_cluster', 'Pull-up clusters', '2–3', 'pullup', BAR, 'a', 'Stop every cluster with reps left. The drop-set rule is for isolation only, never for these clusters.'),
      row('hollow_hold', 'Hollow hold', '25–40 s', 'core', BW, 't'),
      row('heavy_bent_row', 'Heavy two-arm bent-over DB row', '6–10', 'row', D),
      row('incline_curl_drop', 'Incline DB curl with a drop', '10–15', 'isolation', DB),
      row('db_pullover', 'DB pullover across the bench, heavy', '10–12', 'row', DB),
      row('reverse_fly_drop', 'Reverse fly with a drop', '15–25', 'isolation', D),
    ],
  },
  {
    key: 'legsA',
    finisher: 'Spartan rotation: 8 rounds of 30 s on, 30 s off, only if your back feels fine.',
    exercises: [
      row('bulgarian_split_squat', 'Bulgarian split squat', '6–10 per leg', 'lunge', D, 'au'),
      row('db_rdl', 'DB Romanian deadlift', '6–10', 'hinge', D, 'a'),
      row('goblet_squat', 'Goblet squat, one 25 kg DB, 3-s lowering', '8–12', 'squat', D, 'a'),
      row('db_hip_thrust', 'Heavy DB hip thrust', '8–12', 'hinge', DB),
      row('sl_calf', 'Single-leg calf raise', '10–20', 'calf', D, 'u'),
      row('seated_calf', 'Seated calf raise', '15–25', 'calf', D),
    ],
  },
  {
    key: 'pushB',
    finisher: 'Turkish get-up: 2 per side, 4 rounds, 10 kg bell, slow and controlled.',
    exercises: [
      row('seated_db_press', 'Seated neutral-grip DB press', '6–10', 'press', DB, 'ap'),
      row('incline_fly', 'Incline DB fly', '10–15', 'isolation', DB),
      row('squeeze_press', 'Squeeze press (DBs together), on the floor', '10–12', 'bench', D, 'p'),
      row('oa_lateral_drop', 'One-arm lateral raise with a drop', '12–20 then 6–10', 'isolation', D, 'u'),
      row('incline_tri', 'Incline-bench overhead triceps extension', '10–15', 'isolation', DB),
      row('seated_lateral', 'Seated lateral raise, burnout', '20–30', 'isolation', D),
    ],
  },
  {
    key: 'pullB',
    finisher: '6-min EMOM: odd minutes 4 clean-and-presses per arm (left first), even minutes rest.',
    exercises: [
      row('sa_db_row', 'One-arm DB row', '6–10 per arm', 'row', DH, 'au'),
      row('hanging_knee', 'Hanging knee raise', '8–12', 'core', BAR),
      row('cs_wide_row', 'Chest-supported row, wide elbows', '8–12', 'row', DB),
      row('hammer_drop', 'Hammer curl with a drop', '10–15', 'isolation', D),
      row('renegade_row', 'Renegade row', '6–10 per side', 'row', D, 'u'),
      row('rear_delt_raise', 'Rear-delt raise', '15–25', 'isolation', D),
    ],
  },
  {
    key: 'upperC',
    finisher: 'Up to 100 swings in 8 minutes, clean reps only, in as few sets as you can manage.',
    exercises: [
      row('chinup_cluster', 'Chin-up clusters, underhand', '2–3', 'pullup', BAR, '', 'Bodyweight, never to failure. The drop-set rule is for isolation only, never for these clusters.'),
      row('incline_curl_drop', 'Incline DB curl with a drop', '10–15', 'isolation', DB),
      row('squeeze_press', 'Squeeze press (DBs together), on the floor', '10–12', 'bench', D, 'p'),
      row('oh_tri_drop', 'Overhead DB triceps extension with a drop', '10–15', 'isolation', D),
      row('reverse_fly_drop', 'Reverse fly with a drop', '15–25', 'isolation', D),
      row('oa_lateral_drop', 'One-arm lateral raise with a drop', '12–20 then 6–10', 'isolation', D, 'u'),
    ],
  },
];

/** Weeks 10–11 · Peak. Presses stay at 2 RIR. Isolation may touch 0–1. */
export const PEAK_SESSIONS: RawSession[] = [
  {
    key: 'pushA',
    finisher: 'KB complex, 4 rounds, 60 s rest: 6 swings, 3 cleans per arm, 3 presses per arm, 6 goblet squats (10 kg bell).',
    exercises: [
      row('incline_db_press', 'Incline DB press', '8–12', 'bench', DB, 'ap'),
      row('lateral_21s', 'Lateral raise 21s', '7 bottom, 7 top, 7 full', 'isolation', D),
      row('z_press', 'Z-press: DB press seated on the floor', '8–10', 'press', D, 'p'),
      row('deficit_pushup', 'Deficit push-up, hands on DBs', '10–20', 'press', D, 'p'),
      row('tate_press', 'Tate press', '12–15', 'isolation', D),
      row('half_circle_pullover', 'Half-circle raise, palms up, then DB pullover', '10 + 10', 'isolation', D),
    ],
  },
  {
    key: 'pullA',
    finisher: '6-min EMOM: 15 two-hand swings.',
    exercises: [
      row('pullup_cluster', 'Pull-up clusters', '2–3', 'pullup', BAR, 'a', 'Aim for 4-rep clusters only when every cluster of 3 is easy. Never to failure.'),
      row('dead_bug', 'Dead bug, DB held', '8 per side', 'core', D, 'u'),
      row('wide_row', 'Wide-elbow DB row on the incline bench', '10–12', 'row', DB),
      row('spider_curl', 'Spider curl, chest on the incline bench', '10–15', 'isolation', DB),
      row('underhand_row', 'Underhand bent-over DB row', '8–12', 'row', D),
      row('rear_delt_raise', 'Rear-delt raise', '15–25', 'isolation', D),
    ],
  },
  {
    key: 'legsA',
    finisher: 'Spartan rotation: up to 10 rounds of 30 s on, 30 s off (Shimboff\'s 10-minute challenge), only if recovered. Otherwise stop at 6.',
    exercises: [
      row('bulgarian_split_squat', 'Bulgarian split squat', '8–12 per leg', 'lunge', D, 'au'),
      row('db_rdl', 'DB Romanian deadlift', '8–12', 'hinge', D, 'a'),
      row('goblet_squat', 'Goblet squat to a bench, heavy DB', '10–12', 'squat', DB, 'a'),
      row('db_hip_thrust', 'DB hip thrust, 2-s squeeze', '10–15', 'hinge', DB),
      row('calf_drop', 'Standing calf raise with a drop (single to double leg)', '12–20', 'calf', D),
      row('seated_calf', 'Seated calf raise', '15–25', 'calf', D),
    ],
  },
  {
    key: 'pushB',
    finisher: 'KB side swings: 5 rounds of 10 per side, 40 s rest.',
    exercises: [
      row('seated_db_press', 'Seated neutral-grip DB press', '8–12', 'press', DB, 'ap'),
      row('floor_fly', 'Floor DB fly', '12–15', 'isolation', D),
      row('decline_pushup', 'Decline push-up, feet on the bench', '10–20', 'press', BW, 'p'),
      row('lean_lateral', 'Leaning one-arm lateral raise', '12–20', 'isolation', D, 'u'),
      row('kickback', 'DB triceps kickback', '12–20', 'isolation', D),
      row('seated_lateral', 'Seated lateral raise', '15–25', 'isolation', D),
    ],
  },
  {
    key: 'pullB',
    finisher: '6-min EMOM: 5 cleans per arm, then 5 presses per arm on the next minute.',
    exercises: [
      row('sa_db_row', 'One-arm DB row', '8–12 per arm', 'row', DH, 'au'),
      row('hanging_leg', 'Hanging leg raise', '6–10', 'core', BAR),
      row('db_pullover', 'DB pullover across the bench', '10–15', 'row', DB),
      row('alt_curl', 'Alternating curl', '10–15', 'isolation', D, 'u'),
      row('gorilla_row', 'DB gorilla row', '8–12', 'row', D),
      row('seated_rear_delt', 'Seated rear-delt raise', '15–25', 'isolation', D),
    ],
  },
  {
    key: 'upperC',
    finisher: '6-min AMRAP: 12 swings, 6 push-ups.',
    exercises: [
      row('chinup_cluster', 'Chin-up clusters, underhand', '2–3', 'pullup', BAR, '', 'Bodyweight, never to failure. Aim for 4-rep clusters only when every cluster of 3 is easy.'),
      row('spider_curl', 'Spider curl, chest on the incline bench', '10–15', 'isolation', DB),
      row('deficit_pushup', 'Deficit push-up, hands on DBs', '10–20', 'press', D, 'p'),
      row('tate_press', 'Tate press', '12–15', 'isolation', D),
      row('rear_incline', 'Rear-delt raise, chest on the incline bench', '15–25', 'isolation', DB),
      row('lateral_21s', 'Lateral raise 21s', '7 bottom, 7 top, 7 full', 'isolation', D),
    ],
  },
];
