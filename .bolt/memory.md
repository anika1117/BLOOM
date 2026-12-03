# Project memory

## Product intent & audience

- **BLOOM**: personal health tracking app (hydration, nutrition/diet, movement/activity, reports) with dashboard, personalized greetings, and reminders.
- Single-user-per-account model; data scoped to signed-in account with row-level security.
- Health-nut audience: track daily goals (water, protein, fibre, movement) with detailed activity logging.

## Brand personality & voice

- Encouraging, user-centric; confirmation toasts and goal-reached celebrations.
- Honest labeling: estimated values marked with "≈" or "(est.)"; entered vs. derived data distinguished.

## Visual design & UX direction

- Dashboard is primary landing view: personalized greeting, hydration card with 10-glass grid, quick-add button (250 ml/glass).
- Notification bell UI for reminders; toasts for log confirmations (special toast on goal reached).
- Forms: per-activity structured inputs (types, pace, distance, strokes, styles) with live calorie previews and optional manual override.
- Pattern: read-only summaries on quick-log screen linking to full editors, to prevent conflicting direct writes.
- Stack: Tailwind CSS, Lucide React icons, JSX, React hooks; `@/` path alias.

## Decisions, constraints & rationale

- Single MET-based calorie engine for all activities: MET × 3.5 × weight(kg) ÷ 200 × minutes; MET values in one shared table. Records store inputs used for auditability; manual calorie overrides are never overwritten.
- Activity sessions stored in dedicated DB table with RLS; daily aggregates recomputed from sessions after every change to prevent double-counting/drift.
- Hydration stores ml as source of truth; glasses derived (ml ÷ 250, fractional allowed). Double-tap saving guarded; save failures surface errors.
- Walking: steps↔minutes conversion via cadence model (slow 80 / moderate 100 / fast 120 steps per min).
- Dietary personalization: onboarding asks Vegetarian/Non-Vegetarian + "Do you eat eggs?" before food screens; editable in Settings ("Diet & eggs") without touching nutrition logs; egg = separate column.
- Profile weight changes update future protein/fibre goals; historical activity records keep the weight they were logged with.
- TypeScript modules: `personalization.ts` consumes shared constants (e.g. `TARGETS`); constants must be imported, not assumed — build can pass while runtime crashes (prior fixed crash: missing `TARGETS` import).
- Verification limits: no live click-through in this environment; rely on type-check + production build + code-path review; recommend manual pass for visual flows.

## Open questions & assumptions

- Full feature/module inventory beyond dashboard, notifications, water, activity, nutrition, settings, reports, log is unknown.
- Assumption: daily goals flow from shared constants/settings into personalization and reminders.
- Legacy calendar entries (pre-session-table) keep original totals without session detail; migration may be worth asking user about.