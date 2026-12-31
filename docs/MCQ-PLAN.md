# TSC MCQ, Quiz Vault and the Sprints

Decided by Mahmud on 1 January 2027.

## What each one is

| Name | What it is | Price |
|---|---|---|
| **TSC MCQ** (`/mcq`) | Short exams by subject and topic, and past admission questions. Everyone gets the same exam, so each exam has its own ranking. | 3 exams a day free, ৳100 for 30 days without limit |
| **Quiz Vault** (`/league`) | Ten questions against the clock; points go to the player's school or college, a new week every Saturday. | Free |
| **Sprints** | Dated contests: MathSprint, then PhysicsSprint, ChemSprint, BioSprint. | Entry free, no cash prizes |

## TSC MCQ rules

- The questions and their arrangement (1,280 sets, 12,954 places) are copied word for word from the MCQ site Mahmud built for his brother. That site stays as it is: nothing there is changed, redirected or closed.
- The long model tests (96 to 100 questions) are left out.
- +1 right, −0.25 wrong, 0 blank. About 48 seconds a question.
- Rank: first attempt of a student, handed in on time. Higher marks first, then less time. Later attempts are practice.
- The free number a day is a setting: Admin, Prices & Settings, "TSC MCQ".
- Premium: no limit, own test (subject, level, 10/20/30 questions), mistake book, weak topics. It never renews by itself.
- Students who hide their profile appear on boards as "TSC Student".

## How it is built

- `mcq_tests` holds the fixed exams, `mcq_sets` one row per attempt, `mcq_plans` the paid months. Questions live in `quiz_questions`, the same bank as the Quiz Vault, so one correction reaches both.
- `scripts/core/mcq-import.mjs` prepares the copied exams and checks that every one equals the original. `scripts/core/ops.mjs add` stores them.
- When an admin approves new questions, `buildTests` turns each ten into a new exam.

## Next

1. Commerce and more Science questions, written by us from the NCTB syllabus, each approved by Mahmud.
2. Books Mahmud gives are read by topic and grow the bank.
3. PhysicsSprint, ChemSprint and BioSprint on the MathSprint engine, school-wise and college-wise.
