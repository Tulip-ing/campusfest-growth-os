# Audit of RISA_CampusFest_Complete_Handoff.zip

## Verified correct (re-computed from the CSVs and the original workbook)
- All 11 CSVs: row counts match the manifest; headers match the SQL columns exactly; every date serial equals the workbook timestamp within 1 microsecond; text/ID columns are identical (only `event.fictional` is `1` vs `True`).
- Duplicate IDs: 2 daily_marketing, 4 registration_history, 20 check_ins. All are EXACT copies (zero conflicting duplicates), so de-duplicating by ID is safe.
- Benchmarks: 3,625 external people; 2,800 unique external registrants; 2,050 distinct verified external attendees; INR 274,000 spend; INR 133.66 per attendee. Campaign-attributed attendees 1,925 + 125 walk-ins.
- Planning package: segment shares sum to 100; five lifts sum to 2,000; every RICE score recomputes; funnel arithmetic (7,460 / 4,000 / 11,250 / 6,000) is internally correct.

## Defects found in the SQL package (fixed in this repo)
1. SECURITY: views were created in `public`. Postgres views run with the owner's rights, so on Supabase they BYPASS the RLS on the tables beneath them. `v_people` (names), `v_check_ins` etc. would have been readable with the public anon key. FIX: raw tables and typed views now live in private schemas (`hist`, `analytics`) that the Data API does not expose; the browser reaches only aggregate-returning functions (`public.api_*`) with explicit grants.
2. SECURITY: `create schema campusfest` was never used and tables relied on default grants. FIX: explicit revokes/grants everywhere; no reliance on project defaults.
3. TIME: Excel serials were converted with floating-point seconds (can yield 09:59:59.999999) and the dataset rule "a date means the END of that day, Asia/Kolkata" was not implemented. FIX: `xl_ts()` rounds to whole seconds; every function takes `p_asof` and filters `< (date + 1)`; verified that no attendance appears before the event.
4. MISSING: no as-of target selection (targets changed on 15 Mar 2025), no funnel-by-campaign, no daily series, no attendance-by-day, no data-quality view. FIX: added.
5. MISSING: no tables for tasks, decisions, audit log or AI proposals. FIX: added with RLS, triggers and an audit trail.

## Things to know about the strategy numbers (NOT changed; surfaced in the app by `api_plan_vs_history`)
- Base plan: 7,460 registrations is 2.66x the 2025 actual (2,800) at INR 40.21 per registration vs INR 97.86 in 2025; INR 75 per attendee is 44% below 2025's INR 133.66; stretch INR 50 is 63% below.
- Budget additivity: the base funnel already uses the full INR 3L; the five ideas allocate INR 260k of the same cap (the handoff itself flags this as unresolved). Presented as INR 560k if both are real.
- Group-pass gate: the scale gate needs <= INR 40 per extra paid seat, but INR 85,000 / 700 planned seats = INR 121.43. Hitting the plan exactly would not pass the cost condition.
- Capacity: 2025 distinct attendees were 1.43x the busiest day. Applying that to the stretch implies about 4,185 on the busiest day vs the assumed 3,500 occupancy limit. True concurrent occupancy cannot be derived (no exit events).
- National star: artist and production cost sit outside the INR 40k, so cost per attendee excludes it.
- These are shown as warnings with the evidence; the Copilot is instructed to treat 4,000 / 6,000 as scenarios, never as expected results.

## Definition note
"Identified external people": the dataset's own definition counts all external person records, so 2025 actual = 3,625 (3,500 campaign-attributed + 125 walk-ins) vs the revised goal of 3,600. Earlier analysis in this project used 3,500 for channel modelling; for target comparison use 3,625.
