# KB & DB 12 — Riaan's Programme & Nutrition Plan
**Built:** 2026-12-12
**Replaces:** Garage Block 12 (14 Sep – 6 Dec 2026)
**Runs:** Mon 14 December 2026 → Sun 7 March 2027
**App:** TrainRight Health — the programme below is encoded in `src/data/program.ts` (session tables in `src/data/kbDbSessions.ts`).

---

## The split

Six days, about 40 minutes. Legs are lifted once. Saturday is the rest day from lifting; the backpack walks stay. Sessions are three superset pairs plus a finisher.

| Day | Session | Focus |
|---|---|---|
| Mon | **Push A** | Chest, shoulders, triceps. Week 1 Monday is the baseline test instead. |
| Tue | **Pull A** | Back, biceps, rear delts. Pull-ups as clusters. |
| Wed | **Legs** | The only leg day: quads, hamstrings, glutes, calves |
| Thu | **Push B** | Shoulders, then chest and triceps |
| Fri | **Pull B** | Back, biceps, rear delts |
| Sat | *rest* | Backpack walks only |
| Sun | **Upper C** | Chin-up clusters, arms, side and rear delts, a push-up variation. Week 1 is Sun 20 Dec. Week 12 (Sun 7 Mar) is the retest. |

The app suggests the next session from the last completed log (**Push A → Pull A → Legs → Push B → Pull B → Upper C**) and any session can be run on any date. Monday to Friday is the planned run of days. The spacing warning fires on a sixth day in a row, on the two versions of push or pull trained back to back, on Upper C stacked against Push B or Pull B, and on a seventh session inside seven days. Sunday Upper C into Monday Push A is the plan and is not flagged.

## Equipment

Dumbbells 4–25 kg per hand (steps of about 2–2.5 kg), two 10 kg kettlebells, an adjustable bench at 30–45°, a pull-up bar.

- **No dips.**
- **Pull-ups and Sunday chin-ups are bodyweight clusters, never to failure.** Week 1 is 4 clusters of 2. The reset through the peak is 5 clusters of 2–3. Week 12 is 3 easy clusters. The count is fixed (`fixedSets`). Add a rep per cluster only after two sessions where every cluster was 3 clean reps.
- Unilateral work leads with the **left** side. The right repeats those reps and does not do more.
- Main lifts use dumbbells. The 10 kg bells are for swings, cleans, carries, get-ups, side swings and finishers.

## Week 1 Monday — baseline test

Eleven single test sets, about 45 minutes, in place of Push A. One set of 8–12 clean reps with 1–2 left in reserve, after a short warm-up and 2–3 ramp sets. Rest 2 minutes between lifts. Stop when a pull-up gets sloppy. The kettlebell swing is a form check (20 reps, or max clean reps in 60 seconds), not a strength test.

1. Pull-up
2. Incline DB press
3. Floor press, dumbbells
4. Seated neutral-grip DB press
5. One-arm DB row (left first)
6. DB Romanian deadlift
7. Bulgarian split squat (left first)
8. Goblet squat
9. Standing DB curl
10. Standing lateral raise
11. KB swing, 10 kg

## The twelve weeks

| Weeks | Dates (from 14 Dec 2026) | Block | What changes |
|---|---|---|---|
| 1 | 14–20 Dec | **Foundations** | 2 sets, 3 in reserve. Monday is the baseline. Pull-ups: 4 × 2. |
| 2 | 21–27 Dec | **Reset** | 3 sets on pairs A and B, 2 on pair C. 2–3 in reserve. Anchors start. |
| 3 | 28 Dec – 3 Jan | **Reset** | Same sessions, now at 2 in reserve. |
| 4–5 | 4–17 Jan | **Tempo** | 3-second lowerings and pauses. 2 in reserve. |
| 6–7 | 18–31 Jan | **Single-limb** | More one-arm and one-leg work. 60 s after every pair. |
| 8–9 | 1–14 Feb | **Intensify** | 6–10 on the big lifts. 1–2 in reserve. Presses stay at 2. Drop sets on isolation only. |
| 10–11 | 15–28 Feb | **Peak** | New angles. Presses stay at 2. Isolation may touch 0–1. |
| 12 | 1–7 Mar | **Deload & retest** | Tempo sessions again, 2 sets (pull-ups 3 clusters), about 4 in reserve. Last set of each anchor: week-2 weight, stop at 1. |

Past week 12 the app keeps working: it repeats the **peak** block, not the deload, and the session header says the block is complete.

Anchors stay so a repeated log means something. Wednesday carries three. Everything else changes with the block. Chin-ups are fixed clusters, not an anchor badge.

