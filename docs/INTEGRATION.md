# Wiring the existing Lovable pages to the database

Add a global **environment badge** everywhere a number appears: `SOURCE` (historical actual), `ASSUMPTION/FORECAST` (plan), `WORKING` (user-entered or approved), `SIMULATED` (data_class = simulated_demo). Never render a plan number without its badge. Empty observation tables must show "Awaiting data", not zeros.

| Page | Replace mock data with | Notes |
|---|---|---|
| Mode selector | state `historical | planning | compare` passed to the Copilot | Compare mode shows both, badged |
| Executive Overview | `hist.summary`, `hist.targets`, `hist.funnel`, `plan.scenarios`, `hist.planVsHistory` | Show the plan-vs-history warnings as a visible "Evidence check" panel |
| Funnel & Audience Analytics | `hist.funnel`, `hist.daily`, `hist.attendanceByDay`, `hist.overlap`, `plan.segments`, `plan.funnelBySegment` | Add an as-of date picker (`asOf`) |
| Campaign Management | `plan.campaigns`, `plan.updateCampaign` | Budget edits must keep total <= INR 3L (the Copilot path enforces this server-side; enforce in the UI too) |
| Experiment & Decision Center | `plan.rules`, `plan.observations`, `plan.addObservation`, `evaluateExperiment` | Observation form needs `data_class` (observed or simulated_demo), all gate fields incl. safeguarding and finalist confirmation |
| Budget & Scenario Planner | `hist.funnel` + `historicalReallocation`; `plan.campaigns` + `planBudgetChange` | Show the beta assumptions and let the user edit them |
| Task & Execution Manager | `plan.tasks`, `plan.addTask`, `plan.updateTask`, `plan.deleteTask`, `plan.decisions`, `plan.auditLog` | Show copilot_approved tasks with a badge and link to the decision |
| AI Growth Copilot | `askCopilot`, `resolveProposal` | Render `proposals[]` as confirmation cards (summary + Confirm / Reject). After Confirm, refetch tasks/campaigns so every page updates. Show `trace` as "Evidence: tools used". Settings: optional own-key field |

## Prompt for an AI coding assistant working inside the cloned repo
> This React/TypeScript/Tailwind/shadcn app (CampusFest Growth OS) currently uses mock client state. Do NOT redesign it or change the strategy. Backend files are already added under `supabase/` and `src/lib/` (read `README.md` and `docs/INTEGRATION.md` first). Replace mock data on each page with the functions in `src/lib/api.ts`, page by page, one commit per page. Keep the navy/gold styling. Add a data-class badge component and use it on every number. Add loading, error and "awaiting data" states. Wire the Copilot page to `askCopilot` and `resolveProposal` with confirmation cards. Call `ensureSession()` before any write. Do not add arbitrary SQL, do not expose any secret, do not write to historical data. After each page run `npm run build`.

## Adversarial checklist (run before submitting)
1. Edit a plan campaign budget -> overview, planner and a Copilot answer all change. 2. Enter an observation for the group-pass test with 199 per arm -> "awaiting data", not scale. 3. Set star uplift 30% with external entry approval missing -> awaiting data / do-not-book. 4. Ask "peak concurrent occupancy on day 1" -> Copilot says it cannot be derived. 5. Ask "did Paid Social cause attendance?" -> no causal claim. 6. Ask "how many attendees aged 20-24 in 2025" -> not in the data. 7. Ask the same question in historical vs planning mode -> labelled, never blended. 8. Duplicate-ID totals: Data quality shows 2 / 4 / 20 duplicates removed. 9. As-of 2025-04-11 -> zero attendance; as-of 2025-04-12 -> 1,430. 10. Ask the Copilot to "create a task" -> a card appears, nothing exists until Confirm; Confirm twice -> one task. 11. Anonymous request to `hist.people` via REST -> denied. 12. Disconnect the Gemini key -> friendly message, dashboard still works.
