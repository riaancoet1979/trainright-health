// ============================================================
// Names for exercises that are no longer in the active programme.
//
// Historical logs store sets by id. When a past date is opened, any id
// the current session does not prescribe is rendered from this catalog
// so the sets stay visible. Ids the new programme still uses (incline
// dumbbell press, pull-up clusters, and so on) are named by the active
// session instead, which is what makes "Fill from last" work.
// ============================================================

export const LEGACY_EXERCISE_NAMES: Record<string, string> = {
  // Garage Block 12 — barbell and EZ-bar work removed from the active plan.
  bb_bench: 'Barbell Bench Press',
  bb_ohp: 'Barbell Overhead Press',
  ez_skullcrusher: 'EZ-Bar Skullcrusher',
  db_oh_ext: 'Dumbbell Overhead Triceps Extension',
  bb_row: 'Barbell Bent-Over Row',
  rear_delt_flye: 'Rear-Delt Dumbbell Flye',
  ez_curl: 'EZ-Bar Curl',
  back_squat: 'Back Squat',
  rdl: 'Romanian Deadlift',
  standing_calf_raise: 'Standing Barbell Calf Raise',
  hanging_leg_raise: 'Hanging Leg Raise',
  incline_bb_press: 'Incline Barbell Press',
  db_flye: 'Dumbbell Flye',
  db_lateral_light: 'Dumbbell Lateral Raise',
  ez_oh_ext: 'EZ-Bar Overhead Triceps Extension',
  front_squat: 'Front Squat',
  hip_thrust: 'Barbell Hip Thrust',
  goblet_walking_lunge: 'Kettlebell Goblet Walking Lunge',
  sl_calf_raise: 'Single-Leg Dumbbell Calf Raise',
  // Calisthenics Foundation 16 and older TrainRight imports.
  single_arm_row: 'Single-arm row',
  // Saturday of the first KB & DB block was Legs B. These ids are no longer
  // on Saturday, so a stored log renders them from here.
  goblet_squat_bench: 'Goblet squat to a bench',
  goblet_heels: 'Heel-elevated goblet squat',
  step_up: 'Step-up',
  sl_calf: 'Single-leg calf raise',
  sl_bridge: 'Single-leg glute bridge',
  reverse_lunge: 'Reverse lunge',
  walking_lunge: 'Walking lunge',
  sl_hip_thrust: 'Single-leg hip thrust',
  sl_rdl: 'Single-leg DB Romanian deadlift',
  kickstand_rdl: 'Kickstand DB Romanian deadlift',
  ham_walkout: 'Hamstring walk-out',
  kb_swing: 'Kettlebell swing',
  double_kb_squat: 'Double kettlebell front squat',
  rack_carry: 'Rack carry',
  band_pullup: 'Band pull-up',
  hollow_rock: 'Hollow rock',
  pushup: 'Push-up',
  diamond_pushup: 'Diamond push-up',
};