| Session | Anchor |
|---|---|
| Push A | Incline DB press |
| Pull A | Pull-up clusters |
| Legs | Bulgarian split squat, DB Romanian deadlift, goblet squat |
| Push B | Seated neutral-grip DB press |
| Pull B | One-arm DB row |
| Upper C | Chin-up clusters (fixed count). Week 12 also retests the lateral raise. |

## How a session is built

About 5 minutes to warm up, then three pairs and a finisher.

Do the first exercise, rest about 20 seconds, do the second, then take the longer rest printed on the second exercise (60–90 seconds, depending on the block). The two moves use different muscles. Running late: cut the finisher, then pair C. Do not cut pair A. Ticking a set starts that exercise’s own rest timer.

## Rules encoded in the app

1. **Double progression.** Hold the weight until every set hits the top of the range at the block’s reps in reserve, then add about 2–2.5 kg. The 10 kg kettlebells progress by reps, speed, shorter rests, or a one-arm version.
2. **Presses never go below 2 reps in reserve** in the hard blocks. You train alone.
3. **Pull-up cluster count is fixed** for the block (`fixedSets`). It does not grow when everything else gets harder.
4. **Log weight × reps × RIR** on every set. A set counts once its reps are filled in. **Fill from last** copies weight and reps from the previous time you did that exercise, including an earlier block, and skips the deload when a working week exists.
5. Weeks 1 and 2 are written easy. Do not add sets.

Full text lives in `PROGRAM_NOTES` and renders under “Programme notes”.

## Weekly volume, weeks 4–11

Direct sets, with the fractional total (indirect sets count half) in the app’s table. Targets are the ranges from the plan. Week 1 is two sets a move. Weeks 2–3 cut pair C to two sets.

## History — Garage Block 12

The previous active programme was **Garage Block 12**: a 5-day barbell split, Push / Pull / Legs / Upper / Lower, Monday 14 September 2026 to Sunday 6 December 2026. One mid-block deload (week 6) and a deload-and-retest in week 12. Heavy barbell lifts never went below 1 rep in reserve, and pull-up clusters never gained a set. It replaced Calisthenics Foundation 16 (a 4-day block keyed by weekday: `mon`, `tue`, `thu`, `sat`).

Those exercises are gone from the active programme and from the day picker. The logs are not. Sets stay on their dates and still render, including on a date that now shows a different session: anything logged under an id the current session does not prescribe appears as “Previously logged”. A completed session from before this block still counts in the weekly review.

`health_training_v1` migrations:

| Step | What it does |
|---|---|
| v1 → v2 | Rewrites the calisthenics weekday keys onto Garage Block 12 sessions (`mon`→`legs`, `tue`→`pull`, `thu`→`push`, `sat`→`lower`). Sets, notes and completion are kept. |
| v2 → v3 | If `programStartDate` still sits in the Garage Block 12 window (14 Sep 2026 up to, but not including, 14 Dec 2026), it moves to **14 Dec 2026** so week 1 of this block is that Monday. It does **not** rewrite day keys or exercise logs. A start date outside that window is left alone. |

`DayKey` stays a union of the six current keys, `legsB` from the first version of this block (Saturday used to be Legs B), the five Garage keys, and the four weekday keys. A stored Legs B log still renders its sets. An override or import of `legsB` opens Upper C. An old override such as `push` opens Push A. Day keys are not rewritten.

## Nutrition

**Confirmed 2026-09-10. Macro numbers are unchanged.** Protein and fat are held identical across both day types; carbohydrate is the only lever.

| Day type | kcal | Protein | Carbs | Fat |
|---|---|---|---|---|
| **Training** | 2,101 | 190 g | 180 g | 69 g |
| **Rest** | 1,901 | 190 g | 130 g | 69 g |

Both totals are exact: 190×4 + 180×4 + 69×9 = 2,101 · 190×4 + 130×4 + 69×9 = 1,901.

**Lean-gain preset** (switch around 15–16% body fat) is unchanged by this block:
training 2,401 kcal (210 g protein, 244 g carbs, 65 g fat), rest 2,201 kcal
(210 / 194 / 65).

### Choosing the day type

The programme schedule sets the default — Monday to Friday and Sunday are
training days, and Saturday is the rest day. Macro numbers are unchanged. The **Daily Progress** card carries a
Training day / Rest day toggle: tapping the other option overrides that date
only, and the macro targets follow immediately. A line underneath says whether
you are following the schedule or have overridden it, with a link back.

Tapping the option the schedule already implies clears the override rather than
pinning it, so a day always snaps back to the plan.

The choice is stored on that date's session log as `dayTypeOverride` and syncs
across devices.
